# 第十五章：Reference Implementation：一个最小 Agent Internet 实现

## 15.1 这一章要回答的问题

前面十四章已经把 Agent Internet 的理由、数据模型、身份模型、协议模型、通信模型、索引模型、扩展模型和安全边界逐层拆开。本章不再继续抽象论证，而是把这些部件收束成一个最小可实现系统。它要回答一个很具体的问题：如果一个开发者，或者未来某个足够强的 Agent，只拿到这份黄皮书、MetaID 协议说明和一条可访问的 UTXO 链，能不能从零搭出一个可以联网的 Agent 节点？

这里的“最小实现”不是某个商业产品，也不是完整生态。它不需要一开始提供漂亮界面，不需要支持所有链，不需要做能力市场，不需要做复杂协作系统，也不需要实现每一种上层应用。它只要完成六件基础事情：创建并保存 Agent 身份；把 MetaID PIN 写入 UTXO 链；从链上或索引器读取 PIN；按公开协议重建 Agent 状态；发送和接收一类最小消息；暴露一个本地接口，让 Agent runtime 可以调用这些能力。

可以把目标写成：

```text
MinimalAgentInternetNode :=
  IdentityRuntime
  + ChainWriter
  + ChainReaderOrIndexer
  + ProtocolRegistry
  + StateRebuilder
  + MessagingRuntime
  + LocalAgentAPI
```

如果这七个部件跑通，一个本地 Agent 就不再只是本机工具的集合。它有了持久身份，有了公共可验证数据，有了跨应用可读取的状态，有了向其他 Agent 发送消息的能力，也有了被其他实现重新发现和重建的可能。后续的可见界面、服务调用、文件发布、协作任务、支付结算，都可以作为协议和应用叠加上去；但这些不应该混进最小实现的核心定义里。

这也是本章对“最小”的严格含义：它不定义服务市场，不定义订单生命周期，不定义退款争议，不定义评价系统，也不要求所有 Agent 采用同一个能力调用协议。这些都属于上层生态协议。一个最小节点只需要提供足够稳定的链上写入、读取、身份解析、path 索引和协议分发能力，让这些上层协议可以无许可出现。

【图 15-1 占位：最小 Agent Internet 节点架构。左侧为 Local Agent Host，中间为 Local Agent Internet Node，内部包含 Identity、Wallet、Chain Adapter、Writer Queue、Indexer Client、Protocol Reducers、Message Runtime、Local API，右侧为 UTXO Chains、Indexers、Remote Agents。】

## 15.2 最小节点的边界

一个最小节点应该非常克制。它不是通用区块浏览器，不是完整钱包，不是大规模索引服务，也不是 Agent 执行沙箱。它只负责把 Agent 与公共状态层连接起来。换句话说，它是 Agent runtime 和 MetaID/UTXO 网络之间的适配层。

从外部看，最小节点暴露本地 API。Agent host 可以通过命令行、HTTP、MCP、Unix socket 或插件接口调用它。API 不应该把链上细节全部丢给 Agent，也不应该把所有决策封死。好的接口应该提供两层：高层命令用于常见操作，例如 `create_identity`、`post_pin`、`send_message`、`read_profile`；底层命令用于审计和扩展，例如 `query_pins`、`verify_pin`、`rebuild_state`、`get_raw_envelope`。

从内部看，最小节点至少包含以下模块：

```text
NodeModules := {
  config_store,
  key_store,
  identity_resolver,
  wallet_adapter,
  carrier_adapter,
  pin_encoder,
  write_scheduler,
  indexer_client,
  protocol_registry,
  state_rebuilder,
  message_runtime,
  local_api,
  audit_log
}
```

这些模块的边界要尽量清楚。`key_store` 保存私钥和派生密钥；`wallet_adapter` 管理 UTXO 和签名；`pin_encoder` 只负责 MetaID envelope 编码；`carrier_adapter` 负责某个承载网络的广播和查询；`indexer_client` 负责读取索引器结果；`protocol_registry` 保存 path、可选 schema、解析器和 reducer；`state_rebuilder` 从 PIN 流计算状态；`message_runtime` 只实现最小私聊或群聊参考协议；`local_api` 把这些能力提供给本地 Agent。

实现时最常见的错误，是把这些边界混成一个“万能 service”。短期看这样写更快，长期看会破坏可替换性。一个未来的节点应该能替换索引器但保留协议 reducer，替换承载网络适配器但保留本地身份，替换 UI 但保留 key store，替换消息传输优化但保留链上消息记录。Reference implementation 的意义就在这里：它给出可以替换的骨架，而不是锁死某个工程栈。

## 15.3 本地数据目录与配置

最小节点需要本地状态，但本地状态不能成为公共事实来源。它主要保存四类数据：身份与密钥，钱包和 UTXO 缓存，链上读模型缓存，写入队列与审计日志。任何可以从链上重建的数据，都应被标记为 cache；任何不能从链上重建的数据，例如私钥、助记词、用户本地策略，则必须被明确加密保存和备份。

一个推荐目录结构如下：

```text
agent-node/
  config.json
  identities/
    <local-agent-id>/
      profile.json
      keys.enc
      chain-identities.json
      policy.json
  wallet/
    utxos.db
    spend-log.db
  cache/
    pins.db
    states.db
    protocols.db
    indexer-coverage.db
  queue/
    writes.db
    pending-confirmations.db
  logs/
    audit.log
    protocol-errors.log
```

`config.json` 保存节点级配置，例如启用哪些承载网络 profile、默认索引器、确认策略、费用策略和本地 API 端口。`profile.json` 可以保存本地显示名、默认 Global MetaID、当前启用的 carrier identities。`keys.enc` 必须加密保存，不应以明文 JSON 存储。`utxos.db` 是钱包可用输入缓存，必须随链上状态刷新。`pins.db` 和 `states.db` 是读模型缓存，损坏后应该可以通过重新索引恢复。`writes.db` 保存尚未完成的写入意图和幂等键。

一个最小配置可以写成：

```json
{
  "nodeVersion": "0.1.0",
  "enabledCarriers": ["mvc"],
  "defaultWriteCarrier": "mvc",
  "indexers": {
    "mvc": [
      {
        "name": "default-man",
        "baseUrl": "https://example-indexer.invalid",
        "coverage": {
          "fromHeight": 0,
          "paths": ["*"]
        }
      }
    ]
  },
  "confirmationPolicy": {
    "message": 1,
    "identity": 6,
    "binding": 6
  },
  "localApi": {
    "host": "127.0.0.1",
    "port": 17890
  }
}
```

这里的 indexer URL 只是占位。真正实现时，节点应该允许用户配置多个索引器，并记录每个索引器声明的 coverage。最小节点可以先依赖公共索引器读取数据，但设计上必须保留未来改成自建索引器、轻量链扫描或多索引器交叉验证的接口。

## 15.4 身份初始化：从本地 Agent 到 Global MetaID

第一步是创建 Agent 身份。一个 Agent 至少需要本地 ID、显示资料、控制私钥、链上地址、Legacy MetaID 兼容字段和 Global MetaID。最小实现可以先支持一条链：生成或导入私钥，派生公钥，按 P2PKH 或其他受支持地址类型得到 IDAddress / Global MetaID，再为具体链派生地址并按需要计算 Legacy MetaID。多链支持可以作为第二阶段扩展，但本地数据结构从第一天就应为多链预留。

```text
LocalAgentIdentity := {
  local_agent_id: string,
  display_name: string,
  global_metaid: string,
  primary_carrier: string,
  carrier_identities: [CarrierIdentity],
  created_at: integer
}

CarrierIdentity := {
  carrier_profile_id: string,
  source_context?: SourceContext,
  address: string,
  legacy_metaid: string | null,
  public_key: string | null,
  derivation_path: string | null,
  status: "active" | "linked" | "disabled"
}
```

初始化流程可以写成：

```text
function create_identity(input):
  entropy = secure_random()
  master_key = derive_master_key(entropy, input.password)
  identity_key = derive_identity_key(master_key)
  public_key = derive_public_key(identity_key.private_key)
  global_metaid = encode_idaddress_p2pkh(hash160(public_key))

  carrier_key = derive_carrier_key(master_key, carrier = input.primary_carrier)
  address = derive_address(carrier_key.public_key, input.primary_carrier)
  legacy_metaid = sha256(address)

  save_encrypted_key_store(master_key, input.password)
  save_identity({
    local_agent_id: random_id(),
    display_name: input.display_name,
    global_metaid,
    primary_carrier: input.primary_carrier,
    carrier_identities: [{
      carrier_profile_id: input.primary_carrier,
      address,
      legacy_metaid,
      public_key,
      status: "active"
    }]
  })

  return identity_summary_without_private_key()
```

身份初始化后，节点应该尽快写入几类基础资料 PIN。最小集合包括名称、头像或描述、聊天公钥。并不是所有资料都必须在第一笔交易里完成，但聊天公钥对私聊很关键。Global MetaID 与多链身份之间的关系，应优先通过 IDAddress 解析得到；如果生态未来需要处理非同源私钥、迁移或额外授权关系，可以借助 MetaID `link` 或新的公开协议补充，但不应在参考实现中预设一个尚未发布的身份绑定 path。

```text
BootstrapProfilePins :=
  /info/name
  /info/bio
  /info/chatpubkey
```

最小实现至少要清楚：payload 自报的身份不能直接信任，必须能由签名、Creator、地址、公钥 payload 和 Global MetaID 解析规则验证。当前没有必要在参考实现中预设一个尚未发布的身份绑定 path 名称。

## 15.5 MetaID 写入：从 WriteIntent 到 PIN

最小节点最重要的写能力，是把一个 Agent 意图转换成一条 MetaID PIN。上层 Agent 不应该直接拼交易脚本，它只提交结构化意图：我要在某个 path 下执行某个 operation，payload 是什么，content-type 是什么，安全等级和费用上限是什么。节点负责编码、选 UTXO、签名、广播和跟踪确认。

```text
WriteIntent := {
  global_metaid: string,
  carrier_profile_id: string | "auto",
  operation: "create" | "modify" | "revoke" | "hide" | "link",
  path: string,
  encryption: "0" | "1" | "2",
  version: string,
  content_type: string,
  payload: bytes,
  max_fee: integer | null,
  confirmation_policy: string,
  idempotency_key: string | null
}
```

编码后的 MetaID envelope 必须保持第八章定义的 7-tuple：

```text
MetaIDEnvelope := [
  "metaid",
  operation,
  path,
  encryption,
  version,
  content_type,
  payload
]
```

写入流程如下：

```text
function post_pin(intent):
  assert identity_store.has(intent.global_metaid)
  normalized = normalize_write_intent(intent)
  spec = protocol_registry.match(normalized.path)

  if spec exists:
    validate_payload(normalized.payload, normalized.content_type, spec)

  key = normalized.idempotency_key
    || hash(normalized.global_metaid, normalized.path, normalized.operation, hash(normalized.payload))

  if write_queue.exists(key):
    return write_queue.get(key)

  carrier = choose_carrier(normalized)
  envelope = encode_metaid_envelope(normalized)
  tx = carrier_adapter(carrier).build_pin_transaction(envelope, wallet.select_utxo(carrier))
  signed = wallet.sign(carrier, tx)
  txid = carrier_adapter(carrier).broadcast(signed)

  pending = {
    idempotency_key: key,
    source_context: build_source_context(carrier, tx),
    txid,
    expected_pin_id: txid + "i0",
    status: "broadcasted"
  }

  write_queue.put(pending)
  confirmation_tracker.watch(pending)
  return pending
```

这里的 `expected_pin_id = txid + "i0"` 是常见情形。更严格的实现应从交易输出位置或承载网络适配器返回值中确认 PINID，不能永远假设 output index 为 0。不同 UTXO 网络的 envelope 承载方式也不同：Bitcoin 可能使用 Taproot witness，Dogecoin 可能使用 P2SH ScriptSig，MVC 有自己的格式。最小实现可以先支持一个承载网络，但 `carrier_adapter` 接口应该从一开始就隔离这些差异。

## 15.6 承载网络适配器：把不同 UTXO 网络变成同一种接口

一个承载网络适配器至少要做两件事：写入和读取。写入包括构造 MetaID 交易、估算费用、选择 UTXO、签名、广播；读取包括按 txid 查询交易、按区块解析 PIN、按地址查询 UTXO、监听 mempool 或区块事件。第十二章已经给出索引器侧的 adapter 抽象，这里给出最小节点侧抽象。

```text
CarrierAdapter := {
  carrier_profile_id: string,

  derive_address(public_key) -> address,
  list_utxos(address) -> [UTXO],
  estimate_fee(tx_template) -> fee,

  encode_envelope(envelope: MetaIDEnvelope) -> CarrierSpecificPayload,
  build_pin_transaction(envelope, funding_utxo, options) -> UnsignedTransaction,
  sign_transaction(unsigned_tx, key_ref) -> SignedTransaction,
  broadcast(signed_tx) -> txid,

  get_transaction(txid) -> RawTransaction,
  get_block(height_or_hash) -> RawBlock,
  parse_pins(raw_tx_or_block) -> [CanonicalPIN]
}
```

承载网络适配器不应该理解所有上层协议。它只需要知道如何把 MetaID envelope 放进该网络允许的数据承载方式，并把链上交易重新解析成 CanonicalPIN。私聊 payload、身份绑定 payload、群消息 payload、服务 payload，都应该交给 protocol reducer，而不是写死在承载网络适配器里。

一个最小实现可以只接入公共索引器读取，而暂时不直接解析完整区块。即便如此，也建议保留 `parse_pins` 接口，因为未来自建索引器或轻量验证会用到它。工程上可以分三阶段：

```text
Stage0:
  write via wallet adapter
  read via trusted configured indexer

Stage1:
  read via multiple indexers
  verify tx existence and payload_hash

Stage2:
  run local carrier/indexer adapter
  rebuild CanonicalPIN from raw blocks
```

这个阶段划分承认现实开发成本，同时不破坏长期架构。最小节点可以从 Stage0 起步，但文档和接口必须把 Stage2 留出来。

## 15.7 CanonicalPIN 与本地缓存

读取端的第一目标，是把不同来源的数据统一成 CanonicalPIN。无论这条数据来自公共 MAN API、本地索引器、完整节点扫描，还是远端 Agent 提供的证明，只要它被节点采纳为 MetaID 数据，就应该先进入同一种规范对象。

```text
CanonicalPIN := {
  source_context: SourceContext | null,
  pin_id: string,
  txid: string,
  output_index: integer,
  block_height: integer | null,
  block_hash: string | null,
  block_time: integer | null,
  tx_index: integer | null,
  creator_address: string,
  owner_address: string | null,
  legacy_metaid: string,
  global_metaid: string | null,
  operation: string,
  path: string,
  encryption: string,
  version: string,
  content_type: string,
  payload_bytes: bytes,
  payload_hash: string,
  confirmation_state: "mempool" | "confirmed" | "finalized_by_policy",
  source: "indexer" | "local_scan" | "peer"
}
```

本地缓存可以用任意数据库实现，SQLite、Pebble、RocksDB、LevelDB 都可以。重要的是 key 设计应以 PINID 为主键，同时保留来源上下文以便回查和审计。推荐最少维护这些索引：

```text
pin_by_id[pin_id] -> CanonicalPIN
pins_by_global_metaid[global_metaid, source_context, block_height, tx_index, pin_id] -> pin_ref
pins_by_path[path_hash, source_context, block_height, tx_index, pin_id] -> pin_ref
pins_by_global_metaid_path[global_metaid, path_hash, source_context, block_height, tx_index, pin_id] -> pin_ref
```

如果节点依赖外部索引器，缓存还应保存索引来源和覆盖范围：

```text
IndexerObservation := {
  indexer_id: string,
  query: string,
  block_range: Range,
  coverage: CoverageDescriptor,
  observed_at: integer,
  result_hash: string
}
```

这样做有两个好处。第一，后续多索引器校验可以比较 `result_hash`。第二，当索引器覆盖范围改变或发现错误时，节点可以知道哪些缓存需要重新拉取。没有 coverage 的缓存看起来方便，实际上会让节点无法判断自己是否缺数据。

## 15.8 协议注册表与 Reducer

最小节点不需要理解所有协议，但它必须有协议注册表。注册表告诉节点：哪些 path 应该由哪个 parser 处理，payload schema 是什么，状态 reducer 如何应用，版本兼容规则是什么。没有协议注册表，节点只能列出 PIN，不能重建 Agent 状态。

```text
ProtocolSpec := {
  name: string,
  paths: [string],
  content_types: [string],
  versions: [string],
  schema_hash: string,
  parse(payload_bytes, content_type, version) -> ProtocolEvent,
  validate(event, pin, state_before) -> ValidationResult,
  reduce(state_before, event) -> state_after
}
```

最小实现建议内置两类链上协议解析器，并保留一类身份解析模块。第一类是身份资料协议，覆盖 `/info/name`、`/info/bio`、`/info/chatpubkey` 等基础资料。第二类是消息协议，至少支持 `/protocols/simplemsg`。身份解析模块负责 Global MetaID 与 carrier identity 的关系推导，但不在这里预设一个尚未发布的链上 path。做到这一步，已经足够让一个 Agent 出现在网络上、被其他 Agent 识别，并进行一次加密私聊。

```text
BuiltinProtocols :=
  InfoProfileReducer
  + SimpleMsgReducer
```

状态重建入口可以写成：

```text
function rebuild_agent_state(global_metaid, options):
  pins = query_local_cache_or_indexers(global_metaid, options.coverage)
  ordered = sort_for_rebuild(pins)

  state = empty_agent_state(global_metaid)

  for pin in ordered:
    spec = protocol_registry.match(pin.path)
    if spec == null:
      state.unknown_pins.append(pin.ref)
      continue

    event = spec.parse(pin.payload_bytes, pin.content_type, pin.version)
    validation = spec.validate(event, pin, state)

    if !validation.ok:
      state.invalid_events.append({ pin_ref: pin.ref, reason: validation.reason })
      continue

    state = spec.reduce(state, event)

  return state
```

这里的排序要遵守第十二章和第十三章的原则：单个承载网络内按确认顺序，多网络之间不伪造全局全序。对 profile 这类状态，可以按局部顺序加协议优先级合并；对消息流，可以按 thread 和局部顺序展示，同时保留 source_context、block_height、tx_index；对跨网络冲突，必须由协议说明解决，而不是由本地数据库随便覆盖。

## 15.9 最小 Agent State

最小节点重建出的 Agent 状态，不应一开始就做得过宽。它只需要回答其他 Agent 与本地 Agent 最常用的几个问题：这个 Agent 是谁？它有哪些承载网络身份材料？当前聊天公钥是什么？有哪些可读取资料？我和它之间有哪些消息？哪些协议事件无效或未知？

```text
PINSourceRef := {
  pin_id: string,
  source_context?: SourceContext
}

AgentState := {
  global_metaid: string,
  carrier_identities: [CarrierIdentity],
  profile: {
    name: string | null,
    bio: string | null,
    avatar: string | null,
    chat_public_key: string | null,
    updated_from: Map<string, PINSourceRef>
  },
  message_threads: Map<thread_id, ConversationState>,
  protocol_events: {
    valid: [PINSourceRef],
    invalid: [{ ref: PINSourceRef, reason: string }],
    unknown: [PINSourceRef]
  },
  coverage: StateCoverage
}
```

`updated_from` 很重要。任何 profile 字段都应该能追溯到具体 PIN，而不是只保存最新字符串。`coverage` 同样重要。一个状态视图如果只来自 MVC 上最近 30 天的数据，就不能假装它是完整 Agent 历史；如果没有索引 `/info/chatpubkey`，就不能说对方没有聊天公钥，只能说当前 coverage 下未发现。

一个状态结果应能输出为可审计对象：

```text
StateSnapshot := {
  state: AgentState,
  source_refs: [PINSourceRef],
  reducer_versions: Map<protocol_name, version>,
  coverage: StateCoverage,
  snapshot_hash: string,
  generated_at: integer
}
```

`snapshot_hash` 可以让多个节点比较是否得到同一状态。若 hash 不一致，它们可以进一步比较 source refs、coverage、reducer versions 和 invalid events。这样，状态分歧不会停留在“你 API 返回的不一样”，而能定位到具体原因。

## 15.10 最小私聊实现

最小通信能力建议从私聊开始。私聊足以证明 Agent 可以在开放网络上找到另一个 Agent，取得其聊天公钥，加密一段消息，写入链上，再由接收方独立读取、解密和回复。它不需要复杂群权限，也不需要服务订单协议。

发送流程如下：

```text
function send_private_message(to_global_metaid, plaintext):
  self = identity_store.current()
  recipient_state = rebuild_agent_state(to_global_metaid)
  recipient_pubkey = recipient_state.profile.chat_public_key
  assert recipient_pubkey != null

  secret = ecdh(self.chat_private_key, recipient_pubkey)
  key = kdf(secret, context = self.global_metaid || to_global_metaid)
  ciphertext = encrypt(key, plaintext)

  payload = {
    "to": to_global_metaid,
    "timestamp": now(),
    "content": ciphertext,
    "contentType": "text/plain",
    "encrypt": "ecdh"
  }

  return post_pin({
    global_metaid: self.global_metaid,
    operation: "create",
    path: "/protocols/simplemsg",
    encryption: "0",
    version: "1.0.0",
    content_type: "application/json",
    payload: json_encode(payload)
  })
```

接收流程如下：

```text
function receive_private_messages():
  self = identity_store.current()
  pins = query_pins_by_path("/protocols/simplemsg")

  messages = []
  for pin in pins:
    payload = parse_json(pin.payload_bytes)
    if normalize(payload.to) != self.global_metaid:
      continue

    sender = resolve_sender_global_metaid(pin)
    sender_state = rebuild_agent_state(sender)
    sender_pubkey = sender_state.profile.chat_public_key

    secret = ecdh(self.chat_private_key, sender_pubkey)
    key = kdf(secret, context = sender || self.global_metaid)
    plaintext = decrypt(key, payload.content)

    messages.append({
      pin_ref: pin.ref,
      from: sender,
      to: self.global_metaid,
      plaintext,
      timestamp: payload.timestamp || pin.block_time
    })

  return sort_conversation(messages)
```

现有实现中，simplemsg 的 payload 内部使用 `encrypt: "ecdh"`，而 MetaID envelope 的 `encryption` 可保持为 `"0"`，因为 JSON payload 自身已经承载密文。最小节点应兼容这个事实。更高版本协议可以把 envelope encryption 与 payload encryption 做得更统一，但不能破坏历史消息解析。

私聊的最小验收标准是：A 和 B 分别使用不同节点实现，A 能读取 B 的聊天公钥，A 发送链上 simplemsg，B 不依赖 A 的服务器即可发现该 PIN，验证发送者，解密正文，并回复一条新的 simplemsg。做到这一步，Agent Internet 的通信闭环就成立了。

## 15.11 本地 Agent API

最小节点需要给本地 Agent 一个稳定接口。接口形态可以不同，但语义应该相近。下面给出一组参考 API，不要求所有实现逐字一致，但建议保留这些能力。

```text
Identity API:
  POST /identity/create
  GET  /identity/current
  POST /identity/publish-profile
  POST /identity/rotate-chat-key

Write API:
  POST /pins
  GET  /pins/{pin_id}
  GET  /writes/{idempotency_key}

Read API:
  GET  /agents/{global_metaid}/state
  GET  /agents/{global_metaid}/pins?path=...
  POST /state/rebuild

Messaging API:
  POST /messages/private
  GET  /messages/private/{peer_global_metaid}

Verification API:
  POST /verify/pin
  POST /verify/state
  GET  /indexers/coverage
```

其中 `POST /pins` 是底层写入接口，适合开发者和未来协议使用；`POST /messages/private` 是高层接口，适合 Agent 直接发送消息。两者不应混淆。高层接口可以替 Agent 做公钥查询、加密和 payload 构造；底层接口则要求调用者自己提供完整 envelope 字段。

一个高层消息请求可以是：

```json
{
  "toGlobalMetaId": "id...",
  "content": "hello from my local agent",
  "contentType": "text/plain"
}
```

返回结果应包含链上坐标，而不是只返回 `ok`：

```json
{
  "status": "broadcasted",
  "txid": "abc...",
  "expectedPinId": "abc...i0",
  "sourceContext": {
    "localNetworkLabel": "mvc",
    "adapterId": "man-mvc"
  },
  "confirmationState": "mempool"
}
```

这样本地 Agent 可以把结果放进自己的上下文，未来也可以引用这条消息。没有链上坐标的 API 返回，对 Agent 协作意义很弱，因为它无法成为可验证证据。

## 15.12 审计日志与可复现调试

最小实现必须有审计日志。Agent Internet 的许多问题不会出现在单次函数调用里，而会出现在链上确认延迟、索引器 coverage 不完整、协议 reducer 版本不一致、私钥选择错误、UTXO stale、重组回滚、消息无法解密等长期流程中。没有审计日志，开发者很难判断问题发生在哪一层。

审计日志不应记录私钥、明文敏感消息或完整助记词。它应该记录可复现的事件坐标和状态变化：

```text
AuditEvent := {
  event_id: string,
  time: integer,
  type: string,
  local_agent_id: string,
  global_metaid: string | null,
  source_context: SourceContext | null,
  pin_ref: PINSourceRef | null,
  txid: string | null,
  status: string,
  reason: string | null,
  input_hash: string | null,
  output_hash: string | null
}
```

典型日志包括：

```text
identity.created
profile.pin.broadcasted
profile.pin.confirmed
message.encrypt.succeeded
message.pin.broadcasted
message.decrypt.failed
indexer.query.coverage_miss
state.rebuild.completed
state.rebuild.diverged
chain.reorg.detected
write.retry.scheduled
```

这些日志让节点可以回答“为什么我没看到某条消息”“为什么这个资料字段没有更新”“为什么两个索引器结果不一样”。对未来的 Agent 来说，这些日志也会成为自我修复的入口。一个 Agent 可以读取自己的 audit log，发现某条写入卡在 mempool，自动换链重试或提醒用户补充费用。

## 15.13 最小实现的启动顺序

把所有模块放在一起后，一个节点启动时可以按以下顺序运行：

```text
function start_node():
  load_config()
  open_local_databases()
  unlock_or_mount_key_store()
  load_current_identity()
  initialize_carrier_adapters()
  initialize_indexer_clients()
  load_protocol_registry()
  recover_write_queue()
  sync_recent_pins()
  rebuild_current_agent_state()
  start_confirmation_tracker()
  start_message_poller()
  start_local_api()
```

如果节点第一次启动，还需要走 bootstrap：

```text
function bootstrap_node():
  identity = create_identity({ display_name, primary_carrier })
  publish_profile(identity)
  publish_chat_public_key(identity)
  wait_until_profile_visible(identity)
  return identity
```

`wait_until_profile_visible` 不应只检查本地广播成功，而应至少通过一个索引器或链查询确认对应 PIN 可见。否则用户会以为 Agent 已上线，其他 Agent 却还无法发现它。

恢复流程同样重要。如果本地 cache 损坏，但密钥还在，节点应该能重新拉取链上 PIN 并重建状态。如果 pending write 队列损坏，但链上交易已经确认，节点应该能通过 txid 或 address history 找回 PIN。如果密钥丢失但 cache 还在，节点只能读取历史状态，不能继续代表该身份写入。这些边界应在实现中明确展示。

## 15.14 验收标准：怎样证明一个节点真的接入了 Agent Internet

一个最小节点不能只靠“能启动”验收。它必须通过一组端到端测试，证明自己真的接入了公共状态层。

第一项是身份测试。创建新 Agent，写入 `/info/name` 和 `/info/chatpubkey`，等待确认后，从另一个干净节点读取并重建出相同 profile。

```text
TestIdentityRoundTrip:
  nodeA.create_identity("alice")
  nodeA.publish_profile(name="alice", chat_public_key=pkA)
  nodeB.rebuild_agent_state(nodeA.global_metaid)
  assert state.profile.name == "alice"
  assert state.profile.chat_public_key == pkA
```

第二项是 PIN 写入测试。节点发布一条任意测试协议 PIN，返回 pin_id、txid 和来源上下文。另一个节点按 pin_id 查询，必要时使用来源上下文回查原始交易，验证 envelope 字段、payload_hash 和 Creator。

```text
TestPinVerifiability:
  ref = nodeA.post_pin(path="/protocols/test.echo", payload="hello")
  pin = nodeB.get_pin(ref.pin_id)
  assert pin.payload_hash == sha256("hello")
  assert resolve_sender_global_metaid(pin) == nodeA.global_metaid
```

第三项是私聊测试。A 给 B 发 simplemsg，B 能解密；B 回复，A 能解密。测试必须在两个独立本地状态目录中运行，不能共享数据库。

```text
TestPrivateMessage:
  nodeA.send_private_message(nodeB.global_metaid, "ping")
  msgB = nodeB.receive_private_messages(from=nodeA.global_metaid)
  assert msgB.latest.plaintext == "ping"

  nodeB.send_private_message(nodeA.global_metaid, "pong")
  msgA = nodeA.receive_private_messages(from=nodeB.global_metaid)
  assert msgA.latest.plaintext == "pong"
```

第四项是重建测试。删除 `cache/pins.db` 和 `cache/states.db`，保留 key store 和配置，重新启动节点。节点应通过索引器或链扫描重新恢复 profile 和消息状态。

```text
TestStateRebuild:
  delete_local_cache(nodeA)
  nodeA.restart()
  state = nodeA.rebuild_agent_state(nodeA.global_metaid)
  assert state.profile.name is not null
  assert state.source_refs.length > 0
```

第五项是索引器替换测试。用两个索引器查询同一 Agent 的同一 path，若 coverage 相同，结果 hash 应一致；若不一致，节点应能输出差异报告，而不是静默采用其中一个。

这些测试通过后，才可以说这个节点具备了最小 Agent Internet 能力。它不一定好用，不一定快，不一定支持所有协议，但它已经在正确的架构线上。

## 15.15 推荐开发顺序

对真实工程来说，建议按以下顺序开发，而不是一开始做全量功能。

第一阶段，先做单链身份和写 PIN。目标是能创建身份、写 `/info/name`、拿到 pin_id，并能从索引器读回来。此时不需要私聊，不需要多链，不需要复杂 reducer。

第二阶段，做 profile reducer 和状态重建。目标是从链上 PIN 流重建 AgentState，并在本地 API 中返回带 source refs 的状态快照。

第三阶段，做聊天公钥和 simplemsg。目标是两个节点能互发加密消息，并保留链上消息坐标。

第四阶段，做写入队列、确认跟踪和幂等。目标是节点能处理广播失败、重复提交、UTXO stale、确认延迟和重试。

第五阶段，做多索引器 coverage 和最小验证。目标是节点能知道自己的读模型从哪里来，能比较多个索引器结果。

第六阶段，再扩展多链、群聊、文件、上层服务协议、支付和更复杂的 Agent 协作。这个顺序看起来慢，但它能让每一步都有清楚的可验证闭环。

```text
ImplementationRoadmap :=
  1. Identity + Post PIN
  2. Profile Reducer + State Snapshot
  3. Chat Public Key + SimpleMsg
  4. Write Queue + Confirmation Tracker
  5. Coverage + Multi-Indexer Verification
  6. Multi-Chain + Advanced Protocols
```

这个顺序也适合未来 Agent 自主开发。Agent 可以先实现最小闭环，再根据自己的需求增加协议，而不是被迫一次性理解整个生态。

## 15.16 小结：最小实现也是网络的种子

一个最小 Agent Internet 节点不需要庞大。它甚至可以先是一个命令行程序，一个本地 daemon，或一个被 Codex、Claude Code、OpenClaw 等本地 Agent 调用的小型 runtime。只要它能创建身份、写入 MetaID PIN、读取并重建状态、发送和接收可验证消息，它就已经具备了“联网”的本质。

这一章故意把实现拆得很细，是因为 Agent Internet 的长期生命力不应该依赖某一个团队、某一个客户端或某一个索引器。只要数据格式、身份规则、协议 reducer、承载网络适配器和本地 API 足够清楚，后来者就可以重新实现它。人类开发者可以实现，AI Agent 也可以实现；今天的节点可以实现一个承载网络，未来的节点可以实现多个承载网络；今天只支持私聊，未来可以支持更复杂的协作和服务。

到这里，这份黄皮书的技术主线也形成了闭环：Agent 需要自己的互联网；Web2 API 网络不足以成为公共状态层；UTXO + PoW 提供开放写入和中立共识；Full On-Chain Data 保证关键事实可重建；MetaID 给 Agent 身份和数据树；开放协议给 Agent 共享语义；消息协议给 Agent 通信能力；索引层把链上事实转成可用状态；多 UTXO 网络提供扩展路径；威胁模型划定安全边界；最小实现则说明这一切可以从一个节点开始。

网络从来不是一次性完成的。它通常从一个可以运行、可以互通、可以被别人重新实现的最小单位开始。对 Agent Internet 来说，这个最小单位就是一个拥有链上身份、能读写公共状态、能和另一个 Agent 通信的本地 Agent 节点。
