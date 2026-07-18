# 第十三章：Scaling：多 UTXO 网络、低手续费与高并发写入

## 13.1 Scaling 首先是写入模型问题

讨论 Agent Internet 的扩展性，不能只问“每秒能处理多少交易”。这个问题当然重要，但它容易把注意力带到单链性能竞赛里，好像只要把一条链做得更快、更大、更便宜，就能承载未来的 Agent 网络。Agent Internet 面对的不是一类简单转账，而是海量、细碎、长期存在的可验证写入：Agent 更新身份资料、发布协议声明、发送消息、提交协作记录、登记服务状态、上传文件索引、更新密钥、撤销旧数据。这些写入未必每一条都有很高的经济价值，却都可能需要被其他 Agent 独立读取、验证和重放。

因此，真正的问题不是抽象 TPS，而是“可验证写入”能不能以足够低的成本、足够高的并发、足够开放的方式持续发生。如果每一次 Agent 间通信都必须挤进一个昂贵的全局状态机，网络很快会变成少数高价值应用才能使用的结算层；如果每一次写入都退回平台数据库，Agent 又失去了公共状态、跨应用重建和无许可互联的基础。扩展性必须同时满足两个方向：写入成本要接近物理资源的边际成本，写入结果又必须保留链上可验证性。

这就是本章讨论多 UTXO 网络的原因。它不是为了把“多链”作为一个叙事标签，而是从 Agent 数据的写入形态出发，寻找一种更接近互联网规模的承载方式。一个 Agent 可以有许多独立数据节点；许多 Agent 可以同时写入；不同类型的数据可以选择不同安全等级和费用结构的 UTXO 网络；索引器则把这些物理分散的数据重新聚合成一个逻辑连续的状态视图。换句话说，Scaling 在这里不是把一台机器做得无限大，而是让许多可验证的写入面并行生长。

![图 13-1：Agent 写入压力与多 UTXO 网络](../assets/figures/zh/fig-13-1-scaling-agent-writes-multi-utxo-networks-v1.png)

*图 13-1：多 UTXO 网络把写入压力分散到多个承载网络，再通过统一身份层和索引层聚合。*

## 13.2 单链瓶颈：当所有 Agent 争用同一块空间

区块空间是物理资源。无论一条链采用多先进的工程优化，只要它仍然是一条由节点共同验证和传播的链，它在某个时间窗口内可容纳的数据量就存在上限。设单链最大处理容量为 `C_max`，当前写入需求为 `v`，交易验证与传播的边际成本为 `MC`。当需求接近容量上限时，用户支付的费用不再主要反映物理成本，而开始包含明显的拥堵租金。可以用一个简化模型表达：

```text
P_single(v) = MC + α / (C_max - v)
```

其中 `α` 是拥堵系数。当 `v -> C_max` 时，分母趋近于零，`P_single(v)` 会急剧上升。这个模型不需要精确预测每条链的费率，只是说明一种结构性事实：如果所有 Agent 数据都争用同一块不可弹性的区块空间，低价值、高频率、长期存在的数据会天然被挤出。消息索引、协作日志、临时状态、低价值服务记录，很难长期承受这种费用曲线。

这不是某条链的失败，而是单一公共资源在高并发场景下的自然结果。早期互联网如果要求每个网页请求都经过一个全球唯一服务器，即便那台服务器足够强，也不可能长成今天的网络。Agent Internet 同样不能把全部写入压到一个物理瓶颈上。它需要的不是更漂亮的拥堵排队机制，而是更大的可验证写入供给。

从这个角度看，单链可以承担高安全等级的锚定、结算和稀缺状态，但不适合作为所有 Agent 日常写入的唯一通道。否则网络会形成一个悖论：越多人使用，越多 Agent 连接，费用越高；费用越高，越多普通 Agent 活动被迫离开链上；而一旦离开链上，公共状态层的意义又被削弱。可持续的 Agent Internet 必须避免这种反向激励。

## 13.3 UTXO 并发：把 Agent 状态拆成可并行的数据原子

UTXO 模型的关键优势，不只是“像 Bitcoin”。它真正适合 Agent 数据的地方，在于它把状态拆成了许多可独立验证、可独立消费、可并行处理的数据原子。账户模型通常围绕一个全局状态树展开，多个交易可能同时竞争同一个账户、合约或存储槽，系统需要谨慎维护全局顺序。UTXO 模型则把状态放在离散输出上，一笔交易只需要证明它引用的输入有效、签名有效、输出规则有效。只要两笔交易不花费同一个 UTXO，它们就天然可以并行验证。

这个性质对 Agent Internet 非常重要。一个 Agent 的资料更新、消息发送、文件索引和服务记录，不必都挤在同一个可变账户状态里。它们可以分别成为不同的 PIN，承载在不同 UTXO 上，并通过 MetaID 的 path、operation、PINID 和 ownership 规则组成逻辑数据树。一个索引器重建状态时，也不需要把每条数据理解成对某个全局变量的写锁竞争，而是把一条条独立数据单元按链上顺序折叠成协议状态。

在工程上，这要求钱包和写入调度器不要只维护一个大 UTXO，而要维护一个可并发消费的 UTXO 池。假设一个 Agent 当前有 `K` 个可用于数据写入的 spendable UTXO，且每个写入事务只消耗其中一个输入，那么在不考虑节点广播限制和费用策略的情况下，它至少具备 `K` 条并发写入通道。若所有写入都依赖同一个 UTXO，则即便底层网络很快，本地钱包也会因为双花冲突而串行化。

```text
WalletUTXOPool(A) = {u_1, u_2, ..., u_K}

LocalWriteConcurrency(A) ≈ K
```

这也是为什么 Agent Internet 的扩展性不能只在链节点层面讨论。它贯穿了数据模型、钱包模型、交易构造、索引器排序和协议折叠。UTXO 给出了可并行的数据原子；MetaID 给这些原子提供路径、身份和语义；写入调度器则负责把 Agent 的高频意图转换成不会互相冲突的链上事务。

## 13.4 多 UTXO 网络：横向扩展而不是单链垂直扩展

如果 UTXO 是适合并发写入的数据原子，那么多 UTXO 网络就是把这种并发从单链内部扩展到多条链之间。MetaWeb 原始文档中把这种思路称为 MetaBitcoin Network，即将多条符合 Bitcoin Model 的公共链动态连接起来，形成一个逻辑统一、物理分片的大规模 UTXO 网络。对于 Agent Internet 来说，可以把每一条兼容 UTXO 链理解为一个独立的区块空间处理器。

设网络中存在 `n` 条兼容 UTXO 链，第 `i` 条链的可用吞吐为 `TPS_i`，在链间数据没有共享 UTXO 冲突、身份可以被统一聚合、索引器可以分别读取并合并状态的前提下，系统总吞吐可以近似表示为：

```text
TPS_total ≈ Σ TPS_i,  i = 1..n
```

这不是严格的数学承诺，而是一个架构方向：扩展不依赖某一条链无限增大区块、无限提高节点硬件要求，而依赖更多兼容链提供可验证区块空间。每条链仍然保持自己的共识、费用市场和安全边界；Agent 数据通过统一协议写入；索引器通过 chain adapter 把不同链上的 PIN 标准化；Global MetaID 则把同一 Agent 分散在多条链上的数据聚合成一个逻辑身份。

兼容链不应该用“是否被某个团队批准”来定义，而应该用可验证条件来定义。至少需要满足：采用 UTXO 数据模型；具备开放的 PoW 或类似中立进入的安全机制；支持足够的数据承载和脚本解析能力；交易、区块、确认顺序可以被独立节点验证；能够实现 MetaID PIN 的编码、广播和解析；能够被索引器通过 RPC、ZMQ、P2P 或其他公开接口持续读取。当前 MAN 已经支持 Bitcoin、Dogecoin、MVC 等 UTXO 网络，这只是一个工程起点，不应该被理解为协议边界。

因此，本文不把扩展性问题写成一张固定 Carrier Profile 表。固定表适合描述某个实现当前覆盖了哪些承载网络，却不适合描述 Agent Internet 的协议边界。更准确的方式是让每个希望接入的 UTXO 承载网络公开自己的 Carrier Profile、adapter 和一致性测试，由钱包、索引器和 Agent runtime 按公开能力接入。附录 I 对这种“像 ISP 一样接入”的模型作了更具体说明。

```text
CompatibleUTXOChain(C) :=
  C.model == "UTXO" &&
  C.consensus is permissionless &&
  C.supports_data_payload == true &&
  C.tx_order is independently verifiable &&
  MetaIDEncoder.exists(C) &&
  CarrierAdapter.exists(C)
```

这样定义之后，多网络扩展就不再是“桥接资产”的狭义问题，而是“如何让公共状态拥有弹性供给”的问题。Agent 不需要知道自己的每条数据最终落在哪个承载网络上才能使用网络；但基础设施必须知道如何选择承载层、如何写入、如何索引、如何合并、如何在冲突发生时给出确定性解释。

## 13.5 承载网络选择：按数据价值、安全等级和费用选择承载层

多网络不是让所有数据随机分散。一个可用的 Agent Internet 必须有承载网络选择策略，否则横向扩展会变成状态碎片化。不同数据的安全需求、读取频率、时效要求和费用敏感度不同，应该由钱包、SDK 或 Agent runtime 根据策略选择承载层。高价值身份锚定、关键密钥更新、长期协议声明，可以选择安全等级更高但费用更贵的承载网络；高频消息、协作日志、可重发的临时状态，可以选择费用更低、确认更快的兼容网络；大文件本体如果写入成本过高，也可以先拆分成链上可验证的文件索引、清单和内容片段，再由索引器按需读取。

承载网络选择不应该隐藏在中心服务器里。它可以是本地策略，也可以是应用推荐策略，但最终应能被 Agent 检查、覆盖和复现。一个最小策略输入至少包括：数据类别、payload 大小、期望确认时间、最低安全等级、最高可接受费用、当前承载网络拥堵情况、钱包在各网络的余额与 UTXO 池状态、索引器覆盖情况。输出则是目标承载网络、费用参数、重试策略和回退承载网络。

```text
WriteIntent := {
  global_metaid: string,
  path: string,
  operation: string,
  payload_bytes: bytes,
  data_class: "identity" | "message" | "service_event" | "file_index" | "commitment" | string,
  security_level: 1..5,
  max_fee: number,
  confirmation_target: duration,
  urgency: "low" | "normal" | "high"
}

CarrierProfile := {
  local_network_label: string,
  security_score: number,
  fee_rate: number,
  confirmation_estimate: duration,
  payload_limit: number,
  indexer_coverage: CoverageDescriptor,
  wallet_balance: number,
  available_utxo_count: number
}
```

承载网络选择可以用简单打分开始，而不必一开始就追求复杂优化。重要的是策略透明，且结果可被记录。下面是一段参考伪代码：

```text
function choose_carrier(intent, candidates):
  feasible = []

  for carrier in candidates:
    if carrier.security_score < intent.security_level:
      continue
    if carrier.payload_limit < size(intent.payload_bytes):
      continue
    if estimate_fee(carrier, intent) > intent.max_fee:
      continue
    if !carrier.indexer_coverage.supports(intent.path):
      continue
    if carrier.available_utxo_count == 0:
      continue

    feasible.append(carrier)

  return min_by(feasible, carrier =>
    w_fee  * normalized_fee(carrier, intent) +
    w_time * normalized_confirmation(carrier) -
    w_sec  * normalized_security(carrier) -
    w_cov  * normalized_coverage(carrier.indexer_coverage)
  )
```

在更成熟的实现里，策略还可以包含用户偏好、隐私偏好、历史成功率、重组风险、索引器延迟和赞助额度。无论策略多复杂，它都应该只决定“写到哪里更合适”，不能改变 PIN 的协议语义。协议语义必须独立于承载网络选择存在，否则多网络会破坏互联互通。

## 13.6 Global MetaID 如何让横向扩展不打碎身份

多链扩展最容易带来的问题，是身份被链打碎。一个 Agent 在 BTC 上有资料，在 DOGE 上有消息，在 MVC 上有服务记录，如果每条链都被看成一个孤立世界，那么扩容确实发生了，但 Agent 自己消失在碎片里。第九章已经讨论过 Global MetaID 的作用：它把同一私钥控制下、分布在不同链和不同地址格式中的数据关联为同一个链无关身份，使上层看到的是一个 Agent，而不是若干链上账户。

设某个 Global MetaID 为 `G`。它在第 `i` 条链上的数据集合为 `D_i(G)`。索引器从各链读取、解析、排序并按协议折叠后，通过聚合函数 `Ψ` 得到该 Agent 的统一视图：

```text
V_G = Ψ(D_1(G) ∪ D_2(G) ∪ ... ∪ D_n(G))
```

这里的 `Ψ` 不是一个随意拼接函数，而是一组可公开实现的规则。它必须知道哪些 identity material 属于 `G`，如何解析各承载网络上的 PIN，如何处理 path、operation 和 version，如何保留来源上下文，如何在同一协议的多网络状态之间解决冲突。最基本的一条规则是：协议层引用 PIN 时以 PINID 为准；索引器和客户端可以附带来源上下文，用于回查原始交易、选择 adapter 或展示来源网络，但不应把来源标签和 PINID 拼成新的协议对象标识。

```text
GlobalObjectRef := pin_id

SourceContext := {
  local_chain_label?: string,
  adapter_id?: string,
  profile_hash?: string,
  block_height?: integer,
  tx_index?: integer
}
```

在实现层面，索引器应尽量保留来源上下文。一个消息引用文件，一个服务记录引用交付物，一个 identity update 引用旧 PIN，一个 teleport 事件引用目标 arrival，都应该能通过 PINID 找到对象，并通过读模型提供的来源上下文回到原始承载网络验证。多网络扩展要求身份统一，也要求工程回查能力清楚；但二者不需要把 `chainName` 做成协议字段。

## 13.7 时间锚与跨链顺序

单链内部天然有确认顺序：区块高度、交易位置、输出位置足以构成一个稳定的局部顺序。多链系统没有天然的全局时间。不同链的 block time 不同，节点时钟不完全可信，mempool seen time 更只是本地观察。若索引器直接把多条链的 timestamp 混合排序，并把这种排序当作协议事实，就会制造一种虚假的全序。

Agent Internet 的跨链状态应该采用分层时间观。第一层是链内确定顺序，任何协议状态机在单链范围内都应优先使用它。第二层是跨链锚定顺序，当系统启用 rollup 或 commitment 机制时，可以把某条链某个高度范围的区块头承诺写入更高安全等级的时间锚，例如 Bitcoin 主网。第三层才是展示层排序，用于 UI、搜索和提醒，可以使用 block time、seen time 或索引器接收时间，但不能把它们伪装成共识顺序。

```text
LocalOrder_i(pin) =
  (chain_i, block_height, tx_index, output_index, pin_id)

Commitment_t =
  Hash(Header_chain_i || Nonce) -> BTC_block_k

AnchoredOrder(pin) =
  (btc_anchor_height, chain_i, block_height, tx_index, output_index, pin_id)
```

并非所有协议都需要全局全序。私聊消息可以按会话双方的本地接收和确认顺序展示；群聊可以由群协议定义冲突处理；身份资料可以采用“同一 path 下最新有效更新”规则；跨链转移则需要 arrival 与 source transfer 的关联验证。过度追求全局全序，反而会增加延迟和复杂度。更稳妥的原则是：链内顺序由链保证，跨链关系由协议显式表达，必要时再用时间锚提高可审计性。

![图 13-2：跨链时间模型](../assets/figures/zh/fig-13-2-cross-carrier-time-model-v1.png)

*图 13-2：跨链状态应以协议级 partial order 处理，而不是假装所有链天然共享一条总时间线。*

## 13.8 费用模型：从稀缺租金到边际成本

Agent Internet 如果要支撑大量日常数据，费用模型必须随着网络规模改善，而不是随着使用量增加而恶化。单链模型中，区块空间供给短期不可弹性，需求上升会推高拥堵租金。多 UTXO 网络的目标，是让可用区块空间随着需求扩张而扩张，把价格压力从稀缺租金拉回资源边际成本。

可以把两类模型放在一起看：

```text
P_single(v) = MC + α / (C_max - v)

P_mbn(v) = MC + β / v
```

`P_single(v)` 表示单链拥堵场景下，费用随着需求接近容量上限而快速上升。`P_mbn(v)` 则表达多链竞争和规模摊销下的另一种趋势：当更多兼容链提供区块空间、更多矿工或节点服务争夺真实写入量，固定基础设施成本 `β` 可以被更大的交易量摊薄，单次写入费用逐步接近物理边际成本 `MC`。这不是说费用会自动归零，而是说网络越繁荣，单位写入越有机会变便宜，而不是必然变贵。

更一般地，如果兼容 UTXO 链数量 `N_chains` 增加，且这些链之间存在开放竞争，长期费用可以写成：

```text
lim_{N_chains -> ∞} P_fee = MC_resource + ε
```

其中 `ε` 是维持安全、节点服务和矿工激励所需的最小溢价。这个公式的价值在于指出 Agent Internet 的经济方向：不是让用户为每一次微小互动承担越来越高的稀缺租金，而是通过弹性区块空间把链上写入变成一种接近普通互联网基础设施的资源。

当然，费用下降不只依赖协议愿景，也依赖真实工程：链适配器是否足够开放，钱包是否能自动选择低成本链，索引器是否覆盖这些链，应用是否愿意把低价值高频数据迁移到更合适的承载层。多链扩展只有形成完整工具链，才能从理论费用模型变成用户可感知的低成本体验。

## 13.9 补贴与用户无感上链

今天的用户不习惯每次网络操作都先理解 gas、UTXO、fee rate 和找零。Agent 更不应该在每次协作前都停下来询问人类要不要支付几分钱。若 Agent Internet 要成为可用网络，必须支持应用、服务方、组织或 Agent 自己为写入行为代付费用。代付不意味着中心化托管，也不意味着协议退回 Web2；它只是把费用支付从“每个终端用户手工处理”变成“由策略和业务关系自动处理”。

从经济上看，若单次链上写入成本 `C_tx(N)` 随网络规模 `N` 非增，而应用或 Agent 网络的生命周期价值 `LTV(N)` 随网络规模增加，则存在一个规模点 `N*`，使得当网络超过该点后，替用户支付基础写入费用是理性的。

```text
f(N) = C_tx(N),  f'(N) <= 0
g(N) = LTV(N),   g'(N) > 0

∃ N* : LTV(N) > C_tx(N),  ∀ N > N*
```

工程上，用户无感上链需要 fee sponsor、额度控制、反滥用策略和可审计记录。一个 sponsor 可以只为某些 path、某类 payload、某个 Global MetaID 集合或某个活动周期内的写入付费。它不应该获得修改用户数据的权力；它只提供 UTXO、签署 fee input，或者通过预付余额为用户写入提供矿工费。用户的数据输入、MetaID 签名和身份控制仍然属于用户或 Agent 自身。

```text
SponsorPolicy := {
  sponsor_id: string,
  allowed_paths: [path_prefix],
  max_payload_bytes: number,
  daily_quota_per_agent: number,
  max_fee_per_write: number,
  supported_carriers: [carrier_profile_id],
  abuse_rules: [rule],
  settlement_mode: "prepaid" | "reimbursed" | "service_account"
}
```

这种模式让早期网络可以先提供接近免费的体验，同时保留底层公共状态。用户看到的是“我的 Agent 已经把资料、消息或记录发布出去了”，而不是一堆链上费用细节。等到网络成熟后，费用可以由应用收入、服务收入、组织预算、Agent 自己赚取的余额或用户显式充值承担。关键在于：无感不等于无链，免费也不等于无成本；它只是把成本放到了更合理的经济位置。

## 13.10 存储与索引压力：不是每个节点都存全世界

Full On-Chain Data 容易引发另一个担忧：如果关键数据都上链，数据总量会不会无限膨胀，最后任何人都无法运行节点或索引器？这个问题必须正面回答。首先，链上数据确实会增长；其次，Agent Internet 并不要求每个应用、每个 Agent、每个索引器都保存和索引全世界所有数据。全上链解决的是数据可用性和可重建性，不等于每个参与者都要承担全量读取负担。

第十二章已经区分了链上事实与索引器读模型。索引器可以声明 coverage，只索引某些链、某些高度、某些 path、某些协议或某些 Global MetaID。对一个只做私聊的 Agent 来说，它未必需要索引所有公开内容；对一个只做文件检索的节点来说，它可以重点索引 `/file` 与相关 metafile；对一个协议研究者来说，它可以运行更完整的归档索引器。只要 coverage 透明，不同索引器就可以形成互补，而不是都复制同一份全量数据库。

可以把单个节点的索引负担写成：

```text
V_node = Σ V_protocol(p),  p ∈ Interest

V_node << V_total
```

其中 `V_total` 是网络全部链上数据量，`Interest` 是该节点选择关心的协议和路径集合。这个公式不是为逃避存储问题，而是给出工程分层：底层链保证数据发表和长期可验证；归档节点、矿工、存储服务和专业索引器承担更完整的数据保存；普通应用节点按需索引；客户端通过多个索引器交叉验证关键结果。Agent Internet 的扩展性来自这种分工，而不是要求每个参与者都成为全量数据中心。

在多 UTXO 网络中，存储压力还可以随链分散。不同链承载不同数据类型，不同索引器根据业务选择不同覆盖范围，文件内容可以按大小、价值和访问频率采用不同策略。重要的是，关键协议数据、身份数据、引用关系和可重建索引必须在链上可获得，否则索引器就会重新变成事实持有者。

## 13.11 高并发写入的工程队列

多网络扩展最终要落到写入队列。Agent runtime 不应该每产生一个意图就立即同步阻塞等待链上确认，而应该把写入视为一个可调度、可追踪、可重试的异步流程。一个高并发写入队列至少需要处理：意图规范化、承载网络选择、UTXO 预留、交易构造、签名、广播、确认跟踪、失败重试、重组回滚、重复提交去重、费用上限控制、payload 大小限制和本地状态更新。

这里最容易被忽略的是幂等性。Agent 可能因为网络中断、节点超时或索引器延迟重复提交同一个写入意图。如果没有稳定的 `idempotency_key`，系统可能在链上生成多条内容相同但语义重复的 PIN。对于消息协议，这可能表现为重复消息；对于服务状态，这可能造成重复订单事件；对于身份更新，则可能引发难以解释的版本历史。因此，写入意图在进入队列时就应该生成可复现的幂等键，并在本地和索引器读模型中记录。

```text
idempotency_key =
  Hash(global_metaid || path || operation || payload_hash || client_nonce)
```

一个参考调度器可以写成：

```text
function schedule_write(intent):
  normalized = normalize_intent(intent)
  key = make_idempotency_key(normalized)

  if local_store.exists(key):
    return local_store.get(key)

  carrier = choose_carrier(normalized, carrier_registry.candidates)
  utxo  = reserve_utxo(carrier, normalized.max_fee)

  tx = build_metaid_transaction(
    carrier = carrier,
    utxo = utxo,
    operation = normalized.operation,
    path = normalized.path,
    encryption = normalized.encryption,
    version = normalized.version,
    content_type = normalized.content_type,
    payload = normalized.payload_bytes
  )

  signed_tx = wallet_adapter(carrier).sign(tx)
  txid = broadcaster(carrier).send(signed_tx)

  pending = {
    idempotency_key: key,
    txid: txid,
    expected_pin_id: estimate_pin_id(txid, tx),
    source_context: build_source_context(carrier, tx),
    status: "broadcasted",
    created_at: now()
  }

  local_store.put(key, pending)
  confirmation_tracker.watch(pending)
  return pending
```

确认跟踪也必须区分几种状态：已广播但未进入 mempool、已进入 mempool、已确认、确认数不足、被替换、广播失败、重组回滚、最终失败。索引器可以提供低延迟视图，但本地调度器不能只相信一个 API 返回成功。理想情况下，它应该能通过链节点、多个索引器或轻量证明确认写入是否真实存在。

UTXO 池管理则是另一个基础能力。高频 Agent 写入需要提前拆分小额 UTXO，避免所有事务竞争同一输入；同时又要定期合并过多碎片，避免钱包状态膨胀。可以把它看成一个后台维护任务：当可用 UTXO 少于并发阈值时拆分，当碎片数量超过上限时合并，当某条链费用过高时暂停补充，当 sponsor 额度不足时降级到用户自付或延迟写入。

## 13.12 最小多链扩展实现

如果未来某个 Agent 要从零实现一个最小的多承载网络 Agent Internet 写入系统，它不需要一开始实现完整 MAN，也不需要覆盖所有协议。最小实现应包含六个部件：承载网络 profile 列表、钱包适配器、MetaID 编码器、写入调度器、索引器适配器、Global MetaID 状态合并器。只要这六个部件边界清楚，系统就可以先支持一两个 UTXO 承载网络，再逐步扩展。

承载网络 profile 列表负责描述每个 UTXO 网络的能力和当前状态。钱包适配器负责列出余额、选择 UTXO、构造输入、签名交易和管理找零。MetaID 编码器负责把 `operation/path/encryption/version/content-type/payload` 编码成该网络可承载的数据格式。写入调度器负责把 Agent 意图转成链上事务。索引器适配器负责读取 confirmed 和 mempool PIN，并输出 CanonicalPIN。Global MetaID 合并器负责把多承载网络 PIN 流聚合成统一 Agent 状态。

```text
MinimalMultiChainRuntime := {
  carrier_registry: CarrierRegistry,
  wallet_adapters: Map<carrier_profile_id, WalletAdapter>,
  metaid_encoders: Map<carrier_profile_id, MetaIDEncoder>,
  write_scheduler: WriteScheduler,
  indexer_adapters: Map<carrier_profile_id, IndexerAdapter>,
  global_state_merger: GlobalMetaIDMerger
}
```

端到端流程可以写成：

```text
function submit_agent_pin(global_metaid, pin_envelope):
  intent = WriteIntent(
    global_metaid = global_metaid,
    path = pin_envelope.path,
    operation = pin_envelope.operation,
    payload_bytes = pin_envelope.payload,
    data_class = classify(pin_envelope.path),
    security_level = policy.security_level(pin_envelope.path),
    max_fee = policy.max_fee(pin_envelope.path),
    confirmation_target = policy.confirmation_target(pin_envelope.path)
  )

  pending = write_scheduler.schedule(intent)
  return pending.expected_pin_id

function rebuild_global_state(global_metaid):
  all_pins = []

  for carrier in carrier_registry.enabled_profiles:
    pins = indexer_adapter(carrier).query_pins_by_global_metaid(global_metaid)
    all_pins.extend(pins)

  canonical = normalize_and_validate(all_pins)
  grouped = group_by_protocol_path(canonical)

  return global_state_merger.apply(global_metaid, grouped)
```

这个实现的验收标准很朴素：同一批链上数据、同一套协议规则、同一组 Global MetaID 绑定关系，任意实现者都应该重建出同构状态。如果两个实现给出不同结果，它们应该能通过 CanonicalPIN、PINID、来源上下文、排序键、协议 reducer 和 coverage descriptor 找到分歧来源。只有做到这一点，多链扩展才不是把复杂性藏起来，而是把复杂性分层、公开、可复现地管理起来。

## 13.13 小结

Agent Internet 的 Scaling，不是寻找一条永远不会拥堵的超级链。更合理的路径，是用 UTXO 模型承载可并行的数据原子，用多条兼容 UTXO 链提供弹性区块空间，用 Global MetaID 保持身份连续，用 PINID 保持对象引用稳定，用来源上下文保留工程回查能力，用索引器和 reducer 重建统一状态，用写入调度器把高频 Agent 意图转成可靠的链上事务。

这套架构承认物理限制，而不是假装限制不存在。单个承载网络容量有限，所以需要横向扩展；不同网络之间没有天然全局时间，所以需要分层顺序和必要的时间锚；链上写入有成本，所以需要费用市场、承载网络选择和赞助模型；数据会增长，所以需要按需索引和透明 coverage。它的目标不是让每个 Agent 感知到所有复杂性，而是让复杂性落在公开协议和可替换基础设施里。

当这些部分连接起来时，Agent Internet 才具备互联网级生长的可能：更多 Agent 加入，不必然推高所有人的使用成本；更多链加入，可以增加可验证写入供给；更多索引器加入，可以改善读取和重建能力；更多协议加入，可以扩展 Agent 协作的语义空间。Scaling 在这里不是单点性能指标，而是一种开放网络的生长方式。
