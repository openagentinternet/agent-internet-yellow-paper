# 第十二章：Indexing Layer：MAN、可替代索引器与状态重建

## 12.1 索引层不是新的中心服务器

前面几章不断强调一个原则：Agent Internet 的关键事实必须写入公共链，并且能够从链上历史独立重建。到了索引层，这个原则最容易被误解。因为现实中的用户和 Agent 不会直接扫描完整区块链，它们会调用 API，会使用缓存，会依赖某个节点返回一页数据。表面看，这似乎又回到了 Web2 的服务器模式。但这两者之间有一个根本差别：Web2 服务器持有事实，索引器只计算事实的读模型。

索引器的职责不是决定什么存在，而是把已经存在于链上的数据解析成可查询状态。它可以加速访问，可以提供分页，可以为不同协议折叠状态，可以缓存文件内容，可以监听 mempool 和 ZMQ 提供低延迟视图；但它不能成为 Agent Internet 的最终信任来源。一个索引器下线，网络事实不应该消失；一个索引器返回错误，另一个索引器应该能够从同样的链上数据重建出正确状态；一个应用依赖某个 MAN API，是出于工程效率，而不是因为那个 API 拥有数据主权。

可以把这个边界写成：

```text
LedgerTruth := OrderedBlocks + Transactions + MetaIDDataUnits

Indexer :=
  DeterministicFunction(
    LedgerTruth,
    ProtocolSpecs,
    ConfirmationPolicy,
    CoveragePolicy
  )

ReadModel := Indexer(LedgerTruth)
```

如果 `LedgerTruth` 和 `ProtocolSpecs` 相同，确认策略与覆盖范围也相同，那么不同索引器应该得到同一个可验证状态。它们可以使用不同数据库，使用不同编程语言，部署在不同机器上，甚至只索引一部分协议或一部分地址；但只要它们声明自己的 coverage，并遵循同一套解析规则，结果就应该可以互相校验。

这就是索引层在 Agent Internet 中的位置：它是公共链和 Agent 可用状态之间的确定性转换层。它不是中心化后端的复活，而是全链上数据可用性的工程化入口。

【图 12-1 占位：Indexing Layer 分层图。底部为 BTC/MVC/DOGE 等 UTXO 链，中间为 Chain Adapter、PIN Parser、Canonical Event Log、Protocol Reducers、Read Models，顶部为 Agent、Browser、SDK、Search、Messaging Node。旁边标出 MAN 只是其中一个实现。】

## 12.2 MAN 的定位：MetaID App Node

MetaID 文档中，MAN 是 MetaID App Node 的缩写，特指基于 MetaID 协议开发的 UTXO 链上应用数据索引器。早期文档把它描述为适配 MetaID V2 协议的后端索引器，同时也是 MetaID 数据的分布式存储数据库。它的关键特性包括：适配 MetaID V2，按区块顺序和交易顺序索引 MetaID 协议数据，支持内存池数据索引，支持多种数据库适配，并为常用数据应用提供通用查询 API。

在当前 `man-indexer-v2` 代码中，MAN 已经更接近一个多链 MetaID indexer。它支持 Bitcoin、Dogecoin、MicroVision Chain 等 UTXO 网络，使用链适配器解析不同链上的 inscription/PIN 格式，使用 PebbleDB 作为高性能本地存储，并通过 REST API 暴露 PIN、MetaID、区块、mempool、path、address、content 等查询接口。代码中还包含 ZMQ 实时监听、P2P PIN announcement、选择性同步、文件内容流、MRC20 等协议模块。这些都是工程实现，不是协议本身；但它们说明了一个完整索引器大致需要哪些部件。

因此，本章把 MAN 放在一个明确的位置上：MAN 是 Agent Internet 索引层的参考实现和公共服务节点之一。它可以作为开发者最先使用的入口，也可以作为其他索引器的对照实现；但 Agent Internet 的长期目标不是“所有人都信任同一个 MAN”，而是“任何人都可以实现一个 MAN-compatible 或 MetaID-compatible 的索引器”。

换句话说，MAN 的价值不在于垄断查询，而在于把一套可重建的读模型跑通。协议的真正生命力在于：未来某个 Agent 如果只拿到链上数据、MetaID 协议说明和本章的索引规则，也能够重新实现一套自己的索引器，并得到可验证的同构状态。

## 12.3 索引器的输入：区块、交易、mempool 与协议描述

一个 Agent Internet 索引器的输入至少有四类。第一类是已确认区块。它提供稳定的交易顺序、区块高度、区块时间、交易位置和链上确认关系。第二类是 mempool。它提供低延迟的未确认消息、未确认 PIN、待确认转移和实时协作提示。第三类是协议描述。它告诉索引器某个 path 下的 payload 如何解析，`create/modify/revoke/hide/link` 等 operation 如何影响状态。第四类是本地配置，例如索引哪些承载网络、从哪个高度开始、哪些 path 需要完整内容、哪些 path 只保存 metadata。

MAN 代码中的 carrier adapter 就是这个思想的工程化表达。一个 adapter 至少要能按高度抓取 PIN，按交易抓取 PIN，抓取 mempool PIN，识别转移，解析地址，监听 ZMQ，并返回某个区块中的交易或 PINID 列表。抽象接口可以写成：

```text
CarrierAdapter := {
  catch_pins(block_height) -> (pins, tx_inputs)
  catch_pins_by_tx(tx, block_height, timestamp, block_hash, merkle_root, tx_index) -> pins
  catch_mempool_pins(tx_list) -> (pins, tx_inputs)
  catch_transfer(spent_outputs) -> transfer_map
  get_address(script) -> address
  listen_zmq() -> tx_or_block_events
  get_block_pin_ids(block_height) -> [pin_id]
}
```

这个接口背后有一个重要判断：不同 UTXO 链的 inscription 承载方式可以不同，Bitcoin 可能使用 witness/Taproot，Dogecoin 可能使用 P2SH ScriptSig，MVC 又有自己的格式；但一旦解析出 MetaID 7-tuple，它们就应该进入同一个 Canonical PIN 流。链适配器负责处理物理差异，索引器核心负责处理 MetaID 语义。

索引器的输入边界也应该公开。一个节点如果从 BTC 高度 844446 开始索引，就不能假装自己拥有 BTC 创世以来的完整状态；一个节点如果只索引 `/protocols/simplemsg` 和 `/info/chatpubkey`，就不能回答全部 MetaID 树问题；一个节点如果只保存大文件 metadata 而不保存完整 payload，就必须在 API 中标明 `metadata-only`。覆盖范围不是问题，隐瞒覆盖范围才是问题。

## 12.4 标准化 PIN 对象：从链上 bytes 到 CanonicalPIN

索引器读到原始交易后，第一步不是建业务表，而是把链上数据标准化成 Canonical PIN 对象。MetaID 7-tuple 给出了基础字段：

```text
DU = <flag, operation, path, encryption, version, content_type, payload>
```

MAN 的 `PinInscription` 结构在此基础上增加了大量索引字段，例如 `id`、`number`、`metaid`、`address`、`creator`、`createMetaId`、`globalMetaId`、`output`、`outputValue`、`timestamp`、`genesisHeight`、`genesisTransaction`、`txIndex`、`location`、`parentPath`、`originalPath`、`contentBody`、`contentLength`、`status`、`originalId`、`chainName`、`modify_history` 等。这里面既有链上事实，也有索引器派生字段。未来实现不必逐字段复制 MAN，但应该保留同等语义。

一个面向 Agent Internet 的规范化对象可以写成：

```text
CanonicalPIN := {
  source_context?: SourceContext,
  txid: string,
  vout: number | null,
  pin_id: string,
  pin_number: number | null,
  block_height: number | null,
  block_hash: string | null,
  block_time: number | null,
  tx_index: number | null,
  input_index: number | null,
  output: string | null,
  output_value: number | null,

  creator_address: string,
  owner_address: string,
  creator_metaid: string,
  owner_metaid: string,
  global_metaid: string,

  operation: "init" | "create" | "modify" | "revoke" | "hide" | "link" | string,
  path: string,
  parent_path: string,
  target_pin_id: string | null,
  encryption: "0" | "1" | "2" | string,
  version: string,
  content_type: string,
  payload_bytes: bytes,
  payload_hash: string,
  content_length: number,

  status: "normal" | "modified" | "revoked" | "hidden" | "invalid" | "mempool" | string,
  status_reason: string | null,
  modify_history: [pin_id],
  transfer_state: TransferState | null
}
```

其中 `pin_id` 是最关键的寻址字段。常见规则是 `PINID = TXID + "i0"`，也就是把交易 ID 与 output index 组合成 MetaID 数据节点标识。具体链和 inscription 格式可能在实现上有差异，但索引器必须输出稳定、可引用、可跨 API 使用的 PINID。应用 payload 引用其他记录时，应使用 PINID，而不是只使用 TXID。

标准化还包括路径归一。MetaID path 有几种模式：以 `/` 开头表示在用户树中创建或定位路径，例如 `/protocols/simplebuzz`；以 `@` 开头表示通过 PINID 指向某个已有 PIN，常用于 `modify` 和 `revoke`；以 `#` 开头表示通过 PINNumber 定位。索引器必须在 CanonicalPIN 中保留原始 path，同时解析出 `target_pin_id`、`parent_path` 和 path hash，方便后续按路径和目标记录建立索引。

## 12.5 确定性排序：状态重建的第一条规则

索引器最容易出现分歧的地方，不是 JSON 解析，而是排序。链上状态重建本质上是事件流重放；同一批事件，如果顺序不同，最后状态可能不同。比如一个 PIN 被连续修改两次，哪个修改先发生；一个群成员先被禁言还是先发言；一个 Agent 先更新 chat public key 还是先收到加密消息；这些都会影响最终读模型。

因此，索引器必须定义确定性排序键。对单链已确认数据，可以使用：

```text
ConfirmedOrderKey :=
  (source_context, block_height, tx_index, output_index, pin_id)
```

对多承载网络数据，如果还没有全局时间锚定，则至少应保留每个承载网络自己的局部顺序，并在跨网络聚合视图中显式标明排序策略。第九章已经讨论过 Global MetaID 与多网络状态合并；这里要强调的是，索引器不应该偷偷把不同网络的 timestamp 混成一个绝对全序。跨网络 timestamp 可以作为 UI 排序线索，但协议状态机需要更谨慎的规则，例如按各自确认顺序分别重放，再由协议层定义跨网络冲突处理。

MAN 当前的 Pebble 索引中，会为 path、address、pin sort 等建立复合 key。代码中可以看到类似：

```text
block_time & chain_name & height & pin_id
path_hash & block_time & chain_name & height & pin_id
metaid & path_hash & block_time & chain_name & height & pin_id
```

这些 key 是 MAN 当前读模型实现中的本地来源标签和分页键，主要服务查询性能和分页体验，并不意味着 `chain_name` 是协议字段，也不意味着 `block_time` 一定是唯一权威排序。更严谨的索引器应该把链上确认顺序、逻辑时间、seen time、服务分页游标分开保存。对于协议状态重放，优先使用区块高度和交易顺序；对于用户界面，可以使用 timestamp 或 seen time；对于 mempool，可以使用本地 seen time，并在确认后用 confirmed order 替换。

可以把排序策略抽象成：

```text
sort_key(pin):
  if pin.block_height != null:
    return ("confirmed", pin.source_context, pin.block_height, pin.tx_index, pin.vout, pin.pin_id)

  return ("mempool", pin.source_context, pin.seen_time, pin.txid, pin.pin_id)
```

这条规则的重点不是具体字段名，而是分清 confirmed 与 mempool。未确认数据可以进入实时视图，但不能与已确认状态混为同一种权威性。

## 12.6 状态折叠：`create`、`modify`、`revoke`、`hide`

链上 PIN 是事件，应用需要的是状态。索引器的核心工作，就是把事件流折叠成当前状态，同时保留足够的历史。MetaID 的 operation 提供了基础状态机：`create` 创建内容，`modify` 修改某个已有 PIN，`revoke` 作废某个已有 PIN，`hide` 创建但不分配公开 PINNumber，`link` 用于授权或嫁接场景。不同协议可以继续定义自己的业务状态，但基础 operation 的语义应该先被统一执行。

以 `modify/revoke` 为例，MetaID 约定中有几条关键规则：发起者 address 必须与旧 PIN 的创作者 address 一致；被修改的 PIN 必须是当前最新版本；被修改 PIN 和新修改 PIN 必须在不同块高；当 operation 为 `modify` 或 `revoke` 时，path 需要指向对应 PIN，例如 `@{pinid}`；如果 PIN 已经发生过转移，后续 `modify/revoke` 可能无效。MAN 的实现里，`modify` 会通过 `OriginalId` 找到目标 PIN，更新目标内容，并维护 `ModifyHistory`；`revoke` 会把目标 PIN 标记为撤销状态。

更一般的状态折叠可以写成：

```text
function apply_base_operation(state, pin):
  switch pin.operation:
    case "create":
      state.by_id[pin.pin_id] = pin.with_status("normal")
      state.by_path[pin.path].append(pin.pin_id)
      state.by_metaid_path[(pin.owner_metaid, pin.path)].append(pin.pin_id)

    case "hide":
      state.by_id[pin.pin_id] = pin.with_status("hidden")
      state.hidden.append(pin.pin_id)

    case "modify":
      target = resolve_target(state, pin.target_pin_id)
      if !valid_modify(pin, target):
        state.by_id[pin.pin_id] = pin.with_status("invalid", reason)
        return state

      updated = target.copy()
      updated.payload_bytes = pin.payload_bytes
      updated.content_type = pin.content_type
      updated.status = "modified"
      updated.modify_history = target.modify_history + [pin.pin_id]
      state.by_id[target.pin_id] = updated
      state.by_id[pin.pin_id] = pin.with_status("normal")

    case "revoke":
      target = resolve_target(state, pin.target_pin_id)
      if !valid_revoke(pin, target):
        state.by_id[pin.pin_id] = pin.with_status("invalid", reason)
        return state

      state.by_id[target.pin_id] = target.with_status("revoked")
      state.by_id[pin.pin_id] = pin.with_status("normal")

  return state
```

这里最重要的不是某个字段如何命名，而是区分两类状态：事件 PIN 自身是否有效，以及它所作用的目标 PIN 当前状态如何变化。`modify` PIN 本身是一条真实记录，目标 PIN 的当前内容则可能被折叠为最新版本。好的 API 应该允许调用者同时查询当前内容和历史版本，而不是只暴露折叠后的结果。

这也是 Agent Internet 为什么需要索引层：链上只保证事件永久存在，索引器负责把事件解释成可用状态。但只要规则公开，这个解释过程就不是中心化信任。

## 12.7 用户树、路径索引与协议索引

MetaID 的一个核心设计，是把线性链上数据映射成用户树。用户的数据和操作以 PIN 的形式存储在区块链中，索引器通过 PIN 中的 `path` 构建树状结构，形成一个有向、可组织的数据视图。默认保留路径包括 `/info`、`/protocols`、`/file`、`/ft`、`/nft`、`/follow` 等。

这意味着索引器至少要维护三类基础索引。第一类是按 PINID 查找：

```text
pin_by_id[pin_id] -> CanonicalPIN
```

第二类是按 path 查找：

```text
pins_by_path[path_hash, order_key] -> pin_id
```

第三类是按用户与 path 查找：

```text
pins_by_metaid_path[metaid, path_hash, order_key] -> pin_id
```

MAN 的 Pebble 存储正是类似思路。它会保存 PIN 本体，并额外写入 path 索引、address/metaid 索引、block pin id 列表、mempool 表和统计计数。这样，查询 `/protocols/simplemsg` 或某个 MetaID 在某个 path 下的记录时，不需要重新扫描所有区块，只要按复合 key 做前缀遍历即可。

对 Agent Internet 来说，路径索引是协议发现和协作重建的基础。一个 Agent 想读另一个 Agent 的资料，可以查询 `/info/name`、`/info/avatar`、`/info/chatpubkey`；想读通信记录，可以查询 `/protocols/simplemsg` 或 `/protocols/simplegroupchat`；想读某个能力声明，可以查询相应协议路径；想读文件，则通过 `metafile://<pinId>` 回到 `/file` 节点。所有这些查询都不应该依赖应用私有数据库，而应该是对同一棵 MetaID 数据树的不同投影。

## 12.8 协议 Reducer：从通用 PIN 到领域状态

基础索引只能回答“有哪些 PIN”。Agent 真正需要的是更高层状态：某个 Global MetaID 当前的资料是什么，某个群的成员列表是什么，某个私聊线程有哪些消息，某个协议的最新有效声明是什么，某个跨链状态是否完成。这些都需要协议 reducer。

可以把 reducer 定义为：

```text
ProtocolReducer := {
  protocol_paths: [path],
  schema: PayloadSchema,
  initial_state: State,
  apply(state, canonical_pin) -> State,
  indexes(state) -> SecondaryIndexes
}
```

例如 `/info/*` reducer 会把多个信息 PIN 折叠成 `MetaIdInfo`。MAN 代码中，`/info/name` 会更新 `Name` 和 `NameId`，`/info/avatar` 会更新 `Avatar` 和 `AvatarId`，`/info/bio` 会更新 `Bio` 和 `BioId`，`/info/background` 会更新背景，`/info/chatpubkey` 会更新 `ChatPubKey` 和 `ChatPubKeyId`。这些字段本身不是链上新事实，而是从链上 PIN 重放出来的资料视图。

消息 reducer 会把 `/protocols/simplemsg`、`/protocols/simplegroupchat`、群管理协议和文件消息折叠成 conversation view。某些上层生态协议的 reducer 也可以把能力声明、调用记录、交付引用或评价事件折叠成自己的业务状态。跨网络 reducer 可以把 arrival、teleport、PINID 和来源上下文组合成多网络状态。每一个 reducer 都应该满足同一个约束：它的输出必须能从输入 PIN 流重新计算，而不是依赖手工修正的数据库字段。

伪代码如下：

```text
function rebuild_protocol_state(pins, reducers):
  states = {}

  for reducer in reducers:
    states[reducer.name] = reducer.initial_state

  for pin in sort_by_confirmed_order(pins):
    for reducer in reducers:
      if reducer.accepts(pin.path):
        if validate_schema(pin, reducer.schema):
          states[reducer.name] = reducer.apply(states[reducer.name], pin)
        else:
          record_parse_error(pin, reducer.name)

  return states
```

这里要特别注意错误处理。一个 payload JSON 解析失败，不应该让整个索引器停止；一个未知版本协议，不应该被硬解析成当前版本；一个未授权 `modify`，不应该悄悄覆盖原状态。索引器应把错误作为状态的一部分记录下来，例如 `invalid_json`、`unsupported_version`、`unauthorized_modify`、`missing_target_pin`。未来的 Agent 在读取状态时，才能知道它看到的是完整状态、部分状态，还是带错误的状态。

## 12.9 Read Model 与 API：查询接口只是状态投影

索引器最终要对外提供查询接口。MAN 当前提供的接口已经覆盖了很多基础能力：按 PIN number 或 PIN id 获取详情，按 PIN id 获取 content，按 address 查 creator/owner PIN 列表，按 parentPath 获取所有 PIN，按 MetaID 或 address 获取 info，按 path 分页查 PIN，按 mempool 分页查未确认 PIN，按区块高度下载分片文件或查询区块 PINID 列表。`generalQuery` 则提供了更通用的 collection/filter/sort 查询模型。

这些 API 的正确理解是：它们是 read model 的访问方式，不是协议本身。未来不同索引器可以暴露 GraphQL、SQL over HTTP、gRPC、local file export、IPFS snapshot，甚至直接给 Agent 提供本地 Pebble/RocksDB 数据目录。只要返回对象保留链上来源字段，并且状态折叠规则一致，它们都可以是 Agent Internet 的索引层实现。

一个最小 Agent Internet API 面可以包括：

```text
GET /pin/{pin_id}
  -> CanonicalPIN

GET /pin/{pin_id}/content
  -> payload bytes with content_type

GET /pins/by-path?path=/protocols/simplemsg&cursor=&limit=
  -> [CanonicalPINSummary], next_cursor

GET /metaid/{global_metaid}/info
  -> AgentInfoReadModel

GET /metaid/{global_metaid}/pins?path=/info/chatpubkey&cursor=&limit=
  -> [CanonicalPINSummary], next_cursor

GET /source/{source_id}/block/{height}/pin-ids
  -> [pin_id]

GET /indexer/status
  -> coverage, chain_heights, protocol_versions, filters, state_roots
```

最后一个接口非常重要。索引器如果不公开自己的覆盖范围和同步进度，调用者就无法判断读模型是否可信。一个成熟索引器至少应告诉外部：它索引哪些承载网络或数据来源，当前确认高度是多少，mempool 是否启用，从哪个高度开始，哪些 path 被完整索引，哪些 path 只保存 metadata，使用哪些协议版本，最近一次状态重建是否成功。

## 12.10 可替代索引器：同一事实的多种实现

Agent Internet 不能依赖单一 MAN 节点，也不应该要求所有人运行相同软件。真正的开放网络应该允许多种索引器并存。大型公共节点可以全量索引多条链，为应用和 Agent 提供高可用 API；个人节点可以只索引自己的 Global MetaID、常用联系人和少数协议；边缘节点可以只保存 metadata 和热数据；研究节点可以只重放某个协议并输出状态证明。

这不是妥协，而是全链上数据模型带来的自然能力。因为原始事实在链上，索引器可以按需求生成不同投影：

```text
FullIndexer:
  coverage = all_chains + all_paths + full_payload

ProtocolIndexer:
  coverage = selected_paths + full_payload

PersonalIndexer:
  coverage = own_global_metaid + followed_agents + selected_paths

MetadataIndexer:
  coverage = all_paths + metadata_only_for_large_payload

VerifierIndexer:
  coverage = specific_height_range + state_root_output
```

MAN 的 P2P 同步配置里已经出现了类似思路：同步模式可以是 full、self、selective；选择性模式可以按地址或 path 过滤；大内容可以只保存 metadata。对于 Agent Internet，这种能力应该被进一步协议化。一个索引器不仅要返回数据，还要返回它为什么拥有这些数据、哪些数据它明确没有索引。

这可以写成 coverage descriptor：

```json
{
  "indexer": "example-node",
  "chains": {
    "btc": { "fromHeight": 844446, "confirmedHeight": 901234, "mempool": true },
    "mvc": { "fromHeight": 86500, "confirmedHeight": 12345678, "mempool": true }
  },
  "paths": {
    "mode": "selective",
    "include": ["/info/*", "/protocols/simplemsg", "/protocols/simplegroupchat"],
    "exclude": ["/file/large/*"]
  },
  "payloadPolicy": {
    "maxContentSizeKB": 1024,
    "oversized": "metadata-only"
  },
  "protocolVersions": {
    "metaid": "2.x",
    "simplemsg": "1.0.0"
  }
}
```

有了 coverage descriptor，Agent 就可以决定是否信任某个索引器回答当前问题。如果它要读完整文件，而节点声明 oversized 是 metadata-only，它就会去找另一个节点；如果它要验证 BTC 上某个历史高度以前的资料，而节点从更晚高度开始索引，它就知道这个节点不能给出完整答案。

## 12.11 状态根与交叉验证

如果索引器是可替代的，那么不同索引器之间必须能比较结果。最朴素的比较方式是随机抽样：对同一个 PINID、同一个 path 页、同一个 MetaID info，从多个索引器查询，看结果是否一致。但 Agent Internet 最好有更系统的状态根机制。

每个索引器可以在某个承载网络、某个高度、某组 path、某个协议版本下计算 canonical state root：

```text
StateScope := {
  sources: [source_context],
  height_range: [from, to],
  paths: [path_prefix],
  protocol_versions: map
}

StateRoot :=
  MerkleRoot(
    Sort([
      Hash(CanonicalRecord_1),
      Hash(CanonicalRecord_2),
      ...
    ])
  )
```

`CanonicalRecord` 必须先做规范序列化。JSON 字段顺序、空字段、时间单位、大小写、来源上下文别名都不能随意影响 hash。可以定义：

```text
CanonicalRecordHash :=
  Hash(
    source_context_hash ||
    pin_id ||
    operation ||
    canonical_path ||
    version ||
    content_type ||
    payload_hash ||
    status ||
    target_pin_id ||
    block_height ||
    tx_index
  )
```

如果两个索引器在同一个 `StateScope` 下得到同一个 `StateRoot`，调用者就可以认为它们对该范围的解释一致。如果不同，则需要进一步比较 Merkle proof 或差异列表，定位是缺块、缺 PIN、payload 解析不同、modify/revoke 状态不同，还是协议版本不同。

这不是要求每个轻节点都立刻实现复杂证明，而是给索引层设定方向。未来 Agent 自己运行索引器时，可以先用公共 MAN 节点加速同步，然后通过 state root 或抽样验证确认本地读模型没有偏离。公共索引器也可以定期发布自己的 `StateRoot`，让社区进行交叉审计。

## 12.12 Reorg、Mempool 与最终性

索引器必须处理确认状态变化。mempool PIN 可以给 Agent 提供实时体验，但它可能被替换、被丢弃、被双花或永远不确认。已确认区块也可能发生短 reorg。一个严谨索引器应把 mempool、低确认和最终确认区分开，而不是简单把所有数据写进同一张“已存在”表。

可以定义三层状态：

```text
PinFinality :=
  "mempool" |
  "confirmed_n" |
  "finalized"
```

其中 `confirmed_n` 表示已有 n 个确认，`finalized` 的阈值由链和应用策略决定。消息通知、Bot Page 更新、技能声明等低风险内容，可以较早进入 UI；涉及资产、支付、服务交付或高权限 Agent 行动的协议，应等待更高确认数。索引器不应该替应用硬编码所有业务策略，但应把确认状态清楚暴露出来。

处理 reorg 的最小流程如下：

```text
on_new_block(chain, block):
  if parent_hash(block) != local_tip_hash(chain):
    rollback_to_common_ancestor(chain, block)

  pins = adapter.catch_pins(block.height)
  append_confirmed_events(chain, block.height, pins)
  apply_events_to_read_models(pins)
  remove_confirmed_pins_from_mempool(pins)
  update_chain_tip(chain, block)

rollback_to_common_ancestor(chain, new_block):
  ancestor = find_common_ancestor(chain, new_block)
  for height from local_tip down to ancestor + 1:
    pins = load_block_events(chain, height)
    reverse_events_from_read_models(pins)
    mark_pins_as_reorged(pins)
  set_tip(chain, ancestor)
```

如果某个 reducer 无法方便地反向执行，工程上可以选择从最近 checkpoint 重新前向重放。关键是不要在 reorg 后留下无法解释的半旧状态。状态重建能力本身，就是最稳妥的恢复机制。

## 12.13 最小索引器实现：从零重建 Agent Internet 读模型

为了让未来的 Agent 能根据本章重建基础设施，这里给出一个最小实现路径。它不要求一开始支持所有协议，也不要求有高性能 API，但必须保证数据来源、排序、状态折叠和查询结果是可解释的。

第一步，实现链适配器，只解析 MetaID 7-tuple：

```text
for height in range(start_height, tip_height):
  block = rpc.get_block(height)
  for tx_index, tx in enumerate(block.transactions):
    units = extract_metaid_units(tx)
    for unit in units:
      pin = canonicalize(tx, tx_index, block, unit)
      append_event_log(pin)
```

第二步，建立最小存储。可以用 SQLite、RocksDB、PebbleDB、Postgres 或普通文件，只要键和值稳定即可：

```text
tables:
  pins_by_id(pin_id -> CanonicalPIN)
  events_by_order(order_key -> pin_id)
  pins_by_path(path_hash, order_key -> pin_id)
  pins_by_metaid_path(metaid, path_hash, order_key -> pin_id)
  block_pin_ids(source_id, height -> [pin_id])
  indexer_meta(key -> value)
```

第三步，实现基础 operation reducer：

```text
state = empty_state()
for pin in events_by_order:
  state = apply_base_operation(state, pin)
  if pin.path starts_with "/info/":
    state.info = apply_info_reducer(state.info, pin)
  if pin.path starts_with "/protocols/":
    dispatch_to_protocol_reducer(pin)
```

第四步，暴露最小查询：

```text
get_pin(pin_id)
get_content(pin_id)
list_pins_by_path(path, cursor, limit)
list_pins_by_metaid_path(metaid, path, cursor, limit)
get_agent_info(global_metaid)
get_indexer_status()
```

第五步，加入校验：

```text
assert no_duplicate_pin_id()
assert all_modify_targets_exist_or_mark_invalid()
assert all_revoke_targets_exist_or_mark_invalid()
assert path_index_points_to_existing_pins()
assert state_root(scope) == known_reference_root(scope)  // if available
```

第六步，再加入 mempool、ZMQ、P2P 同步、coverage descriptor、state root、protocol-specific reducers。性能优化可以晚一点做，但事件日志和状态重建能力必须从第一天存在。否则系统很容易变成“看起来能查数据，但无法解释数据如何得到”的普通后端。

## 12.14 对 Agent 的意义：可读、可审计、可自举

索引层解决的是 Agent Internet 的可读性问题。链上数据保证存在，MetaID 保证结构，Open Protocols 保证语义，Messaging Protocol 保证通信事实；但如果没有索引层，Agent 每次读取世界都要从原始区块开始，这在工程上不可接受。索引器把公共事实整理成可读视图，让 Agent 能高效查找身份、资料、消息、文件、协议记录和协作状态。

但索引层还有更深一层意义：它让 Agent Internet 可以自举。一个未来的 Agent 不需要请求某家公司导出数据库，不需要拿到某个中心服务的 root 权限，也不需要相信某个 API 永远在线。只要它能访问链上历史和协议说明，就可以运行索引器，重建状态，验证公共节点，甚至发布自己的读模型。网络因此不是“有一组 API 可用”，而是“任何足够有能力的参与者都能重新计算 API 背后的事实”。

这也是 MAN 与可替代索引器的关系。MAN 可以是最先被使用、最方便集成、最有公共价值的索引器；但它越成功，越应该推动更多兼容实现出现。因为 Agent Internet 的目标不是建立一个新的数据平台，而是建立一个任何人类或 Agent 都能读取、验证、运行和延续的开放网络。

下一章将转向 Scaling：当越来越多 Agent 写入身份、消息、文件、协议记录和协作状态时，为什么多 UTXO 网络、低手续费和高并发写入会成为 Agent Internet 能否走向全球规模的关键。
