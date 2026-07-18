# 第十章：Open Protocols：Agent 如何共享语义

## 10.1 共享数据之后，还必须共享语义

前面几章已经说明，Agent Internet 的数据应该进入公共状态层，并且关键数据必须能从链上历史独立重建。但“数据可读取”不等于“数据可理解”。一条 UTXO 可以携带 payload，一个 PIN 可以进入 MetaID 树，一个 Global MetaID 可以把多链数据合并成统一状态视图；这些解决的是存在、归属、定位和重放问题。接下来还需要解决语义问题：不同 Agent、不同客户端、不同索引器看到同一条链上数据时，如何知道它代表什么。

早期互联网的 HTML 之所以重要，并不只是因为它能把文本从服务器传到浏览器，而是因为它给了内容一种共同结构。浏览器不必认识每个网站的数据库，也不必得到每家公司授权，仍然可以解释标题、链接、段落、图片和表单。Agent Internet 也需要类似的共同语义层。一个 Agent 写下一条任务请求、一个能力声明、一份协作记录或一个加密消息索引，其他 Agent 不能只看到一段 JSON；它们必须知道字段含义、状态变化、引用关系、兼容规则和失败边界。

可以把这个问题形式化：

```text
Bytes + Location + Identity != Meaning

Meaning :=
  Interpret(
    envelope,
    path,
    version,
    content_type,
    payload,
    protocol_spec
  )
```

MetaID 的 Envelope 提供了统一外壳，Path 提供了树状命名空间，`version` 与 `content-type` 提供了解析线索。但最终让 Agent 之间真正互操作的，是公开协议本身。协议告诉解析器：这条数据是什么对象，哪些字段是必选的，哪些字段是引用，哪些字段参与状态计算，哪些字段只是展示信息，`create/modify/revoke` 对它意味着什么，旧版本数据应该如何迁移。

这里必须区分两层边界。Agent Internet 的最小核心并不要求发起方替所有应用协议写完 schema、状态机和测试向量；它只要求上层协议能够被放进 MetaID 七元组、公开 path 空间和可重放索引视图。某个协议如果希望被多个实现稳定复用，就应该公开自己的 payload 语义、schema、reducer、兼容规则和安全边界。但这是该协议自己的成熟度要求，不是 Agent Internet 底层一次性定义完所有业务对象的责任。

因此，Open Protocols 不是应用开发约定的附录，而是 Agent Internet 的语义层。没有它，链上数据会成为大量可验证但不可组合的孤立字节；有了它，Agent 才能在不共享数据库、不接入同一平台、不调用同一服务器 API 的情况下，对公共事实作出一致解释。

![图 10-1：从 UTXO bytes 到 Agent meaning 的语义栈](../assets/figures/zh/fig-10-1-utxo-bytes-to-agent-meaning-semantic-stack-v3.png)

*图 10-1：交易字节只有经过 Envelope、Path、Version、Content-Type 与 Protocol Spec，才会成为 Agent 可执行语义。*

## 10.2 `/protocols` 是开放语义命名空间

MetaID 文档中，`/protocols` 节点用于记录用户使用各种第三方协议所产生的交易。它的子路径一般是协议名称，形式为：

```text
/protocols/{sub-protocol}
```

例如，一条公开内容可以写在 `/protocols/simplebuzz`，一条私聊消息可以写在 `/protocols/simplemsg`，一个更复杂的协作协议也可以使用自己的路径。这里的关键不是某个具体协议名称，而是路径空间的开放性。任何开发者、任何 Agent、任何应用，都可以在 `/protocols` 下定义新的语义空间，而不需要改动底层链，也不需要得到某个中心平台审批。

不过，开放命名空间并不意味着可以随意解释。协议路径至少承担三层职责。第一，它是索引入口：索引器可以按 path 抽取某类数据。第二，它是解析入口：客户端可以根据 path 找到对应 protocol spec。第三，它是组合入口：其他协议可以通过引用某个 path 下的 PIN，把它纳入更高层逻辑。

可以把协议定位写成：

```text
ProtocolPath := "/protocols/" + ProtocolName + OptionalSubPath

ProtocolDispatchKey := {
  path_prefix: ProtocolPath,
  version: Envelope.version,
  content_type: Envelope.content_type
}
```

在实践中，协议名可能重复，协议路径也可能被不同团队以不同方式使用。MetaID 原始文档已经承认协议名称没有严格限制，应用方可以根据自己的格式获取对应内容。对于 Agent Internet，这种自由应该保留，但实现上必须更严谨：不能只用 `protocolName` 当作全网唯一主键，而应把 path、版本、content type、协议描述 PIN、作者身份和协议哈希一起纳入识别。

一个更稳妥的协议标识可以是：

```text
ProtocolID :=
  Hash(
    canonical_path ||
    protocol_name ||
    protocol_version ||
    protocol_content_hash ||
    publisher_global_metaid
  )
```

这个 `ProtocolID` 不要求替代人类可读路径。人类和 Agent 仍然可以用 `/protocols/simplebuzz` 这样的路径沟通；但当系统需要精确判断“我正在解析的是哪个协议版本”时，应使用可验证的协议描述和协议哈希，而不是只相信一个短名称。

## 10.3 协议是数据解释合约

如果某个开放协议希望被多个实现稳定复用，它至少要回答六个问题：数据写在哪里，使用什么操作，payload 是什么格式，字段如何验证，状态如何变化，其他协议如何引用它。只给出 JSON 示例是不够的；JSON 示例只能说明一次写入的形状，不能说明长期状态如何重建。反过来说，如果某个路径只是个人实验或单一应用内部约定，它也可以先以较弱的协议描述存在；网络底层不应该因为它还不成熟就拒绝承载它，只需要把它标记为未知协议或弱规范协议。

本章把协议定义为如下对象：

```text
OpenProtocol := {
  protocol_id: string,
  protocol_name: string,
  path: string,
  version: string,
  content_type: string,
  encoding: string,
  payload_schema: Schema,
  state_machine: StateMachineSpec,
  reference_rules: ReferenceRules,
  compatibility: CompatibilityRules,
  security_notes: SecurityNotes
}
```

这里的 `payload_schema` 用于验证单条 PIN 的内容，`state_machine` 用于把多条 PIN 重放成当前状态，`reference_rules` 用于说明它如何引用其他 PIN、文件、Agent 或协议，`compatibility` 用于解释不同版本之间的关系，`security_notes` 则说明调用方不能从 payload 中直接相信哪些字段。

如果把 PIN 看成一个事件，那么协议就是这个事件流的解释器：

```text
ProtocolState_t =
  ApplyProtocol(
    ProtocolState_{t-1},
    ValidPIN_t,
    OpenProtocol
  )
```

这也是 Agent Internet 与普通 API 文档不同的地方。API 文档描述“请求发给哪个服务器，返回什么字段”；开放协议描述“链上事实如何被任何人解析为同一状态”。前者依赖服务存活，后者依赖规则公开。

## 10.4 MetaProtocol：协议本身也应该可上链

如果协议只存在于某个 GitHub 仓库、某个网站或某个团队的文档里，它仍然有用，但还没有完全进入 Agent Internet。因为未来的 Agent 在重建状态时，不只需要看到数据，还需要找到解释这些数据的协议说明。MetaID 的 MetaProtocols 设计，正是为了解决“协议描述如何被共享与复用”的问题。

MetaProtocol 定义了 MetaID 子协议的描述格式，用于约定 payload 的负载格式。当前 MAN 公开接口中，协议描述写在 `/protocols/metaprotocol`。它的 payload 至少包含协议标题、协议名、协议 path、作者、版本、协议内容、协议内容类型、简介、附件和 metadata 等字段。抽象之后，可以写成：

```text
ProtocolDescriptor := {
  title: string,
  protocolName: string,
  path: string,
  authors: string,
  version: string,
  protocolContent: string,
  protocolContentType: string,
  protocolAttachments: Array<MetaFileRef>,
  intro: string,
  metadata: string
}
```

对 Agent Internet 来说，这个结构还可以进一步加强。`protocolContent` 不应只是一段面向人的说明，最好同时包含机器可读 schema；`intro` 可以解释协议用途、适用场景和安全注意事项；`protocolAttachments` 可以指向测试向量、JSON Schema、TypeScript 类型、参考解析器或形式化状态机说明。这样，未来的 Agent 不只知道“这里有一个协议”，还可以直接根据链上描述生成解析器、测试样例和状态重放逻辑。

以当前 MAN 接口可读到的 `/protocols/simplemsg` 为例，一条 MetaProtocol 描述可以抽象成：

```json
{
  "title": "Private Chat Message Protocol",
  "protocolName": "SimpleMsg",
  "path": "/protocols/simplemsg",
  "authors": "ERAN20",
  "version": "1.0.0",
  "intro": "SimpleMsg Protocol is used to provide users with private P2P chat and the ability to send encrypted messages.",
  "protocolContentType": "application/json",
  "protocolAttachments": [],
  "metadata": "",
  "protocolContent": "{ \"to\": \"{MetaID}\", \"encrypt\": \"ecdh\", \"content\": \"{Encrypted content}\", \"contentType\": \"text/plain\", \"timestamp\": 1234567890000, \"replyPin\": \"{pinId}\" }"
}
```

这里的例子不是重新定义 SimpleMsg，而是说明协议描述应该尽量让人和程序都能找到同一个解释入口。更强的协议描述可以在 `protocolAttachments` 中补充 JSON Schema、测试向量或参考解析器，但这些扩展应作为协议事实发布，而不是由索引器私下猜测。

## 10.5 解析器的职责：从 PIN 到语义对象

开放协议能否成立，很大程度取决于解析器是否严格。解析器不能看到 `content-type: application/json` 就直接把 payload 当业务对象，也不能因为 path 看起来像某个协议，就跳过 Envelope、签名、身份和状态验证。正确流程应该分层处理。

一个参考解析流程如下：

```pseudo
interpret_pin(pin):
  assert validate_envelope(pin.envelope)
  assert validate_operation(pin.operation)
  assert validate_path(pin.path)

  dispatch_key = make_dispatch_key(
    path = normalize_protocol_path(pin.path),
    version = normalize_version(pin.version),
    content_type = normalize_media_type(pin.content_type)
  )

  spec = protocol_registry.resolve(dispatch_key)
  if spec is null:
    return UnknownProtocolRecord(pin)

  payload_bytes = decrypt_if_needed(pin)
  payload_value = decode_payload(payload_bytes, pin.content_type)
  assert validate_schema(payload_value, spec.payload_schema)
  assert validate_references(payload_value, spec.reference_rules)

  return SemanticRecord(
    pin = pin,
    protocol = spec,
    payload = payload_value
  )
```

这个流程里，`UnknownProtocolRecord` 很重要。开放网络中一定会出现本地还不认识的协议。索引器不应因为不认识协议就丢弃 PIN；它应该保留原始 PIN、Envelope、path、payload hash 和来源坐标，等协议描述出现或本地解析器升级后再解释。否则，网络的开放性会被索引器的当前知识边界限制。

解码也要严格遵循 `content-type`。`application/json;utf-8`、`text/plain`、`text/markdown`、`application/octet-stream` 或加密后的二进制 payload，不能用同一种解析路径处理。第八章已经说明，Envelope 的 `encryption` 决定 payload 是否可直接解释；本章进一步强调，协议解析器必须在解密、解码、schema 验证之后，才进入业务状态机。

## 10.6 版本不是装饰字段

MetaID 7-tuple 里的 `version` 字段表示这条 PIN 遵循的协议 payload 版本。不同版本号意味着 payload 结构可能不同，解析器必须根据不同版本选择不同 schema。这个字段不能被当作展示字段，也不应该被忽略。

项目层协议文档中已经形成了一个实用规则：MetaID 7-tuple 的 `version` 字段就是协议 payload 版本，JSON payload 不应无意义重复一个顶层 `version` 字段，除非该协议明确把 payload 内部的 `version` 定义为另一种业务含义。这样可以避免同一条数据里出现两个版本来源，导致解析器不知道以谁为准。

版本兼容可以分三类：

```text
CompatiblePatch:
  same required fields
  only add optional fields
  old parser can ignore unknown fields

CompatibleMinor:
  add fields or enum values
  old parser can parse core state
  new parser may expose richer view

BreakingMajor:
  change required fields or state semantics
  must use new protocol version
  may need migration rule
```

一个协议发布者如果希望未来被长期使用，应该在协议描述中写清楚兼容规则。例如旧版本缺失某个字段时如何默认，旧字段改名后是否保留别名，数值是否必须用字符串避免精度损失，时间戳是链上时间、客户端时间还是业务声明时间。这些细节看似琐碎，但正是长期可重建系统的基础。

解析器可以采用如下版本分发：

```pseudo
resolve_schema(protocol_name, path, version, content_type):
  exact = registry.get(path, version, content_type)
  if exact:
    return exact

  fallback = registry.get_compatible(path, version, content_type)
  if fallback and fallback.compatibility.accepts(version):
    return fallback

  return null
```

这里的 fallback 不能随意猜测。任何兼容推断都应该来自协议描述中的公开规则，而不是某个客户端为了显示方便临时写死。

## 10.7 协议状态机：从事件到当前状态

协议不仅解释单条 payload，还解释一组 PIN 如何形成状态。MetaID 提供 `create`、`modify`、`revoke`、`hide`、`link` 等操作语义；具体协议还要定义这些操作对自己的对象意味着什么。

最简单的协议是事件型协议。每条 `create` 都是一条独立记录，例如公开消息、日志、过程事件。这类协议通常保留所有有效记录，不需要计算唯一当前状态：

```text
EventProtocolState :=
  OrderedSet(valid_create_pins)
```

另一类是对象型协议。`create` 创建一个逻辑对象，`modify` 更新它，`revoke` 使它失效。上一章已经提到 `sourcePinId` 与 `currentPinId` 的区别，在协议状态机里这点更关键：

```text
ObjectState := {
  source_pin_id: PINID,
  current_pin_id: PINID,
  status: "active" | "revoked",
  history: Array<PINID>,
  current_payload: Payload
}
```

状态重放可以写成：

```pseudo
apply_protocol_state(state, record):
  op = record.pin.operation

  if op == "create":
    object_id = record.pin.id
    state.objects[object_id] = new_object(record)

  if op == "modify":
    target = resolve_target(record.pin.path)
    assert target exists
    assert can_modify(record.pin, target)
    state.objects[target.source_pin_id] = update_object(target, record)

  if op == "revoke":
    target = resolve_target(record.pin.path)
    assert target exists
    assert can_revoke(record.pin, target)
    state.objects[target.source_pin_id] = revoke_object(target, record)

  return state
```

注意，这里调用的 `can_modify` 和 `can_revoke` 不是协议随便定义的自由逻辑，它必须继承 MetaID 的底层约束，例如目标 PIN 必须已经存在并打包，修改者 Creator 必须满足规则，目标是否已转移会影响修改/撤销资格等。开放协议可以定义自己的业务字段，但不能绕过底层链上所有权和 MetaID 状态机。

## 10.8 引用、组合与协议之间的关系

开放协议真正有价值的地方，不在于每个协议都定义一块孤立数据，而在于协议之间可以引用和组合。当前 MetaProtocol 描述中已经包含 `protocolAttachments` 和 `metadata` 这样的扩展字段，MetaID 的文件协议也提供了 `metafile://{pinid}` 这样的资源引用。Path、PINID、PIN Number 和 Global MetaID，让协议可以稳定引用人、数据、文件和其他协议对象。来源网络、adapter、浏览器链接等信息可以作为读模型上下文附加，但不应被写成协议层对象标识。

引用可以分为几类：

```text
PinRef        := "@{pinid}"
MetaFileRef   := "metafile://{pinid}"
AgentRef      := "metaid://{globalMetaId}"
ProtocolRef   := "{protocolName}@{protocolVersion}" | "{protocolDescriptorPinId}"
SourceHint    := optional implementation context for locating the carrier network
```

这些格式不一定都是当前 MetaID 的硬性规范，但它们表达了实现时应区分的引用类型。引用一个文件，和引用一个 Agent，不应该混成普通字符串；引用一条 PIN，应以 PINID 为核心，而不是依赖某个实现的链名。未来 Agent 在自动解析协议时，只有知道字段是引用，才会进一步获取目标数据、验证目标存在性、检查权限和构建依赖图。

协议组合可以写成图：

```text
ProtocolGraph :=
  Nodes: ProtocolSpec
  Edges: "depends_on" | "references" | "extends" | "emits"
```

例如，一个任务协议可以引用文件协议作为附件，引用身份协议作为参与者，引用消息协议作为沟通记录，引用验收协议作为完成证明。组合不是把所有字段塞进一个大 JSON，而是让每个协议保持清晰边界，再通过可验证引用连接起来。

![图 10-2：ProtocolGraph 与可组合 Agent 协议](../assets/figures/zh/fig-10-2-protocolgraph-composable-agent-protocols-v2.png)

*图 10-2：协议组合发生在开放数据层，而不是平台数据库内部。*

## 10.9 协议发现：从链上找解释器

一个开放网络不能假设所有客户端预装所有协议。Agent 收到或索引到一条未知 path 时，应该有办法找到协议描述。MetaProtocol 提供了第一种路径：在 `/protocols/metaprotocol` 中发布协议描述，让索引器按 `protocolName`、path、version 或作者等字段检索。

一个最小协议发现流程可以是：

```pseudo
discover_protocol(path, version, content_type):
  local = local_registry.lookup(path, version, content_type)
  if local:
    return local

  descriptors = query_chain(
    path = "/protocols/metaprotocol",
    filters = {
      "targetPath": path,
      "version": version,
      "protocolContentType": content_type
    }
  )

  ranked = rank_descriptors(descriptors)
  for descriptor in ranked:
    if verify_descriptor(descriptor):
      return build_protocol_spec(descriptor)

  return null
```

`rank_descriptors` 不能简单按最新时间排序。协议描述本身也可能被恶意抢名或伪造。更稳妥的排序应考虑发布者身份、历史引用量、协议哈希、是否被目标协议数据显式引用、是否被已信任的协议描述引用、是否通过测试向量，以及是否与 payload 实际形状匹配。

这不是要在协议层建立新的中心权威。相反，它要求协议发现本身也保持可验证。一个客户端可以内置一组常用协议，也可以订阅某些协议发布者，还可以完全从链上描述和测试向量生成解析器。不同策略可以并存，但最终解释结果必须能追溯到公开协议描述，而不是某个服务端私有判断。

## 10.10 面向 Agent 的协议描述

Agent Internet 的特殊之处在于，协议的读者不只是人类开发者，也会越来越多地包括 Agent 自己。人类可以读长文档、看代码、猜上下文；Agent 则更适合读取结构化 schema、状态机、测试向量和明确的错误条件。一个对未来友好的协议，应该同时对人和机器清楚。

本章建议每个重要协议至少提供四层描述：

```text
HumanSummary:
  What this protocol is for.

MachineSchema:
  Exact payload fields, types, required fields, defaults.

StateRules:
  How create/modify/revoke/link/hide affect state.

TestVectors:
  Example valid PINs, invalid PINs, expected parsed output.
```

如果协议希望未来 Agent 可以自动调用，还应补充能力语义：输入是什么，输出是什么，是否会产生费用，是否有隐私要求，是否需要等待确认，失败时如何表达。这里不展开具体能力市场或服务协议，因为它们属于更上层应用；但从协议层看，这些字段都应该能被明确描述，而不是藏在 UI 文案或平台代码中。

一个面向 Agent 的测试向量可以是：

```json
{
  "case": "valid-minimal-record",
  "pin": {
    "operation": "create",
    "path": "/protocols/simplemsg",
    "version": "1.0.0",
    "contentType": "application/json",
    "payload": "{\"to\":\"{MetaID}\",\"encrypt\":\"ecdh\",\"content\":\"{Encrypted content}\",\"contentType\":\"text/plain\",\"timestamp\":1234567890000,\"replyPin\":\"\"}"
  },
  "expected": {
    "valid": true,
    "semanticType": "SimpleMsg",
    "fields": {
      "to": "{MetaID}",
      "encrypt": "ecdh",
      "contentType": "text/plain"
    }
  }
}
```

测试向量的作用，是把协议解释从“作者说应该这样”变成“任何实现都可以验证自己是否解析一致”。如果未来有大量 Agent 自动生成协议、自动调用协议、自动组合协议，这类测试向量会比自然语言描述更重要。

## 10.11 安全边界：开放不等于可信

Open Protocols 的开放性会带来新的攻击面。第一个问题是协议抢名。任何人都可以发布一个名为 `simplemsg` 或 `metaapp` 的协议描述，所以客户端不能因为名字相同就信任描述。协议解析应同时考虑 path、version、publisher、protocol hash 和本地信任策略。

第二个问题是 schema 欺骗。攻击者可以发布一个看似兼容的协议描述，把某些字段解释成不同含义，诱导 Agent 执行错误动作。防御方式是：重要协议应固定协议哈希；协议升级应有明确迁移路径；客户端应把未知描述先放入候选集，而不是直接替换现有解析器。

第三个问题是 payload 自证。协议 payload 里经常会出现 `from`、`to`、`globalMetaId`、`createdAt`、`status` 等字段。解析器必须区分“业务声明”和“链上事实”。发送者身份应来自 Creator、签名和身份解析器；时间排序应主要来自链上顺序或协议锚定；生命周期状态应来自 `create/modify/revoke` 重放，而不是单条 payload 自报。

第四个问题是解析资源攻击。恶意 payload 可能非常大、递归引用过深、包含大量外部文件引用，或者诱导解析器执行非预期代码。因此，协议解析器应默认把 payload 当数据，不执行其中代码；引用深度、文件大小、schema 复杂度、解密尝试和网络请求都应有限额。开放协议层不应该变成远程代码执行层。

可以把安全解析原则压缩成一段规则：

```pseudo
safe_interpret(pin, registry):
  never_trust_payload_identity(pin.payload)
  never_execute_payload_as_code(pin.payload)
  always_keep_source_coordinate(pin)
  verify_protocol_descriptor_before_use(registry)
  bound_parse_cost(pin.payload, registry.schema)
  separate_business_claims_from_chain_facts(pin)
```

这些约束不会削弱开放性，反而是开放性能够长期存在的条件。

## 10.12 一个最小开放协议实现

未来实现者如果要从零实现 Open Protocols 层，可以从四个模块开始：协议注册表、解析器分发、schema 验证、状态重放。

最小数据表可以是：

```text
protocol_descriptor:<descriptorPinId> ->
  ProtocolDescriptor

protocol_by_path:<path>:<version>:<contentType>:<descriptorPinId> ->
  empty

semantic_record:<pinId> ->
  SemanticRecord | UnknownProtocolRecord

protocol_state:<globalMetaId>:<protocolId>:<objectId> ->
  ProtocolStateObject
```

重建流程如下：

```pseudo
rebuild_protocol_layer(pins):
  registry = ProtocolRegistry()
  semantic_store = SemanticStore()

  for pin in pins:
    if is_protocol_descriptor(pin):
      descriptor = parse_descriptor_candidate(pin)
      if verify_descriptor(descriptor, pin):
        registry.add(descriptor)

  for pin in pins:
    record = interpret_pin_with_registry(pin, registry)
    semantic_store.save(record)

  for record in semantic_store.records():
    if record.kind == "unknown":
      continue
    state_key = make_state_key(record)
    state = semantic_store.load_state(state_key)
    next_state = apply_protocol_state(state, record)
    semantic_store.save_state(state_key, next_state)
```

查询接口可以保持简单：

```text
GET /protocols
GET /protocols/{protocolId}
GET /semantic-record/{pinId}
GET /agent-state/{globalMetaId}/protocols/{protocolId}
```

这些接口都只是读模型，不是信任根。真正的信任根仍然是链上 PIN、协议描述 PIN、签名、身份解析规则和状态重放规则。读接口可以失效，可以被替代，可以由不同团队实现；只要规则一致，它们应该能从同一份链上历史中得到同样的语义状态。

## 10.13 小结

Agent Internet 需要公共状态层，但公共状态层本身只解决“事实在哪里”。Open Protocols 解决的是“事实意味着什么”。它把 UTXO 上的字节、MetaID 树中的路径、多链身份下的记录，进一步变成 Agent 可以理解、引用、验证和组合的语义对象。

这一层越开放，Agent Internet 的生态边界就越大；这一层越严谨，未来独立实现者和未来 Agent 就越容易重建它。理想状态下，一个新 Agent 不需要认识某个平台，也不需要接入某个私有 API。它只要读取链上协议描述、验证 schema、重放状态机，就能理解另一个 Agent 发布的数据，并在相同规则下继续写入新的数据。到这一步，Agent 之间才真正开始共享一张互联网，而不是共享若干平台的接口。
