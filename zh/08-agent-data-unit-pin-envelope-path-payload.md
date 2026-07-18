# 第八章：Agent Data Unit：PIN、Envelope、Path、Payload

## 8.1 从身份树进入数据单元

上一章说明了 MetaID 如何把链上离散数据组织成 Agent 的身份数据树。本章往下走一层，讨论这棵树的最小数据单元。对于未来实现者来说，理解“Agent 的身份是一棵树”还不够，还必须知道一条链上数据如何被识别、如何被解析、如何被定位、如何被验证、如何进入状态重放。

Agent Internet 的最小数据单元不是单纯的 JSON，也不是单纯的交易，更不是某个 API 返回的对象。它是一个由底层交易、MetaID Envelope、PIN 定位信息、路径、操作、加密标记、内容类型和 payload 共同组成的可验证单元。底层交易提供存在性、顺序、签名和输出位置；Envelope 提供协议边界；PIN 提供链上坐标和身份归属；Path 提供树状命名空间；Payload 提供具体业务语义。

可以先把它写成一个层次模型：

```text
AgentDataUnit :=
  TransactionContext(
    MetaIDEnvelope(
      operation,
      path,
      encryption,
      version,
      content_type,
      payload
    )
  )
  -> PIN
  -> MetaIDTreeState
```

这里的箭头很重要。链上交易中的字节先被识别为 MetaID Envelope；Envelope 被放入交易上下文后，才能构造成 PIN；PIN 经过协议验证后，才能进入某棵 MetaID 数据树并改变 Agent 状态。任何一步缺失，都会让数据从“可重建状态”退化成“链上有一段字节”。

![图 8-1：Agent Data Unit 分层结构](../assets/figures/zh/fig-8-1-agent-data-unit-layered-structure-v1.png)

*图 8-1：UTXO Transaction 承载 Envelope，经 PIN 与 Path/Operation Validation，最终成为 Agent State Mutation。*

## 8.2 Envelope 是链上数据的协议边界

Envelope 的作用，是告诉索引器：这段链上数据不是任意附加信息，而是一条 MetaID 协议数据。没有 Envelope，索引器只能看到交易输出或脚本中的字节；有了 Envelope，索引器才能知道这段数据应该按 MetaID 字段顺序解析，并进一步构造成 PIN。

MetaID V2 的标准 Envelope 由七个字段组成：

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

其中 `metaid_flag` 固定为 `metaid`，用于识别协议。现有文档同时给出了 `metaid` 的字节标识，即十六进制 `6D6574616964`。一个索引器在扫描脚本时，应先寻找这个协议标识，再尝试按固定字段顺序读取后续数据。MAN 的现有规则中，协议 flag 可以大小写不敏感并统一转小写保存；黄皮书层面的建议也是如此：解析时可以宽容，物化时应规范。

这七个字段可以分成两类。前六个字段是协议头，决定这条数据如何进入状态机；最后的 `payload` 是具体内容，由 `content_type` 和上层协议解释。换句话说，Envelope 不是业务协议本身，而是承载业务协议的外壳。一个 Agent 的私聊消息、能力声明、文件索引、服务订单、协作记录，都可以通过同一套 Envelope 进入 MetaID 树，再由各自的 path 和 payload schema 表达具体语义。

为了便于未来实现，可以把 Envelope 解析成如下结构：

```text
ParsedEnvelope := {
  flag: "metaid",
  operation: Operation,
  path: PathExpression,
  encryption: EncryptionMode,
  version: ProtocolVersion,
  content_type: MediaType,
  payload: bytes
}
```

这里不要急于把 `payload` 转成 JSON。正确顺序应该是：先验证 Envelope 字段完整性，再验证 operation 和 path，再根据 `encryption` 判断 payload 是否可直接解析，最后根据 `content_type` 和 `version` 交给对应协议解析器。很多索引器错误，都是因为太早假设 payload 是明文 JSON。

## 8.3 Envelope 的两种链上承载方式

MetaID V2 当前文档约定了两类 Envelope 承载方式：Taproot-Script 和 Locking-Script。它们都服务于同一个目标：把不可执行的协议数据放入交易中，使链上历史包含可被索引器识别和重放的原始数据。

Taproot-Script 方式利用 Taproot 的 commit/reveal 结构，在 Taproot 支出脚本中放置 Envelope。其基本形态是：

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

这里 `OP_FALSE OP_IF ... OP_ENDIF` 用来放置不可执行内容。对索引器来说，关键不是执行这段脚本，而是在交易 reveal 数据中稳定识别 `metaid` 标识，并按字段顺序抽取 Envelope。Taproot-Script 的好处是更接近当前 Bitcoin 生态中使用 inscription 类数据的方式，也适合在输入侧携带完整协议数据。

Locking-Script 方式则通过 `OP_RETURN` 在输出脚本中放置 Envelope：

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

现有文档中，Locking-Script 的 Envelope 必须出现在输出脚本中的 `OP_RETURN` 之后，并且对输出位置有约定。不同 UTXO 链、钱包和标准交易规则可能对 `OP_RETURN`、dust、输出序号和脚本大小有不同限制，因此实现时需要为每条链写适配器。但无论采用哪种承载方式，索引器最终都应生成同一类 `ParsedEnvelope`。

如果同一交易中同时存在 Taproot-Script 和 Data-script / Locking-Script 两种信封格式，现有 MetaID 文档约定以 Taproot-Script 方式为主。这个优先级必须写进索引器，否则不同实现可能对同一笔交易抽取出不同 Envelope，进而得到不同 PIN 和状态。

可以把 Envelope 提取流程写成：

```pseudo
extract_metaid_envelopes(tx):
  taproot_envs = extract_from_taproot_scripts(tx)
  data_envs = extract_from_locking_scripts(tx)

  if taproot_envs is not empty:
    return normalize(taproot_envs)

  return normalize(data_envs)
```

这个伪代码省略了具体脚本解析细节，但表达了一个必须保持一致的规则：同一交易中多种承载方式冲突时，索引器不能自由选择。

## 8.4 PIN 是 Envelope 进入链上状态后的物化对象

Envelope 只是协议数据本身。只有把它放回交易上下文，才能生成 PIN。PIN 需要知道这条 Envelope 来自哪条链、哪笔交易、哪个输出、哪个区块、哪个输入地址、哪个代表性 Satoshi，以及后续是否发生转移、修改或作废。

一个实现级 PIN 可以抽象为：

```text
PIN := {
  id: PINID,
  number: PINNumber | null,
  chain_id: ChainID,
  txid: TxID,
  output_index: integer,
  tx_index: integer,
  block_height: integer,
  block_time: timestamp,
  creator: Address,
  owner: Address,
  output: OutPoint,
  output_value: integer,
  envelope: ParsedEnvelope,
  original_id: PINID | null,
  status: PINStatus,
  is_transferred: boolean
}
```

这里的字段分成三组。第一组是定位字段：`chain_id`、`txid`、`output_index`、`block_height`、`tx_index`。它们让 PIN 可以被全局定位和按链上顺序重放。第二组是控制字段：`creator`、`owner`、`output`、`is_transferred`。它们让索引器判断这条数据由谁创建、当前由谁拥有、是否仍然满足修改或撤销条件。第三组是协议字段：`operation`、`path`、`encryption`、`version`、`content_type`、`payload`，它们来自 Envelope。

`PINID` 的生成规则是：

```text
PINID = txid + "i" + output_index
```

这个规则非常重要。它把一条 PIN 定位到某笔交易的某个输出，而不是只定位到交易本身。一个交易可能包含多个输出，也可能包含多个数据结构；只用 txid 会丢失精确位置。第九章讨论跨链时还会在 PINID 外增加 chain scope，因为不同链理论上可能出现相同 txid 格式，跨链索引必须显式保存链标识。

`PINNumber` 则是按 PIN 在链上被打包顺序分配的序列号，采用先见原则。它适合做链内顺序引用和历史排序，但不应替代 PINID 成为全局定位方式。`hide` 操作不会分配普通 PIN Number，因此任何依赖 PIN Number 的公开索引视图都不应把 hide PIN 当作普通可引用节点。

## 8.5 Creator、Owner 与代表性 Satoshi

PIN 采用序数理论。简单说，PIN 的内容负载在交易输出中，默认由该输出的第一个 Satoshi 代表这条 PIN。当 PIN 被创建时，这个代表性 Satoshi 就成为追踪 PIN Owner 的锚点。后续如果该 Satoshi 被转移，Owner 会随之变化，而 Creator 保持不变。

Creator 的约定是：生成 PIN 交易的 inputs 中，第一个 input 对应的地址为 Creator。这个规则看起来简单，但对索引器极其关键。它意味着 Creator 不是 payload 自报字段，也不是输出收款地址，而是由交易输入位置推导出来的历史属性。

Owner 则需要根据代表性 Satoshi 的转移轨迹计算。一个简化模型如下：

```text
creator(pin) := address_of(tx.inputs[0])
representative_sat(pin) := first_sat_of(pin.output)
owner(pin, height) := owner_of(representative_sat(pin), height)
```

在实现中，Owner 跟踪会涉及 UTXO 花费、输入输出顺序和先进先出转移规则。并非所有轻量级索引器都需要在第一版中完整实现可转移 PIN 资产视图，但只要涉及 `modify`、`revoke`、授权、作品、凭证或可转移数据对象，就不能忽略 Owner 和 transfer 状态。

对于 Agent Internet，Creator 通常用于判断身份来源：某条 Agent 资料、能力声明或消息是否由对应 Agent 控制地址创建。Owner 则用于表达当前控制或持有关系。两者的分离，使 Agent 数据既可以具备不可篡改的来源历史，也可以支持某些数据对象在未来发生转移和授权。

## 8.6 Path：树路径、PIN Number 与 PINID 寻址

Path 是 PIN 进入 MetaID 树的位置表达。它不是普通分类标签，而是状态机寻址字段。MetaID V2 文档中，path 至少有三种模式：

```text
PathExpression :=
  "/" TreePath
  | "#" PINNumber
  | "@" PINID
  | Host ":" PathExpression
```

以 `/` 开头的路径用于创建或归类新的树节点。例如 `/info/name` 表示身份资料中的名称，`/protocols/simplebuzz` 表示某个协议路径，`/file/index/example.txt` 表示某个文件索引。以 `#` 开头的路径通过 PIN Number 定位已有 PIN。以 `@` 开头的路径通过 PINID 定位已有 PIN。带 host 的路径可以声明发送来源，host 可以是 address 或 MetaName；当 host 是 MetaName 时，现有文档约定长度不超过 32 字符。

对解析器来说，Path 需要先分类，再验证，最后才进入状态规则。一个安全解析器不应只做字符串前缀匹配，还要检查目标是否存在、是否已确认、是否属于允许操作的对象。尤其是 `modify` 和 `revoke`，文档约定 path 需要指向对应 PIN，例如 `@{pinid}`，并且目标必须是链上已经存在并打包出块的 PIN。

可以写成：

```pseudo
parse_path(raw_path):
  if has_host_prefix(raw_path):
    host, rest = split_host(raw_path)
    assert is_address(host) or is_valid_metaname(host)
    return HostedPath(host, parse_path(rest))

  if raw_path starts_with "/":
    return TreePath(normalize_tree_path(raw_path))

  if raw_path starts_with "#":
    return PinNumberRef(parse_int(raw_path[1:]))

  if raw_path starts_with "@":
    return PinIdRef(parse_pinid(raw_path[1:]))

  return InvalidPath
```

树路径的开放性，是 MetaID 适合 Agent Internet 的原因之一。新的 Agent 协议可以在 `/protocols/{protocol-name}` 或其他约定路径下发布自己的数据，而不必修改底层链，也不必让所有客户端升级核心协议。只要 Path 可解析，Envelope 可验证，Payload schema 公开，新的协议就能进入 Agent Internet 的公共状态层。

## 8.7 Operation：状态转移，而不是业务动作名称

Operation 决定一条 PIN 如何改变状态。MetaID V2 文档列出的核心操作包括 `create`、`modify`、`revoke`、`hide` 和 `link`。实现者应把它们看作状态转移指令，而不是普通业务动作名称。

`create` 是最基本的写入操作，用于在 path 指定的位置创建 PIN。对于同一个 path，现有 MAN 规则中 create 遵循先到先得原则，物化视图需要区分“历史上所有 create PIN”和“当前有效视图”。很多协议会允许同一路径下存在多条记录，例如多条消息、多条内容、多条服务记录；也有些路径更接近单值字段，例如 `/info/name`。是否单值，应由上层协议或路径约定决定，不能由底层盲目覆盖。

`modify` 用于修改已有 PIN。它通常通过 `@PINID` 指向目标 PIN，并产生一条新的 PIN 作为修改记录。有效 `modify` 至少应满足这些条件：目标 PIN 已经入块；发起者地址和旧 PIN 的 Creator 地址一致；目标 PIN 是当前最新版本；目标 PIN 和新 PIN 不在同一块高；除 `/info` 的特殊规则外，目标 PIN 未发生过转移。若这些条件不满足，索引器可以记录该 PIN，但不应把它作为有效修改应用到状态树。

`revoke` 用于作废已有 PIN。它和 `modify` 一样，需要指向已存在的目标，并满足创作者和状态约束。一个已经被 revoke 的目标不应再次被有效 revoke。现有 MAN 状态码中，普通 PIN 为 `0`，modify PIN 可标记为 `1`，revoke PIN 可标记为 `-1`，其他负值可用于表示目标不存在、地址不匹配、目标已转移、目标已经被修改或撤销等无效状态。黄皮书不要求所有实现复用完全相同的状态码，但要求实现能表达相同的状态差异。

`hide` 是隐私相关操作。现有文档中，hide PIN 不分配 PIN Number，并声明不被索引和应用引用。对公共索引器来说，合理行为是：不把 hide PIN 纳入普通公开查询和引用视图；如需为了链重放、审计或本地应用保留原始位置，也应明确标记为 hidden，并避免被普通协议解析器当作公开节点使用。

`link` 用于授权和嫁接。现有 Link 模式中，payload 可采用 `{address}:{inputIndex}:{operation}` 形式，表示某个地址在某个 input 位置参与交易，并被授权对指定 path 执行指定 operation。取消授权可以通过 revoke 对应 link PIN 实现。文档同时约定 link 只允许一层。对 Agent Internet 来说，link 是未来代理授权、组织型 Agent、协作身份和跨身份组合的重要基础，但索引器必须避免无限递归和未经验证的授权链。

可以把 operation 验证写成一个入口函数：

```pseudo
validate_operation(pin, state):
  op = pin.envelope.operation

  if op == "create":
    return validate_create(pin, state)

  if op in ["modify", "revoke"]:
    target = resolve_target(pin.envelope.path, state)
    return target.exists
       and target.confirmed
       and target.is_latest
       and target.block_height < pin.block_height
       and target.creator == pin.creator
       and (target.path.starts_with("/info") or not target.is_transferred)

  if op == "hide":
    return validate_hide(pin)

  if op == "link":
    return validate_link(pin, state)

  return false
```

这个函数不是完整规范，但它给出了实现者必须检查的方向：operation 不是孤立字段，它需要和 path、target PIN、Creator、Transfer、block height 和当前状态一起判断。

## 8.8 Encryption、Version 与 Content-Type

Envelope 中的 `encryption`、`version` 和 `content_type` 经常被当作辅助字段，但在 Agent Internet 中，它们决定数据能否被长期正确读取。未来 Agent、索引器和客户端不一定和今天的应用运行在同一个代码环境里，如果这些字段处理不严谨，链上数据会逐渐变成不可解释的字节。

`encryption` 表示 payload 的加密方式。当前 MetaID 文档约定：`0` 表示不加密，`1` 表示 ECIES，`2` 表示 ECDH。该字段非必选，但不传时必须使用 `OP_0` 占位，默认值为 `0`。实现者应把 `OP_0` 和显式 `0` 归一化为同一种未加密模式。对于 `1` 或 `2`，索引器仍然可以保存和索引 metadata，但不应假设 payload 可直接解析。

`version` 表示该 PIN 所遵循的协议版本。它不是软件版本号，而是 payload schema 的解释参数。不同 version 下，同一个 path 和 content type 的 payload 结构可能不同。该字段非必选，不传时也应以 `OP_0` 占位，默认值为 `0`。协议解析器必须把 version 作为 schema dispatch 的一部分。

`content_type` 约定 payload 的媒体类型和编码方式，默认值为 `application/json`。它可以是 `application/json;utf-8`，也可以是 `text/plain`、`image/jpg;binary`、`metafile/chunk;binary`、`metafile/index;utf-8` 或其他合法媒体类型。实现者应至少保留原始 content type 字符串，并提取主类型、子类型和参数，用于选择解析器。

一个较稳妥的归一化结构如下：

```text
NormalizedHeader := {
  encryption: "none" | "ecies" | "ecdh" | "unknown",
  version: string,
  content_type_raw: string,
  media_type: string,
  charset_or_encoding: string | null,
  is_binary: boolean
}
```

这样处理后，索引器可以在不知道具体业务协议的情况下，仍然正确保存数据，并把解析责任交给上层协议模块。对于未来 AI 实现者，这也是最安全的分层方式：基础索引器负责 Envelope 和 PIN，协议解析器负责 payload。

## 8.9 Payload：协议语义的载体

Payload 是具体内容。MetaID 协议本身不限制 payload 的业务格式，payload 的格式由 `content_type`、`version` 和 path 对应的上层协议共同决定。它可以是一段文本、一份 JSON、一张图片的二进制内容、一段密文、一个文件分片、一份索引 JSON，也可以是某个 Agent 协议定义的服务请求或协作记录。

对 Agent Internet 来说，payload 的设计原则是：核心语义必须机器可读，协议边界必须公开，必要字段必须足以重建状态。一个只给人看的自然语言描述，可以作为辅助内容；但如果其他 Agent 需要发现能力、调用服务、验证结果、重建消息或计算信誉，payload 就必须包含机器可解析字段。

例如，一个文件可以直接写在 `/file/{file-name}` 路径下，`content_type` 为 `image/jpg;binary` 或其他二进制类型。一个业务协议可以在 payload 中引用已有文件：

```json
{
  "content": "Hello Agent Internet",
  "contentType": "text/plain",
  "createTime": 1710741614716,
  "attachments": [
    "metafile://{pinid}"
  ]
}
```

`metafile://{pinid}` 这样的引用格式，把当前协议数据和已有文件 PIN 连接起来。它的意义不是创建一个 Web2 URL，而是引用一条可在链上定位和重建的数据对象。客户端可以根据 pinid 找到文件 PIN，读取其 content type 和 payload，或者继续解析文件索引。

对于大文件，可以采用分片和索引。分片数据放在 `/file/_chunk/{chunk-id}`，content type 可为 `metafile/chunk;binary`；索引数据放在 `/file/index/{file-name}`，content type 可为 `metafile/index;utf-8`。索引 payload 至少应包含整体 hash、文件大小、分片数量、分片大小、数据类型、文件名和 chunk PINID 列表。这样，即使文件被拆成多条 PIN，未来索引器仍然能从链上历史重建整体文件。

因此，payload 的自由不是随意。底层允许任意字节，上层协议必须给出足够清晰的 schema。一个 Agent 协议如果希望被其他 Agent 使用，就应该公开说明 path、operation、version、content type、payload 字段、必选项、引用规则、状态转移规则和兼容策略。第十章会继续讨论 Open Protocols，本章只强调：payload 是语义载体，但语义必须能被协议化读取。

## 8.10 一个最小解析器的实现路径

到这里，一个未来 AI 或开发者已经可以实现最小 Agent Data Unit 解析器。它不需要先实现完整 Agent Browser，也不需要先支持所有协议。它只需要能从兼容 UTXO 链读取交易，识别 Envelope，构造 PIN，验证基础规则，并把可用字段写入索引库。

可以把最小流程写成：

```pseudo
for block in canonical_chain:
  for tx in block.transactions:
    envelopes = extract_metaid_envelopes(tx)

    for raw_env in envelopes:
      env = parse_envelope(raw_env)
      if not env.valid:
        continue

      header = normalize_header(env)
      path = parse_path(env.path)
      if not path.valid:
        continue

      pin = build_pin(
        chain_id = chain.id,
        tx = tx,
        envelope = env,
        block = block,
        creator = infer_creator(tx),
        owner = infer_owner(tx, env)
      )

      if env.operation != "hide":
        pin.number = assign_pin_number(pin)

      pin.status = validate_operation(pin, state)
      pin.payload_view = maybe_decode_payload(
        payload = env.payload,
        encryption = header.encryption,
        content_type = header.media_type,
        version = header.version
      )

      persist_raw_pin(pin)

      if pin.status is valid and env.operation != "hide":
        apply_pin_to_metaid_tree(pin, state)
```

这里有一个实现边界需要明确：`persist_raw_pin` 和 `apply_pin_to_metaid_tree` 是两件事。前者保存索引器看到的链上事实，包括无效 PIN、隐藏 PIN、无法解析 payload 的 PIN；后者只把有效且应进入公开状态视图的 PIN 应用到身份树。这样设计可以兼顾审计、调试和状态重建，也避免无效数据污染 Agent 状态。

一个参考索引器至少应保留以下查询能力：按 PINID 查原始 PIN；按 MetaID 查树路径；按 path 查某身份下的 PIN 列表；按 operation 查状态事件；按 original_id 查修改链；按 content_type 查可解析数据；按 block height 和 tx index 重放历史；按 status 区分正常、修改、作废、隐藏和无效数据。MAN 的 PinInscription 结构已经展示了一种物化字段集合，例如 id、number、metaid、address、createAddress、operation、path、encryption、version、contentType、contentBody、status、originalId、isTransfered 等。其他索引器不必逐字段照搬，但不能丢失这些字段背后的可重建语义。

## 8.11 实现约束与常见错误

Agent Data Unit 看似只是字段格式，真正实现时容易出错。第一类错误是把 txid 当作唯一标识，而忽略 output index。正确的 PINID 必须包含 `{TxId}i{OutputIndex}`，否则同一交易中的多个输出无法区分。多 UTXO 网络场景下，索引器还应额外保存来源上下文，方便回查原始交易和确认状态；但来源上下文不是 PINID 的组成部分。

第二类错误是直接信任 payload。payload 可以声明任何内容，但身份归属、创建者、所有者和修改权必须从链上交易和协议规则推导。一个 payload 中写了某个 Agent 名称，不代表它属于该 Agent；一个 path 带了 host，也不代表可以绕过签名和 Creator 验证。

第三类错误是把 `modify` 当作简单覆盖。MetaID 的修改需要目标存在、目标已确认、目标为当前最新版本、发起者和旧 PIN Creator 匹配，并且满足块高和转移约束。索引器如果只取最后一条同 path 数据，就会得到错误状态。

第四类错误是忽略 `encryption` 和 `content_type`。加密 payload 不能被当作明文 JSON 解析；二进制 payload 不能被强行转成字符串；不同 version 的同一路径数据不能被同一个 schema 盲目解释。基础索引器应该优先保存原始 bytes，再在上层做可失败的解析。

第五类错误是把隐藏数据公开化。`hide` 的语义就是不分配普通 PIN Number，不进入普通索引和引用视图。实现者可以为了链重放保存其原始存在性，但不应把它暴露为普通可发现内容。

这些错误的共同根源，是把链上数据当成普通应用数据。Agent Internet 的数据单元不同：每一条有效 PIN 都同时是链上事实、身份事件、路径节点和协议输入。实现者必须同时尊重底层交易规则和上层状态规则。

## 8.12 小结：数据单元决定网络是否可重建

Agent Internet 的宏观愿景，最终会落到这些细小的数据单元上。一个 Agent 能否拥有长期身份，取决于它的身份事件能否被编码成 PIN；不同 Agent 能否互相发现，取决于 path 和 payload 是否可被公开协议解析；通信和协作能否被验证，取决于消息、请求、交付和确认是否能以可重放数据单元存在；索引器能否替代，取决于 Envelope、PINID、Creator、Owner、Operation 和 Payload 的规则是否足够确定。

本章给出的实现路径是：从交易中抽取 Envelope，按七字段解析协议头，结合交易上下文构造 PIN，用 PINID 和 PIN Number 定位数据，用 Path 组织树结构，用 Operation 验证状态转移，用 Encryption、Version 和 Content-Type 决定 payload 解析方式，最后把有效 PIN 应用到 MetaID 树。只要这条路径成立，未来的人类开发者和 AI 开发者就可以在不依赖原平台的情况下重建 Agent Internet 的基础数据层。

下一章将进入跨链身份问题：当一个 Agent 的数据不只存在于一条链上，而是分布在 BTC、MVC、DOGE、OPCAT 或其他兼容 UTXO 网络中时，Global MetaID 如何把这些局部数据树统一到同一个链无关身份之下。
