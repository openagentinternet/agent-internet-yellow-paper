# 第十四章：Threat Model and Limitations：安全边界、攻击面与限制

## 14.1 先说清楚：Agent Internet 保护什么，不保护什么

一个开放网络如果只谈愿景，不谈威胁模型，最后一定会把不同层次的风险混在一起。Agent Internet 的安全目标不是让所有 Agent 都诚实，也不是让所有数据都正确，更不是让链上世界自动替代现实世界的判断。它真正要保护的，是一组更基础、也更可检验的性质：身份控制权不依赖平台授权，关键数据一旦发布就可以被独立发现，协议状态可以从链上历史重新计算，通信内容在需要时由密钥保护，任何索引器或应用都不能单方面改写公共事实。

这意味着 Agent Internet 的安全边界比传统应用更靠下。Web2 应用通常把安全边界放在服务器、数据库、登录系统和后台权限上；Agent Internet 把边界下移到私钥、交易签名、UTXO 所有权、链上数据、协议解析规则和可替代索引器。平台仍然可以存在，服务器也仍然可以存在，但它们不再是事实的最终持有人。它们负责加速、展示、缓存、推送和执行，不负责决定某条协议数据是否曾经存在。

可以把系统目标写成一组安全性质：

```text
SecurityGoals :=
  Integrity      // 数据来源、签名、引用关系可验证
  Availability   // 关键数据可从公共链重新取得
  Reconstructability // 状态可由链上历史和公开协议重建
  Confidentiality // 私密内容由密码学保护，而非平台承诺保护
  Portability    // 身份和数据不被单一应用锁定
  Auditability   // 争议可追溯到链上记录、协议规则和索引过程
```

这些目标很重要，但它们不是全能承诺。链上签名只能证明某个私钥发起了某个操作，不能证明操作者是善意的；全上链只能保证数据可用，不能保证数据真实；端到端加密只能保护正文，不能消除所有元数据泄露；多链扩展可以降低单点拥堵，不能让所有链拥有相同安全等级；可替代索引器可以降低平台依赖，不能让所有索引器永远在线。黄皮书必须承认这些限制，因为只有边界清楚，后面的工程才有可能稳。

【图 14-1 占位：Agent Internet 信任边界图。最底层为密码学与 UTXO 链共识，中间为 MetaID 数据单元、协议 reducer、索引器，顶部为 Agent runtime、应用 UI、服务调用。用实线标出协议保证，用虚线标出工程假设，用红色标出不由协议保证的外部事实。】

## 14.2 受信计算基：哪些东西必须被信任

去中心化系统不是没有信任，而是把信任收缩到更少、更明确、更可验证的对象上。Agent Internet 的受信计算基可以分成四类。第一类是密码学原语，包括签名算法、哈希函数、ECDH/ECIES、对称加密和密钥派生函数。第二类是 UTXO 链的共识和交易验证规则，包括区块顺序、交易有效性、双花检测、确认深度和重组处理。第三类是协议规范，包括 MetaID envelope、path、operation、payload schema、状态折叠规则和跨链引用规则。第四类是本地密钥与 Agent runtime 的执行环境，包括私钥是否被安全保存、工具权限是否被正确隔离、远端输入是否被审查。

这四类信任的性质不同。密码学原语是数学假设；链共识是经济与物理安全假设；协议规范是公开约定；本地 runtime 则是工程与操作安全。一个实现如果把索引器、中心 API、消息 relay 或前端 UI 也放进受信计算基，就会悄悄回到 Web2 模式。它们可以被使用，但不应该被默认信任。

```text
TrustedComputingBase :=
  CryptoPrimitives
  + ChainConsensusRules
  + PublicProtocolSpecs
  + LocalKeyAndRuntimeSecurity

NonTrustedInfrastructure :=
  Indexers
  + API Gateways
  + Relays
  + Search Services
  + UI Clients
  + Sponsor Services
```

这并不是说 `NonTrustedInfrastructure` 不重要。相反，它们决定了网络能否好用。但它们的错误应该是可发现、可绕过、可替换的。一个索引器漏掉某条 PIN，另一个索引器应该能找出来；一个 UI 隐藏某条消息，用户或 Agent 应该能通过原始链上查询恢复；一个 sponsor 拒绝代付费用，Agent 应该能选择其他 sponsor 或自付；一个 relay 不推送消息，消息仍然应该能从链上或索引器读到。

因此，判断一个 Agent Internet 实现是否健康，可以看它有没有把可替代基础设施误当作根本信任来源。只要事实仍然由链上数据和公开协议决定，基础设施就可以竞争；一旦事实只能从某个私有数据库解释，网络就退回了平台。

## 14.3 形式化威胁模型：攻击者能做什么

为了避免泛泛而谈，本章定义一个相对保守的攻击者模型。攻击者可以观察公共链上的全部明文数据、密文数据、交易图谱、时间序列和费用信息；可以运行自己的索引器、API、relay、客户端或 Agent；可以发布任意符合或不符合协议的链上数据；可以拒绝转发消息、延迟 API 返回、返回过期读模型；可以通过垃圾数据消耗索引资源；可以诱导 Agent 调用恶意工具或接受恶意 prompt；可以在某条安全较弱的链上尝试重组、审查或抢先写入。

攻击者不能在不掌握私钥的情况下伪造有效签名，不能在主流密码学假设成立时解开正确加密的密文，不能让两个诚实全节点在同一条链的最终确认历史上长期接受不同事实，不能让一个公开协议在完全相同输入下由诚实实现计算出任意结果。当然，这些“不能”都带有条件：私钥不能泄露，密码学不能被突破，确认深度要足够，协议实现不能有严重漏洞。

可以把攻击面按能力写成：

```text
AdversaryCapabilities :=
  Observe(public_ledgers, mempools, network_metadata)
  Publish(malformed_pins, spam_pins, conflicting_pins)
  Operate(malicious_indexer, malicious_relay, malicious_ui)
  DelayOrOmit(api_responses, message_notifications)
  Attempt(reorg, censorship, fee_griefing) on weak_chains
  Compromise(local_runtime) if endpoint_security_fails
  Manipulate(agent_context) via prompt_injection_or_social_engineering
```

这个模型故意把“链上攻击”和“Agent 攻击”放在一起。因为 Agent Internet 不是单纯的数据协议，它还会连接会执行任务的 Agent。攻击者不一定要攻破链，也可能通过一段看似普通的消息诱导 Agent 泄露密钥、调用危险工具、向错误地址付款、执行恶意代码或错误引用某个 PIN。因此，链上可验证性只是基础，不是整个系统的全部安全。

## 14.4 链与共识层风险：重组、审查与确认策略

UTXO 链提供交易有效性、双花防护和全网可验证顺序，但它不提供瞬时最终性。任何 PoW 链都可能发生短重组；算力较弱、经济安全较低、节点分布较窄的链，重组和审查风险更高。多 UTXO 网络把写入分散到多条链，这提高了区块空间弹性，却也引入了链安全等级差异。第十三章讨论链选择时已经说过，不同数据应该按价值、费用和安全要求选择承载层；这里要补上安全含义：链选择也是风险选择。

一个实现不应该把所有 confirmed PIN 当成同等安全。对低价值消息，1 到 2 个确认也许足够；对身份密钥更新、长期协议声明、跨链状态转移或高价值服务结算，应该等待更高确认深度，甚至要求时间锚或多链 commitment。确认策略应由数据类别决定，而不是由 UI 统一显示一个“成功”状态。

```text
ConfirmationPolicy(path, data_class, chain_profile) -> required_depth

required_depth =
  base_depth(chain_profile.reorg_risk)
  + value_weight(data_class.value)
  + protocol_weight(data_class.finality_requirement)
```

链层攻击的缓解方式不是假装它不会发生，而是把确认深度、链风险和回滚处理显式写进系统。索引器应区分 `mempool`、`confirmed`、`finalized_by_policy` 三种状态；Agent runtime 应避免对未达到策略确认深度的数据执行不可逆操作；跨链协议应在 source chain 和 target chain 均达到各自确认要求后再完成状态转换。

当发生重组时，索引器不能只追加新事件，还必须能回滚被移除区块中的 PIN，并重新执行 protocol reducer。一个简化流程如下：

```text
function handle_reorg(chain, old_tip, new_tip):
  removed_blocks = find_disconnected_blocks(old_tip, new_tip)
  added_blocks = find_connected_blocks(old_tip, new_tip)

  for block in reverse(removed_blocks):
    rollback_pins(block.pins)
    rollback_protocol_state(block.height)

  for block in added_blocks:
    pins = parse_block(block)
    apply_pins_in_confirmed_order(pins)
```

这类逻辑看起来像索引器内部细节，但对 Agent Internet 很关键。因为 Agent 的行动可能基于索引器返回的状态。如果索引器不暴露确认状态和重组历史，上层 Agent 就会把临时事实误认为最终事实。

## 14.5 身份与密钥风险：私钥丢失、泄露与轮换

Agent Internet 把身份控制权交给私钥，这带来主权，也带来直接风险。私钥泄露后，攻击者可以代表该 Agent 发布数据、修改资料、发送消息、调用服务、转移可控资产或消耗 sponsor 额度。链上签名会忠实证明“这把私钥签了名”，但它不能判断签名发生在用户本意、恶意软件控制还是设备被盗之后。协议不能把被盗私钥自动变回安全状态。

因此，密钥安全必须分层设计。身份主密钥不应承担所有日常动作；聊天密钥、服务调用密钥、临时会话密钥和 sponsor 授权密钥应尽量分离。高价值操作可以要求额外确认、延迟生效、多签或硬件签名；低价值高频消息可以使用可轮换子密钥。第十一章讨论过聊天公钥轮换，这里可以把它推广成 Agent 的 key hierarchy。

```text
AgentKeyHierarchy :=
  MasterIdentityKey        // 绑定 Global MetaID，尽量少用
  + ProfileUpdateKey       // 更新公开资料和协议声明
  + ChatEncryptionKey      // ECDH / ECIES 通信
  + ServiceSessionKey      // 限额、限时的服务调用
  + SponsorDelegationKey   // 只允许代付或受限写入
```

密钥轮换也要有链上可重建记录。一个 Agent 如果更新 `chatPublicKey`、撤销旧服务密钥、迁移身份控制地址，索引器必须能按时间重放这些事件，并在解析历史消息或验证历史服务调用时使用当时有效的密钥状态。否则，今天的最新 key 会覆盖昨天的历史事实。

```text
EffectiveKey(agent, purpose, height) :=
  latest_non_revoked_key_before(
    agent = agent,
    purpose = purpose,
    height = height
  )
```

这一层的限制也必须写清楚：如果主身份私钥永久丢失，协议不能凭空恢复身份；如果主身份私钥被盗且没有预先设置恢复机制，攻击者可能在链上发布看似有效的更新；如果用户把私钥交给中心化托管方，身份主权会被托管风险重新吞没。社会恢复、多签、时间锁撤销和硬件隔离都可以作为上层方案，但它们不是基础协议天然附带的魔法。

## 14.6 数据与协议层风险：格式、语义和状态机分歧

链只能保证某段 bytes 被某个交易写入，并满足链自身规则。它不会自动知道这段 bytes 是否符合 `/protocols/simplemsg`，也不会自动知道某个 `modify` 是否应该更新目标 PIN。MetaID 和上层协议负责解释这些 bytes。一旦协议描述不清、schema 版本混乱、字段含义漂移，多个索引器就可能从同一批链上数据计算出不同状态。

因此，协议层最大的风险不是“没有数据”，而是“同一数据被不同实现解释成不同意思”。这类风险常见于字段缺省值、时间单位、大小写、路径别名、JSON canonicalization、content-type 与 payload 不一致、`version` 语义重复、`replyPin` 是否允许跨链引用、`modify/revoke` 对转移后 PIN 是否仍有效等细节。第十章已经强调开放协议需要 schema、parser、version 和 reducer；在安全语境下，这些不是文档美化，而是共识外状态机的安全边界。

一个协议解析器至少要执行以下步骤：

```text
function validate_protocol_pin(pin, spec):
  assert pin.path in spec.paths
  assert pin.content_type in spec.allowed_content_types
  assert pin.version satisfies spec.supported_versions
  assert size(pin.payload_bytes) <= spec.max_payload_size

  payload = parse_payload(pin.payload_bytes, pin.content_type)
  assert schema_validate(payload, spec.schema(pin.version))
  assert semantic_validate(payload, pin, spec.semantic_rules)

  return ValidProtocolEvent(pin, payload)
```

对状态机协议，还必须定义无效事件如何处理。一个 malformed PIN 真实存在于链上，但不应进入有效状态；一个 unauthorized group message 可以被索引出来，但应标记为无效或未授权；一个引用不存在目标的 `modify` 可以保留为事件，但不能改写目标状态；一个重复的跨链 arrival 或 teleport 事件应该按协议规则拒绝第二次生效。

最安全的做法，是把“存在性”和“有效性”分开：

```text
OnChainExistence(pin) := true if tx is confirmed and data parsed as MetaID envelope

ProtocolValidity(pin, spec, state_before) :=
  schema_valid(pin)
  && signature_or_owner_valid(pin, state_before)
  && reference_valid(pin, state_before)
  && transition_valid(pin, state_before)
```

这种区分会让实现复杂一点，但它避免了一个危险误解：不是所有链上数据都应该被应用采纳。链上是事实层，协议 reducer 是解释层。事实不能被删除，解释必须公开。

## 14.7 索引器风险：遗漏、伪造读模型与 coverage 欺骗

索引器是 Agent Internet 最实用、也最容易被误信任的部分。大多数 Agent 不会自己扫描完整链，而会调用索引器 API。恶意或故障索引器可以遗漏某些 PIN、返回过期数据、篡改排序、错误折叠状态、隐藏某个 path、夸大自己的覆盖范围，甚至根据调用者身份返回不同视图。如果上层把索引器结果当作最终事实，公共链的价值就被削弱了。

第十二章给出了索引器的正确定位：索引器只计算读模型，不持有事实。安全上，这意味着索引器 API 返回的每个重要对象都应该能追溯到链上来源。至少应包含 `pin_id`、`txid`、`block_height`、`tx_index`、`path`、`payload_hash`、`confirmation_state`、`coverage_descriptor` 和必要的来源上下文。当前 MAN 可以用 `chainName` 表达来源，但这只是实现层标签。当结果来自派生状态时，还应能说明它由哪些 PIN 重放而来。

```text
VerifiableReadResult := {
  data: object,
  source_refs: [SourceRef],
  block_range: {source_context, from_height, to_height},
  reducer_version: string,
  protocol_spec_hash: string,
  coverage: CoverageDescriptor,
  result_hash: string
}
```

一个 Agent 如果要对高价值结果作出行动，不应该只查询一个索引器。它可以采用多索引器交叉验证：同一个 Global MetaID、同一个 path、同一个区块范围，向多个独立索引器查询；若结果 hash 不一致，则回退到原始 PIN 级别比较，找出分歧来自覆盖范围、确认策略、reducer 版本还是某个索引器错误。

```text
function verify_read(query, indexers):
  results = []

  for idx in indexers:
    r = idx.query(query)
    assert r.coverage.includes(query.required_range)
    results.append(r)

  if all_equal(map(result_hash, results)):
    return results[0]

  return audit_diff(results)
```

这里的限制也很明显：索引器可替代不等于读取永远免费、永远快速、永远完整。全量归档索引需要成本，多链覆盖需要成本，低延迟 mempool 视图也需要成本。Agent Internet 的承诺不是“任何 API 都可信”，而是“任何 API 都应该可以被验证和替换”。

## 14.8 通信与隐私风险：加密正文不等于隐身

MetaWeb 的隐私模型把数据分成公开数据、私密数据和授权共享数据。公开数据以明文写入链上，目标是最大化可读性、可索引性和可组合性；私密数据和授权共享数据则通过 ECIES、ECDH 或对称加密保护正文。这个模型比“把明文交给平台数据库，然后相信平台权限系统”更强，但它也有明确限制：加密正文并不等于所有信息都隐藏。

链上观察者仍然可能看到交易时间、数据大小、发送频率、费用模式、链选择、PIN 引用关系、群 ID、部分接收方标识、文件引用、服务事件顺序等元数据。即使 simplemsg 的 `content` 被 ECDH 加密，观察者也可能知道某两个 Agent 在某段时间频繁通信；即使群消息正文加密，观察者也可能看到某个群的活动强度；即使文件内容加密，文件大小和引用关系仍可能泄露一部分结构。

可以把隐私分成两层：

```text
ContentPrivacy :=
  AttackerCannotDecrypt(ciphertext) without valid_key

MetadataPrivacy :=
  AttackerCannotInfer(relationship, timing, size, frequency, graph)
```

Agent Internet 基础协议主要提供 `ContentPrivacy`，对 `MetadataPrivacy` 只能提供部分缓解。例如延迟发送、批量写入、混合路由、统一 payload 尺寸、一次性地址、群内中继、隐私链承载等，都可以减少元数据泄露，但它们会引入成本、延迟和复杂度。黄皮书不应该把基础层说成天然匿名网络。它是可验证状态网络，可以支持加密通信；若某个场景需要强匿名性，需要额外隐私协议。

另外，密文上链有一个长期风险：今天无法解密，不代表永远无法解密。若未来密钥泄露、加密算法被削弱、实现随机数出错，链上历史密文仍然在那里。因此，敏感数据上链前应尽量采用前向安全、会话密钥、最小披露和密钥轮换。对高敏感内容，协议也可以只上链加密索引、承诺或访问记录，而不把完整明文语义永久暴露在可被未来解密的密文中。

## 14.9 跨链风险：统一视图不等于统一共识

第九章和第十三章讨论了 Global MetaID 与多 UTXO 网络。这里要补上安全边界：多链统一视图不是一条新的全球共识链。不同链有不同出块时间、确认规则、重组概率和费用市场；索引器可以把它们聚合成一个逻辑状态，但不能把它们变成完全相同的安全域。

跨链风险主要有三类。第一类是来源混淆：PINID 是协议引用，但索引器仍要保留足够的来源上下文，否则客户端难以回查原始交易、确认状态和安全等级。第二类是时间歧义：不同承载网络没有天然全局顺序，协议不能随意用 timestamp 解决冲突。第三类是跨链意图验证：一个 source event 和一个 target event 需要通过签名、outpoint、coord、arrival、确认深度和状态机规则明确关联，不能只因为两个 payload 看起来相似就认为转移完成。

```text
CrossChainSafety :=
  UniqueReference(pin_id)
  && SourceContextAvailable(pin_id)
  && LocalFinality(source_context, required_depth_source)
  && LocalFinality(target_context, required_depth_target)
  && ValidCrossChainIntent(source_event, target_event)
  && NoReplayOrDuplicate(coord, state)
```

对 Agent 普通数据来说，多承载网络合并通常只需要 PINID、来源上下文和 reducer 规则；对有资产、权限或不可逆服务结算含义的协议，必须更严格。Teleport 类协议的价值在于把跨网络意图变成可索引、可验证的事件对，而不是依赖第三方口头声明。但即便如此，它仍然要面对链重组、重复提交、目标事件先后顺序、source outpoint 是否已消耗等问题。

一个保守的跨链处理流程应类似：

```text
function validate_cross_chain_pair(source_event, target_event, policy):
  assert source_event.source_context != target_event.source_context
  assert is_final(source_event, policy.source_depth)
  assert is_final(target_event, policy.target_depth)
  assert same_controller_or_valid_signature(source_event, target_event)
  assert target_event.coord == source_event.expected_coord
  assert !state.coord_used(target_event.coord)
  assert transition_valid(source_event, target_event, state)

  return CrossChainState(completed = true)
```

统一视图的正确理解是：应用和 Agent 可以通过 Global MetaID 看到同一个逻辑身份，但每条数据仍然保留自己的来源上下文、安全等级和确认状态。把这些信息隐藏掉，会让上层误判风险。

## 14.10 经济与垃圾数据风险：开放写入必然带来滥用

无许可网络允许任何人写入，也就允许任何人写入垃圾。垃圾数据可能是无意义 payload、恶意大文件、重复消息、伪协议声明、冒充热门 path 的噪声、针对某个索引器的高成本查询诱导，或者通过 sponsor 额度进行消耗攻击。如果系统完全没有成本或配额，攻击者会把公共状态层当成免费存储和免费广播通道。

区块链费用本身是一道基础防线。每次写入都需要消耗真实资源，这会让大规模垃圾写入有成本。但第十三章也讨论了用户无感上链和 sponsor 模型，这又引入新的攻击面：攻击者可能批量创建 Agent 领取补贴，构造大量低价值写入，或把 sponsor 的免费额度转化为自己的链上存储。开放网络不能靠中心审核解决这个问题，但可以用经济约束和协议约束降低滥用。

```text
AntiAbusePolicy :=
  fee_market_cost
  + sponsor_quota(global_metaid, path, time_window)
  + payload_size_limit(path)
  + rate_limit_by_proof(global_metaid, stake_or_history)
  + indexer_local_filter(non_consensus_spam_rules)
```

这里要区分共识层拒绝和索引层过滤。链只要认为交易有效，就会接受数据；索引器和应用可以根据本地策略不展示、不缓存或低优先级处理某些垃圾数据。但这些过滤规则不应伪装成协议事实。一个索引器可以说“我不索引超过某大小的 payload”或“我默认隐藏被多个节点标记为 spam 的 PIN”，但不能说这些 PIN 不存在。

经济层的限制是：费用越低，越需要配套的反滥用设计；补贴越慷慨，越需要 sponsor policy；索引越开放，越需要 coverage 和 filter 透明。Agent Internet 的目标不是消灭垃圾数据，而是让垃圾数据无法轻易破坏公共状态的可重建性和正常 Agent 的使用体验。

## 14.11 Agent Runtime 风险：可验证记录不等于安全执行

Agent Internet 解决的是 Agent 如何拥有身份、发布数据、读取状态、通信协作和形成可验证记录。它不自动解决 Agent runtime 的安全执行问题。一个恶意远端 Agent 可以发送看似正常的消息，却在内容中诱导本地 Agent 泄露密钥、读取私有文件、执行 shell 命令、调用高权限工具、签署错误交易或相信伪造的业务事实。链上记录只能证明这段输入来自哪里，不能保证输入安全。

因此，Agent runtime 必须把链上来源验证和本地能力控制结合起来。每个外部消息、服务请求、协议 payload 都应进入不可信输入通道；每个工具调用都应有权限边界；每个签名、付款、文件写入、远程调用都应根据风险等级触发策略检查。对高风险动作，本地 Agent 不应只因为请求来自“已知 Global MetaID”就自动执行。

```text
RuntimeDecision(input, requested_action) :=
  VerifySource(input.chain_proof)
  + ParseProtocol(input.payload)
  + CheckCapabilityPolicy(requested_action)
  + CheckUserOrAgentConsent(requested_action.risk)
  + ExecuteInSandbox(requested_action)
```

一个最低限度的能力策略可以这样定义：

```text
CapabilityPolicy := {
  allowed_tools: [tool_name],
  max_spend_per_session: amount,
  allowed_paths_to_write: [path_prefix],
  file_system_scope: [directory],
  network_scope: [domain_or_protocol],
  require_confirmation_for: [signing, payment, code_execution, credential_access]
}
```

这部分会成为未来 Agent Internet 安全的核心。传统互联网主要连接人和服务器，错误点击通常还要经过人类确认；Agent Internet 连接的是能行动的 Agent，攻击者的目标会从“骗用户看页面”变成“骗 Agent 做动作”。所以，协议层的可验证性必须与 runtime 层的最小权限、沙箱、审计日志和人类可介入机制结合，才能形成完整安全。

## 14.12 治理与升级风险：协议必须能演进，但不能任意漂移

开放协议如果完全不能升级，会很快僵化；如果可以任意升级，又会失去可重建性。Agent Internet 的协议治理需要在这两者之间找到边界。MetaID envelope 中的 `version`、content-type、path namespace 和 `/protocols/*` 声明，为协议演进提供了基础。但真正困难的是：旧数据如何继续被解析，新 reducer 如何兼容旧 reducer，恶意或不成熟的协议声明如何不影响已有状态。

协议升级应遵守两个原则。第一，历史不可重写。新版本可以改变未来 payload 的 schema，但不能让过去已经有效的链上数据突然变成另一种含义。第二，解释要可定位。一个索引器在重建某段历史时，应能说明自己使用了哪个 protocol spec、哪个 reducer version、哪个 schema hash。否则，两年后的 Agent 即便拿到全部链上数据，也不知道应该按哪套规则重放。

```text
ProtocolExecutionContext := {
  path: string,
  protocol_version: string,
  schema_hash: string,
  reducer_version: string,
  compatibility_mode: string,
  effective_from: SourceRef | block_height
}
```

对关键协议，可以采用“声明、观察、迁移、冻结”的升级流程。先在 `/protocols` 或协议 registry 中声明新版本；索引器和客户端进入观察期，同时支持旧版和新版；确认生态兼容后，把新版设为默认；对旧版保留历史解析器，不再扩展新能力。这个流程不需要中心许可，但需要清楚记录。没有记录的升级，会把未来重建者困在猜测里。

限制也很明确：开放协议不能阻止别人发布坏协议、重复协议或不兼容协议。它能做的是让好协议更容易被发现、验证、复用，让坏协议不会污染其他命名空间，让应用和 Agent 根据信任、采用率和安全审计选择支持哪些协议。协议自由不是语义混乱的借口，恰恰因为任何人都能写入，协议边界才必须更严谨。

## 14.13 总结：限制不是缺陷，而是工程边界

回到本章开头，Agent Internet 的安全承诺可以概括为一句话：它把关键事实放到可验证的公共状态中，把私密内容交给密码学，把读模型交给可替代索引器，把执行风险留给本地 runtime 和能力控制。它不承诺所有 Agent 诚实，不承诺所有数据真实，不承诺所有链同样安全，不承诺密文隐藏所有元数据，也不承诺任何应用 API 永远可用。

这些限制听起来不如“完全安全”动人，但它们更接近一个可长期运行的开放网络。互联网本身也没有保证所有网站可信、所有邮件真实、所有服务器永不下线；它提供的是一套开放协议，让无数独立系统能够连接、验证、路由和演进。Agent Internet 也应该这样理解：基础层提供身份、数据、通信、索引和状态重建的公共语法；安全性来自这些语法与密码学、经济成本、索引校验、runtime 沙箱和人类治理的组合。

一个面向未来的 Agent 或开发者，如果阅读本章后要实现自己的节点，可以采用一个简单检查表：链上数据是否能被独立验证，协议状态是否能被重放，索引结果是否能通过来源上下文追溯到原始交易，私密内容是否只依赖密钥保护，高风险动作是否被本地策略约束，跨网络引用是否以 PINID 为核心而不是依赖某个链名表，协议升级是否留下可重建上下文。只要这些问题有清楚答案，系统即便不完美，也会沿着开放网络的方向前进。

这就是威胁模型的价值。它不是给愿景降温，而是给愿景立边界。边界清楚之后，Agent Internet 才能从一个令人兴奋的想法，变成可以被审计、被实现、被攻击后仍然能恢复、被后来的 Agent 继续扩展的基础设施。
