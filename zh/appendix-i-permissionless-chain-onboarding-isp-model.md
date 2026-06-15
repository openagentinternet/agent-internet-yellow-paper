# 附录 I：Permissionless Chain Onboarding：像 ISP 一样接入 Agent Internet

## I.1 本附录的范围

本附录处理一个容易被误解的问题：Agent Internet 如何“支持”新的 UTXO 公链。

在传统项目语境中，支持某条链常常意味着项目方维护一个中心化列表，决定哪些链可以接入、哪些链不能接入。这个说法不适合 Agent Internet。Agent Internet 的目标不是成为多链项目的控制方，也不是把若干条链组织成一个联盟网络；它更接近一种开放网络协议。只要某条链能够承载可验证的 MetaID 数据、能够被独立索引、能够让地址和身份材料被第三方解析，它就可以成为 Agent Internet 的一个承载网络。

因此，本附录不列出一个“官方批准链列表”。它定义的是一条新的 UTXO 公链怎样把自己接入进来：它需要公开哪些能力，提供哪些 adapter，接受哪些一致性测试，以及怎样让其他索引器、钱包、Agent runtime 和客户端不依赖私有协商就能读取它的数据。

## I.2 链不是平台，链更像 ISP

如果把 Agent 看作一台会行动、会写入、会通信的电脑，那么兼容 UTXO 链更像网络运营商。不同运营商可以有自己的内部网络、节点部署、费用策略、带宽能力、运行成本和安全等级；但只要它们在边界处遵循同一套可互操作协议，用户就可以跨运营商通信。互联网并不要求每个应用理解中国电信、AT&T 或其他 ISP 的全部内部工程细节；应用关心的是地址、路由、数据包、可达性和协议语义。

Agent Internet 也应该采用这个边界。每条链内部如何组织矿工、节点、RPC、ZMQ、费用市场、区块大小、确认策略和数据承载格式，是链侧自己的工程问题。Agent Internet 关心的是另一组问题：一条链是否能承载 MetaID Envelope，是否能让第三方从交易中解析出 PIN，是否能把 Creator 地址转换为 Global MetaID，是否能公开链上顺序和确认状态，是否能让可替代索引器重建相同的 CanonicalPIN 流。

这一区分很重要。它让 Agent Internet 避免变成某个团队维护的多链平台，也避免变成几条链的半封闭联盟。链侧接入应该像 ISP 加入互联网一样：遵循公开规则、公布边界能力、让别人能够验证，然后由钱包、索引器、应用和 Agent 自主选择是否读取、写入和信任这条链。

## I.3 兼容链的最小条件

第十三章已经说明，多链扩展不是把所有状态强行压进一条链，而是让多条兼容 UTXO 链共同提供弹性区块空间。本附录把“兼容”拆成更工程化的条件。

一条链若要作为 Agent Internet 的承载网络，至少应满足以下条件。第一，它的共识、交易、区块和确认顺序能够被独立节点验证，而不是只能从某个私有 API 获得。第二，它应提供开放进入的安全模型，PoW 是本文主要讨论的路径；如果采用其他机制，也必须公开说明它的验证边界和中立性假设。第三，它应提供 UTXO 或足够接近 UTXO 的独立输出模型，使高并发数据写入可以被拆成局部事务，而不是被迫争用一个全局账户状态。第四，它应有明确的数据承载方式，可以把 MetaID Envelope 编码进交易，并能在第三方节点或索引器中还原出来。第五，它应有可公开实现的地址解析规则，使 Creator 地址能够被转换为 IDAddress / Global MetaID 所需的 payload。第六，它应提供可持续读取链上数据的接口，例如节点 RPC、ZMQ、P2P 数据流、区块文件或其他公开同步方式。

这些条件不是为了排除某条链，而是为了避免把“支持”变成口头声明。Agent Internet 只依赖可验证事实：能不能写、能不能读、能不能解析、能不能重放、能不能由第三方在没有私有数据库的情况下重建状态。

```text
CompatibleCarrierChain(C) :=
  C.transactions_are_publicly_verifiable &&
  C.consensus_boundary_is_publicly_verifiable &&
  C.entry_is_permissionless &&
  C.ordering_is_replayable &&
  C.has_utxo_like_independent_outputs &&
  C.can_encode_metaid_envelope &&
  C.creator_address_payload_is_decodable &&
  C.can_stream_or_query_blocks_publicly
```

这个谓词不是链的营销标签。它应该由代码、profile、测试向量和索引器运行结果来证明。

## I.4 Chain Profile 是自声明能力文件，不是准入许可

新的链要接入 Agent Internet，最重要的第一步不是向某个中心方申请，而是发布一份 Chain Profile。Chain Profile 是链侧自声明的能力文件，用来告诉钱包、索引器和 Agent runtime：这条链怎样编码 MetaID 数据，怎样解析地址，怎样估算费用，怎样确认交易，怎样处理重组，以及怎样验证一笔链上 PIN。

Chain Profile 可以由链侧团队发布，也可以由第三方索引器、钱包开发者或社区维护者发布。关键不在于谁发布，而在于它是否足够公开、稳定、可测试。客户端可以内置某些 profile，也可以从多个源下载 profile；但 profile registry 只是发现机制，不应被理解为中心化准入机构。

一份最小 Chain Profile 可以采用如下结构：

```json
{
  "schema": "agent-internet.chain-profile.v1",
  "localNetworkLabel": "example",
  "network": "mainnet",
  "consensus": {
    "type": "pow",
    "permissionless": true
  },
  "dataModel": {
    "type": "utxo",
    "txidFormat": "hex",
    "outputReference": "txid:vout"
  },
  "addressProfiles": {
    "p2pkh": {
      "supported": true,
      "encoding": "base58check",
      "version": "0x00",
      "payloadBytes": 20
    },
    "p2sh": {
      "supported": true,
      "encoding": "base58check",
      "version": "0x05",
      "payloadBytes": 20
    },
    "segwit": {
      "supported": false,
      "hrp": null
    }
  },
  "metaidCarriers": [
    {
      "name": "carrier-name",
      "envelopeFields": [
        "metaid",
        "operation",
        "path",
        "encryption",
        "version",
        "content-type",
        "payload"
      ],
      "maxPayloadBytes": 100000,
      "parser": "open-source-parser-reference"
    }
  ],
  "feePolicy": {
    "unit": "sats_per_vbyte",
    "dustRule": "chain-specific",
    "recommendedConfirmations": 6
  },
  "finalityPolicy": {
    "safeConfirmations": 6,
    "reorgHandling": "rollback-and-replay"
  },
  "nodeInterfaces": {
    "rpc": "bitcoin-json-rpc-compatible",
    "zmq": true,
    "p2p": true
  },
  "indexerInterfaces": {
    "canonicalPin": "agent-internet.canonical-pin.v1",
    "coverageDescriptor": true
  },
  "conformance": {
    "fixtures": "https://example.org/agent-internet/example-chain-fixtures.json",
    "profileHash": "sha256:..."
  }
}
```

这个 JSON 不是要求所有链照抄同一组数值。它表达的是 profile 应该回答的问题。不同链的地址前缀、payload 上限、费用单位、确认策略和数据承载格式可以不同；只要这些差异被公开写入 profile，adapter 就可以在边界处把它们转换成统一的 CanonicalPIN 与 Global MetaID 读模型。

## I.5 链侧需要实现的三个 adapter

一条链真正接入 Agent Internet，至少需要三个 adapter：写入 adapter、地址 adapter、索引 adapter。

写入 adapter 负责把 Agent 的 WriteIntent 转成该链上的交易。它需要选择 UTXO、构造输出、编码 MetaID Envelope、估算费用、签名、广播，并返回可追踪的交易坐标。不同链可以有不同的 inscription 或数据承载格式，例如 witness、scriptSig、locking script 或链侧自定义格式；这些差异不应该暴露给上层协议。上层只应该看到：某个 path、某个 operation、某段 payload，被写入了某条链的某个交易位置。

地址 adapter 负责从 Creator 地址或公钥材料中提取 IDAddress 所需的 payload。对 P2PKH 场景来说，这通常是 `HASH160(pubkey)`。如果一条链使用不同地址前缀，只要 payload 相同，就仍然可以通过 IDAddress 得到同一个 Global MetaID。若某条链的地址模型无法稳定恢复受支持 payload，它仍可以通过额外协议扩展接入，但这种扩展必须公开签名域、绑定规则和重放规则，不能只存在于某个中心数据库。

索引 adapter 负责从该链的区块、交易和 mempool 中解析出 MetaID PIN，并输出统一的 CanonicalPIN。索引 adapter 不应把链侧细节直接泄漏成上层语义，也不能在解析失败时静默丢弃数据。它应明确给出 invalid reason、coverage 范围、确认状态和重组处理策略。一个最小索引 adapter 可以只覆盖部分高度或部分 path，但必须声明自己的 coverage。

```text
CarrierAdapter(C) :=
  WriteAdapter(C)
  + AddressAdapter(C)
  + IndexAdapter(C)

WriteAdapter:
  WriteIntent -> SignedTransaction -> BroadcastResult

AddressAdapter:
  CreatorAddress -> IDAddressPayload -> GlobalMetaID

IndexAdapter:
  BlockStream | TxStream -> CanonicalPINStream
```

这三个 adapter 的存在，才是“接入”的工程含义。没有公开 adapter 和测试样例，只说某条链“支持 Agent Internet”，对第三方实现者没有足够价值。

## I.6 来源上下文是回查线索，不是协议坐标

当前 MAN、前端和部分基础设施会使用 `chainName` 这样的字段，例如 `btc`、`doge`、`mvc` 这类短名可以出现在接口返回和示例中。它的作用是工程性的：帮助客户端选择 adapter、打开对应区块浏览器、展示来源网络、查询节点接口或处理确认策略。

但 `chainName` 不应被理解为 MetaID 协议字段，也不应被写成 Agent Internet 的全网命名体系。协议层引用一条 PIN 时使用 PINID；来源上下文只说明当前实现如何回查这条 PIN。若未来出现命名冲突，profile 可以通过 profile hash、公开仓库、链 genesis 信息、网络 magic、节点参数或其他可验证材料来消除歧义，而不是依赖某个私有表格的口头解释。

因此，读模型可以返回来源上下文：

```json
{
  "localNetworkLabel": "example",
  "txid": "hex-encoded-transaction-id",
  "vout": 0,
  "pinId": "globally-unique-pin-id",
  "blockHeight": 123456,
  "confirmations": 6
}
```

这个对象说明“当前实现如何回查数据”，不说明“这条链被谁批准”，也不改变 `pinId` 的协议引用地位。对 Agent 来说，来源网络和安全等级可以显式可见。一个高价值身份更新可以要求更高安全承载网络和更多确认；一个低价值协作日志可以选择费用更低的网络。链选择是策略问题，不应被隐藏成中心平台的默认行为。

## I.7 当前实现证据与协议边界

当前已有的工程资料可以证明多链接入是可行的。`man-p2p` 的公开 README 已明确描述它是面向 MetaID 协议的多链索引器，并列出 Bitcoin、Dogecoin、MVC 的索引支持；它还说明不同链可以使用不同 inscription 格式，例如 Bitcoin 的 SegWit witness / Taproot、Dogecoin 的 P2SH ScriptSig、MVC 的自定义格式。这个事实说明，链侧差异可以被 adapter 吸收，索引器上层仍然输出面向 MetaID 的查询能力。

但这不意味着 Agent Internet 的协议边界等于当前 MAN 支持的链集合。MAN 是一个重要参考实现，不是协议本身；现有支持链是工程起点，不是永久边界。OPCAT 或其他 UTXO 公链若要进入同一个网络，也应按同样原则发布 Chain Profile、实现 adapter、公开测试样例，并让第三方索引器能独立验证其链上 PIN。

这也是本文不在正文中维护固定 Chain Profile 表的原因。固定表格很容易让读者误以为接入是中心化批准过程。更好的做法是：黄皮书定义 profile 需要回答的问题，参考实现提供若干已验证 profile，链侧和社区可以继续提交新的 profile 与 conformance 结果。随着时间推移，生态中的链集合应该由公开能力和实际使用形成，而不是由本文一次性写死。

## I.8 接入流程

一条新的 UTXO 公链想要接入 Agent Internet，可以按下面的顺序推进。

第一步，发布 Chain Profile。它至少应说明本地网络标签、共识类型、地址格式、数据承载格式、费用单位、确认策略、重组处理、节点接口和索引接口。如果某些字段还没有稳定，应标注为 experimental，而不是把不确定性藏起来。

第二步，实现地址 adapter。开发者应能从本链 Creator 地址得到 IDAddress payload，并能从 Global MetaID 转回本链可用地址。对 P2PKH 链来说，这一步相对直接；对其他地址类型，应严格遵循 IDAddress 支持的版本和 payload 长度。

第三步，实现写入 adapter。它应能把 MetaID Envelope 七字段写入本链交易，并返回交易坐标。写入 adapter 还应处理 dust、找零、费用估算、重试和广播失败。

第四步，实现索引 adapter。它应能从节点或公开数据流中读取交易，解析出 PIN，输出 CanonicalPIN，并声明 coverage。索引器可以是 MAN-compatible，也可以是其他实现；关键是输出足够规范，让上层 reducer 能重放状态。

第五步，发布 conformance fixtures。fixtures 应包含原始交易或可验证交易坐标、预期 Envelope 字段、预期 CanonicalPIN、预期 Global MetaID、无效样例和重组样例。没有 fixtures 的 profile 很难被未来 AI 或第三方开发者可靠复刻。

第六步，让多个实现互相验证。理想状态下，链侧官方 adapter、独立索引器、钱包 SDK 和 Agent runtime 对同一批 fixture 给出相同结果。若结果不同，应通过 CanonicalPIN、PINID、来源上下文、invalid reason 和 coverage descriptor 找到差异来源。

```text
onboard_chain(profile):
  validate_profile_shape(profile)
  address_adapter = build_address_adapter(profile.addressProfiles)
  write_adapter = build_write_adapter(profile.metaidCarriers, profile.feePolicy)
  index_adapter = build_index_adapter(profile.nodeInterfaces, profile.metaidCarriers)

  for fixture in profile.conformance.fixtures:
    raw = load_fixture_transaction(fixture)
    pin = index_adapter.parse(raw)
    assert pin == fixture.expectedCanonicalPIN
    assert resolve_global_metaid(pin.creatorAddress) == fixture.expectedGlobalMetaID

  publish_profile_hash(profile)
  publish_coverage_descriptor(profile.localNetworkLabel or profile.profileHash)
```

## I.9 Conformance fixtures 应包含什么

如果未来 AI 只靠文档和公开资料重建 Agent Internet，最依赖的不是口号，而是 fixture。Chain Profile 说明“应该怎么做”，fixture 证明“这样做是否一致”。

一组最小链级 fixtures 应包含：一笔普通 `create` PIN、一笔 `modify` PIN、一笔 `revoke` PIN、一笔包含较大 payload 的 PIN、一笔故意损坏 Envelope 的交易、一笔地址解析样例、一笔 SimpleMsg 或其他协议 path 样例，以及至少一个重组或确认状态变化样例。每个样例都应给出输入、预期输出和失败理由。

```json
{
  "fixtureId": "example-create-pin-001",
    "localNetworkLabel": "example",
  "rawTransaction": "hex-or-reference",
  "expectedCanonicalPIN": {
    "operation": "create",
    "path": "/info/name",
    "encryption": "0",
    "version": "1.0.0",
    "contentType": "text/plain",
    "payloadSha256": "hex",
    "creatorAddress": "chain-address",
    "globalMetaId": "idq1..."
  },
  "expectedValidity": {
    "valid": true,
    "invalidReason": null
  }
}
```

fixtures 的作用不是替代实现，而是让实现之间有共同校准点。一个新索引器如果能通过同一批 fixtures，就说明它至少在链级解析、地址转换和 CanonicalPIN 输出上与其他实现一致。至于它是否索引全量历史、是否高可用、是否适合生产，则属于 coverage 与运维能力问题。

## I.10 哪些不是 Agent Internet 核心需要决定的事

为了避免边界混乱，本附录也明确几件 Agent Internet 不应该替链侧决定的事。

Agent Internet 不决定一条链的共识参数，不决定它的区块大小，不决定它的矿工费市场，不决定它的节点软件发布节奏，也不决定它是否具有足够高的经济安全性。不同链的安全等级可以不同，费用可以不同，确认速度可以不同，索引难度也可以不同。Agent runtime 和钱包可以根据数据价值选择链；索引器可以根据资源选择 coverage；用户和应用可以根据风险偏好选择信任策略。

Agent Internet 也不保证所有链上的数据具有同等安全性。一个 PIN 来自哪条链、确认了多少个区块、是否经历过重组、是否由足够多索引器观察到，都应作为状态元数据保留。开放网络不是把差异抹平，而是把差异公开出来，让上层策略可以做出明确判断。

最后，Agent Internet 不要求每个节点索引所有链。全量索引器、轻量索引器、个人索引器、协议专用索引器可以并存。只要它们公开 coverage，并能对自己覆盖范围内的数据给出可重放、可验证的读模型，就可以参与网络。

## I.11 小结

兼容链加入 Agent Internet，不是加入一个中心化项目，也不是进入某个固定联盟。它更像一个新的 ISP 接入开放互联网：链侧提供可验证区块空间、地址解析、数据承载和公开读取能力；Agent Internet 提供统一的身份、Envelope、Path、协议语义、CanonicalPIN、索引器读模型和 Global MetaID 聚合规则。

这正是多链扩展能够成立的原因。每条链保留自己的物理网络和安全边界，但在协议边界处交出可互操作的数据单元。只要这些数据单元能被第三方写入、读取、解析、验证和重放，Agent 就可以把它视为同一个开放网络的一部分。未来的链不需要等待许可；它需要做的是把接入能力公开到足够具体，让人类和 AI 都能独立实现。
