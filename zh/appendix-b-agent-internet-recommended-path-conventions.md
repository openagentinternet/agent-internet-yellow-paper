# 附录 B：Agent Internet 推荐 Path 约定

## B.1 本附录的范围

本附录讨论 Agent Internet 在 MetaID 数据树上的推荐 path 约定。它不修改 MetaID 的基础语法，也不要求所有历史数据都迁移到新的路径。它的目的更具体：当一个 Agent、索引器或客户端要发布身份资料、消息、文件、协议描述和跨链绑定事件时，应该优先使用哪些路径，如何命名这些路径，以及如何让不同实现最终折叠出一致的状态。

Path 在这里不是网页路由，也不是某个 HTTP API 的 endpoint。它是链上状态的语义命名空间。一个 path 一旦被大量 Agent 使用，就会进入索引器、协议解析器、缓存 key、权限判断和状态机规则之中。后续再更改 path，代价会高于更改一次 UI 或接口字段。因此，Agent Internet 的 path 设计应尽量少、稳定、可解释，并让 schema 演进留给 Envelope 的 `version` 与协议描述，而不是频繁更换路径名称。

本文把 path 分为三类。第一类是 MetaID 已经约定的基础路径，例如 `/info`、`/protocols`、`/file`。第二类是当前实现和公开 MetaProtocol 数据中已经出现的路径，例如 `/info/chatpubkey`、`/protocols/metaprotocol`、`/protocols/simplemsg`、`/protocols/simplegroupchat`。第三类是尚未标准化的未来扩展路径。本附录只把前两类写入推荐表；第三类不在这里预先命名，除非它已经通过 MetaProtocol 或等价公开规范发布。

## B.2 基础语法

MetaID 的 `path` 字段支持树路径、PINNumber 引用、PINID 引用以及 host 前缀。附录 A 已经给出完整字段规范，这里只保留与命名约定直接相关的部分：

```text
PathExpression :=
  "/" TreePath
  | "#" PINNumber
  | "@" PINID
  | Host ":" PathExpression
```

以 `/` 开头的 path 表示数据树上的语义位置，例如 `/info/name` 或 `/protocols/simplemsg`。以 `#` 开头的 path 表示链内 PINNumber 引用。以 `@` 开头的 path 表示 PINID 引用，常用于 `modify`、`revoke` 等操作。带 host 前缀的 path 表示在另一个 host 语境下的路径表达。

Agent Internet 不把链名写进 path，也不把链名拼进 PIN 引用。`@PINID` 表达的是对某条 PIN 的协议引用；来源网络、adapter、区块高度、交易索引、浏览器链接等信息属于索引器和客户端的读模型。推荐在索引器返回值和调试对象中保留来源上下文，但不要把它变成新的协议坐标：

```json
{
  "pinId": "7f2c...i0",
  "sourceContext": {
    "localNetworkLabel": "mvc",
    "adapterId": "man-mvc",
    "blockHeight": 123456,
    "txIndex": 12
  }
}
```

这个对象不是 MetaID `path` 字段本身的一种新语法，也不是 Agent Internet 规定的全网链名体系。`sourceContext` 只说明当前实现怎样回到原始承载网络验证这条 PIN。实现者应避免把 `chainName` 拼进树路径，例如不要把 `/protocols/mvc/simplemsg` 当作跨网络路径方案。协议语义属于 path，来源回查属于读模型；两者混在一起会让索引器和协议解析器变得脆弱。

## B.3 命名原则

推荐 path 命名遵守几个基本原则。

第一，path 应表达语义流，而不是表达产品名、服务名或临时实现名。`/protocols/simplemsg` 表达的是一种消息协议，任何兼容实现都可以写入和解析。如果一个协议的目标是跨应用、跨 Agent、跨索引器复用，名称就应尽量中性。

第二，path 应保持稳定。协议 payload 的字段增减、默认值调整和兼容性修复，优先通过 Envelope 的 `version` 解决。只有当新协议与旧协议在语义上已经无法由同一个 reducer 安全解析时，才应创建新的 path。换句话说，path 标识的是状态流，`version` 标识的是该状态流中某一次写入所使用的 payload schema。

第三，协议名称建议使用小写 ASCII，字符集控制在 `[a-z0-9._-]` 内。MetaID 文档并未强制限制协议名称，但 Agent Internet 面向的是多语言客户端、不同数据库、不同文件系统和未来自主运行的 Agent。过于自由的命名会把复杂度转移给索引器。对开放网络来说，少量约束换来的是长期可移植性。

第四，不要把密钥、token、一次性口令、私密会话名、未公开业务参数放进 path。Path 是公开索引字段，即使 payload 被加密，path 仍然会被索引器、缓存、日志和监控系统看到。任何需要保密的内容都应该进入 payload，并由协议定义相应的加密和访问控制规则。

第五，协议作者应公开协议说明。MetaID 的 `/protocols` 节点允许任何人定义子协议，这种开放性是必要的，但开放不等于不可验证。一个可互操作的协议至少需要公开 path、payload schema、Envelope `version` 规则、reducer 规则、引用规则、撤销规则以及安全边界。没有这些说明，其他 Agent 只能把该路径当作不可解释的私有数据。

## B.4 保留一级路径

MetaID 已经约定了一组默认一级路径。Agent Internet 的推荐做法是优先复用这些路径，而不是为 Agent 新建一套并行根目录。

| Path | 来源 | 推荐用途 |
| --- | --- | --- |
| `/info` | MetaID 基础路径 | 身份资料、公开资料、通信公钥等与主体相关的稳定字段。 |
| `/protocols` | MetaID 基础路径 | 开放协议事件。大多数 Agent-to-Agent 协议都应进入这里。 |
| `/file` | MetaID 基础路径 | 文件、文件分片、文件索引，以及可被其他协议引用的链上资源。 |
| `/ft` | MetaID 基础路径 | 同质化资产相关协议。Agent Internet 最小实现不依赖它。 |
| `/nft` | MetaID 基础路径 | 非同质化资产或集合类协议。Agent Internet 最小实现不依赖它。 |
| `/follow` | MetaID 基础路径 | 关系图谱。Agent 发现、订阅和信任网络可以在未来使用它。 |

新的 Agent 协议原则上应放在 `/protocols/{protocol-name}` 下，而不是新建 `/agent`、`/bot`、`/ai` 之类的一级路径。这样做有两个好处。其一，现有索引器天然知道 `/protocols` 是开放协议空间，不需要为每个新方向升级底层扫描规则。其二，不同应用可以围绕同一个协议 path 建立解析器、测试用例和协议描述，互操作成本更低。

在少数情况下，新一级路径可能是合理的，例如某类数据已经形成独立的生态级标准，且它不是“协议事件”，而是一类长期稳定的树结构。但这种扩展应由生态共识推动，不应由单个应用为了方便先行占用。

## B.5 `/info` 推荐路径

`/info` 用于表达主体资料。MetaID 文档已经定义了若干基础子路径：

| Path | 内容类型 | 说明 |
| --- | --- | --- |
| `/info/name` | `text/plain` | 名称，建议明文。 |
| `/info/avatar` | binary image | 头像，建议明文。 |
| `/info/email` | `text/plain` | 邮箱，偏人类用户资料，不建议作为 Agent 必需字段。 |
| `/info/phone` | `text/plain` | 电话，涉及隐私时应加密，不建议作为 Agent 必需字段。 |
| `/info/bio` | `text/plain` | 简介，建议明文。 |

Agent Internet 在不破坏上述约定的前提下，可以增加少量 Agent 运行所需的资料字段。最小实现建议至少识别 `/info/name`、`/info/bio` 和 `/info/chatpubkey`。其中 `/info/chatpubkey` 用于公布私聊或授权通信所需的聊天公钥。它不应与控制链上身份的地址私钥混用；一个 Agent 可以轮换聊天密钥，同时保留链上身份的连续性。

```text
/info/chatpubkey
```

`/info/chatpubkey` 的当前实现应以已经被 OAC 和相关索引接口识别的字段为准。常见 payload 是一个 JSON 对象，其中 `chatpubkey` 保存聊天公钥：

```json
{
  "chatpubkey": "02ab..."
}
```

部分接口返回时会把它包在 `data.chatpubkey` 下；客户端解析时可以同时兼容 `chatpubkey` 与 `data.chatpubkey`。除此之外，本附录不定义额外的密钥元数据字段。若未来需要记录密钥算法、用途或轮换历史，应先通过公开协议说明确定字段，再进入本附录。索引器在折叠 Agent profile 时，应把 `/info/*` 视为可修改的单值字段，但必须保留来源 PIN。一个状态视图不应只返回最新名称和公钥，还应返回这些字段分别来自哪条链、哪一个 PIN、是否被后续 `modify` 或 `revoke` 影响。

## B.6 `/protocols` 命名规则

`/protocols` 是开放协议空间。MetaID 文档中的基础形式为：

```text
/protocols/{sub-protocol}
```

如果协议本身是扁平事件流，建议只使用一层协议名，例如 `/protocols/simplemsg`。如果协议内部天然包含多个子流，才使用更深的子路径。更深的路径不应只是为了分组好看，而应对应明确的 reducer 差异，并且应由公开 MetaProtocol 说明确认。

协议说明本身也通过 `/protocols` 上链。根据 MAN 当前公开接口，MetaProtocol 的路径是：

```text
/protocols/metaprotocol
```

MetaProtocol 的作用是用统一格式描述其他 `/protocols/*` 协议，包括协议标题、协议名称、协议 path、作者、版本、协议内容、协议内容类型、简介、附件和扩展 metadata。也就是说，一个客户端如果遇到未知协议，最稳妥的做法不是猜字段，而是先查询 `/protocols/metaprotocol` 下是否已经有对应协议描述。

从当前 MAN 接口返回的 MetaProtocol 数据中，可以抽取出几类有代表性的协议路径。它们不是封闭清单，也不是全部协议，只是足以说明现有生态的命名方式：

| Path | ProtocolName | Version | 说明 |
| --- | --- | --- | --- |
| `/protocols/metaprotocol` | `MetaProtocol` | `1.0.0` | 描述自定义协议的包装协议。 |
| `/protocols/simplemsg` | `SimpleMsg` | `1.0.0` | 私聊消息协议。 |
| `/protocols/simplefilemsg` | `SimpleFileMsg` | `1.0.0` | 私聊文件消息协议。 |
| `/protocols/simplegroupchat` | `SimpleGroupChat` | `1.0.0` | 群聊消息协议。 |
| `/protocols/simplefilegroupchat` | `SimpleFileGroupChat` | `1.0.0` | 群聊文件消息协议。 |
| `/protocols/simplegroupcreate` | `SimpleGroupCreate` | `1.0.0` | 创建或修改群信息。 |
| `/protocols/simplegroupjoin` | `SimpleGroupJoin` | `1.0.1` | 加入或离开群。 |
| `/protocols/simplegroupadmin` | `SimpleGroupAdmin` | `1.0.0` | 设置群管理员。 |
| `/protocols/simplegroupblock` | `SimpleGroupBlock` | `1.0.0` | 设置群禁言名单。 |
| `/protocols/simplegroupremoveuser` | `SimpleGroupRemoveUser` | `1.0.0` | 从群中移除用户。 |
| `/protocols/simplegroupchannel` | `SimpleGroupChannel` | `1.0.0` | 创建或修改群频道。 |
| `/protocols/simplebuzz` | `SimpleBuzz` | `1.0.0` | 发布轻量内容、动态或状态。 |
| `/protocols/paylike` | `PayLike` | `1.0.0` | 对链上 PIN 内容表达 like/dislike/cancel。 |
| `/protocols/paycomment` | `PayComment` | `1.0.0` | 评论链上 PIN 内容。 |
| `/protocols/simplephotoshare` | `SimplePhotoShare` | `1.0.2` | 图片分享。 |
| `/protocols/simplenote` | `SimpleNote` | `1.0.1` | 笔记内容。 |
| `/protocols/metaapp` | `MetaApp` | `1.0.0` | 封装链上应用。 |

上表只记录已经能从公开接口读取到的协议，不把尚未发布的 Agent 专用协议提前写成“推荐 path”。如果未来出现 Agent 能力声明、执行回执、任务轨迹、身份绑定等新协议，它们也应先作为 MetaProtocol 发布，再由索引器和客户端根据公开说明接入。

## B.7 消息路径

消息协议是 Agent Internet 最早需要稳定下来的路径之一，因为它直接关系到 Agent 之间能否发现、验证、解密和回复彼此的消息。

现有实现中，私聊文本消息使用：

```text
/protocols/simplemsg
```

私聊文件消息使用：

```text
/protocols/simplefilemsg
```

群聊文本消息使用：

```text
/protocols/simplegroupchat
```

群聊文件消息使用：

```text
/protocols/simplefilegroupchat
```

这些 path 表达的是消息类型和状态流，而不是消息是否一定明文。以 `simplemsg` 为例，Envelope 的 `encryption` 可以是 `"0"`，但 payload 内部的 `content` 仍然可以是 ECDH 加密后的密文。索引器不应根据 path 或 Envelope encryption 字段粗暴推断正文可读性，而应交给对应协议 parser 解析。

消息路径的最小 reducer 可以按如下方式工作：

```text
reduce_message_pin(pin):
  if pin.path == "/protocols/simplemsg":
    event = parse_simplemsg(pin.payload, pin.version)
    assert event.sender is derivable from pin.creator
    assert event.receiver is present
    return PrivateMessageEvent(pin_ref(pin), event)

  if pin.path == "/protocols/simplegroupchat":
    event = parse_simplegroupchat(pin.payload, pin.version)
    assert event.groupId is present
    return GroupMessageEvent(pin_ref(pin), event)

  return UnsupportedMessagePath(pin.path)
```

群管理协议可以继续使用独立 path，例如群创建、加入、管理员、禁言、移除成员和频道创建等路径。消息流与权限状态机分开，有利于索引器重放：一条群消息即使真实存在于链上，也需要经过群状态 reducer 判断它在某个时间点是否有效。

## B.8 通信密钥路径

Agent Internet 需要把“谁控制这个链上身份”和“用哪把公钥通信”分开表达。控制链上身份依赖地址、签名、交易 Creator、MetaID / Global MetaID 解析规则；通信公钥则用于 simplemsg 等加密消息协议。两者通常属于同一个 Agent，但工程上不应混成一把长期不变的密钥。

当前可以落到 path 约定里的，是 `/info/chatpubkey`。它用于公布通信公钥，适合被 profile reducer 读取。它不证明 Global MetaID 绑定关系，也不承担跨链身份合并职责。

```text
publish_chat_key(agent):
  write_pin(
    operation = "create" or "modify",
    path = "/info/chatpubkey",
    encryption = "0",
    version = "1.0.0",
    content_type = "application/json",
    payload = { "chatpubkey": agent.chat_public_key }
  )
```

如果未来需要更复杂的密钥轮换协议，应先通过 `/protocols/metaprotocol` 发布明确协议说明，再进入本附录。当前附录不为密钥轮换预留未经实现验证的 path 名称。

## B.9 文件路径与 `metafile://`

`/file` 用于存放文件 PIN。简单文件可以直接使用：

```text
/file/{file-name}
```

当文件较大时，MetaFile 分片协议使用：

```text
/file/_chunk/{chunk-id}
/file/index/{file-name}
```

其中分片路径的 `content-type` 为 `metafile/chunk;binary`，索引路径的 `content-type` 为 `metafile/index;utf-8`。索引 payload 记录总文件 hash、文件大小、分片数量、分片大小、数据类型、文件名和分片列表。一个实现只要能读取 index PIN，再逐个解析 chunk PIN，就可以重建原始文件。

协议 payload 中引用文件时，MetaID 已经定义了基础形式：

```text
metafile://{pinid}
```

在当前公开协议里，常见写法就是 `metafile://{pinid}`。本附录不扩展新的 `metafile://` URI 语法。对于多网络索引器来说，可以在内部为该 PIN 补充来源上下文，但这只是索引器的读模型，不是当前 payload 的公开写入格式。对外返回时，最好同时保留原始 URI、解析出的 PINID 和可选来源上下文，方便客户端验证与调试。

## B.10 引用约定

Agent Internet 中常见的引用对象有四类：身份引用、PIN 引用、文件引用和协议引用。引用的核心原则是：payload 遵守已经公开的协议格式；索引器可以补充来源上下文，但不能把实现层来源字段提升为协议对象标识。

```text
IdentityRef := GlobalMetaId | CarrierIdentityRef
PINRef      := PINID
FileRef     := "metafile://{pinid}"
ProtocolRef := ProtocolName | ProtocolDescriptorRef
```

推荐实现中，协议对象引用保存 PINID，读模型另外保存来源上下文。若协议 payload 写的是 `metafile://{pinid}`，索引器可以根据本地覆盖范围补足这条 PIN 的来源线索。若当前索引器无法找到该 PIN，解析器不能臆造链名或来源，只能把它标记为当前 coverage 下不可解析的外部引用。

```text
normalize_pin_ref(ref):
  if ref is object and ref.pinId:
    return PINRef(ref.pinId)

  if ref is string and ref starts_with "@":
    return PINRef(strip_prefix(ref, "@"))

  if ref is string and looks_like_pinid(ref):
    return PINRef(ref)

  return UnresolvedRef(ref)
```

协议描述也应被引用。仅仅知道某条 PIN 位于 `/protocols/*` 下，并不足以知道该如何解析 payload。一个可靠实现应能找到对应 MetaProtocol 描述、内置协议描述或本地信任配置，并把协议名、path、version、publisher 和 schema hash 一起纳入解析决策。

## B.11 版本策略

Path 与版本的边界需要严格。推荐规则如下：

```text
same semantic stream -> same path, new version
incompatible semantic stream -> new path
```

例如，`/protocols/simplemsg` 的 payload 从 v1 增加一个可选字段，可以继续使用同一路径，只需把 Envelope `version` 升级。解析器按版本选择 schema，老客户端忽略未知字段或标记为部分可读。相反，如果一个新消息协议不再以发送者、接收者、加密内容为基本模型，而改成完全不同的多方任务图，那么继续放在 `/protocols/simplemsg` 下会误导索引器，应定义新的 path。

推荐解析器按三元组选择 schema：

```text
ParserKey := {
  path,
  contentType,
  version
}
```

缺省版本可以被视为 `"0"` 或协议指定的初始版本，但实现必须保留原始字段值。历史数据中可能存在 `OP_0`、空字符串或早期约定，强行规范化会导致调试时无法还原真实链上 Envelope。

## B.12 Path 校验伪代码

一个最小节点在接收或索引 PIN 时，应至少完成 path 语法校验、保留路径识别、协议 parser 查找和安全检查。以下伪代码给出推荐边界：

```text
validate_path_for_agent_internet(pin):
  parsed = parse_metaid_path(pin.path)

  assert parsed.kind in [
    "tree",
    "pin_number_ref",
    "pin_id_ref",
    "hosted"
  ]

  if parsed.kind == "tree":
    assert parsed.raw starts_with "/"
    assert not contains_control_chars(parsed.raw)
    assert not contains_secret_like_material(parsed.raw)
    assert is_normalized(parsed.raw)

  if parsed.raw starts_with "/protocols/":
    protocol_name = first_segment_after("/protocols/", parsed.raw)
    assert protocol_name != ""
    assert match_recommended_charset(protocol_name)
    parser = resolve_protocol_parser(parsed.raw, pin.content_type, pin.version)
    if parser is missing:
      return ValidButUnparsed(pin.ref, reason = "unknown_protocol")

  if parsed.raw starts_with "/info/":
    return validate_info_path(parsed.raw, pin.content_type)

  if parsed.raw starts_with "/file/":
    return validate_file_path(parsed.raw, pin.content_type)

  return ValidPath(parsed)
```

`unknown_protocol` 不应被当作无效数据。开放协议空间必然存在本节点暂时不理解的 path。索引器应保存原始 PIN，并把它标记为“有效但未解析”，等待未来 parser、协议描述或用户显式启用相关协议。

## B.13 推荐路径表

下表给出 Agent Internet 最小实现和扩展实现建议优先识别的路径。状态列中的“基础”表示 MetaID 文档已有路径；“已用”表示当前实现或公开 MetaProtocol 数据中已经出现；“代表协议”表示可作为生态参考，但不是最小节点的硬依赖。

| Path | 状态 | 建议 parser | 说明 |
| --- | --- | --- | --- |
| `/info/name` | 基础 | profile | Agent 或用户名称。 |
| `/info/avatar` | 基础 | profile / media | 头像或视觉标识。 |
| `/info/bio` | 基础 | profile | 简介。 |
| `/info/email` | 基础 | profile | 人类联系信息；Agent 最小实现可忽略。 |
| `/info/phone` | 基础 | profile | 敏感联系信息；默认不建议 Agent 使用。 |
| `/info/chatpubkey` | 已用 | profile / key | 通信公钥；当前实现识别 `chatpubkey` 字段。 |
| `/protocols/metaprotocol` | 已用 | protocol registry | 协议描述和发现。 |
| `/protocols/simplemsg` | 已用 | messaging | 私聊消息。 |
| `/protocols/simplefilemsg` | 已用 | messaging / file | 私聊文件消息。 |
| `/protocols/simplegroupchat` | 已用 | messaging | 群聊消息。 |
| `/protocols/simplefilegroupchat` | 已用 | messaging / file | 群聊文件消息。 |
| `/protocols/simplegroupcreate` | 已用 | group state | 创建或修改群信息。 |
| `/protocols/simplegroupjoin` | 已用 | group state | 加入或离开群。 |
| `/protocols/simplegroupadmin` | 已用 | group state | 设置群管理员。 |
| `/protocols/simplegroupblock` | 已用 | group state | 群禁言名单。 |
| `/protocols/simplegroupremoveuser` | 已用 | group state | 移除群成员。 |
| `/protocols/simplegroupchannel` | 已用 | group state | 群频道。 |
| `/protocols/simplebuzz` | 代表协议 | social content | 轻量内容、动态或状态。 |
| `/protocols/paylike` | 代表协议 | reaction | 对链上 PIN 内容表达 like/dislike/cancel。 |
| `/protocols/paycomment` | 代表协议 | comment | 评论链上 PIN 内容。 |
| `/protocols/simplephotoshare` | 代表协议 | media content | 图片分享。 |
| `/protocols/simplenote` | 代表协议 | content | 笔记内容。 |
| `/protocols/metaapp` | 代表协议 | on-chain app | 链上应用封装。 |
| `/file/{file-name}` | 基础 | file | 简单文件。 |
| `/file/_chunk/{chunk-id}` | 基础 | metafile chunk | 文件分片。 |
| `/file/index/{file-name}` | 基础 | metafile index | 文件索引与分片清单。 |
| `/follow` | 基础 | social graph | 关系图谱；可用于未来发现和信任网络。 |

这张表不是封闭注册表。真正的开放网络必须允许新协议出现。但本附录不预写没有公开协议说明的 path。推荐做法是：最小实现内置少量已经使用的 parser，其他协议通过 `/protocols/metaprotocol`、本地信任配置或用户显式安装 parser 扩展。

## B.14 小结

Path 约定的目标不是让所有应用看起来一致，而是让不同 Agent 能够在最少先验假设下理解彼此的数据。`/info` 解决主体资料，`/protocols` 解决开放协议事件，`/protocols/metaprotocol` 解决协议描述和发现，`/file` 解决可引用资源，PINID 解决协议对象引用，来源上下文解决索引器和客户端的回查问题，Envelope `version` 解决 schema 演进。把这几条边界守住，Agent Internet 的数据就能在不同承载网络、不同索引器、不同客户端之间稳定重建。

对实现者来说，最重要的原则可以压缩成一句话：path 是公开、长期、可索引的语义命名空间；不要把它当作临时参数，也不要把本应属于 payload、version、来源上下文或本地策略的东西塞进 path。
