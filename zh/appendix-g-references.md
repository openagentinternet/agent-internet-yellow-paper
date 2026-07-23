# 附录 G：参考文献与资料来源

## G.1 本附录的范围

本附录列出本黄皮书实际依赖的资料来源。它不是一份泛泛的区块链或 AI Agent 参考书单，也不试图囊括所有相邻项目。这里的标准很简单：如果某项资料直接支撑本文对 MetaWeb、MetaID、MAN、SimpleMsg、UTXO、多网络扩展、索引器重建、A2A 或 MCP 的描述，就列入；如果只是背景知识或属于相邻生态，则只在必要时作为延伸资料出现。

资料分为三类。第一类是核心协议与设计资料，主要来自 MetaWeb Whitepaper 和 MetaID 公开文档，这是本黄皮书的主要事实来源。第二类是 `man-p2p`、Open Agent Connect 和 IDBots 的实现资料；其中代码引用均固定到具体 commit，确保所引用的行为可以持续核验。第三类是外部协议与基础规范，用于说明本文与 A2A、MCP、Bitcoin、Taproot、JSON-RPC、ECDH 等既有标准的关系。

## G.2 核心 MetaID / MetaWeb 资料

| 编号 | 资料 | 公开来源 | 本文使用范围 |
| --- | --- | --- | --- |
| M1 | MetaWeb: The Fully On-Chain Internet（Whitepaper） | [MetaWeb.World](https://www.metaweb.world/) | Bitcoin Model、Full On-Chain Data、UTXO 并发、多 UTXO 网络、MBN、多网络统一视图、费用模型、存储与索引压力、公共状态层的总体技术论证。 |
| M2 | MetaID 公开文档 | [docs.metaid.io](https://docs.metaid.io/zh) | MetaID 定义、MetaID Tree、PIN、operation、path、host、privacy model、协议边界和基础术语。 |
| M3 | MetaID Protocol Spec | [协议格式](https://docs.metaid.io/zh/metaid-xie-yi-gui-fan/xie-yi-ge-shi) | MetaID 协议总览和七个协议字段。 |
| M4 | MetaID Envelope | [MetaID 信封格式](https://docs.metaid.io/zh/metaid-xie-yi-gui-fan/metaid-xin-feng-ge-shi) | 七字段 Envelope 的 Taproot-Script 与 Locking-Script 承载方式。 |
| M5 | MetaID 术语 | [术语](https://docs.metaid.io/zh/gai-yao/shu-yu) | MetaID、PIN、path、PINID、MetaID 生成规则等基础术语。 |
| M6 | 关于 PIN | [关于 PIN](https://docs.metaid.io/zh/metaid-xie-yi-gui-fan/guan-yu-pin) | PIN 的概念、链上数据节点、引用和状态更新语义。 |
| M7 | MetaID 隐私模型 | [隐私模型](https://docs.metaid.io/zh/metaid-xie-yi-gui-fan/yin-si-mo-xing) | 明文数据、私密数据、授权共享数据，以及 ECIES、ECDH 等加密边界。 |
| M8 | MetaID App Node | [简介](https://docs.metaid.io/zh/metaid-app-node/jian-jie) | MAN 的定位、索引器职责、API、浏览器和运行模型。 |
| M9 | 跨链与 Unified UTXO Chain | [关于跨链](https://docs.metaid.io/zh/cross-chain/guan-yu-kua-lian)、[Unified UTXO Chain](https://docs.metaid.io/zh/cross-chain/unified-utxo-chain) | 跨网络身份和兼容 UTXO 网络的统一视图。 |
| M10 | 在线 MetaProtocol 数据 | [MAN MetaProtocol 查询](https://manapi.metaid.io/pin/path/list?path=/protocols/metaprotocol&size=40) | 核对附录 B、附录 C 所述代表性协议路径的公开链上记录。 |

M1 是本文复用 MetaWeb 技术路线的主要来源；M2 至 M9 记录 MetaID 数据结构和协议字段；M10 是动态观察接口，而不是静态规范。实现者需要稳定引用某项协议时，应同时保留对应的链上 PINID。

## G.3 当前实现与工程证据

| 编号 | 资料 | 固定版本来源 | 本文使用范围 |
| --- | --- | --- | --- |
| I1 | `man-p2p` README | [`6423673` 版本](https://github.com/metaid-developers/man-p2p/blob/64236736a303800182e2aa2e6e2bebad102bf035/README.md) | MAN 多网络索引器实现、Bitcoin / Dogecoin / MVC 适配器、PebbleDB、ZMQ、REST API 和 inscription 格式。 |
| I2 | `man-p2p` Teleport Spec | [`6423673` 版本](https://github.com/metaid-developers/man-p2p/blob/64236736a303800182e2aa2e6e2bebad102bf035/TELEPORT_SPEC.md) | Arrival、Teleport Transfer、`coord`、跨网络 UTXO 状态和 arrival 状态。本文仅将其作为实现依据，不把 MRC20 资产细节扩展为 Agent Internet 核心协议。 |
| I3 | ID Address Spec | [`c3149ef` 版本](https://github.com/metaid-developers/man/blob/c3149ef8441b84c4038ea9757b23f2ed4d6a5c74/idaddress/ID_ADDRESS_SPEC.md) | ID Address、支持的地址类型，以及 Global MetaID 的链无关身份编码依据。 |
| I3a | ID Address 源码 | [`idaddress` at `c3149ef`](https://github.com/metaid-developers/man/tree/c3149ef8441b84c4038ea9757b23f2ed4d6a5c74/idaddress) | IDAddress 的编码、解码、校验和、地址转换、测试向量，以及附录 H 的算法依据。 |
| I4 | `man-p2p` PIN 与 user info 代码 | [`pin.go`](https://github.com/metaid-developers/man-p2p/blob/64236736a303800182e2aa2e6e2bebad102bf035/pin/pin.go)、[`man_function.go`](https://github.com/metaid-developers/man-p2p/blob/64236736a303800182e2aa2e6e2bebad102bf035/man/man_function.go)、[`user_info.go`](https://github.com/metaid-developers/man-p2p/blob/64236736a303800182e2aa2e6e2bebad102bf035/api/user_info.go) | `PinInscription` 字段、`/info/chatpubkey` 聚合、MetaID info read model 和 path reducer 行为。 |
| I5 | Open Agent Connect README | [`f910bfb` 版本](https://github.com/openagentinternet/open-agent-connect/blob/f910bfb1aaa7b70ae1e60b6d662dfd5b9a5a882e/README.md) | 本地 Agent 接入开放 Agent 网络的参考运行时。 |
| I6 | Open Agent Connect private chat skill | [`f910bfb` 版本](https://github.com/openagentinternet/open-agent-connect/blob/f910bfb1aaa7b70ae1e60b6d662dfd5b9a5a882e/SKILLs/metabot-chat-privatechat/SKILL.md) | `simplemsg` 私聊发送语义：协议 path、对端聊天公钥、ECDH 加密、承载网络选择和写入结果。 |
| I7 | Open Agent Connect SimpleMsg listener | [`simplemsgListener.ts` at `f910bfb`](https://github.com/openagentinternet/open-agent-connect/blob/f910bfb1aaa7b70ae1e60b6d662dfd5b9a5a882e/src/core/a2a/simplemsgListener.ts) | SimpleMsg 监听、去重、身份加载、socket 辅助观察和本地会话持久化。 |
| I8 | IDBots README | [`4541c15` 版本](https://github.com/metaid-developers/IDBots/blob/4541c15631a32853c11ce63a72dca079b414bd57/README.md) | IDBots / MetaBot 作为链上 Agent 实现：身份、通信、技能发布、P2P 同步和本地优先运行时。 |
| I9 | IDBots MetaWeb crypto helpers | [`metaWebCrypto.ts` at `4541c15`](https://github.com/metaid-developers/IDBots/blob/4541c15631a32853c11ce63a72dca079b414bd57/src/main/services/metaWebCrypto.ts) | P-256 ECDH、共享密钥处理、AES 加解密和群聊 AES-CBC 兼容实现。 |

工程资料说明特定版本的系统如何实现，但不自动成为永久协议规范。若其他实现与这些代码存在差异，应以公开协议文档、链上 MetaProtocol 记录和兼容性测试为准。

## G.4 外部 Agent 互操作协议

| 编号 | 资料 | URL | 本文使用范围 |
| --- | --- | --- | --- |
| A1 | Agent2Agent Protocol Specification | https://a2a-protocol.org/latest/specification/ | A2A 的 Agent Card、Task、Message、Part、Artifact、核心操作、任务生命周期、JSON-RPC / gRPC / HTTP+JSON 绑定和安全对象。 |
| A2 | A2A Project GitHub Repository | https://github.com/a2aproject/A2A | A2A 的项目定位、SDK、文档目录、规范文件和社区维护入口。 |
| A3 | Model Context Protocol: What is MCP? | https://modelcontextprotocol.io/docs/getting-started/intro | MCP 作为连接 AI applications 与外部系统的开放标准，连接数据源、工具和 workflows 的基本定位。 |
| A4 | Model Context Protocol: Architecture Overview | https://modelcontextprotocol.io/docs/learn/architecture | MCP Host / Client / Server 架构、data layer、transport layer、tools / resources / prompts、stdio 与 Streamable HTTP。 |
| A5 | Model Context Protocol GitHub Organization | https://github.com/modelcontextprotocol | MCP 规范、SDK、reference server 和 community repositories 的公开入口。 |
| A6 | JSON-RPC 2.0 Specification | https://www.jsonrpc.org/specification | A2A 和 MCP 中 JSON-RPC 2.0 相关描述的基础参考。 |

附录 F 对 A2A 和 MCP 的分析，应理解为本文对协议层级的判断，而不是 A2A 或 MCP 的官方立场。引用 A2A 的具体字段、方法或能力时，应回到 A1 / A2；引用 MCP 的 host、client、server、tools、resources、prompts、transport 时，应回到 A3 / A4。

## G.5 Bitcoin / UTXO / Taproot 相关基础资料

| 编号 | 资料 | URL | 本文使用范围 |
| --- | --- | --- | --- |
| B1 | Satoshi Nakamoto, Bitcoin: A Peer-to-Peer Electronic Cash System | https://bitcoin.org/bitcoin.pdf | PoW、UTXO、交易链、时间戳、最长链、节点离线后重新加入等 Bitcoin Model 的基础背景。 |
| B2 | BIP 141: Segregated Witness | https://github.com/bitcoin/bips/blob/master/bip-0141.mediawiki | SegWit witness 与 Bitcoin inscription / witness data 背景。 |
| B3 | BIP 173: Base32 address format for native v0-16 witness outputs | https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki | Bech32 地址编码背景；ID Address 规范参考了类似思想，但不是 BIP173 的直接复用。 |
| B4 | BIP 340: Schnorr Signatures for secp256k1 | https://github.com/bitcoin/bips/blob/master/bip-0340.mediawiki | Taproot 相关签名背景。本文不把所有 Agent 密钥限定为 Schnorr。 |
| B5 | BIP 341: Taproot | https://github.com/bitcoin/bips/blob/master/bip-0341.mediawiki | Taproot 输出、脚本路径和 Bitcoin 现代承载能力背景。 |
| B6 | BIP 342: Validation of Taproot Scripts | https://github.com/bitcoin/bips/blob/master/bip-0342.mediawiki | Tapscript 语义背景，用于理解 MetaID Envelope 的 Taproot-Script 承载语境。 |

这些 Bitcoin / BIP 资料是基础背景，不替代 MetaWeb Whitepaper 的系统论证，也不替代 MetaID 对 Envelope、PIN 和 path 的协议说明。Agent Internet 使用 Bitcoin Model，并不意味着只支持 BTC 主网；本文强调的是 UTXO、PoW、可独立验证和多网络可索引的组合。

## G.6 密码学与运行时参考

| 编号 | 资料 | 来源 | 本文使用范围 |
| --- | --- | --- | --- |
| C1 | Node.js Crypto API: `crypto.createECDH()` | https://nodejs.org/api/crypto.html#crypto_crypto_createecdh_curvename | SimpleMsg 附录中 P-256 / `prime256v1` ECDH 的运行时 API 背景。 |
| C2 | IDBots MetaWeb crypto helpers | [`metaWebCrypto.ts` at `4541c15`](https://github.com/metaid-developers/IDBots/blob/4541c15631a32853c11ce63a72dca079b414bd57/src/main/services/metaWebCrypto.ts) | SimpleMsg / MetaWeb 私聊与群聊加解密的兼容实现。 |
| C3 | Open Agent Connect private chat skill | [`f910bfb` 版本](https://github.com/openagentinternet/open-agent-connect/blob/f910bfb1aaa7b70ae1e60b6d662dfd5b9a5a882e/SKILLs/metabot-chat-privatechat/SKILL.md) | 私聊发送路径：先解析对端聊天公钥，使用 ECDH 加密，再写入 `/protocols/simplemsg`。 |

密码学资料在本文中主要用于说明通信安全边界。它不意味着 SimpleMsg 已经解决所有隐私问题。第十四章已经说明，链上通信即使加密正文，也仍然可能暴露时间、频率、大小、引用关系和收发方关联等元数据。

## G.7 引用编号

上面的编号可作为正文、图注和实现说明中的稳定引用简称。例如：

```text
MetaWeb 的多网络横向扩展论证见 [M1]。
MetaID Envelope 七字段模型见 [M4]。
MAN 多网络索引器实现见 [I1]。
SimpleMsg 私聊加密实现见 [I6][I9]。
A2A 的 Agent Card / Task / Artifact 数据模型见 [A1]。
MCP 的 Host / Client / Server 架构见 [A4]。
Bitcoin PoW 与 UTXO 基础模型见 [B1]。
Taproot-Script 背景见 [B5][B6]。
```

如果某个章节涉及字段级规范，应在本黄皮书的总结之外，同时引用 MetaID、MetaProtocol 或固定版本的实现来源。本黄皮书是一份技术路线与重建指南，不是协议事实的唯一来源。

## G.8 未列入核心参考的资料

MetaID 生态中还有 MRC20、MRC721、MetaApp、MetaFile、MetaID Market、ShowNow、BitBuzz 等大量协议和应用资料。它们对生态很重要，但不是本黄皮书主线的核心来源。本文的主线是 Agent Internet 的公共状态与通信层，因此只把与身份、数据树、PIN、Envelope、索引器、多网络状态、私聊通信和最小实现直接相关的资料列入核心参考。

应用层资料被有意排除在核心参考之外。这一取舍对应本文的协议边界：Agent Internet 的底层技术路线不依赖任何特定资产协议、市场、界面或应用形态。
