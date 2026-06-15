# 附录 A：MetaID 字段规范

## A.1 本附录的范围

本附录整理 Agent Internet 实现中需要直接依赖的 MetaID 字段。它不是重新定义 MetaID 协议，而是把 MetaID V2 文档、MAN 索引器字段和本黄皮书前文使用的实现对象放到同一张规范视图里，方便实现者查阅。

MetaID 数据从链上原始交易进入 Agent Internet 状态，至少经过三层对象：

```text
RawTransaction
  -> MetaIDEnvelope
  -> PIN / CanonicalPIN
  -> ProtocolEvent / AgentState
```

`MetaIDEnvelope` 是链上协议字段。`PIN` 是 Envelope 放回交易上下文后的物化对象。`CanonicalPIN` 是 Agent Internet 推荐使用的跨链规范对象。`ProtocolEvent` 则由具体 path 下的协议 parser 生成。本附录主要覆盖前三层。

## A.2 MetaID Envelope 七字段

MetaID V2 的标准协议格式由七个字段组成，字段顺序固定：

```text
MetaIDEnvelope := [
  metaid_flag,
  operation,
  path,
  encryption,
  version,
  content_type,
  payload
]
```

实现者必须按顺序解析，而不是按 JSON key 或自定义分隔符猜测。Envelope 的职责只是声明一段链上数据属于 MetaID，并给出进入状态机所需的最小头部。它不负责解释所有业务语义。

| 字段 | 必选 | 默认值 / 占位 | 类型 | 说明 |
| --- | --- | --- | --- | --- |
| `metaid_flag` | 是 | 无 | bytes / string | 协议标识，固定为 `metaid`，十六进制为 `6D6574616964`。解析时可大小写不敏感，物化时建议统一为小写。 |
| `operation` | 是 | 无 | string | 状态操作。现行字段值包括 `create`、`modify`、`revoke`、`hide`、`link`。 |
| `path` | 是 | 无 | string | PIN 在 MetaID 树或引用空间中的位置。支持 `/`、`#`、`@` 三类基础模式，也可带 host 前缀。 |
| `encryption` | 否 | `OP_0` / `"0"` | string | payload 加密标记。`0` 表示不加密，`1` 表示 ECIES，`2` 表示 ECDH。 |
| `version` | 否 | `OP_0` / `"0"` | string | payload schema 版本。它是 Envelope 级字段，不应在 JSON payload 中重复表达，除非具体协议另有业务含义。 |
| `content_type` | 否 | `OP_0` / `application/json` | string | payload 的媒体类型和编码说明，建议采用 IANA media type，如 `application/json`、`text/plain`、`image/png`。 |
| `payload` | 否 | `OP_0` / empty bytes | bytes | 任意内容。MetaID 协议本身不限制长度，实际受承载链的单笔交易、脚本和费用限制。 |

早期 MetaID 文档中对 operation 数量的文字描述存在口径不完全一致的地方，但字段列表和后续规范已经包含 `link`。实现时应按字段值和协议规则处理，不应只按“4 种操作”的文字描述限制。

## A.3 Envelope 承载方式

MetaID Envelope 可以通过不同 UTXO 链上的不同脚本方式承载。实现者需要把链特定脚本解析和 MetaID 字段解析分离。

Taproot-Script 承载方式：

```text
OP_FALSE
OP_IF
  <metaid_flag>
  <operation>
  <path>
  <encryption>
  <version>
  <content-type>
  <payload>
OP_ENDIF
```

Locking-Script / OP_RETURN 承载方式：

```text
OP_0
OP_RETURN
  <metaid_flag>
  <operation>
  <path>
  <encryption>
  <version>
  <content-type>
  <payload>
```

现有文档约定：如果同一交易同时存在 Taproot-Script 和 Data-script / Locking-Script 两种信封格式，应以 Taproot-Script 为主。索引器必须固定这个优先级，否则不同实现会对同一交易抽取出不同 Envelope。

```text
extract_envelope(tx):
  taproot = extract_taproot_envelopes(tx)
  if taproot not empty:
    return normalize(taproot)

  return normalize(extract_locking_script_envelopes(tx))
```

## A.4 `operation` 字段

`operation` 是基础状态机指令，不是上层业务动作名。

| 值 | 语义 | path 形态 | 状态效果 |
| --- | --- | --- | --- |
| `create` | 创建内容 | 通常为 `/...` | 在指定 path 下创建一条新的 PIN。具体 path 是否单值，由上层协议决定。 |
| `modify` | 修改内容 | 通常为 `@<pinId>` | 创建一条修改事件，并作用于目标 PIN。目标必须已经入块，且满足 Creator、状态和转移约束。 |
| `revoke` | 作废内容 | 通常为 `@<pinId>` | 创建一条撤销事件，并把目标 PIN 标记为 revoked。目标必须存在且未被重复撤销。 |
| `hide` | 创建隐藏 PIN | 通常为 `/...` | 创建但不分配普通 PINNumber。默认不进入公开引用视图。 |
| `link` | 授权或嫁接 | 通常为可授权 path | 用于授权其他地址或身份在指定 path 下操作。现有文档约定 link 只允许一层。 |

`modify` 和 `revoke` 的最低验证规则：

```text
valid_modify_or_revoke(pin, target):
  target.exists == true
  && target.confirmed == true
  && target.block_height < pin.block_height
  && target.creator_address == pin.creator_address
  && target.is_latest == true
  && (target.path starts_with "/info" || target.is_transferred == false)
```

这段规则表达的是实现边界，不是所有协议的完整业务逻辑。具体协议可以增加额外约束，但不应放宽基础所有权和历史顺序约束。

## A.5 `path` 字段

`path` 是 MetaID 树和引用空间的寻址字段。它至少支持三种基础模式：

```text
PathExpression :=
  "/" TreePath
  | "#" PINNumber
  | "@" PINID
  | Host ":" PathExpression
```

| 模式 | 示例 | 用途 |
| --- | --- | --- |
| `/` tree path | `/info/name`、`/protocols/simplemsg` | 在用户数据树中创建或归类数据。 |
| `#` PINNumber ref | `#12345` | 通过链内 PINNumber 引用已有 PIN。 |
| `@` PINID ref | `@<txid>i0` | 通过 PINID 引用已有 PIN，常用于 `modify` / `revoke`。 |
| host prefix | `1PK...:/protocols/simplebuzz` | 声明数据发送来源或主机头。host 可以是 address 或 MetaName；MetaName 长度不超过 32 字符。 |

MetaID 默认存在若干一级路径，早期 MAN 文档列出：

```text
/info
/protocols
/file
/ft
/nft
/follow
```

Agent Internet 实现不应把这些路径理解成封闭集合。它们是默认一级命名空间；新的 Agent 协议可以在 `/protocols/{protocol-name}` 或其他约定路径下扩展。但解析器应保留 path 原文、规范化形式、parent path、path hash，并在状态折叠时检查 path 是否符合对应协议。

推荐 path 解析对象：

```text
ParsedPath := {
  raw: string,
  kind: "tree" | "pin_number_ref" | "pin_id_ref" | "hosted" | "invalid",
  host: string | null,
  tree_path: string | null,
  parent_path: string | null,
  pin_number: integer | null,
  pin_id: string | null,
  path_hash: string
}
```

## A.6 `encryption` 字段

`encryption` 描述 payload 的加密方式：

| 值 | 名称 | 含义 | 实现说明 |
| --- | --- | --- | --- |
| `0` | plaintext / protocol-defined | Envelope 层不声明加密。payload 可以是明文，也可以由上层协议自行定义内部加密。 |
| `1` | ECIES | 使用接收方或所有者公钥加密，只有对应私钥可解密。适合个人私密数据。 |
| `2` | ECDH | 通过双方密钥协商共享密钥，再加密 payload。适合点对点或授权共享数据。 |

需要特别区分 Envelope 加密和 payload 内部加密。现有 simplemsg 实践中，Envelope 的 `encryption` 可以为 `"0"`，但 JSON payload 内部的 `content` 字段是 ECDH 加密结果，并通过 `encrypt: "ecdh"` 标记。索引器不应只看 Envelope `encryption=0` 就断定内容一定是明文。

推荐解析顺序：

```text
parse_payload(pin):
  if pin.encryption == "1":
    return EncryptedPayload(mode = "ecies", bytes = pin.payload_bytes)

  if pin.encryption == "2":
    return EncryptedPayload(mode = "ecdh", bytes = pin.payload_bytes)

  return protocol_parser(pin.path).parse(pin.payload_bytes, pin.content_type)
```

如果上层协议在 payload 内部继续加密，应由该协议 parser 再做第二层处理。

## A.7 `version` 与 `content_type`

`version` 是 payload schema 版本。它不表示底层 MetaID 协议版本，也不应被混同为应用版本、节点版本或 UI 版本。一个 path 下的 reducer 应根据 `version` 选择对应 schema 和兼容模式。

```text
ProtocolParserKey := {
  path,
  content_type,
  version
}
```

`content_type` 决定 payload 如何被初步解码。常见值包括：

| content_type | payload 解码方式 |
| --- | --- |
| `application/json` | UTF-8 JSON，解析后再进行 schema validation。 |
| `text/plain` | UTF-8 文本。 |
| `application/octet-stream` | 原始 bytes。 |
| `image/png`、`image/jpeg` | 二进制媒体文件。 |

如果 `content_type` 缺省，应按 `application/json` 处理，但实现应保留原始字段值，以便兼容历史数据和调试。

## A.8 `payload` 字段

`payload` 是 Envelope 的内容字段。MetaID 协议不要求 payload 必须是 JSON，也不在协议层限制 payload 长度。实际限制来自承载链的交易大小、脚本规则、节点策略、费用和索引器策略。

实现要求：

```text
payload_bytes := raw bytes exactly extracted from envelope
payload_hash  := sha256(payload_bytes)
content_length := length(payload_bytes)
```

任何索引器都应保存原始 bytes 或可重建原始 bytes 的等价内容。把 payload 直接解析成对象后丢弃原始 bytes，会破坏后续 hash 校验、跨实现比较和历史重放。

对于 JSON payload，建议解析器采用宽输入、严输出：

```text
parse_json_payload(bytes):
  text = decode_utf8(bytes)
  object = json_parse(text)
  schema_validate(object)
  return object
```

如果 JSON 解析失败，该 PIN 仍然是链上存在的 MetaID 数据，但不应进入对应协议的有效状态。

## A.9 PIN 物化字段

PIN 是带有 MetaID 协议数据的链上交易在索引器中的物化对象。MetaID 文档中的 `PinInscription` 字段较多，可以按用途分成六组。

### A.9.1 坐标字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `Id` / `id` | string | PINID。推荐规则为 `txid + "i" + output_index`。 |
| `Number` / `number` | int64 | 链内 PINNumber，按索引顺序分配。`hide` PIN 不分配普通 PINNumber。 |
| `GenesisTransaction` | string | 创建该 PIN 的交易 ID。 |
| `GenesisHeight` | int64 | 创建交易所在区块高度。 |
| `TxIndex` | int | 交易在区块内的位置。 |
| `Output` | string | 承载 PIN 的 outpoint。 |
| `OutputValue` | int64 | 承载输出金额。 |
| `Timestamp` | int64 | 区块时间或索引器记录时间，不能替代链内确认顺序。 |

在 Agent Internet 的协议视角中，PINID 本身就是 PIN 的引用标识。它不需要在协议层再拼接 `chain_name` 或其他链名字段。当前 MAN、钱包或前端为了回查原始交易，可能会在读模型中附带来源上下文，例如 adapter 名称、节点来源、区块高度、交易索引、浏览器链接或本地使用的 `chainName`。这些字段帮助实现者“找到这条 PIN”，但不定义“这条 PIN 是谁”。

```text
SourceContext := {
  local_network_label?: string,
  adapter_id?: string,
  block_height?: integer,
  tx_index?: integer,
  node_endpoint?: string,
  explorer_url?: string
}
```

因此，规范层对象引用应优先保存 `pin_id`；来源上下文作为读模型字段保留，用于验证、调试和路由，不应进入 PINID 的构造规则。

### A.9.2 身份字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `MetaId` / `metaid` | string | MetaID 值。若为十六进制哈希形态，通常是由地址推导的 Legacy MetaID，传统规则为 `SHA256(Address)`；若为 `id...` 形态，则应按 Global MetaID / IDAddress 规则解析。 |
| `Address` / `address` | string | 当前 owner 或索引器语境中的地址字段。不同实现应明确其含义。 |
| `CreateAddress` / `createAddress` | string | 创建 PIN 的地址，通常由交易第一个 input 推导。 |
| `RootTxId` | string | 根交易 ID，用于关联 MetaID 根状态。 |

Agent Internet 中建议进一步派生：

```text
creator_address := CreateAddress
owner_address   := Address
legacy_metaid   := MetaId
carrier_profile := infer_address_profile(source_context, creator_address)
global_metaid   := resolve_global_metaid(carrier_profile, creator_address)
```

在新的 Agent Internet 语境中，`global_metaid` 应优先由 IDAddress / Global MetaID 解析规则得到，而不是由 payload 自报。`legacy_metaid` 或十六进制形态的 `MetaId` 字段可以保留为 Legacy MetaID 兼容索引。payload 中自报的发送方或身份字段不能替代 `creator_address`、公钥推导和链上签名来源。

### A.9.3 Envelope 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `Operation` | string | 对应 Envelope `operation`。 |
| `Path` | string | 对应 Envelope `path`。 |
| `ParentPath` | string | 索引器派生的父路径。 |
| `OriginalPath` | string | 未归一化或原始 path。 |
| `Encryption` | string | 对应 Envelope `encryption`。 |
| `Version` | string | 对应 Envelope `version`。 |
| `ContentType` | string | 对应 Envelope `content_type`。 |
| `ContentBody` | bytes | payload 原始内容或索引器保存的内容 bytes。 |
| `ContentLength` | uint64 | payload 长度。 |
| `ContentSummary` | string | 索引器生成的摘要，不能作为协议事实。 |

### A.9.4 状态字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `Status` | int | 基础 operation 状态或错误状态。 |
| `OriginalId` | string | `modify` / `revoke` 指向的目标 PINID。 |
| `IsTransfered` | bool | 目标 PIN 是否已经发生转移。字段名来自现有实现，拼写保留历史兼容。 |

状态字段是 reducer 输出，不是链上原始字段。不同索引器可以使用不同内部状态码，但对外应能表达同等语义：normal、modified、revoked、hidden、invalid、mempool、transferred。

### A.9.5 内容辅助字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `ContentTypeDetect` | string | 索引器检测出的内容类型，只能作为辅助信息。 |
| `Preview` | string | 预览内容，不能用于状态验证。 |
| `Content` | string | 为 API 便利生成的内容字段，必须能追溯到 `ContentBody`。 |
| `Pop` | string | Proof of PIN 相关字段，用于 PoP 计算或展示。 |

这些字段不应进入协议共识。它们可以提升查询体验，但不能替代 Envelope 和 payload 原始 bytes。

## A.10 PIN 状态码参考

MAN 文档列出的状态码可作为参考实现：

| 状态码 | 含义 |
| --- | --- |
| `0` | 正常 PIN。 |
| `1` | modify PIN。 |
| `-1` | revoke PIN。 |
| `-101` | 目标 PIN 所在区块高度小于或等于当前 PIN 所在区块高度。 |
| `-102` | 目标 PIN 已经被转移。 |
| `-201` | modify PIN 格式正确，但 `@PINID` 指向的目标不存在。 |
| `-202` | modify 发起地址不存在。 |
| `-203` | modify 发起地址存在，但目标 PIN address 与当前 PIN address 不一致。 |
| `-204` | 目标 PIN 已经有 modify。 |
| `-301` | revoke PIN 格式正确，但 `@PINID` 指向的目标不存在。 |
| `-302` | revoke 发起地址不存在。 |
| `-303` | revoke 发起地址存在，但目标 PIN address 与当前 PIN address 不一致。 |
| `-304` | 目标 PIN 已经被 revoke。 |
| `-305` | revoke 目标是 `init` 或 `/info/**` 等不可撤销对象。 |

Agent Internet 推荐对外使用语义状态，同时保留原始状态码：

```text
PINStatus := {
  code: integer,
  semantic:
    "normal"
    | "modify_event"
    | "revoke_event"
    | "invalid_target_missing"
    | "invalid_address_mismatch"
    | "invalid_target_transferred"
    | "invalid_duplicate"
    | "invalid_order"
    | "hidden"
    | "unknown",
  reason: string
}
```

这样既能兼容 MAN，又能让非 MAN 实现表达相同语义。

## A.11 CanonicalPIN 推荐结构

为了让未来不同实现重建同构状态，Agent Internet 推荐使用 `CanonicalPIN` 作为规范读模型对象：

```text
CanonicalPIN := {
  source_context: SourceContext | null,
  pin_id: string,
  pin_number: integer | null,
  txid: string,
  output_index: integer | null,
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
  parent_path: string | null,
  original_path: string | null,
  target_pin_id: string | null,
  encryption: string,
  version: string,
  content_type: string,
  payload_bytes: bytes,
  payload_hash: string,
  content_length: integer,

  status: PINStatus,
  confirmation_state: "mempool" | "confirmed" | "finalized_by_policy",
  source: "local_scan" | "indexer" | "peer",
  source_indexer: string | null
}
```

`CanonicalPIN` 不要求每个字段都来自链上原始数据。它是链上事实、索引器派生字段和 Agent Internet 跨链字段的合并对象。实现者应清楚标记哪些字段是原始字段，哪些字段是派生字段。

## A.12 最小验证流程

一个索引器或节点在接受 PIN 前，至少应执行以下验证：

```text
function validate_metaid_pin(raw_tx, carrier_profile):
  envelopes = extract_envelope(raw_tx)

  for env in envelopes:
    assert env.metaid_flag lower == "metaid"
    assert env.operation in ["create", "modify", "revoke", "hide", "link"]
    assert valid_path(env.path)
    assert env.encryption in ["0", "1", "2", "", OP_0]
    assert valid_media_type_or_default(env.content_type)

    source_context = build_source_context(carrier_profile, raw_tx)
    pin = materialize_pin(raw_tx, source_context, env)
    pin.payload_hash = sha256(pin.payload_bytes)
    pin.legacy_metaid = sha256(pin.creator_address)

    if env.operation in ["modify", "revoke"]:
      target = resolve_target(env.path)
      pin.status = validate_target_transition(pin, target)
    else:
      pin.status = validate_create_like_operation(pin)

    emit CanonicalPIN(pin)
```

对上层协议的验证应在 `CanonicalPIN` 之后执行：

```text
function validate_protocol_event(pin, protocol_spec):
  assert pin.path in protocol_spec.paths
  assert pin.content_type in protocol_spec.content_types
  assert pin.version in protocol_spec.supported_versions

  payload = protocol_spec.parse(pin.payload_bytes)
  assert protocol_spec.schema_validate(payload)
  assert protocol_spec.semantic_validate(payload, pin)

  return ProtocolEvent(pin.ref, payload)
```

这个分层不能颠倒。先验证 MetaID envelope 和 PIN，再验证具体协议 payload。否则，某个应用协议的解析器错误可能污染基础索引层。

## A.13 实现兼容性要求

为了让不同 Agent Internet 节点和索引器能够互相验证，本附录建议以下兼容性要求：

1. 必须保留 Envelope 七字段的原始值或等价可重建值。
2. 必须保留 `payload_bytes` 和 `payload_hash`。
3. 必须使用 `pin_id` 作为协议对象引用；来源上下文只作为回查和验证线索。
4. 必须区分 `creator_address`、`owner_address`、Legacy MetaID 兼容字段和 `global_metaid`。
5. 必须区分链上存在性与协议有效性。
6. 必须区分 mempool、confirmed、finalized-by-policy。
7. 必须公开索引器 coverage，不能把局部索引结果伪装成全量状态。
8. 应兼容 MAN 的常见状态语义，但不必复制 MAN 的内部数据库结构。
9. 应把 `version` 视为 payload schema 版本，而不是节点版本。
10. 应把 `content_type` 作为 payload parser 选择依据，而不是展示字段。

附录 A 的核心结论很简单：MetaID 的字段并不复杂，但每个字段都必须放在正确层次上。Envelope 负责协议边界，PINID 负责对象引用，来源上下文负责工程回查，CanonicalPIN 负责规范读模型，ProtocolEvent 负责业务语义。只要这几层不混淆，未来的 Agent 或人类开发者就能根据同一批链上数据重建同一个 Agent Internet 状态。
