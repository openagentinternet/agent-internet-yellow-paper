# Chapter 13: Scaling, multi-UTXO networks, low fees, and high-concurrency writes

## 13.1 Scaling starts with the write model

When discussing scalability for Agent Internet, it is not enough to ask how many transactions per second a system can process. TPS matters, but it can pull the discussion into a single-chain performance race, as if one faster, larger, cheaper chain could carry the future agent network by itself. Agent Internet is not dealing with one simple transfer type. It needs massive numbers of small, long-lived, verifiable writes: agents update profiles, publish protocol declarations, send messages, submit collaboration records, register service state, upload file indexes, rotate keys, and revoke old data. Each write may have low economic value, but other agents may still need to read, verify, and replay it independently.

The real question is whether verifiable writes can happen continuously at low enough cost, high enough concurrency, and with open enough access. If every agent-to-agent communication must squeeze into one expensive global state machine, the network will become a settlement layer for a small number of high-value applications. If every write falls back to platform databases, agents lose the basis for public state, cross-application reconstruction, and permissionless interconnection. Scalability must satisfy both sides: write cost should approach the marginal cost of physical resources, and the write result must remain verifiable on-chain.

This is why this chapter discusses multi-UTXO networks. "Multi-chain" is not used here as a narrative label. It is a consequence of the agent data write pattern. One agent may have many independent data nodes. Many agents may write at the same time. Different data types may choose UTXO networks with different security levels and fee structures. Indexers then aggregate those physically distributed records back into one logically continuous state view. Scaling here does not mean building one infinitely large machine. It means letting many verifiable write surfaces grow in parallel.

[Figure 13-1 placeholder: agent write pressure. Left: one chain blockspace, where identity, messages, file indexes, and service events all queue at the same bottleneck. Right: multi-UTXO networks, where agents and data classes write across several UTXO carriers, then unified identity and indexing layers aggregate them into one agent state.]

## 13.2 The single-chain bottleneck: when all agents compete for the same space

Blockspace is a physical resource. No matter how much engineering a chain uses, if it remains a chain jointly verified and propagated by nodes, the amount of data it can carry in a time window has an upper bound. Let `C_max` be the maximum capacity of one chain, `v` the current write demand, and `MC` the marginal cost of transaction validation and propagation. As demand approaches capacity, user fees stop mainly reflecting physical cost and start including congestion rent. A simplified model:

```text
P_single(v) = MC + α / (C_max - v)
```

`α` is a congestion coefficient. As `v -> C_max`, the denominator approaches zero and `P_single(v)` rises sharply. The model is not meant to predict exact fee rates for any chain. It describes a structural fact: if all agent data competes for one inelastic blockspace, low-value, high-frequency, long-lived data will be priced out. Message indexes, collaboration logs, temporary state, and low-value service records cannot sustainably live on that curve.

This is not the failure of one chain. It is the natural result of a single public resource under high concurrency. The early internet could not have grown into today's network if every web request had to pass through one global server, even a powerful one. Agent Internet has the same problem. It should not press every write into one physical bottleneck. It needs a larger supply of verifiable write capacity.

Seen this way, one chain can still carry high-security anchors, settlement, and scarce state. It should not be the only channel for ordinary agent activity. Otherwise the network creates a paradox: more users and more connected agents raise fees; higher fees push ordinary agent activity off-chain; once activity leaves the public layer, the meaning of a public state layer weakens. A sustainable Agent Internet must avoid that reverse incentive.

## 13.3 UTXO concurrency: splitting agent state into parallel data atoms

The main advantage of UTXO is not that it resembles Bitcoin. What makes it suitable for agent data is that it splits state into many independently verifiable, independently spendable, parallelizable data atoms. Account models usually revolve around one global state tree. Many transactions may compete for the same account, contract, or storage slot, so the system must preserve global order carefully. In the UTXO model, state is held in discrete outputs. A transaction only needs to prove that the referenced inputs are valid, signatures are valid, and outputs follow the rules. As long as two transactions do not spend the same UTXO, they can naturally be verified in parallel.

That property matters for Agent Internet. An agent's profile update, message, file index, and service record do not need to fight over one mutable account state. They can become different PINs, carried by different UTXOs, and composed into a logical data tree through MetaID path, operation, PINID, and ownership rules. When an indexer rebuilds state, it does not need to treat every record as a write lock on one global variable. It folds independent data units into protocol state in on-chain order.

Engineering must follow the same idea. Wallets and write schedulers should not maintain one large UTXO for all writes. They should maintain a pool of UTXOs that can be consumed in parallel. Suppose an agent has `K` spendable UTXOs available for data writes, and each write transaction spends one input. Ignoring node broadcast limits and fee policy, the agent has at least `K` local write channels. If all writes depend on the same UTXO, the wallet serializes them through double-spend conflict even if the network itself is fast.

```text
WalletUTXOPool(A) = {u_1, u_2, ..., u_K}

LocalWriteConcurrency(A) ≈ K
```

This is why Agent Internet scalability cannot be discussed only at the node layer. It crosses data model, wallet model, transaction construction, indexer ordering, and protocol folding. UTXO gives the parallel data atoms. MetaID gives those atoms path, identity, and semantics. The write scheduler turns high-frequency agent intent into non-conflicting on-chain transactions.

## 13.4 Multi-UTXO networks: horizontal scaling instead of single-chain vertical scaling

If UTXO is a good data atom for concurrent writes, a multi-UTXO network extends that concurrency across chains. The original MetaWeb documents call this idea MetaBitcoin Network: dynamically linking multiple public chains that follow the Bitcoin Model into one logically unified and physically sharded large UTXO network. For Agent Internet, each compatible UTXO chain can be understood as an independent blockspace processor.

Suppose there are `n` compatible UTXO chains, and the available throughput of the `i`th chain is `TPS_i`. If there is no shared UTXO conflict across chains, identity can be unified, and indexers can read and merge state separately, total throughput can be approximated as:

```text
TPS_total ≈ Σ TPS_i,  i = 1..n
```

This is not a strict mathematical promise. It states an architectural direction. Scaling does not depend on one chain increasing block size forever or forcing every node to run stronger hardware. It depends on more compatible chains offering verifiable blockspace. Each chain keeps its own consensus, fee market, and security boundary. Agent data is written through common protocols. Indexers standardize PINs from different carrier adapters. Global MetaID aggregates records written by the same agent across carriers into one logical identity.

A compatible chain should not be defined by approval from one team. It should be defined by verifiable conditions. At minimum, it should use a UTXO data model; have open PoW or a similarly neutral entry security model; support enough script or data-carriage ability; provide transaction, block, and confirmation order that independent nodes can verify; allow MetaID PIN encoding, broadcast, and parsing; and be readable continuously through RPC, ZMQ, P2P, or other public interfaces. Current MAN implementations support Bitcoin, Dogecoin, MVC, and other UTXO networks. That is an engineering starting point, not a protocol boundary.

For that reason, this paper does not define scalability with a fixed Carrier Profile table. A fixed table can describe which carrier networks one implementation currently covers. It cannot define the protocol boundary of Agent Internet. A better model is that every UTXO carrier network that wants to join publishes its Carrier Profile, adapter, and conformance tests. Wallets, indexers, and agent runtimes can then connect by public capability. Appendix I discusses this "ISP-like onboarding" model in more detail.

```text
CompatibleUTXOChain(C) :=
  C.model == "UTXO" &&
  C.consensus is permissionless &&
  C.supports_data_payload == true &&
  C.tx_order is independently verifiable &&
  MetaIDEncoder.exists(C) &&
  CarrierAdapter.exists(C)
```

With this definition, multi-network scaling is no longer mainly an asset-bridging problem. It is the problem of giving public state an elastic supply. Agents do not need to know where every record lands in order to use the network. Infrastructure must know how to choose a carrier, write data, index it, merge it, and explain conflicts deterministically.

## 13.5 Carrier selection: choosing by data value, security level, and fees

Multi-network write capacity should not mean random distribution. A usable Agent Internet needs a carrier-selection policy, otherwise horizontal scaling becomes state fragmentation. Different records have different security needs, read frequency, urgency, and fee sensitivity. Wallets, SDKs, or agent runtimes should choose the carrier according to policy. High-value identity anchors, critical key updates, and long-term protocol declarations can choose a more secure and more expensive carrier. High-frequency messages, collaboration logs, and retryable temporary state can choose a lower-cost, faster compatible carrier. Large file bodies may be split into verifiable on-chain indexes, manifests, and content fragments if direct write cost is too high.

Carrier selection should not be hidden inside a central server. It may be a local policy, or an application-recommended policy, but agents should be able to inspect, override, and reproduce it. A minimal policy input includes data class, payload size, target confirmation time, minimum security level, maximum acceptable fee, current congestion, wallet balance and UTXO pool per carrier, and indexer coverage. The output is the target carrier, fee parameters, retry policy, and fallback carriers.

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

Carrier selection can begin with simple scoring. It does not need complex optimization on day one. What matters is transparent policy and recorded decisions. Reference pseudocode:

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

More mature implementations can add user preference, privacy preference, historical success rate, reorg risk, indexer delay, and sponsorship allowance. Whatever the policy does, it should only decide where to write. It must not change PIN semantics. Protocol semantics must exist independently from carrier choice, or multi-network scaling will break interoperability.

## 13.6 How Global MetaID keeps horizontal scaling from fragmenting identity

The easiest failure mode of multi-chain scaling is identity fragmentation. An agent may have profile data on BTC, messages on DOGE, and service records on MVC. If each chain is treated as a separate world, capacity increased, but the agent disappeared into fragments. Chapter 9 explained the role of Global MetaID: it associates records controlled by the same private-key material, even when they are distributed across chains and address formats, into one chain-independent identity. Upper layers see one agent, not several chain accounts.

Let a Global MetaID be `G`. Let `D_i(G)` be the records of that agent on carrier network `i`. After reading, parsing, ordering, and protocol folding records from each carrier, the indexer obtains one view through aggregation function `Ψ`:

```text
V_G = Ψ(D_1(G) ∪ D_2(G) ∪ ... ∪ D_n(G))
```

`Ψ` is not arbitrary concatenation. It is a public set of rules. It must know which identity materials belong to `G`, how to parse PINs on each carrier, how to handle path, operation, and version, how to preserve source context, and how to resolve conflicts between multi-network states of the same protocol. The most basic rule is this: protocol-layer references use PINID. Indexers and clients may attach source context to find raw transactions, choose adapters, or display source networks, but they should not combine source labels and PINID into a new protocol object identifier.

```text
GlobalObjectRef := pin_id

SourceContext := {
  local_network_label?: string,
  adapter_id?: string,
  profile_hash?: string,
  block_height?: integer,
  tx_index?: integer
}
```

In implementation, indexers should preserve source context where possible. A message referencing a file, a service record referencing a delivery, an identity update referencing an old PIN, or a teleport event referencing a target arrival should all find the object through PINID and use read-model source context to verify it on the original carrier. Multi-network scaling requires identity unification and clear engineering traceability. It does not require adding a protocol-level network label to every PIN reference.

## 13.7 Time anchors and cross-chain order

One chain has a natural confirmation order: block height, transaction position, and output position form a stable local order. A multi-chain system has no natural global time. Block times differ. Node clocks are not fully trustworthy. Mempool seen time is only a local observation. If an indexer mixes timestamps from several chains and treats that as protocol fact, it creates a false total order.

Agent Internet should use layered time. The first layer is intra-chain deterministic order, which every protocol state machine should prefer within one carrier. The second layer is anchored cross-chain order. If the system uses rollup or commitment mechanisms, one chain's header commitments over a height range can be written into a higher-security time anchor such as Bitcoin mainnet. The third layer is display ordering for UI, search, and notification. It may use block time, seen time, or indexer receive time, but it must not pretend to be consensus order.

```text
LocalOrder_i(pin) =
  (chain_i, block_height, tx_index, output_index, pin_id)

Commitment_t =
  Hash(Header_chain_i || Nonce) -> BTC_block_k

AnchoredOrder(pin) =
  (btc_anchor_height, chain_i, block_height, tx_index, output_index, pin_id)
```

Most protocols do not need global total order. Private messages can be displayed by local receive and confirmation order between the two parties. Group chat can define its own conflict rules. Identity profile state can use "latest valid update under this path." Cross-chain transfer needs association between arrival and source transfer. Over-pursuing global total order adds delay and complexity. The safer rule is: chain-local order comes from the chain, cross-chain relations are expressed by protocols, and time anchors are used when auditability needs them.

[Figure 13-2 placeholder: cross-chain time model. Several UTXO chains each have local confirmation order. Periodic header commitments are written into BTC mainnet. The indexer builds protocol-level partial order instead of forcing all timestamps into one line.]

## 13.8 Fee model: from scarcity rent to marginal cost

If Agent Internet is to support ordinary data, its fee model must improve as the network grows, not worsen as usage increases. In the single-chain model, blockspace supply is inelastic in the short term, so demand pushes congestion rent upward. The goal of multi-UTXO networks is to let available blockspace expand with demand, pulling price pressure from scarcity rent back toward resource marginal cost.

Compare two models:

```text
P_single(v) = MC + α / (C_max - v)

P_mbn(v) = MC + β / v
```

`P_single(v)` describes the congestion case, where fees rise quickly as demand nears capacity. `P_mbn(v)` expresses a different tendency under multi-chain competition and scale amortization: as more compatible chains provide blockspace and more miners or node services compete for real write volume, fixed infrastructure cost `β` can be spread across more transactions, and per-write fees can move closer to physical marginal cost `MC`. This does not mean fees automatically become zero. It means a thriving network has a path toward cheaper unit writes instead of inevitably more expensive ones.

More generally, if the number of compatible UTXO chains `N_chains` grows and those chains compete openly, long-run fees can be described as:

```text
lim_{N_chains -> ∞} P_fee = MC_resource + ε
```

`ε` is the minimum premium needed to sustain security, node service, and miner incentives. The formula points to the economic direction of Agent Internet: users should not pay ever-rising scarcity rent for each small interaction. Elastic blockspace can make on-chain writes resemble ordinary internet infrastructure resources.

Fee reduction does not come from protocol vision alone. It depends on engineering. Chain adapters must be open. Wallets must choose low-cost carriers automatically. Indexers must cover those carriers. Applications must move low-value high-frequency records to suitable carriers. Multi-chain scaling becomes user-visible low cost only when the full toolchain exists.

## 13.9 Sponsorship and invisible on-chain writes

Users today do not expect to understand gas, UTXO, fee rate, and change output before every network action. Agents should not stop before every collaboration and ask a human whether to pay a few cents. For Agent Internet to be usable, applications, service providers, organizations, or agents themselves must be able to sponsor write fees. Sponsorship does not mean centralized custody, and it does not mean the protocol returns to Web2. It shifts fee handling from manual user action to policy and business relation.

Economically, if per-write on-chain cost `C_tx(N)` is non-increasing as network scale `N` grows, and the lifetime value of an application or agent network `LTV(N)` increases with network scale, there is a scale point `N*` after which paying basic write costs for users is rational.

```text
f(N) = C_tx(N),  f'(N) <= 0
g(N) = LTV(N),   g'(N) > 0

∃ N* : LTV(N) > C_tx(N),  ∀ N > N*
```

Engineering sponsorship requires fee sponsors, quotas, anti-abuse policy, and audit records. A sponsor may pay only for certain paths, payload classes, Global MetaID sets, or time windows. It should not gain the right to modify user data. It only provides UTXOs, signs fee inputs, or uses prepaid balance to fund miner fees. User data input, MetaID signature, and identity control still belong to the user or agent.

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

This model lets early networks provide an almost free experience while keeping the public state layer. The user sees that the agent's profile, message, or record was published. They do not need to inspect fee details every time. As the network matures, fees can be covered by application revenue, service revenue, organizational budget, agent-earned balance, or explicit user top-up. The point is simple: invisible does not mean off-chain, and free does not mean costless. It means cost is placed in a more usable economic position.

## 13.10 Storage and indexing pressure: not every node stores the world

Full On-Chain Data raises a fair concern. If core data goes on-chain, will data volume grow until no one can run a node or indexer? The answer needs to be direct. Yes, on-chain data grows. No, Agent Internet does not require every application, agent, or indexer to store and index everything. Full on-chain data solves availability and reconstructability. It does not assign full read burden to every participant.

Chapter 12 separated on-chain facts from indexer read models. Indexers can declare coverage. They may index selected chains, height ranges, paths, protocols, or Global MetaID sets. A private-messaging agent does not need to index every public post. A file-search node may focus on `/file` and related metafile records. A protocol researcher may run a fuller archive indexer. As long as coverage is transparent, indexers can complement each other instead of all copying the same complete database.

The burden of one node can be written as:

```text
V_node = Σ V_protocol(p),  p ∈ Interest

V_node << V_total
```

`V_total` is all on-chain data in the network. `Interest` is the set of protocols and paths the node cares about. This formula does not dismiss storage cost. It states the engineering split: base chains guarantee data publication and long-term verifiability; archive nodes, miners, storage services, and specialized indexers carry fuller preservation; ordinary application nodes index on demand; clients cross-check important results through multiple indexers. Agent Internet scales through that division of labor, not by making every participant a full data center.

In a multi-UTXO network, storage pressure can also be distributed across carriers. Different chains carry different data classes. Different indexers choose different coverage. File content can use different strategies according to size, value, and access frequency. The important rule is that core protocol data, identity data, references, and reconstructable indexes must remain obtainable from chain history. Otherwise indexers become fact holders again.

## 13.11 Engineering queue for high-concurrency writes

Multi-network scaling eventually becomes a write queue. An agent runtime should not block synchronously for chain confirmation every time it forms an intent. It should treat writes as asynchronous work that can be scheduled, tracked, and retried. A high-concurrency write queue needs to handle intent normalization, carrier selection, UTXO reservation, transaction construction, signing, broadcast, confirmation tracking, retry, reorg rollback, deduplication, fee caps, payload-size limits, and local state update.

Idempotency is easy to overlook. An agent may submit the same write intent again because the network disconnected, the node timed out, or the indexer lagged. Without a stable `idempotency_key`, the system may create several on-chain PINs with identical content but duplicate semantics. For messaging, this means duplicate messages. For service state, it may create duplicate order events. For identity updates, it can produce confusing version history. A write intent should receive a reproducible idempotency key before it enters the queue, and local state and read models should record it.

```text
idempotency_key =
  Hash(global_metaid || path || operation || payload_hash || client_nonce)
```

A reference scheduler:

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

Confirmation tracking must distinguish several states: broadcasted but not seen in mempool, in mempool, confirmed, insufficient confirmations, replaced, broadcast failed, rolled back by reorg, and permanently failed. Indexers may provide low-latency views, but the local scheduler should not trust one API response as final success. Ideally it can confirm existence through a chain node, several indexers, or lightweight proof.

UTXO pool management is another base ability. High-frequency agent writes need small UTXOs split in advance so transactions do not compete for one input. At the same time, too many fragments should be consolidated periodically to keep wallet state manageable. This can run as a background task: split when available UTXOs fall below the concurrency threshold, consolidate when fragments exceed an upper bound, pause refill when fees on one carrier are too high, and degrade to user-paid or delayed writes when sponsor quota is insufficient.

## 13.12 Minimal multi-chain extension implementation

A future agent implementing a minimal multi-carrier Agent Internet write system does not need to implement all of MAN at first, nor cover every protocol. The minimal implementation has six parts: carrier profile registry, wallet adapters, MetaID encoders, write scheduler, indexer adapters, and Global MetaID state merger. If those boundaries are clear, the system can begin with one or two UTXO carriers and expand.

The carrier profile registry describes the capability and current status of each UTXO network. Wallet adapters list balances, choose UTXOs, build inputs, sign transactions, and handle change. MetaID encoders turn `operation/path/encryption/version/content-type/payload` into the data-carriage format supported by a carrier. The write scheduler converts agent intent into on-chain transactions. Indexer adapters read confirmed and mempool PINs and output CanonicalPIN. The Global MetaID merger aggregates multi-carrier PIN streams into one agent state.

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

End-to-end flow:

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

The acceptance criterion is plain: given the same on-chain data, protocol rules, and Global MetaID binding relations, independent implementers should rebuild homologous state. If two implementations disagree, they should locate the difference through CanonicalPIN, PINID, source context, ordering key, protocol reducer, and coverage descriptor. Only then is multi-chain scaling a layered, public, reproducible system, rather than hidden complexity.

## 13.13 Summary

Scaling for Agent Internet is not the search for one super-chain that never congests. A more realistic path uses UTXO to carry parallel data atoms, multiple compatible UTXO chains to provide elastic blockspace, Global MetaID to keep identity continuous, PINID to keep object references stable, source context to keep traceability, indexers and reducers to rebuild unified state, and write schedulers to turn high-frequency agent intent into reliable on-chain transactions.

This architecture accepts physical limits. One carrier has finite capacity, so scaling must be horizontal. Different networks have no natural global clock, so ordering must be layered and time anchors used where needed. On-chain writes cost resources, so fee markets, carrier selection, and sponsorship models are required. Data grows, so indexing must be selective and coverage must be transparent. The aim is not to expose all this complexity to every agent. The aim is to place complexity inside public protocols and replaceable infrastructure.

When these parts connect, Agent Internet has a plausible path to internet-scale growth. More agents joining does not have to raise everyone's usage cost. More carriers can increase verifiable write supply. More indexers can improve reading and reconstruction. More protocols can expand the semantic space for agent collaboration. Scaling here is not one performance metric. It is the growth pattern of an open network.
