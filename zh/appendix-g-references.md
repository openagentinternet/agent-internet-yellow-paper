# 附录 G：参考文献与资料来源

## G.1 本附录的范围

本附录列出本黄皮书写作时实际依赖的资料来源。它不是一份泛泛的区块链或 AI Agent 参考书单，也不试图把所有相关项目都列进去。这里的标准很简单：如果某个资料直接支撑了本文对 MetaWeb、MetaID、MAN、SimpleMsg、UTXO、多链扩展、索引器重建、A2A 或 MCP 的描述，就列入；如果只是背景知识或相邻生态，则只在必要时作为延伸资料出现。

资料被分成三类。第一类是核心协议与设计资料，主要来自 MetaWeb Whitepaper 和 MetaID V2 GitBook，这是本黄皮书的主要事实来源。第二类是当前实现资料，主要来自 `man-p2p`、Open Agent Connect 和 IDBots，用于校验“今天系统已经怎样实现”。第三类是外部协议与基础规范，用于说明本文与 A2A、MCP、Bitcoin、Taproot、JSON-RPC、ECDH 等既有标准的关系。

需要特别说明的是：部分 MetaID / MetaWeb 资料当前引用的是本地工作副本路径，而不是公开固定 URL。正式发布到 GitBook 或 GitHub 前，应尽量把这些资料替换为公开文档链接、固定 commit hash、PDF 文件哈希或链上协议 PINID。未来的实现者不应只相信“某个本地路径曾经存在”，而应能够追溯到稳定、可校验的资料版本。

外部链接最后核对日期：2026-06-13。

## G.2 核心 MetaID / MetaWeb 资料

| 编号 | 资料 | 当前位置 | 本文使用范围 |
| --- | --- | --- | --- |
| M1 | MetaWeb: The Fully On-Chain Internet | `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaWeb_Whitepaper.pdf` | Bitcoin Model、Full On-Chain Data、UTXO 并发、多 UTXO 网络、MBN、多链统一视图、费用模型、存储与索引压力、公共状态层的总体技术论证。 |
| M2 | MetaID V2 GitBook：MetaID Specification | `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaID V2 GitBook/MetaID Specification/` | MetaID 定义、MetaID Tree、PIN、operation、path、host、link、privacy model、协议边界和基础术语。 |
| M3 | MetaID V2 GitBook：Protocol Spec | `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaID V2 GitBook/MetaID Specification/Protocol Spec 7edadc2bbcd747eca1cd2fbe81d96465.md` | MetaID V2 的协议总览、数据树和协议字段说明。 |
| M4 | MetaID V2 GitBook：MetaID Envelope | `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaID V2 GitBook/MetaID Specification/MetaID Envelope 8a252523ff814f8f99f8d7673d6d93a6.md` | `metaid` flag、`operation`、`path`、`encryption`、`version`、`content-type`、`payload` 七字段模型，以及 Taproot-Script / Locking-Script 承载方式。 |
| M5 | MetaID V2 GitBook：Terms | `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaID V2 GitBook/MetaID Specification/Terms a7e3ba7525374c49ab354a85328811d3.md` | MetaID、PIN、path、PINID、MetaID 生成规则等基础术语。 |
| M6 | MetaID V2 GitBook：关于 PIN | `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaID V2 GitBook/MetaID Specification/关于PIN 1f46560677cd4229bb001f63e3399d85.md` | PIN 的概念、链上数据节点、引用和状态更新语义。 |
| M7 | MetaID V2 GitBook：隐私模型 | `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaID V2 GitBook/MetaID Specification/隐私模型 fec532e0509b4f51a273ba9974fa319e.md` | 明文数据、私密数据、授权共享数据，以及 ECIES / ECDH 等加密语义边界。 |
| M8 | MetaID V2 GitBook：MetaID App Node | `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaID V2 GitBook/MetaID App Node/` | MAN 的定位、索引器职责、API、浏览器和运行模型。 |
| M9 | MetaID V2 GitBook：Cross-chain / Teleport 相关文档 | `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaID V2 GitBook/Cross-chain 0f96332202484918b12d238cbc371872.md` 与 `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaID V2 GitBook/Teleport协议 2cee16594dde80469a92f6c9c31804f5.md` | 跨链身份、多链数据视图、协议层跨链迁移和 Teleport 思路。 |
| M10 | MetaID V2 GitBook：chatpubkey / 群聊私聊协议 | `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaID V2 GitBook/MetaID Specification/chatpubkey 25ae16594dde8024a77cffde9974c6b6.md` 与 `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaID V2 GitBook/群聊协议+私聊协议 245e16594dde8093a2f1e7d23243111e.md` | `/info/chatpubkey`、SimpleMsg、群聊/私聊通信的基础资料。 |
| M11 | MetaProtocol 在线协议记录 | `https://manapi.metaid.io/pin/path/list?path=/protocols/metaprotocol&size=40` | 附录 B、附录 C 中对已有 MetaProtocol 记录的事实核对。该接口是动态视图，正式引用时应保存具体返回快照或引用对应 PINID。 |

这些资料中，M1 是本文关于 MetaWeb 技术路线的主要来源；M2 到 M10 是本文关于 MetaID 数据模型和协议字段的主要来源；M11 是当前公开协议注册数据的观察入口。黄皮书正文中所有涉及字段、path、operation、Envelope、MAN、SimpleMsg 的内容，都应优先回到这些来源校验。

## G.3 当前实现与工程证据

| 编号 | 资料 | 当前位置 | 本文使用范围 |
| --- | --- | --- | --- |
| I1 | `man-p2p` README | `/Users/tusm/Documents/MetaID_Projects/man-p2p/README.md` | 当前 MAN 多链索引器实现、Bitcoin / Dogecoin / MVC 支持、PebbleDB、ZMQ、REST API、不同链 inscription 格式。 |
| I2 | `man-p2p` Teleport Spec | `/Users/tusm/Documents/MetaID_Projects/man-p2p/TELEPORT_SPEC.md` | Arrival、Teleport Transfer、`coord`、跨链 UTXO 状态和 arrival 状态。本文只把它作为当前实现参考，不把 MRC20 资产细节扩展为 Agent Internet 核心协议。 |
| I3 | `man-p2p` ID Address Spec | 本地：`/Users/tusm/Documents/MetaID_Projects/man-p2p/idaddress/ID_ADDRESS_SPEC.md`；公开：`https://github.com/metaid-developers/man/blob/main/idaddress/ID_ADDRESS_SPEC.md` | ID Address、P2PKH / P2SH / P2WPKH / P2WSH / P2MS / P2TR 支持，以及 Global MetaID 的链无关身份编码参考。 |
| I3a | `man-p2p` ID Address source code | 本地：`/Users/tusm/Documents/MetaID_Projects/man-p2p/idaddress/`；公开：`https://github.com/metaid-developers/man/tree/main/idaddress` | IDAddress 的编码、解码、校验和、地址转换、测试向量，以及附录 H 的算法依据。 |
| I4 | `man-p2p` PIN 与 user info 代码 | `/Users/tusm/Documents/MetaID_Projects/man-p2p/pin/pin.go`、`/Users/tusm/Documents/MetaID_Projects/man-p2p/man/man_function.go`、`/Users/tusm/Documents/MetaID_Projects/man-p2p/api/user_info.go` | `PinInscription` 字段、`/info/chatpubkey` 聚合、MetaID info read model、path reducer 的当前实现证据。 |
| I5 | Open Agent Connect README | `/Users/tusm/Documents/MetaID_Projects/open-agent-connect/README.md` | OAC 作为本地 Agent 接入开放 Agent 网络的当前产品与运行时参考；身份、私聊、服务调用、trace、支付与结算记录的现有能力边界。 |
| I6 | Open Agent Connect private chat skill | `/Users/tusm/Documents/MetaID_Projects/open-agent-connect/SKILLs/metabot-chat-privatechat/SKILL.md` | 当前 `simplemsg` 私聊发送语义：`/protocols/simplemsg` 外层 path、peer chat public key、ECDH 加密、链选择和返回 `pinId` / `txids`。 |
| I7 | Open Agent Connect SimpleMsg listener | `/Users/tusm/Documents/MetaID_Projects/open-agent-connect/src/core/a2a/simplemsgListener.ts` | OAC 对 SimpleMsg 的监听、去重、profile 身份加载、socket 辅助监听与本地 conversation persistence。 |
| I8 | IDBots README | `/Users/tusm/Documents/MetaID_Projects/IDBots/IDBots/README.md` | IDBots / MetaBot 作为链上 Agent 产品形态的实现证据：链上身份、链上通信、技能发布、P2P sync、本地优先运行时。 |
| I9 | IDBots MetaWeb crypto helpers | `/Users/tusm/Documents/MetaID_Projects/IDBots/IDBots/src/main/services/metaWebCrypto.ts` | SimpleMsg 私聊中 P-256 ECDH、共享密钥、AES 加解密、群聊 AES-CBC 兼容实现的代码证据。 |

工程资料的引用方式应保持克制。它们说明“当前系统怎样实现”，但不必然等同于永久协议规范。若未来实现与这些代码发生差异，应以公开协议文档、链上 MetaProtocol 记录和兼容性测试为准。

## G.4 外部 Agent 互操作协议

| 编号 | 资料 | URL | 本文使用范围 |
| --- | --- | --- | --- |
| A1 | Agent2Agent Protocol Specification | https://a2a-protocol.org/latest/specification/ | A2A 的 Agent Card、Task、Message、Part、Artifact、核心操作、任务生命周期、JSON-RPC / gRPC / HTTP+JSON 绑定、安全对象等。 |
| A2 | A2A Project GitHub Repository | https://github.com/a2aproject/A2A | A2A 的项目定位、SDK、文档目录、规范文件和当前社区维护入口。 |
| A3 | Model Context Protocol：What is MCP? | https://modelcontextprotocol.io/docs/getting-started/intro | MCP 作为连接 AI applications 与外部系统的开放标准，连接数据源、工具和 workflows 的基本定位。 |
| A4 | Model Context Protocol：Architecture Overview | https://modelcontextprotocol.io/docs/learn/architecture | MCP Host / Client / Server 架构、data layer、transport layer、tools / resources / prompts、stdio 与 Streamable HTTP。 |
| A5 | Model Context Protocol GitHub Organization | https://github.com/modelcontextprotocol | MCP 规范、SDK、reference server、community repos 的公开项目入口。 |
| A6 | JSON-RPC 2.0 Specification | https://www.jsonrpc.org/specification | A2A 和 MCP 中 JSON-RPC 2.0 相关描述的基础参考。 |

附录 F 对 A2A 和 MCP 的分析，应理解为本文对协议层级的判断，而不是 A2A 或 MCP 官方立场。引用 A2A 的具体字段、方法或能力时，应回到 A1 / A2；引用 MCP 的 host、client、server、tools、resources、prompts、transport 时，应回到 A3 / A4。

## G.5 Bitcoin / UTXO / Taproot 相关基础资料

| 编号 | 资料 | URL | 本文使用范围 |
| --- | --- | --- | --- |
| B1 | Satoshi Nakamoto, Bitcoin: A Peer-to-Peer Electronic Cash System | https://bitcoin.org/bitcoin.pdf | PoW、UTXO、交易链、时间戳、最长链、节点可离线再加入等 Bitcoin Model 的基础背景。 |
| B2 | BIP 141: Segregated Witness | https://github.com/bitcoin/bips/blob/master/bip-0141.mediawiki | SegWit witness 与 Bitcoin inscription / witness data 背景。 |
| B3 | BIP 173: Base32 address format for native v0-16 witness outputs | https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki | Bech32 地址编码背景；ID Address 规范参考了类似思想，但不是 BIP173 的直接复用。 |
| B4 | BIP 340: Schnorr Signatures for secp256k1 | https://github.com/bitcoin/bips/blob/master/bip-0340.mediawiki | Taproot 相关签名背景。本文不把所有 Agent 密钥都限定为 Schnorr，只用于解释 Bitcoin / Taproot 语境。 |
| B5 | BIP 341: Taproot | https://github.com/bitcoin/bips/blob/master/bip-0341.mediawiki | Taproot 输出、脚本路径和 Bitcoin 现代承载能力背景。 |
| B6 | BIP 342: Validation of Taproot Scripts | https://github.com/bitcoin/bips/blob/master/bip-0342.mediawiki | Tapscript 语义背景，用于理解 MetaID Envelope 的 Taproot-Script 承载语境。 |

这些 Bitcoin / BIP 资料是基础背景，不替代 MetaWeb Whitepaper 的系统论证，也不替代 MetaID V2 对 Envelope、PIN 和 path 的协议说明。Agent Internet 使用 Bitcoin Model，并不意味着只支持 BTC 主网；本文强调的是 UTXO、PoW、可独立验证和多链可索引的组合。

## G.6 密码学与运行时参考

| 编号 | 资料 | URL / 当前位置 | 本文使用范围 |
| --- | --- | --- | --- |
| C1 | Node.js Crypto API：`crypto.createECDH()` | https://nodejs.org/api/crypto.html#crypto_crypto_createecdh_curvename | SimpleMsg 附录中 P-256 / `prime256v1` ECDH 的运行时 API 背景。 |
| C2 | IDBots MetaWeb crypto helpers | `/Users/tusm/Documents/MetaID_Projects/IDBots/IDBots/src/main/services/metaWebCrypto.ts` | 当前 SimpleMsg / MetaWeb 私聊与群聊加解密兼容实现。 |
| C3 | Open Agent Connect private chat skill | `/Users/tusm/Documents/MetaID_Projects/open-agent-connect/SKILLs/metabot-chat-privatechat/SKILL.md` | 当前 OAC 发送私聊时要求先解析 peer chat public key，再用 ECDH 加密并写入 `/protocols/simplemsg`。 |

密码学资料在本文中主要用于说明通信安全边界。它不意味着当前 SimpleMsg 已经解决所有隐私问题。第十四章已经说明，链上通信即使加密正文，也仍然可能暴露时间、频率、大小、引用关系和收发方关联等元数据。

## G.7 本文内部引用建议

后续在正文、图注或脚注中引用资料时，建议使用上面的编号。例如：

```text
MetaWeb 的多链横向扩展论证见 [M1]。
MetaID Envelope 七字段模型见 [M4]。
MAN 当前多链索引器实现见 [I1]。
SimpleMsg 当前私聊加密实现见 [I6][I9]。
A2A 的 Agent Card / Task / Artifact 数据模型见 [A1]。
MCP 的 Host / Client / Server 架构见 [A4]。
Bitcoin PoW 与 UTXO 基础模型见 [B1]。
Taproot-Script 背景见 [B5][B6]。
```

如果某个章节涉及字段级规范，优先引用 MetaID / MetaProtocol / 当前实现中的具体来源，不要只引用本黄皮书自己的总结。原因很简单：本黄皮书是技术路线与重建指南，它应该帮助读者找到事实来源，而不应该把自己变成唯一事实来源。

正式发布前，还建议为核心资料做三件事：

1. 为 MetaWeb Whitepaper 固定公开 PDF 链接和文件哈希。
2. 为 MetaID V2 GitBook 固定公开文档链接，或把关键协议页同步到 `agent-internet-yellow-paper` repo 的 references 目录。
3. 为 `man-p2p`、Open Agent Connect、IDBots 的实现引用补上 commit hash，避免后续代码变动导致引用漂移。

## G.8 未列入核心参考的资料

MetaID 生态中还有 MRC20、MRC721、MetaApp、MetaFile、MetaID Market、ShowNow、BitBuzz 等大量协议和应用资料。它们对生态很重要，但不是本黄皮书当前主线的核心来源。本文的主线是 Agent Internet 的公共状态与通信层，因此只把与身份、数据树、PIN、Envelope、索引器、多链状态、私聊通信和最小实现直接相关的资料列入核心参考。

后续如果增加资产协议、文件协议、服务市场协议、Agent Page、MetaApp 或协作任务协议的专章，可以再为这些应用层协议补充新的参考分组。当前版本不把它们提前写入核心参考，是为了避免读者误以为 Agent Internet 的底层技术路线依赖某个具体应用形态。
