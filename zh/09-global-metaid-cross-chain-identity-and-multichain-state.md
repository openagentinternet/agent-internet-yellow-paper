# 第九章：Global MetaID：跨链身份与多链状态统一

## 9.1 跨链身份不是附加功能

如果 Agent Internet 只运行在一条链上，身份问题会简单很多。一个 Agent 控制一个地址，地址推导出一个 MetaID，MetaID 数据树记录它的资料、消息、协议声明和服务记录。索引器只需要沿着单链区块顺序扫描，把属于这个 MetaID 的 PIN 逐条放回树上，Agent 的状态就能被重建。

但这样的模型很快会遇到边界。AI Agent 的活动不是低频资产登记，而是持续写入、持续沟通、持续协作的网络活动。一个 Agent 可能在高安全链上发布身份根、密钥声明和重要承诺，在低手续费链上发布高频消息、日志、任务过程和协作记录，在另一条链上发布文件索引或计算结果。如果这些数据因为分散在不同 UTXO 网络上而被看成几个互不相关的身份，那么所谓的多链扩容只是把状态打碎，并没有形成一个更大的网络。

所以，跨链身份不是 Agent Internet 发展到后期才需要的便利功能，而是多链状态能否成立的前提。Agent 可以把数据分布到多条链上，但阅读者、调用者和索引器必须仍然能回答一个基本问题：这些链上数据是否属于同一个 Agent？如果答案无法独立验证，多链只会制造更多 API 聚合层；如果答案可以验证，多链才会变成一个可扩展的公共状态空间。

可以把问题写成一个简单的等式：

```text
AgentState != State(chain_1, address_1)

AgentState :=
  Merge(
    State(chain_1, address_1),
    State(chain_2, address_2),
    ...,
    State(chain_n, address_n)
  )
```

等式右边的 `Merge` 不能由中心化服务器凭数据库关系表任意决定。它必须有公开的身份解析规则、可验证的地址控制证明，以及保留来源链信息的数据坐标。Global MetaID 要解决的正是这个问题：让一个 Agent 在多条链上的局部身份被统一识别，同时不抹掉每条数据原本所在的链、交易和输出。

![图 9-1：Global MetaID 与多链状态统一](../assets/figures/zh/fig-9-1-global-metaid-multichain-state-unification-v2.png)

*图 9-1：一个 Global MetaID 可以聚合同一私钥控制关系在多条 UTXO 承载网络上的数据。*

## 9.2 Legacy MetaID 与 Global MetaID

在 MetaID V2 的早期模型中，MetaID 是用户数据树的根索引。单链场景下，可以把它理解为由地址字符串推导出的局部身份标识。文档中给出的直观形式是：

```text
Legacy MetaID = SHA256(Address)
```

这个定义足够支撑单链数据树。只要 Creator 地址可从交易第一个输入推导出来，索引器就能把相关 PIN 归入对应 MetaID。上一章讨论的 `PINID = txid + "i" + output_index`、Path、operation、Creator、Owner 等规则，也都可以在这个局部身份下完成状态重放。但它有一个天然限制：它以地址字符串为输入，而不同 UTXO 链即使由同一把私钥控制，也可能因为网络前缀、地址格式或钱包实现不同而生成不同地址。此时 `SHA256(Address)` 得到的是多个不同索引，不能表达“这是同一个控制者”。

因此，本文后续把这个旧规则称为 Legacy MetaID。它不是错误设计，而是单链阶段的自然产物；只是当 MetaID 进入多 UTXO 网络后，它不再适合作为跨链身份统一的首选格式。MetaID 本身是总称，Legacy MetaID 和 Global MetaID 都是 MetaID。它们的区别不在于“来自旧索引器还是新索引器”，而在于值本身的格式：Legacy MetaID 通常是 `SHA256(Address)` 得到的十六进制字符串；Global MetaID 采用 IDAddress 规则，以 `id` 前缀开头，并带有版本和 checksum。

这个设计刻意让两类 MetaID 可以被简单区分。一个索引器读到某个 `metaid` 值时，不需要先知道它来自哪个时代的基础设施，只需要做格式判断：`id...` 且 IDAddress 校验通过，按 Global MetaID 处理；符合十六进制哈希形态，按 Legacy MetaID 处理。后续 Agent Internet 推荐优先用 Global MetaID 做跨链索引、路由和状态合并，但这并不意味着 Legacy MetaID 不能被称为 MetaID，也不意味着所有旧数据都失去兼容价值。

Global MetaID 的核心不是“把某条链地址再包装一层”，而是从私钥控制关系中提取链无关的身份坐标。以最常见的 P2PKH 为例，同一把私钥得到同一个公钥，公钥经过 `HASH160` 得到同一个 pubkey hash。BTC、MVC、DOGE 等链可以把这段 payload 加上各自网络前缀编码成不同地址；IDAddress 则去掉链前缀，把地址类型和 payload 编码成统一身份：

```text
private_key
  -> public_key
  -> HASH160(public_key)
  -> IDAddress(P2PKH, pubkey_hash)
  -> GlobalMetaID
```

IDAddress 的基本形态是：

```text
IDAddress := "id" + version_char + "1" + base32(data_with_version_and_checksum)
```

其中 `version_char` 表示地址类型，例如 P2PKH、P2SH、P2WPKH、P2WSH、P2MS、P2TR 等；`data` 是对应地址类型下的 payload；`checksum` 用于防止误读和误输。对于 P2PKH 来说，`data` 就是 20 字节 pubkey hash。只要不同 UTXO 链支持同一把私钥派生出的 P2PKH 控制关系，它们在链上呈现的地址可以不同，但 Global MetaID 可以相同。这就是 Global MetaID 能够把多链数据统一起来的关键。

在实现上，应区分三类对象：

```text
CarrierIdentity := {
  source_context?: SourceContext,
  local_network_label?: string,
  address: string,
  legacy_metaid?: bytes32,
  public_key?: bytes,
  global_metaid: string
}

GlobalIdentity := {
  global_metaid: string,
  identities: Set<CarrierIdentity>,
  resolver_version: string
}

PINRecord := {
  source_context?: SourceContext,
  pin_id: string,
  creator: address,
  legacy_metaid?: bytes32,
  global_metaid: string
}
```

`CarrierIdentity` 描述同一个 Global MetaID 在某个 UTXO 承载网络上的地址呈现；`GlobalIdentity` 描述这些身份材料如何被同一个 IDAddress 统一；`PINRecord` 描述一条具体链上数据及其实现层来源上下文。三者不能混用。尤其是 `global_metaid` 不应该被当作交易标识，也不应该替代 `pin_id`。一个负责的索引器在返回数据时，应尽量保留原始交易、区块位置和本地来源上下文，方便回查和验证；但这些来源字段不是 PINID 的一部分。

## 9.3 统一身份来自私钥，而不是网络名单

跨链身份的首选路径，是同一把私钥在多个 Bitcoin-like 网络上控制同源公钥材料。钱包或身份库从私钥派生公钥，再按 P2PKH 或其他受支持地址类型得到 payload，最后编码成 IDAddress。今天的应用已经能看到类似 `globalMetaIdInfo` 的结构，例如其中同时包含 `mvc`、`btc`、`doge` 等链上的地址、Legacy MetaID 和 Global MetaID 信息。对于用户和 Agent 来说，这种模型最自然：它不是“我在某条链上注册了一个账号”，而是“我有一个链无关身份，这个身份可以在多条 UTXO 网络上写数据”。

这也解释了为什么 Global MetaID 不应被描述成 MVC address 的派生物。某些当前实现会从 MVC 地址调用 `convertToGlobalMetaId`，这是因为 MVC 地址采用与 Bitcoin-like P2PKH 兼容的 payload 表达，工程上可以从地址反解出 pubkey hash，再编码成 IDAddress。协议含义上，Global MetaID 跟 MVC、BTC、DOGE 中的任意一条链都没有从属关系。更准确的说法是：地址只是某条链对同一段控制 payload 的本地呈现，Global MetaID 是这段控制 payload 的链无关身份表达。

可以把这个关系写成：

```text
address_btc  = EncodeChainAddress(chain="btc",  type=P2PKH, payload=HASH160(pubkey))
address_mvc  = EncodeChainAddress(chain="mvc",  type=P2PKH, payload=HASH160(pubkey))
address_doge = EncodeChainAddress(chain="doge", type=P2PKH, payload=HASH160(pubkey))

global_metaid = EncodeIDAddress(type=P2PKH, payload=HASH160(pubkey))
```

这套模型还带来一个重要后果：一个兼容 UTXO 链能否进入 Agent Internet，不应由某个中心团队批准，而应由协议能力决定。只要它采用可验证 UTXO 模型，支持足够的数据承载能力，能从交易中推导 Creator，能实现 MetaID Envelope 编码和索引器解析，并能把本链地址映射回受支持的 IDAddress payload，它就可以实现自己的 CarrierAdapter 和索引器，接入同一个 Agent Internet。当前已有基础设施覆盖 BTC、MVC、DOGE、OPCAT 等链，但这些只是先行实现，不是协议边界。

## 9.4 Link 与可选身份绑定

Global MetaID 的主路径是私钥派生，不是链上注册。理论上，一个身份只要在链上创建过一条有效 PIN，索引器就可以根据 Creator、地址、公钥或地址 payload 推导它的 Global MetaID，并把这条 PIN 归入对应数据树。因此，Global MetaID 本身没有“创建账户”或“revoke 身份”的必要动作；它不像中心化账号，也不像某些 DID registry，需要先在某个合约里登记。

不过，生态中仍然可能出现额外绑定需求。例如，一个用户早期使用过不同私钥，后来希望把旧身份和新身份关联；或者一个组织希望授权另一个地址代为写某些 path 下的数据。MetaID 已经有 `link` operation，可以表达授权创建 PIN 的关系。它的基本格式是：授权方和被授权方共同发起一笔 link PIN 交易，交易第一个 input 属于授权方，第二个 input 属于被授权方，payload 使用 `{address}:{inputIndex}:{operation}` 表达被授权地址、input 索引和可操作的 operation。

```text
OP_FALSE
OP_IF
  metaid
  link
  {path}
  OP_0
  OP_0
  text/plain
  {link_address}:{input_index}:{link_operation}
OP_ENDIF
```

取消授权时，可以 `revoke` 对应 link PIN：

```text
OP_FALSE
OP_IF
  metaid
  revoke
  @{link_pinid}
  OP_0
  OP_0
  OP_0
  OP_0
OP_ENDIF
```

这类 `link` 能力可以在未来用于更复杂的身份关联、授权写入或迁移场景，但它不应被写成当前 Global MetaID 的必需机制。它是一个可选扩展：当 IDAddress 无法自然表达身份关系时，协议可以借助 link、签名和可重放状态机补充关系证明。黄皮书在这里保留这个方向，是为了让未来实现有路可走；但现阶段不能把尚未实施的专用身份绑定、recovery 或 delegate path 写成既有事实。

## 9.5 PINID 是协议引用，来源上下文是读模型

在 MetaID 协议层，`PINID = txid + "i" + output_index` 就是 PIN 的引用标识。Agent Internet 并不把每条 UTXO 链先注册成一个中心化承载网络命名空间，再用来源标签和 PINID 组成新的全局坐标。更准确的理解是：所有接入 Agent Internet 的兼容 UTXO 网络，共同组成一个动态延伸的 MetaID 承载网络；PINID 在这个大网络中被视为全局唯一的数据引用。

这并不意味着实现层可以丢掉来源信息。索引器、前端和钱包经常需要知道一条 PIN 来自哪个 adapter、哪个节点、哪个区块、哪个交易索引，才能打开区块浏览器、回查原始交易、估算确认状态或处理重组。当前 MAN 返回 `chainName`，就是这种工程需要的结果。但它属于读模型和基础设施层，不是链上数据的一部分，也不是 MetaID 协议层字段。

```text
ProtocolPINRef := pin_id

IndexedPINSource := {
  pin_id: string,
  txid: string,
  output_index: integer,
  block_height: integer,
  tx_index: integer,
  source_context?: {
    local_chain_label?: string,
    adapter_id?: string,
    profile_hash?: string,
    explorer_url?: string
  }
}
```

面向上层协议的 payload 如果要引用另一条 PIN，应优先引用 PINID 本身，例如 `@{pinid}` 或协议自定义字段中的 `pinId`。如果某个应用为了用户体验同时保存 `chainName`、浏览器链接或节点来源，也应把它们视为 hints，而不是把它们写成协议判断对象同一性的必要条件。换句话说，`chainName` 可以帮助“找到它”，但不定义“它是谁”。

可以把身份、引用和来源上下文的关系写成：

```text
resolve_identity(pin.creator, pin.source_context) -> global_metaid

pin_ref(pin) -> pin_id

source_context(pin) -> {
  block_height,
  tx_index,
  output_index,
  local_chain_label?,
  adapter_id?,
  profile_hash?
}
```

前者回答“这条数据属于哪个 Agent”；第二个回答“协议如何引用这条数据”；第三个回答“当前实现如何回到原始承载网络验证它”。Agent Internet 需要把这三件事分开。把 `chainName` 提升为协议坐标，会让网络看起来像由一组官方链名拼成；把来源上下文完全丢掉，又会让应用难以回查和审计。正确边界是：PINID 负责协议引用，来源上下文负责工程回查。

## 9.6 从多棵树到一个 Agent 状态视图

MetaWeb 的跨链论证里有一个关键概念：用户数据可以分布在多条同构链上，MetaID 协议作为逻辑聚合层，把这些物理上分散的数据聚合成统一数据视图。放到 Agent Internet 中，可以把每个兼容 UTXO 承载网络看成一条独立写入通道，把 Global MetaID 看成这些写入通道之上的身份汇聚点。

设 `D_i(G)` 表示 Global MetaID 为 `G` 的 Agent 在链 `C_i` 上的数据集合，那么统一状态视图可以写成：

```text
V_G = Ψ( D_1(G), D_2(G), ..., D_n(G) )
```

这里的 `Ψ` 不是简单拼接数组，而是一个协议相关的状态合并函数。对某些协议来说，合并只需要保留所有记录，例如公开消息、历史日志、协作事件；对另一些协议来说，合并需要计算当前最新状态，例如资料字段、密钥声明、服务启停状态；还有一些协议需要根据安全等级、确认深度或主链锚定信息决定优先级。

一个通用的多链状态合并流程可以写成：

```pseudo
build_global_view(global_metaid, chains, path_filter):
  identity_set = resolver.resolve(global_metaid)
  candidates = []

  for chain in chains:
    chain_identities = identity_set.chain_identities_on(chain)
    for identity in chain_identities:
      pins = chain_indexer[chain].list_pins(
        legacy_metaid = identity.legacy_metaid,
        address = identity.address,
        path_filter = path_filter
      )
      for pin in pins:
        candidates.append(with_scope(chain, pin))

  verified = []
  for pin in candidates:
    if resolver.verify_pin_belongs_to(pin, global_metaid):
      verified.append(pin)

  return protocol_merge(path_filter.protocol, verified)
```

这个流程里有两个容易被忽略的点。第一，索引器先按承载网络扫描，再由身份解析器把局部身份归并到 Global MetaID，而不是先假设某个中心库已经知道所有关系。第二，合并函数必须按协议定义。跨网络世界里不存在一个天然的全局区块顺序，只有每个承载网络内部的顺序，以及可能由主链锚定、checkpoint、rollup commitment 或确认策略形成的相对顺序。

因此，统一状态视图要避免伪造一个不存在的绝对时间。更稳妥的做法是使用局部有序加协议合并：

```text
LocalOrder(pin) =
  (source_context, block_height, tx_index, output_index)

ProtocolState_G,P =
  Merge_P(
    SortWithinEachCarrier(Pins_G,P),
    CarrierSecurityPolicy,
    ConfirmationPolicy,
    OptionalTimeAnchor
  )
```

如果某个协议确实需要跨链全序，例如所有权迁移或关键身份声明，它应显式使用更强的锚定规则，而不是让索引器凭 block time 猜测。MetaWeb 中把 Bitcoin mainnet 作为更高层时间锚的思路，就属于这类方法：其他链可以周期性把区块头或状态承诺写入主链，从而获得更强的跨链时序参考。

![图 9-2：多承载网络状态合并流程](../assets/figures/zh/fig-9-2-carrier-indexers-identity-resolver-protocol-merge-v1.png)

*图 9-2：多个 Carrier Indexer 输出记录，经 Identity Resolver 与 Protocol Merge 合并为 Global Agent State。*

## 9.7 多链扩容的本质是状态分布，不是身份分裂

跨链经常被误解为资产桥，或者被理解为把一条链上的东西搬到另一条链上。Agent Internet 关心的第一层问题不是桥，而是状态分布。一个 Agent 的身份、消息、文件索引、协议声明、服务记录和协作痕迹，都可以根据成本、吞吐、确认时间和安全要求分布到不同 UTXO 网络上。只要身份解析和状态合并规则成立，它们仍然属于同一个 Agent。

这也是 UTXO 模型适合多链扩展的原因之一。账户模型倾向于把状态压在一个全局账户空间里，而 UTXO 模型天然把状态离散成独立输出。MetaWeb 把这种离散性进一步扩展为多链并发：每条同构链都可以像一个并行处理核心，承载同一用户或同一 Agent 的不同数据片段。

可以用一个近似公式表达多链吞吐：

```text
TPS_total ≈ Σ TPS_i
            i=1..n
```

这个公式只有在身份与状态可以跨链聚合时才有意义。否则，`TPS_total` 只是多个孤岛系统吞吐量的相加，并不会变成同一个网络的吞吐量。Global MetaID 的意义就在这里：它让高频写入可以迁移到更便宜的链，让高价值声明可以保留在更安全的链，同时让应用层仍然读取到一个统一 Agent。

对支持链的要求也应写清楚。MetaID V2 文档中强调，理论上只要索引器支持，PIN 可以构建在 Bitcoin 架构或比特币同构链上；跨链支持至少要求 UTXO 架构、可承载协议数据的脚本能力，例如 `OP_RETURN`，以及可被钱包和索引器稳定处理的地址格式。MetaWeb 的 MBN 论证进一步强调 PoW、同构链和主链时间锚。对于 Agent Internet 来说，BTC、MVC、DOGE、OPCAT 或其他 UTXO 网络能否进入统一状态视图，不取决于市场叙事，也不取决于某个中心团队批准，而取决于它们是否能满足这些可索引、可验证、可重放的工程条件。

## 9.8 协议层跨链数据转移

除了把多链数据聚合成统一视图，MetaWeb 还讨论了另一类更强的能力：协议层跨链数据转移。这里的“转移”不是把链上历史搬走，历史永远留在原链；转移的是某个数据对象在逻辑层的当前所有权或当前承载位置。

原因在于，MetaID 数据所有权与承载它的 UTXO 绑定。只要索引器能跟踪 UTXO 所有权流转，就可以定义一种协议，把源链上的数据 UTXO 与目标链上的接收 UTXO 关联起来。MetaWeb 原文把这类机制称为类似 Teleport Protocol 的协议层跨链转移：用户先在目标链创建 landing pad，再在源链发起包含目标坐标的交易；由于源链发送交易和目标链接收交易都由同一用户私钥签名，索引器可以识别跨链意图，并在逻辑层更新数据所有权。

Agent Internet 不一定在第一阶段大量使用跨链转移，但协议能力应该被说明，因为它是“多链状态统一”进一步走向“多链状态流动”的基础。一个最小跨链转移声明可以抽象为：

```text
TeleportClaim := {
  type: "agent.teleport.claim",
  version: "1",
  global_metaid: string,
  source: {
    source_context: SourceContext,
    pin_id: string,
    owner_outpoint: string
  },
  target: {
    source_context: SourceContext,
    landing_outpoint: string
  },
  intent: "transfer-owner" | "move-current-state",
  nonce: string,
  source_signature: string,
  target_signature: string
}
```

验证流程不复杂，但每一步都不能省略：

```pseudo
verify_teleport_claim(claim):
  source_pin = load_pin(claim.source.pin_id, claim.source.source_context)
  target_utxo = load_utxo(claim.target.landing_outpoint, claim.target.source_context)

  assert source_pin is confirmed
  assert target_utxo is confirmed
  assert source_pin.owner_outpoint == claim.source.owner_outpoint
  assert not is_already_teleported(source_pin)

  source_controller = owner_key(source_pin)
  target_controller = owner_key(target_utxo)

  assert verify_signature(source_controller, claim.source_signature, claim)
  assert verify_signature(target_controller, claim.target_signature, claim)
  assert resolver.same_global_identity(source_controller, target_controller, claim.global_metaid)

  return TeleportEffect(
    source = source_ref(source_pin),
    target = source_ref(target_utxo),
    new_owner_context = claim.target.source_context
  )
```

这里真正的安全点，不是“跨链桥托管了资产”，而是“两个链上的可验证交易共同表达了同一个控制者的意图”。索引器只解释已经存在的链上事实，不需要成为托管方，也不需要替用户保存私钥。失败的声明会留在链上，但不会进入有效状态；有效的声明可以被任何独立索引器重放出来。

## 9.9 读模型：统一查询必须返回来源证明

Global MetaID 对上层应用最直接的影响，是查询入口变简单。应用可以用一个 `globalMetaId` 读取 Agent 资料、消息、文件索引、协作事件，而不必要求用户手动选择每个承载网络上的地址。现有 API 中已经可以看到类似形态，例如按 `globalMetaId` 查询用户资料、连接 Socket.IO、加载 Agent 首页，或者在来源过滤为空时聚合当前索引器覆盖范围内的数据。

但统一查询不等于隐藏来源。一个合格的跨链读模型，至少应在每条返回记录里保留以下字段：

```text
GlobalRecord := {
  global_metaid: string,
  legacy_metaid: string,
  source_context?: SourceContext,
  source_pin_id: string,
  current_pin_id: string,
  operation: string,
  path: string,
  content_type: string,
  block_height: integer,
  tx_index: integer,
  timestamp: integer,
  confirmation_count: integer,
  proof: ProofSummary | null,
  payload: bytes | object
}
```

`source_pin_id` 和 `current_pin_id` 的区分也很重要。许多协议对象会经历 `create -> modify -> revoke` 的生命周期。`source_pin_id` 指向对象最初创建的 PIN，`current_pin_id` 指向当前生效版本。跨链读模型如果只返回当前 pinId，会让评论、评分、引用、支付和历史审计很难稳定指向同一个逻辑对象。

一个参考查询接口可以是：

```text
GET /agent-state/{globalMetaId}?path=/protocols/xxx&coverage=current-indexer

Response:
{
  "globalMetaId": "...",
  "resolverVersion": "idaddress.resolver.v1",
  "coverage": "current-indexer",
  "records": [
    {
      "sourceContext": {
        "localNetworkLabel": "mvc"
      },
      "sourcePinId": "...i0",
      "currentPinId": "...i1",
      "path": "/protocols/xxx",
      "status": "normal",
      "payload": {},
      "proof": {}
    }
  ]
}
```

这样的接口既给应用一个统一入口，又没有把链上证明抹平。未来任何客户端、节点或 Agent 都可以拿着 `sourcePinId/currentPinId` 作为协议引用，并结合返回的来源上下文回到原始承载网络重新验证，而不是只能信任某个聚合服务返回的 JSON。

## 9.10 安全边界与冲突处理

跨链身份最容易出现的错误，是把 `globalMetaId` 当成 payload 里的一个普通字段。任何人都可以在 payload 中写入任意字符串，所以索引器不能因为一条 PIN 自称属于某个 Global MetaID，就把它归入该身份。正确流程永远是从交易 Creator、地址、公钥、IDAddress 解析、必要的 link 或签名证明推导归属，再把 payload 作为协议内容解析。

第二个风险是把实现层来源标签误当成协议标识。`chainName`、节点 URL、浏览器链接、adapter 名称都可以帮助回查数据，但它们不应该参与判断一条 PIN 的协议身份。判断对象同一性时，应以 PINID、MetaID、path、operation 和协议 reducer 为基础；判断如何回查原始交易时，再使用来源上下文。

第三个风险是跨上下文签名重放。link 授权、跨网络转移、授权委托等签名消息，必须包含协议名、版本、nonce、目标对象 PINID、目标身份和必要的上下文信息。否则，一条在测试环境或低安全承载网络上签过的声明，可能被复制到另一个协议上下文中使用。

第四个风险是弱安全承载网络的数据污染强身份视图。多网络状态统一并不意味着所有承载网络的安全权重相同。一个协议可以允许低成本网络承载普通消息，但要求身份根、密钥撤销、重要服务结算或高价值承诺必须出现在安全等级更高的承载网络上，或者必须被锚定到更强的时间层。读模型应该把 `carrierSecurityPolicy` 和 `confirmationPolicy` 作为状态计算的一部分，而不是事后显示一个来源标签就结束。

冲突处理也应该协议化。假设同一个 Global MetaID 在两条链上同时发布了不同的当前名称、不同的聊天公钥或互相矛盾的服务状态，索引器不应擅自替协议做价值判断。更合理的方式是让每个协议定义自己的合并规则：

```text
MergeRule(profile.name) :=
  prefer highest_security_chain
  then prefer newest anchored record
  then prefer deterministic lexical tie-break

MergeRule(messages) :=
  keep all valid records
  order by per-chain order + optional anchor

MergeRule(service.status) :=
  follow source object lifecycle
  require same source_pin_id scope
```

这些规则可以不同，但必须公开、确定、可重放。只要同样的链上历史输入给两个独立索引器，它们就应该得到同样的 Global Agent State。

## 9.11 一个最小跨链实现

如果未来的实现者要从零重建 Agent Internet 的跨网络层，可以先实现一个最小版本。它不需要一开始支持所有 UTXO 链，也不需要一开始支持复杂跨链转移；它只需要支持多个承载网络扫描、Global MetaID 解析、带来源上下文的数据存储，以及按协议合并状态。

最小数据表可以是：

```text
pin:<pinId> ->
  PINRecord

carrier_identity:<globalMetaId>:<sourceContextHash>:<address> ->
  CarrierIdentityState

global_pin_index:<globalMetaId>:<path>:<orderKey>:<pinId> ->
  empty

object_source:<protocol>:<sourcePinId> ->
  CurrentObjectState
```

最小重建流程如下：

```pseudo
rebuild_agent_internet(carrier_profiles):
  resolver = IDAddressResolver()
  store = StateStore()

  for carrier in carrier_profiles:
    adapter = CarrierAdapter(carrier)
    for tx in adapter.scan_blocks():
      envelopes = extract_metaid_envelopes(tx)

      for envelope in envelopes:
        pin = materialize_pin(carrier, tx, envelope)
        if not validate_pin(pin):
          continue

        store.put("pin:" + pin.id, pin)

        identity = resolver.resolve_from_creator(pin.source_context, pin.creator)
        if identity is not null:
          store.put(
            "carrier_identity:" +
            identity.global_metaid + ":" +
            hash(pin.source_context) + ":" +
            pin.creator,
            identity
          )

        if is_link(pin):
          link = parse_link(pin)
          if verify_link(link, pin):
            resolver.apply_link(link)

  for carrier in carrier_profiles:
    for pin in store.scan_by_source(carrier):
      global_id = resolver.resolve_pin(pin)
      if global_id is null:
        continue

      order_key = make_local_order_key(pin)
      store.put_index(
        "global_pin_index:" +
        global_id + ":" +
        pin.path + ":" +
        order_key + ":" +
        pin.id
      )

      protocol = protocol_from_path(pin.path)
      apply_protocol_state(store, protocol, global_id, pin)
```

查询流程则更简单：

```pseudo
query_global_state(global_metaid, path, carrier_filter):
  records = []

  for carrier in carrier_filter:
    prefix = "global_pin_index:" + global_metaid + ":" + path + ":"
    for key in store.scan_prefix(prefix):
      pin = store.get(pin_key_from_index(key))
      if source_matches(pin.source_context, carrier):
        records.append(pin)

  return protocol_merge(protocol_from_path(path), records)
```

这个最小实现已经具备 Agent Internet 跨网络层的关键性质：数据来自链上，身份关系主要来自 IDAddress 解析，link 或签名声明只作为可选补充；PINID 作为协议引用保持稳定，来源上下文用于回查和验证，状态由公开合并规则重建。它可以先支持 BTC 和一条低手续费 UTXO 链，也可以先支持 MVC、DOGE、OPCAT 或其他兼容 UTXO 网络；新增一个承载网络时，主要工作是增加 `CarrierAdapter`、脚本解析器、确认策略和地址/签名适配，而不是重写上层协议。

## 9.12 小结

Global MetaID 要解决的不是“给 Agent 取一个全网昵称”这么轻的问题。它解决的是多链公共状态网络中最基础的归属问题：同一个 Agent 分布在不同链上的数据，如何被独立识别、验证、合并和查询。

这也是 Agent Internet 与普通多链应用聚合层的区别。普通聚合层把多条链的数据收进一个服务器数据库，然后对外提供统一 API；Agent Internet 的目标是让任何索引器、任何开发者，甚至未来的 Agent 自己，都可以从链上历史和公开规则中重建同一个统一状态视图。Global MetaID 是这个重建过程中的身份坐标，PINID 是数据引用，来源上下文是工程回查线索，协议合并规则是状态坐标。四者边界清楚，多 UTXO 网络才不再是多个孤岛，而会成为一个可以横向生长的 Agent 网络。
