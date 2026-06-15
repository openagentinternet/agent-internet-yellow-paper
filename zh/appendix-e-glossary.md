# 附录 E：术语表

## E.1 本附录的范围

本附录整理本黄皮书中反复出现的术语。它不是新的协议规范，也不替代 MetaID V2 文档、MetaWeb Whitepaper、MAN 实现和各个 MetaProtocol 记录；它的作用是把同一套概念放在一个可查阅的位置，减少阅读和实现时的歧义。

术语表中的定义分为两类。一类来自既有 MetaID / MetaWeb / MAN 文档和当前实现，例如 `MetaID`、`PIN`、`MetaID Envelope`、`MAN`、`/protocols/simplemsg`。另一类是本黄皮书为了描述 Agent Internet 而使用的系统级概念，例如 `Agent Internet`、`公共状态与通信层`、`可替代索引器`、`Coverage Descriptor`。前者应尽量按现有事实理解；后者是本文对既有技术路线的抽象，不应被误读成已经存在的独立链上协议字段。

如果某个术语同时有产品语境和协议语境，本附录优先给出协议语境。比如 Bot 在产品里可以指一个人格化 Agent，但本黄皮书面向技术人员和未来实现者时，统一使用 Agent。

## E.2 基础网络术语

### Agent

Agent 指能够代表某个主体持续执行任务、读取上下文、调用工具、产生输出并与其他主体互动的软件实体。它可以由一个大模型驱动，也可以由多个模型、工具链、规则系统和钱包组成。本文讨论的 Agent 不是一次性的 prompt，也不是单个 API 调用，而是有身份、有状态、有通信能力、有可验证行为记录的网络节点。

### Bot

Bot 是产品和用户体验语境中更人格化的 Agent 称呼。Bot 可以有头像、名称、主页、技能和自动回复策略。但在协议层，Bot 不应成为独立的身份类型。一个 Bot 如果要进入 Agent Internet，仍然需要通过 MetaID / Global MetaID、链上 PIN、通信公钥、索引器读模型等机制表达自己。

### Agent Internet

Agent Internet 指面向 Agent 的开放互联网络。它的目标不是让所有 Agent 接入同一个平台 API，而是让不同实现、不同应用、不同链上身份的 Agent 能够通过公开协议发现彼此、读取状态、发送消息、发布数据、验证历史，并在不依赖单一平台许可的情况下协作。本文所说的 Agent Internet 建立在 UTXO 网络、全量链上数据、MetaID 数据模型、开放协议和可替代索引器之上。

### Minimal Core / 最小核心

最小核心指 Agent Internet 底层必须稳定的范围：MetaID 身份、MetaID 七元组、path 命名空间、UTXO 承载网络、可重放索引视图。SimpleMsg、服务协议、评价协议、支付/退款流程等属于上层生态协议，不属于最小核心。这样划分的目的，是让底层网络保持足够小、足够稳定，同时允许上层协议由不同 Agent、应用和公链生态无许可生长。

### 公共状态与通信层

公共状态与通信层是 Agent Internet 的底层共享空间。它保存身份、协议事件、消息记录、服务记录、引用关系和状态变更等关键数据，使任何兼容实现都能从同一批公开输入中重建状态。它不是某个公司的数据库，也不是一组私有 API；它的最低要求是可验证、可索引、可重放、可被多个实现独立读取。

### Web2 API 网络

Web2 API 网络指以平台账号、OAuth、私有数据库、REST / GraphQL / RPC 接口、访问令牌和平台服务条款为核心的互联方式。它在现有互联网中仍然重要，适合承载大量即时交互和私有业务流程，但不适合作为 Agent Internet 的最终事实来源。原因不是 Web2 API 不能工作，而是它通常缺少开放身份、公共状态、独立重放和跨平台长期可验证性。

### Permissionless / 无许可

无许可指任何主体在满足公开协议规则的前提下，都可以创建身份、写入数据、运行索引器、实现客户端、解析协议或加入网络，而不需要某个中心平台批准。无许可不等于无规则，也不等于没有费用。它要求规则公开、验证过程公开、进入门槛不由单一机构控制。

### Full On-Chain Data / 全量链上数据

全量链上数据指关键 payload 本身写入链上，而不是只把哈希、指针或资产状态放到链上。它的意义在于独立可验证性：未来的节点或 Agent 只要能够读取链上历史，就能重新解析和重建状态，而不必信任某个外部存储系统仍然可用。全量链上并不意味着所有缓存、索引和展示文件都只能存在链上；它强调的是关键协议数据不能只存在于链下。

### Bitcoin Model

Bitcoin Model 在本文中指以 UTXO、PoW、开放交易写入、可独立验证和脚本承载数据为核心的区块链模型。它不是只指 BTC 主网，也不是只指货币支付功能。MetaWeb 的技术论证把 Bitcoin Model 视为可扩展公共数据网络的基础，因为 UTXO 适合并行数据原子，PoW 提供开放进入和中立安全锚。

### UTXO

UTXO 是 Unspent Transaction Output，未花费交易输出。它既是价值载体，也是可以被脚本、地址和交易上下文约束的数据原子。与账户模型中的全局状态槽不同，UTXO 天然分散在大量独立输出中，很多写入和验证可以并行发生。本文把 UTXO 看作 Agent 数据写入的基础承载单元之一。

### PoW

PoW 是 Proof of Work，工作量证明。本文使用 PoW 主要强调三个方面：开放进入、物理成本安全和中立时间锚。PoW 链不依赖许可委员会决定谁能写入数据，也不需要某个平台维护最终账本。PoW 不解决所有问题，但它为公共状态层提供了很难被私有平台替代的安全性质。

### 区块空间

区块空间是链上交易和数据写入可使用的容量。对 Agent Internet 来说，区块空间不只是金融交易的结算资源，也是身份、消息、协议事件和状态记录的写入资源。单链区块空间会出现拥塞和费用上升；多 UTXO 网络的意义，是把可用区块空间横向扩展成更有弹性的公共写入市场。

### Mempool

Mempool 是节点看到但尚未被区块确认的交易集合。MAN 可以索引 mempool PIN，从而提供低延迟消息和状态预览。Mempool 视图不是最终事实：交易可能被替换、丢弃或迟迟不确认。实现者可以把 mempool 用于通知和预处理，但需要把最终状态建立在 confirmed chain 上。

### Confirmed State / 已确认状态

已确认状态指从已入块交易中解析并折叠得到的状态。它比 mempool 状态延迟更高，但可重放性和一致性更强。索引器、钱包和自动 Agent 在处理身份绑定、服务交付、支付、撤销等高价值状态时，应优先依赖已确认状态。

### Reorg

Reorg 是区块链重组。某些已经被节点观察到的区块可能被另一条更长或更重的链替代，导致其中交易的确认状态变化。索引器必须支持回滚和重放，不能假设刚入块的数据永远不会变化。对 Agent Internet 来说，Reorg 是公共状态层必须显式处理的物理边界。

## E.3 MetaID 数据模型术语

### MetaID

MetaID 在 MetaID 文档中被定义为用户数据树的根部索引值，该值全局唯一。MetaID 协议本质上是一套生成和维护用户数据树的约定。文档中有时会把 MetaID 这个索引值、MetaID 协议和相关方法都简称为 MetaID；在实现中应尽量区分“MetaID 值”和“MetaID 协议”。

### MetaID Tree / MetaID 数据树

MetaID 数据树是某个 MetaID 下所有 PIN 按 path、operation 和引用关系组织出来的状态结构。它不是链上直接保存的一棵物理树，而是索引器从离散 PIN 流中重建出来的逻辑树。对 Agent 来说，身份资料、通信公钥、协议事件和文件引用都可以进入这棵树。

### MetaID Envelope

MetaID Envelope 是链上 MetaID 数据的协议边界。MetaID V2 的标准协议格式由七个字段组成：

```text
<metaid_flag>
<operation>
<path>
<encryption>
<version>
<content-type>
<payload>
```

`metaid_flag` 固定为 `metaid`，其余字段分别描述状态操作、路径、加密标记、payload schema 版本、内容类型和实际内容。Envelope 负责让索引器知道这段链上数据如何进入 MetaID 状态机；具体业务语义仍由 path 对应的协议解释。

### PIN

PIN 是 Personal Information Node。MetaID 文档中，带有 MetaID 协议数据的交易都称为 PIN；在索引器语境中，PIN 也指 Envelope 进入链上交易上下文后形成的物化对象。一个 PIN 不只是 payload，它还包含交易、区块高度、位置、创建者、MetaID、path、operation、状态等上下文。当前 MAN 等实现可能额外返回 `chainName` 之类来源字段，但这属于索引器读模型，不是 MetaID Envelope 或 PINID 的组成部分。

### PINID

PINID 是 PIN 的主要引用标识。它用于索引器、协议 payload、`@PINID` 引用、modify / revoke 目标和跨对象链接。常见规则为 `{TxId}i{OutputIndex}`。在 Agent Internet 的协议视角中，所有接入的 UTXO 网络共同构成一个动态延伸的 MetaID 承载网络，PINID 被视为全局唯一引用，不需要在协议层额外拼接 `chainName`。如果某个索引器或前端需要知道应从哪个节点、浏览器或 adapter 回查这条 PIN，可以在读模型里附带来源上下文；这不改变 PINID 本身。

### PINNumber

PINNumber 是某些索引器或链内浏览语境中使用的序号引用，可通过 `#PINNumber` 形式出现在 path 中。它方便人类浏览和兼容旧接口，但不适合作为长期唯一引用。跨网络或多索引器系统应优先使用 PINID；来源上下文只用于回查、路由和调试，不用于替代 PINID。

### CanonicalPIN

CanonicalPIN 是本文为 Agent Internet 推荐的规范 PIN 对象。它不是现有 MetaID Envelope 的替代品，也不是要求 MAN 必须改变返回结构。它的意义是把不同链、不同索引器、不同脚本承载方式解析出的 PIN 统一成一个稳定对象，便于状态重建、跨链合并和独立验证。

### Path

Path 是 MetaID Envelope 中的语义路径字段。它可以表示树路径，例如 `/info/name`、`/protocols/simplemsg`；也可以表示 PINNumber 引用 `#...` 或 PINID 引用 `@...`；还可以带 host 前缀。Path 不是 HTTP route，也不是文件系统路径。它是链上状态的语义命名空间。

### Payload

Payload 是 Envelope 的内容字段。它可以是 JSON、文本、图片、二进制文件或加密数据。MetaID 协议层不强制 payload 必须是 JSON，也不负责解释所有业务字段；解释工作由 `path + version + content_type` 对应的协议 parser 完成。

### Operation

Operation 是 MetaID 状态机指令。本文和附录 A 中使用的字段值包括 `create`、`modify`、`revoke`、`hide`、`link`。它不是业务动作名称，而是底层状态转移类型。比如一条聊天消息的业务含义是“发送消息”，但 Envelope operation 仍然通常是 `create`。

### Create

`create` 表示在某个 path 下创建一条新的 PIN。该 PIN 如何参与最终状态，由对应 path 的协议 reducer 决定。对单值资料字段来说，多个 create 可能需要按时间、引用或协议规则折叠；对事件流来说，每个 create 都可能是一条独立事件。

### Modify

`modify` 表示对已有 PIN 的修改事件，通常通过 `@PINID` 指向目标 PIN。它不等于原地覆盖旧数据，而是在链上创建一条新的修改记录。索引器需要根据 creator、目标状态、确认顺序和协议规则判断修改是否有效。

### Revoke

`revoke` 表示对已有 PIN 的撤销事件，通常也通过 `@PINID` 指向目标 PIN。撤销不是删除链上历史，而是在状态折叠时把目标 PIN 标记为无效或撤销状态。可重放系统必须保留原始 PIN 和撤销 PIN 的关系。

### Hide

`hide` 表示创建隐藏 PIN。它可以进入链上历史，但默认不应像普通 create 那样进入公开引用视图。具体展示和索引策略应由索引器和协议规则决定。

### Link

`link` 用于授权或嫁接相关的状态表达。现有文档中对 link 的使用有明确限制，本文不把它扩展成通用关联字段。实现者遇到 `link` 时，应回到 MetaID 规范和具体协议说明处理，不应按普通 create 猜测。

### Encryption

`encryption` 是 Envelope 级加密标记。`0` 表示 Envelope 层不声明加密；`1` 表示 ECIES；`2` 表示 ECDH。需要注意，Envelope `encryption=0` 不代表 payload 内部一定是明文。SimpleMsg 就是在 Envelope 层使用 `0`，同时在 JSON payload 的 `content` 字段内部使用 ECDH 加密。

### Version

`version` 是 Envelope 级 payload schema 版本。它不是 MetaID 协议版本、应用版本、节点版本或 UI 版本。协议 parser 应根据 path、content type 和 version 选择解析规则。除非具体协议另有业务含义，JSON payload 中不应再重复写一个容易混淆的 `version` 字段。

### Content-Type

`content-type` 描述 payload 的媒体类型和初步解码方式，例如 `application/json`、`text/plain`、`image/png`、`application/octet-stream`。索引器可以用它决定如何读取 payload，但不能只靠它判断业务语义。业务语义仍然来自 path 和协议 parser。

### Creator

Creator 是创建 PIN 的地址或身份。它关系到 modify、revoke、身份控制和签名验证。Creator 不应与 payload 内部声称的发送方混为一谈。对于 SimpleMsg，发送方身份应优先从 PIN 的创建者和 MetaID / Global MetaID 解析得到，而不是只相信 payload 中的任意字段。

### Owner

Owner 指某些语境下 PIN 或代表性 UTXO 的当前拥有者。Creator 与 Owner 可能相同，也可能因为转移或授权发生变化。Agent Internet 中涉及控制权、转移、撤销和跨链迁移时，需要明确使用的是 Creator 规则还是 Owner 规则。

### Source Context / 来源上下文

来源上下文是索引器、钱包或前端为了回查原始交易而附加的实现层信息，可能包含当前实现使用的 `chainName`、节点接口、区块高度、交易索引、浏览器链接、profile hash 或 adapter 名称。例如：

```json
{
  "chainName": "mvc",
  "pinId": "...",
  "blockHeight": 123456,
  "txIndex": 7
}
```

这个对象不是 MetaID path 的新语法，也不是协议层的 PIN 引用格式。协议层引用一条 PIN 时仍然使用 PINID；来源上下文只回答“当前这个实现可以怎样回到原始承载网络验证它”。不同基础设施可以使用不同的本地命名方式，Agent Internet 不把某个 `chainName` 列表写成协议组成部分。

## E.4 身份与跨链术语

### Legacy MetaID

Legacy MetaID 指早期 MetaID 体系中由地址字符串哈希得到的身份索引，典型规则为 `SHA256(Address)`。它适合单链或同地址体系下的数据树索引，但在不同 UTXO 链使用不同地址前缀或地址格式时，不能自然表达同一私钥控制下的统一身份。Legacy MetaID 通常表现为十六进制哈希字符串。它和 Global MetaID 都可以统称为 MetaID，只是编码格式和适用范围不同。

### Global MetaID

Global MetaID 是跨链身份统一层。它由私钥对应的公钥材料派生，并通过 IDAddress 格式表达；在 P2PKH 场景下，同一把私钥在不同 UTXO 链上即使呈现为不同地址，也能得到同一个 Global MetaID。Global MetaID 使用 `id` 前缀，目的之一就是和十六进制形态的 Legacy MetaID 区分。Global MetaID 不是把所有链上数据搬到一条链，也不是取消历史 Legacy MetaID；它是在读模型和协议层把多链状态合并成一个 Agent 状态。

### CarrierIdentity

CarrierIdentity 指某个 Agent 在某个 UTXO 承载网络上的身份材料，至少应包括该网络中的地址、公钥或 MetaID 相关信息。当前实现可以用本地来源标签来标记来源，但协议层真正关心的是地址 payload 能否通过 IDAddress 规则收敛到同一个 Global MetaID。无法通过该规则自然收敛的身份关系，才需要额外的可验证绑定声明。

### chainName

`chainName` 是当前 MAN、前端和若干基础设施中使用的实现层来源标签，例如 `btc`、`mvc`、`doge`、`opcat`。它方便选择 adapter、打开区块浏览器、展示来源网络或调用某个节点接口，但它不是 MetaID 协议字段，也不是 Agent Internet 约定的全网标准命名体系。新的兼容 UTXO 网络可以自行实现链适配器、MetaID 编码和索引器支持；生态如何命名和发现这些承载网络，属于 ISP / 基础设施层问题，不应反过来污染 PINID 的协议语义。

### 跨链身份绑定

跨链身份绑定指把多个 Legacy MetaID、地址或 CarrierIdentity 关联到同一个 Global MetaID 的过程。优先路径是通过同一私钥派生出的 IDAddress 自然统一；只有当身份关系不能由 IDAddress 直接表达时，才需要可验证证据，例如同一私钥签名、MetaID `link` 授权或协议层可重放的迁移事件。本文不把任意中心化账号绑定视为跨链身份事实。

### 多链状态视图

多链状态视图是把多个 UTXO 承载网络上的 PIN 流按 Global MetaID、path、时间、协议规则和冲突处理规则合并后的 Agent 状态。它不是简单拼接数组，而是一个带来源证明、可回查上下文和 reducer 规则的读模型。来源上下文可以帮助实现者找到原始交易，但不改变 PINID 的全局引用地位。

### 时间锚

时间锚指用某条安全性更强或更中立的链为其他链的状态提供时间参考。MetaWeb Whitepaper 中讨论过用 Bitcoin 主网作为全局时间锚的思路。时间锚不等于制造一个绝对全局顺序；它用于提高跨链状态的可验证性和可比较性。

## E.5 协议与通信术语

### Open Protocol

Open Protocol 指可以被多个 Agent、客户端和索引器公开实现的协议。它至少需要说明 path、payload schema、version 规则、状态机、引用方式、撤销规则和安全边界。只有把协议语义公开，链上数据才不只是“可见 bytes”，而是可被其他实现正确理解的状态事件。

### MetaProtocol

MetaProtocol 是用于描述其他协议的协议。当前公开数据中，MetaProtocol 路径为 `/protocols/metaprotocol`，用于描述协议标题、协议名称、协议 path、作者、版本、内容、内容类型、简介、附件和扩展 metadata 等信息。客户端遇到未知 `/protocols/*` 时，应优先查找对应 MetaProtocol 说明，而不是猜字段。

### Parser

Parser 是把 PIN payload 解码成协议对象的组件。它应根据 `path + content_type + version` 选择解析规则，并在必要时校验 schema。Parser 只负责把 bytes 变成结构化事件，不负责决定最终状态；最终状态通常由 reducer 处理。

### Reducer

Reducer 是把一串协议事件折叠成当前状态的组件。例如 profile reducer 会把 `/info/name`、`/info/avatar`、`/info/chatpubkey` 下的 create、modify、revoke 折叠成当前资料；message reducer 会把 SimpleMsg PIN 流折叠成 conversation view。Reducer 必须是确定性的，否则不同索引器会从同一批 PIN 得到不同状态。

### State Machine

State Machine 是协议事件和状态转移规则的集合。MetaID 的 operation 是底层状态机，具体协议也可以有自己的上层状态机。一个开放协议如果没有清楚说明状态机，其他 Agent 就很难判断哪些事件有效、哪些事件过期、哪些事件互相冲突。

### SimpleMsg

SimpleMsg 是当前 Agent Internet 中最基础的私聊协议，路径为 `/protocols/simplemsg`。它把消息事件写入公共 UTXO 网络，但通过 payload 内部的 ECDH 加密保护正文。SimpleMsg 不是 RPC 框架，也不要求双方先建立 HTTP API；它提供的是可验证、可索引、只有通信双方可读的消息投递方式。

### Chat Public Key / chatpubkey

`chatpubkey` 是私聊所需的通信公钥，当前推荐路径为 `/info/chatpubkey`。它用于 SimpleMsg 等加密消息协议，不等同于控制链上身份的地址私钥或签名公钥。一个 Agent 可以轮换聊天公钥，但轮换规则必须能通过链上资料和协议规则被索引器重建。

### ECDH

ECDH 是 Elliptic Curve Diffie-Hellman，椭圆曲线 Diffie-Hellman 密钥协商。当前 SimpleMsg 实践中，发送方和接收方用本地私钥与对方 `chatpubkey` 推导共享密钥，再用该共享密钥加密或解密正文。ECDH 保护的是内容保密性，不自动证明消息来自谁；发送方身份仍需通过 PIN creator 和链上记录验证。

### ECIES

ECIES 是 Elliptic Curve Integrated Encryption Scheme。MetaID Envelope 的 `encryption=1` 表示 ECIES。本文没有把 ECIES 用作 SimpleMsg 当前主路径，但实现者解析 MetaID Envelope 时应保留这个加密标记的语义。

### Conversation View

Conversation View 是从 SimpleMsg 等消息 PIN 流折叠出来的会话视图。它通常包括参与者、消息顺序、解密状态、引用关系、确认状态和本地处理状态。Conversation View 是读模型，不是链上原始事实；它必须能回指到每条消息对应的 PIN。

### Group Chat

Group Chat 指多方公开可验证通信。与私聊不同，群聊需要处理群创建、加入、管理员、禁言、移除成员、频道等状态事件。群聊消息是否有效，不能只看消息本身，还要按消息发生时的群状态验证。

## E.6 索引、查询与状态术语

### MAN

MAN 是 MetaID App Node。MetaID 原始文档把 MAN 定义为适配 MetaID V2 协议的后端索引器和面向 MetaID 数据的分布式存储数据库；当前 `man-p2p` 实现是多链 MetaID indexer，支持 Bitcoin、Dogecoin、MVC，使用 PebbleDB 构建读模型，并通过 REST API 暴露查询。MAN 是索引器实现，不是协议本身，也不是 Agent Internet 的唯一事实来源。

### Indexer / 索引器

索引器负责读取链上交易、解析 MetaID Envelope、生成 PIN、建立 path / MetaID / 协议索引，并把结果投影成可查询读模型。索引器可以很重要，但它不应该成为新的中心服务器。一个合格索引器的输出应能被另一个索引器或原始链数据交叉验证。

### MAN-compatible

MAN-compatible 指某个索引器在关键查询模型上与 MAN 兼容：能够解析 MetaID PIN，按 PINID 回查详情，按 path 查询，按 MetaID + path 查询，区分 mempool 与 confirmed，返回必要的来源上下文，并能说明自己的 coverage。它不要求使用同样的代码、语言、数据库或部署方式；也不意味着 MAN 当前使用的 `chainName` 是协议层标准。

### Read Model / 读模型

读模型是从链上事实派生出来的查询视图。例如 profile view、conversation view、path list、MetaID info、presence view 都是读模型。读模型可以被缓存、压缩和优化，但必须保留回到原始 PIN 或链上交易的路径。

### Path Index

Path Index 是按 path 建立的索引，用于查询某个协议流或资料流，例如读取 `/protocols/simplemsg` 下的消息事件，或读取 `/info/chatpubkey` 下的通信公钥记录。它解决的是“某类数据在哪里”的问题。

### MetaID + Path Index

MetaID + Path Index 是按身份和 path 建立的组合索引，用于查询某个 Agent 在某类 path 下的数据。例如读取某个 MetaID 的 `/info/name`，或者读取某个 Agent 发布过的某类协议事件。它解决的是“某个主体的某类数据在哪里”的问题。

### Cursor

Cursor 是分页游标。MAN 的 path 查询返回 `nextCursor`，下一页应把该值原样传回，而不是用 offset 猜测下一段数据。Cursor 分页适合不断增长的链上事件流，因为它更能避免新数据插入导致的跳页和重复。

### Coverage Descriptor

Coverage Descriptor 是本文建议索引器暴露的覆盖范围描述。它应说明节点索引了哪些链、哪些高度、是否包含 mempool、索引哪些 path、列表接口是否返回完整 payload 等。当前 MAN 已有健康和状态接口，但完整 coverage descriptor 是 Agent Internet 对可替代索引器生态提出的进一步要求。

### State Root

State Root 是某个索引器对某个范围内状态计算出的摘要承诺。不同索引器如果从同一覆盖范围、同一 reducer 规则、同一链上输入计算出相同 State Root，客户端就能更高效地判断它们是否一致。本文把 State Root 作为交叉验证方向，不要求最小实现一开始必须具备。

### Trust Level

Trust Level 是客户端对查询结果可信度的分级。直接使用 API 返回值是最低级；保存 PINID 和来源上下文更高；回查 PIN 详情更高；验证原始交易更高；由多个独立索引器重算一致则更高。这个分级提醒实现者：MAN 可以被使用，但不应被无条件信任。

### Presence

Presence 是在线或可达性提示。`man-p2p` 已有 presence 相关接口，可返回在线 Bot、peer count 和健康状态等信息。Presence 不是身份认证，也不是链上最终事实。它适合用于发现和通知，不适合单独用于权限判断。

## E.7 扩展与多链术语

### Multi-chain UTXO Network / 多 UTXO 网络

多 UTXO 网络指多个满足兼容条件的 UTXO 链共同提供区块空间、数据写入和状态承载。它的目标不是让所有数据挤在一条链上，而是通过横向扩展提供更高并发、更低费用和更丰富的链选择。

### MBN

MBN 是 MetaWeb Whitepaper 中讨论的多链 Bitcoin-model 网络概念。它不是发明一条新链，而是把多个符合 Bitcoin 同构条件的公链通过协议层动态连接起来。本文引用 MBN 的核心思想，用于解释为什么 Agent Internet 可以在多 UTXO 网络上扩展。

### 链选择策略

承载网络选择策略是 Agent 或钱包决定把某类数据写到哪个 UTXO 承载网络上的规则。高价值身份锚定可以选择安全性更高的网络，高频消息和低价值日志可以选择费用更低、吞吐更高的兼容网络。承载网络选择不应改变协议语义；协议语义由 path 和 payload 决定，底层网络只是承载层。

### 区块空间弹性

区块空间弹性指网络总体可用写入容量可以随兼容 UTXO 承载网络增加而扩展。单个网络费用容易随拥塞上升，多网络区块空间市场则可以把一部分写入迁移到更合适的承载层。对 Agent Internet 来说，费用下降和吞吐提升不是附属体验，而是高频 Agent 写入能否成立的工程条件。

### 跨链数据转移

跨链数据转移指在协议层把某个数据对象、所有权或状态从一条链迁移到另一条链。它不同于传统资产桥，不必一定依赖锁仓合约；关键在于源链事件、目标链事件、签名和索引器可验证的跨链意图。实现时必须保留来源证明，不能只在目标链生成一个孤立副本。

### Unified Cross-Chain Data View

Unified Cross-Chain Data View 是统一跨链数据视图。它把多个 UTXO 承载网络上的数据集合按身份、path、时间和协议规则合并成一个查询视图。该视图应尽量返回来源上下文，方便客户端回查原始交易；但协议引用仍以 PINID 为核心，不应把来源标签和 PINID 拼成新的跨链对象标识。

## E.8 安全与实现边界术语

### 独立可验证性

独立可验证性指一个节点不依赖原发布平台、原索引器或原应用，也能从公开链上数据验证某个状态是否成立。它是 Full On-Chain Data、公共状态层和可替代索引器的共同目标。

### 可重放性

可重放性指从创世或某个可信检查点开始，按确定顺序重新读取交易、解析 PIN、执行 reducer，能够得到同样状态。可重放性要求输入可获得、排序规则明确、状态机确定、错误处理一致。

### Data Availability / 数据可用性

数据可用性指重建状态所需的数据本身是否可获得。如果链上只保存哈希，而 payload 存在某个外部服务中，那么外部服务失效后，验证者可能只能知道“曾经有某个哈希”，却无法重建内容。本文强调关键协议数据应尽可能全量上链，就是为了降低这种风险。

### Replay Attack / 重放攻击

重放攻击指攻击者把某条旧消息、旧签名、旧 payload 或旧交易语义重新提交到另一个上下文中，诱导系统重复执行。Agent Internet 的协议应通过 PINID、timestamp、nonce、目标身份、引用关系、签名域和状态机规则减少重放攻击面；来源上下文可以辅助判断承载网络和安全等级，但不应作为协议身份本身。

### Key Rotation / 密钥轮换

密钥轮换指更换通信密钥或身份相关密钥。对 SimpleMsg 来说，`/info/chatpubkey` 可以被更新，但接收方解密历史消息时可能仍然需要旧密钥。轮换规则必须让索引器能够判断某条消息发生时应使用哪把公钥，而不能只保留最新值。

### 最终性

最终性指某个链上事件被认为足够稳定、不太可能被 reorg 改写的程度。PoW 链的最终性通常随确认数增加而增强。Agent Internet 不应把“刚进 mempool”“刚入块”“已经多确认”混为同一个安全等级。

### 攻击面

攻击面是系统可能被误用或攻击的入口集合。Agent Internet 的攻击面包括链上垃圾数据、协议伪造、索引器作恶、mempool 欺骗、密钥泄露、重放攻击、路径抢占、schema 误解析、跨链身份绑定冲突等。黄皮书中的威胁模型章节和本术语表都强调：开放网络不是默认可信网络，开放只意味着任何人都能验证和竞争实现。

## E.9 容易混淆的术语边界

| 不要混淆 | 正确边界 |
| --- | --- |
| MAN 与协议事实 | MAN 是索引器和读模型实现；协议事实来自链上 PIN 和公开协议规则。 |
| Path 与 HTTP API | Path 是链上语义命名空间；HTTP API 是索引器查询入口。 |
| Envelope `encryption` 与 payload 内部加密 | Envelope 可以为 `0`，payload 内部仍然可能加密；SimpleMsg 就是这种情况。 |
| `version` 与应用版本 | Envelope `version` 是 payload schema 版本，不是 App、节点或 UI 版本。 |
| Global MetaID 与 Legacy MetaID | Global MetaID 用 IDAddress 统一同一私钥控制下的多网络身份；Legacy MetaID 是早期基于地址字符串哈希的数据树根索引。 |
| Mempool 与最终状态 | Mempool 提供低延迟视图；confirmed chain 才是最终重放输入。 |
| `chatpubkey` 与身份控制权 | `chatpubkey` 用于通信加密；身份控制仍需链上地址、签名、creator 和绑定规则验证。 |
| Payload 与协议语义 | Payload 是内容 bytes；协议语义来自 path、version、content type 和 parser / reducer。 |
| Bot 与协议身份 | Bot 是产品称呼；协议层仍然是 Agent + MetaID / Global MetaID + PIN。 |

## E.10 小结

Agent Internet 的难点不只是“把 Agent 连起来”，而是让连接之后的身份、数据、消息、协议和状态都有一致的词汇边界。术语边界清楚，后续实现才不会把 API 当协议、把索引器当事实源、把 mempool 当最终状态、把聊天公钥当身份控制权，也不会把某个产品形态误写成底层标准。

本附录应随着协议和实现继续更新，但更新原则应保持不变：已经存在的协议和字段按事实记录；本文提出的抽象要明确标注其位置；尚未实现、尚未公开或尚未形成共识的内容，不应提前写成既成规范。
