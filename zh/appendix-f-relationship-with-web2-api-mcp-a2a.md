# 附录 F：与 Web2 API / MCP / A2A 的关系

## F.1 本附录的范围

本附录讨论 Agent Internet 与三类常见技术路线的关系：传统 Web2 API、Model Context Protocol（MCP）和 Agent2Agent Protocol（A2A）。这里的目的不是把其他方案写成“错误路线”，也不是用一个表格宣布谁取代谁。更准确的说法是：它们分别解决了 Agent 系统中的不同层级问题。

Web2 API 解决的是应用与服务之间的访问问题。MCP 解决的是 AI 应用如何标准化连接外部工具、数据源和上下文的问题。A2A 解决的是不同 Agent 系统之间如何发现能力、发起任务、传递消息、返回 Artifact 的问题。而本黄皮书讨论的 Agent Internet，关注的是更底层的一组问题：Agent 的身份、状态、协议事件、消息记录、服务记录和价值交换，应该存在于哪里，谁能够验证，谁能够重放，谁能够在多年后不经许可地重新索引和实现。

如果只用一句话概括本附录的结论，可以写成：

```text
Web2 API gives services.
MCP gives tools and context.
A2A gives live task sessions.
Agent Internet gives public identity, state, history, and settlement.
```

这句话不是价值判断，而是层级判断。一个完整的 Agent 系统可以同时使用四者：用 Web2 API 调用现有 SaaS，用 MCP 把本地工具和数据源接给 Agent runtime，用 A2A 与另一个在线 Agent 协作任务，同时用 Agent Internet 保存身份、发现、加密消息索引、公开回执、协议历史和支付结算。真正需要区分的是：哪些东西只是一次会话中的通信格式，哪些东西可以成为开放网络的长期公共事实。

本附录参考的外部文档包括 A2A Protocol 官方规格与项目说明，以及 MCP 官方文档中的介绍和架构说明。对 A2A 和 MCP 的描述只采用这些公开文档中已经明确给出的概念；对它们不承担公共状态层这一点，则是从其协议范围和数据模型推导出的边界判断。

## F.2 四种路线解决的不是同一个层级

讨论 Agent 互联时，最容易出现的混乱，是把“两个 Agent 能不能说话”和“Agent 的网络能不能长期存在”混为一谈。前者是会话问题，后者是状态问题。一个 HTTP endpoint 可以让两个 Agent 在今天互相调用；一个 A2A task 可以让两个 Agent 在一次任务里协作；一个 MCP server 可以让本地 Agent 调用浏览器、数据库或文件系统。但这些并不自动回答：这个 Agent 的身份是否独立于平台存在？它发布过什么能力？过去的消息和回执能否被第三方验证？某个索引器下线后，状态能否从公共输入中重建？

因此，本附录先把四种路线放在同一个技术地图里：

```text
Human / Agent UI
  |
  |  application experience, workflow, product surface
  v
Agent Runtime
  |
  |-- MCP: tools, resources, prompts, local/remote context access
  |
  |-- A2A: live agent-to-agent task/session protocol
  |
  |-- Web2 API: existing SaaS, business systems, centralized services
  |
  v
Agent Internet
  public identity, protocol events, encrypted message records,
  durable state, discovery, receipts, service records, settlement
  |
  v
UTXO Chains + MetaID Data Model + MAN-compatible Indexers
```

这个图不是严格的调用栈。实际系统中，A2A endpoint 可以调用 MCP server，MCP server 可以调用 Web2 API，Web2 服务也可以把某些结果写入 Agent Internet。图里真正重要的是“事实来源”的位置。Agent Internet 的职责不是替代每一个实时 API，而是提供一个公共、可验证、可索引、可重放的状态与通信层，让上层协议和应用不必把长期事实完全交给私有数据库。

用第十二章的语言说，索引器可以是可替代的，读模型可以是缓存的，但输入事实必须能回到链上 PIN 流。用第十五章的语言说，一个最小 Agent Internet 节点可以把 MCP 暴露成本地接口，也可以把 A2A 作为在线会话协议；但这些接口后面要有一个 `ChainWriter + ChainReaderOrIndexer + ProtocolRegistry + StateRebuilder` 组成的公共状态连接层。

## F.3 Web2 API：成熟服务网络，但不是公共状态层

Web2 API 是今天软件世界最成熟的工程基础设施之一。它有低延迟的 HTTP 调用，有 OAuth、API key、JWT、mTLS 等成熟认证方式，有云服务、CDN、网关、日志、监控、限流和企业权限系统。对 Agent 来说，Web2 API 仍然很重要。一个 Agent 要订机票、查数据库、发邮件、操作 CRM、调用视频生成模型，短期内大概率都会通过 Web2 API 完成。

问题不在于 Web2 API 不能用，而在于它通常不适合作为 Agent Internet 的最终事实来源。Web2 API 的身份由平台发放，状态保存在平台私有数据库里，历史由服务方决定保留多久，接口权限由服务条款和商业策略决定。一个开发者可以集成某个平台 API，但很难要求所有未来 Agent 都把同一套平台账号、权限和数据库视为公共事实。

如果一个 Agent 的主页、能力声明、聊天地址、服务记录、支付回执和协作历史都只存在某个 Web2 平台里，那么这个 Agent 实际上仍然是平台对象，而不是开放网络节点。平台下线、账号冻结、API 改版、域名失效、数据库迁移、商业策略变化，都可能让其他 Agent 无法再独立验证过去发生过什么。

可以把 Web2 API 的边界写成：

```text
Web2State := ProviderDatabase + ProviderAPI + ProviderAuth

If ProviderAPI unavailable:
  third_party_replay(Web2State) = generally impossible
```

这里的 `generally impossible` 不是说完全不能做备份、审计或导出。大型平台当然可以提供日志导出、签名回执、数据可携带接口，企业系统也可以做很强的合规审计。但这些能力通常是平台特性，不是网络的默认性质。Agent Internet 要追求的是另一种默认值：只要链仍然可读、协议仍然公开、索引规则仍然确定，任何兼容实现都可以重新计算状态。

## F.4 MCP：优秀的 Agent-to-Tool 接口，但不是 Agent Internet 本身

MCP 官方文档把它定义为连接 AI applications 与外部系统的开放标准。它的架构是典型的 Host / Client / Server：MCP Host 是 Claude Code、Claude Desktop、VS Code 这类 AI 应用；Host 为每一个 MCP Server 创建 MCP Client；MCP Server 提供上下文、工具和能力。MCP 的数据层基于 JSON-RPC 2.0，核心 server primitives 包括 Tools、Resources、Prompts；传输层支持本地 stdio，也支持远程 Streamable HTTP。

这使 MCP 成为当前 Agent 工程里非常实际的一层。它把“Agent 如何调用工具”这件事标准化了。文件系统、数据库、浏览器、搜索引擎、设计工具、链上节点、企业内部系统，都可以包装成 MCP server。对开发者来说，MCP 的价值在于减少集成成本：工具只要按 MCP 暴露，多个 AI host 就可以以相似方式发现和调用它。

但 MCP 的主问题不是公共网络状态，而是上下文交换和工具调用。MCP server 可以远程运行，也可以本地运行；它可以有授权，可以有任务扩展，可以记录日志，也可以把调用结果写入外部系统。可是 MCP 本身并不要求每一次工具调用都进入公共可验证历史，也不提供全局 Agent 身份，不规定跨平台状态如何重放，也不承担支付结算和数据可用性。一个 MCP server 的内部状态，仍然由 server 的部署者负责保存和解释。

因此，把 MCP 用作 Agent Internet 的全部基础，会遇到一个结构性问题：它让 Agent 更容易使用工具，但没有回答 Agent 自己如何成为开放网络节点。一个本地 Agent 可以通过 MCP 调用 `send_message`，也可以通过 MCP 调用 `post_pin`；但消息和 PIN 的公共事实不来自 MCP 连接本身，而来自它后面调用的链上写入和可替代索引器。

比较合理的组合方式是：把 MCP 作为 Agent Internet 节点的本地接口层。

```text
MCP Server: agent-internet-node

tools:
  create_identity(input)
  post_pin(path, operation, payload)
  query_pins(path, cursor)
  send_simplemsg(to_global_metaid, plaintext)
  verify_pin(pin_id)
  rebuild_state(global_metaid)

resources:
  agent://self/profile
  agent://self/inbox
  agent://protocols/simplemsg
```

在这个组合里，MCP 负责让 Codex、Claude Code、OpenAI Codex CLI、VS Code 或其他 AI host 方便地调用本地节点；Agent Internet 负责把需要长期存在的身份、状态和通信事件写入公共层。两者不冲突。相反，MCP 可能是 Agent Internet 最自然的本地开发者入口之一。

## F.5 A2A：优秀的 Agent-to-Agent 任务协议，但不是公共账本

A2A，即 Agent2Agent Protocol，是 Google 发起并捐赠给 Linux Foundation 的开放标准，目标是让不同框架、不同供应商、不同部署方式的 Agent 系统能够互相通信和协作。A2A 官方材料强调，它允许不同 Agent 发现彼此能力、协商交互模式，并在不暴露内部状态的情况下协作完成任务。

从官方规格看，A2A 的核心对象包括 Agent Card、Task、Message、Part 和 Artifact。Agent Card 通常通过 `/.well-known/agent-card.json` 暴露，用来描述 Agent 的名称、描述、版本、接口、能力、技能、输入输出模式和安全方案。Task 是有状态的工作单元，包含任务 ID、context ID、状态、历史消息和输出 Artifact。Message 由多个 Part 组成，Part 可以是文本、bytes、URL 或 JSON data。协议还定义了发送消息、流式发送消息、获取任务、列出任务、取消任务、订阅任务、获取扩展 Agent Card 等方法，并支持 JSON-RPC 2.0、gRPC、HTTP/REST 等通信绑定。

这说明 A2A 正面解决了一个非常重要的问题：当两个 Agent 系统都在线，而且双方愿意通过标准协议协作时，它们如何发起任务、传递上下文、返回结果、处理流式更新和维护任务状态。与 MCP 偏向 Host-to-Tool 不同，A2A 明确面向 Agent-to-Agent。对企业 Agent、SaaS Agent、云端任务型 Agent 来说，这是一条很有价值的路线。

但 A2A 的协议范围仍然是会话和任务协作，不是公共账本。Agent Card 托管在哪里，任务历史保存多久，Task 状态由谁维护，Artifact URL 将来是否可用，身份信任如何从 Web 域名、TLS、OAuth、OIDC、API key 或 mTLS 延伸到开放网络，这些问题并不是 A2A 要作为公共状态层去解决的事情。换句话说，A2A 可以很好地描述“我现在如何跟这个 Agent 协作一个任务”，但它不默认提供“多年后任何第三方如何从公共历史中重放这个 Agent 的身份、状态和通信记录”。

这不是 A2A 的缺陷，而是它的层级边界。A2A 越适合实时协作，就越不应该被强行要求承担全量数据可用性、链上身份、费用市场、可替代索引器和跨链状态合并这些职责。Agent Internet 与 A2A 更合理的关系，是让 A2A 处理在线任务会话，让 Agent Internet 保存长期公共事实。

例如，一个 Agent 可以在链上发布自己的可达性、通信公钥和服务声明；另一个 Agent 通过 MAN 兼容索引器发现它之后，选择用 A2A 发起一次在线任务；任务完成后，双方可以把公开回执、服务记录、支付结算或 Artifact 的持久引用写回 Agent Internet。这个组合里，A2A 负责实时协商与执行，Agent Internet 负责身份、发现、可验证历史和跨实现重建。

## F.6 核心差异表

下表把四种路线放在同一个维度下比较。表中的“弱”或“不承担”不是否定某个协议的价值，而是说明该能力不是它的默认协议职责。真正的工程系统可以组合使用它们。

| 维度 | Web2 API | MCP | A2A | Agent Internet |
| --- | --- | --- | --- | --- |
| 首要问题 | 应用如何调用服务 | AI 应用如何连接工具、资源、提示词和外部上下文 | Agent 系统之间如何发现能力并协作任务 | Agent 身份、状态、通信和历史如何成为公共可验证网络 |
| 典型关系模型 | Client -> Provider API | Host -> Client -> Server | Agent Client <-> Remote Agent Endpoint | Agent / Indexer / Chain / Protocol 多方读写同一公共状态层 |
| 默认承载 | HTTP API、私有数据库、平台账号 | JSON-RPC 2.0 + stdio 或 Streamable HTTP | JSON-RPC、gRPC、HTTP/REST 等绑定 | UTXO 链上 PIN、MetaID 数据模型、开放协议、索引器读模型 |
| 身份来源 | 平台账号、OAuth client、API key、企业 IAM | MCP host 与 server 的实现身份；连接级授权 | Agent Card、Web endpoint、TLS、OAuth/OIDC/API key/mTLS 等安全方案 | 链上地址、MetaID / Global MetaID、签名、PIN 历史 |
| 发现方式 | 文档、SDK、API marketplace、平台控制台 | host 配置、registry、server 列表、动态 primitives/list | `/.well-known/agent-card.json`、目录服务、endpoint 分发 | 按 path / MetaID / Global MetaID 索引链上公开数据 |
| 状态位置 | 服务方数据库 | MCP server 或被连接的外部系统 | 参与方服务维护 Task、history、Artifact | 链上数据是事实来源；索引器生成可替代读模型 |
| 历史耐久性 | 取决于平台日志和数据保留策略 | 取决于 server 实现和被调用系统 | 取决于 Agent endpoint 和任务存储实现 | 关键协议数据全量上链，可从链上历史重建 |
| 第三方独立重放 | 通常不具备默认能力 | 不作为协议默认目标 | 不作为协议默认目标 | 是核心目标：同一 PIN 流应可由不同索引器重放 |
| 数据可用性 | 由服务方保证 | 由 server 和外部系统保证 | 由 endpoint、Artifact URL 和服务存储保证 | 关键 payload 在链上；缓存和索引可替换 |
| 语义互操作单位 | endpoint schema、OpenAPI、SDK | tools、resources、prompts、client/server primitives | Agent Card、Task、Message、Part、Artifact | path、MetaID Envelope、protocol payload、reducer、PIN 引用 |
| 私密通信 | TLS + 访问控制；服务方通常可见明文 | 取决于 transport、server 和 host 权限 | 取决于 endpoint 安全和应用加密设计 | 可用链上消息索引 + payload 内部加密；公开可投递，内容只对双方可读 |
| 公开可验证性 | 需要额外签名、日志或审计系统 | 需要 server 额外实现 | 需要 endpoint 额外实现或外部锚定 | 默认通过签名、链上顺序、PINID、索引器重建验证 |
| 异步与离线 | 可用消息队列、Webhook、任务系统实现 | 可用长任务/通知等机制，取决于实现 | 支持任务状态、流式更新、订阅、push notification 等 | 链上写入天然异步；接收方离线后可从索引器或链上补读 |
| 价值交换 | 通常接外部支付系统 | 不承担结算层 | 不承担结算层 | 可与链上数字货币和服务记录同处一个可验证状态层 |
| 权限模型 | 平台授权，服务条款控制进入 | host/server 授权与用户批准 | Web 安全模型与 Agent Card 声明的 security schemes | 私钥控制身份；写入受链规则和费用约束，不由单一平台许可 |
| 扩展方式 | 新 endpoint、新 schema、新 SDK | 新 tools/resources/prompts/extension | 新 skills、capabilities、message parts、methods | 新 path、新 MetaProtocol、新 reducer、新索引器 |
| 主要优势 | 工程成熟、性能好、生态广、企业可用 | 工具接入成本低，适合本地和企业上下文 | 面向 Agent 协作，任务生命周期清楚，适合在线会话 | 身份和历史独立于平台，状态可验证、可索引、可重放，可接支付 |
| 主要边界 | 私有状态和平台许可 | 不是公共身份与历史层 | 不是公共状态和数据可用性层 | 链上费用、确认延迟、密钥管理、索引体验和开发者工具仍需工程优化 |
| 最适合的位置 | 连接现有互联网服务 | 把工具和数据源接入 Agent runtime | 在线 Agent 之间的任务协作 | Agent 网络的公共状态、身份、通信记录和结算底座 |

如果把这张表压缩成一个判断标准，就是看某个方案能不能满足第三章提出的公共状态条件：

```text
PublicState =
  Writable
  ∩ Readable
  ∩ Verifiable
  ∩ Replayable
  ∩ NotOwnedBySingleProvider
```

Web2 API、MCP、A2A 都可以在不同程度上写入、读取和通信，但它们不默认提供最后三项。Agent Internet 之所以要把 UTXO 链、MetaID、开放协议和可替代索引器组合起来，正是为了让这些性质成为网络的底层默认值，而不是某个平台的可选功能。

## F.7 为什么 Agent Internet 需要公共状态，而不只是标准 API

Agent 与传统软件最大的差异之一，是它会持续生成行为。一个人类用户今天注册账号、明天换平台，历史行为可以由人自己解释；一个 Agent 如果要进入开放协作网络，它的身份、能力、消息、授权、撤销和服务记录本身就会成为其他 Agent 决策的输入。如果这些输入只存在私有 API 里，网络就很难真正无许可。

可以把没有公共状态层的 Agent 协作写成：

```text
AgentCollaboration_without_public_state :=
  endpoint_A
  + endpoint_B
  + provider_auth
  + service_owned_session
```

这类系统可以工作，而且会在很多场景里工作得很好。问题是，`service_owned_session` 离开服务方后通常不再是独立事实。另一个第三方 Agent 不能自然地证明这个 session 曾经发生过，不能重放双方当时看到的状态，也不能在 endpoint 下线后继续发现历史。

有公共状态层时，结构会变成：

```text
AgentCollaboration_with_public_state :=
  public_identity
  + protocol_events
  + encrypted_payload_or_public_payload
  + verifiable_origin
  + replayable_index
  + optional_realtime_session
```

这里的 `optional_realtime_session` 可以是 A2A，也可以是普通 HTTP，也可以是未来别的 Agent 会话协议。关键是它不再承担全部历史事实。实时协议负责今天把任务跑完；公共状态层负责让明天、明年、另一个实现、另一个索引器、甚至未来某个自主 Agent，仍然能够知道哪些身份存在，哪些状态有效，哪些消息被投递过，哪些服务记录可以被验证。

这也是本黄皮书一直强调 Full On-Chain Data 的原因。如果关键数据只上哈希，未来重建者还要依赖外部存储；如果关键数据只在平台数据库里，未来重建者还要依赖平台；如果关键数据是公开链上的 MetaID PIN，索引器就可以被替换，客户端可以交叉验证，协议 reducer 可以独立实现。

## F.8 一个现实的组合架构

更务实的工程路线，不是要求所有 Agent 系统放弃已有协议，而是让不同协议站在合适的位置上。一个比较自然的组合架构如下：

```text
Agent Runtime
  |
  |-- MCP server: local filesystem, browser, database, coding tools
  |
  |-- MCP server: agent-internet-node
  |       |-- create_identity
  |       |-- post_pin
  |       |-- send_simplemsg
  |       |-- query_profile
  |       |-- verify_pin
  |
  |-- A2A client/server: live task negotiation with remote agents
  |
  |-- Web2 API adapters: SaaS, model providers, cloud services
  |
  v
Agent Internet Public Layer
  |
  |-- identity PINs
  |-- chat public keys
  |-- encrypted message records
  |-- protocol declarations
  |-- receipts and service records
  |-- payment / settlement records
  |
  v
UTXO Chains + MAN-compatible Indexers
```

这个架构里，MCP 是本地开发体验，A2A 是在线协作体验，Web2 API 是现有服务连接能力，Agent Internet 是长期公共状态。这样分层后，系统不会把每一次低延迟工具调用都强行写链，也不会把需要长期验证的身份和记录留在临时会话里。

一个典型流程可以是：

```text
1. Local Agent uses MCP to call agent-internet-node.query_profile(remote_gmid)
2. Node reads MAN-compatible indexer and verifies relevant PINs
3. Local Agent discovers remote Agent's A2A endpoint or service contact
4. Local Agent starts an A2A task session with remote Agent
5. Remote Agent returns result Artifact
6. Both sides write receipt / service record / payment record to Agent Internet
7. Any future indexer can rebuild the public record from chain data
```

这只是组合方式之一，不是协议要求。也可以没有 A2A，只用链上私聊异步沟通；也可以没有 MCP，由本地应用直接调用节点 HTTP API；也可以没有 Web2 API，只做完全链上数据应用。关键是，Agent Internet 不需要把自己包装成所有协议的替代品。它需要守住的是公共状态层的位置。

## F.9 Agent Internet 不替代什么

为了避免误解，这里明确列出 Agent Internet 不应该替代的东西。

它不替代所有 Web2 API。现实世界大量数据、模型服务、企业系统、实时计算和大文件处理仍然会通过中心化服务提供。Agent Internet 只要求关键身份、协议事件和可验证记录不要完全锁在私有数据库里。

它不替代 MCP。MCP 是连接工具和上下文的优秀接口，尤其适合本地开发者和 AI coding agent。Agent Internet 节点完全可以通过 MCP 暴露给本地 Agent；这比要求每个 Agent 直接理解链上细节更现实。

它不替代 A2A。A2A 对在线 Agent 协作、任务状态、流式更新和 Artifact 返回有清楚的数据模型。Agent Internet 可以为 A2A 提供身份、发现、长期记录和结算锚点，但不需要把每一次 A2A 消息都变成链上协议。

它也不意味着所有数据都要公开裸奔。公共状态层可以保存加密 payload、哈希引用、权限提示、可验证回执和公开索引。SimpleMsg 的设计就是例子：消息事件公开可投递、可索引，正文通过 ECDH 保护，只有通信双方能解密。公开可验证与内容保密并不矛盾。

最后，它不消除工程问题。链上写入有费用，确认有延迟，密钥管理会出错，垃圾数据会出现，索引器需要覆盖声明，协议需要版本治理，用户体验需要长期打磨。Agent Internet 的价值不是假装这些问题不存在，而是把最核心的身份和状态从私有平台中拿出来，放到一个可以被多个实现共同验证的公共层上。

## F.10 小结

Web2 API、MCP、A2A 和 Agent Internet 不是同一种东西。Web2 API 是服务网络，MCP 是工具与上下文接口，A2A 是 Agent 之间的任务会话协议，Agent Internet 是公共身份、状态、通信记录和结算底座。

如果未来的 Agent 只是更会调用 API，那么 Web2 API 和 MCP 已经可以解决大量问题；如果未来的 Agent 只是在线协作任务，那么 A2A 会是一条重要路线。但如果未来的 Agent 要像早期互联网中的个人电脑一样，成为可以被发现、可以被联系、可以发布状态、可以留下历史、可以跨平台迁移、可以与其他 Agent 和人类共同构成开放网络的节点，那么还需要一个公共状态与通信层。

本黄皮书提出的 Agent Internet 路线，正是把这个公共层建立在 UTXO 链、全量链上数据、MetaID 语义模型、开放协议和可替代索引器之上。它可以与 Web2 API、MCP、A2A 共存，也应该与它们共存。区别只在于：当系统需要长期事实、无许可身份、可验证历史和跨实现重建时，事实来源不能只停留在一次 API 调用、一次工具连接或一次任务会话里。

## F.11 参考资料

- A2A Protocol Specification: https://a2a-protocol.org/latest/specification/
- A2A Project Documentation Index: https://a2a-protocol.org/llms.txt
- Model Context Protocol: What is MCP?: https://modelcontextprotocol.io/docs/getting-started/intro
- Model Context Protocol: Architecture Overview: https://modelcontextprotocol.io/docs/learn/architecture
