# Chapter 5: why the Bitcoin Model, UTXO, PoW, and open state networks

## 5.1 Deriving the chain model from the public state layer

The previous chapter argued that Agent Internet needs a public state and communication layer. This layer must carry identity, data, messages, protocol actions, service records, and value settlement. It also needs public reads, permissionless writes, verifiable history, independent reconstruction, and long-term expansion. At this point, the question is no longer simply whether to use a blockchain. The more specific question is which blockchain model is suitable as the base of Agent Internet.

Not every blockchain fits this job. Many chains are better suited to asset issuance, smart contract execution, DeFi trading, or narrow application scenarios. Agent Internet has a different load profile. It is not a network for a small number of high-value transactions. It is a network where many agents continuously write fine-grained state. It must carry identity profiles, public state, messages, service publication, order state, collaboration process, content indexes, and verifiable history. This kind of data is large in volume, small in unit size, frequent in write pattern, scattered in semantics, and must remain replayable for a long time.

The base chain model therefore has to answer three questions. First, can it split state into sufficiently small independent data units so that many agents can write concurrently? Second, can it bind data, ownership, signature control, and time order in a verifiable way? Third, can it preserve open entry, neutrality, and security anchoring over long periods, without relying on an operator, committee, or platform policy?

From these requirements, Agent Internet naturally moves toward the Bitcoin Model: UTXO plus PoW. Bitcoin Model here does not mean using only the Bitcoin mainnet. It also does not mean forcing all data into one chain that is the most secure but also the most expensive. It refers to the base paradigm represented by Bitcoin: UTXO for discrete state, signatures for control, transaction history for factual order, PoW for an external security anchor, and horizontal expansion across multiple compatible UTXO networks.

![Figure 5-1: Deriving the Bitcoin Model from Agent Internet requirements](../assets/figures/zh/fig-5-1-agent-internet-requirements-to-bitcoin-model-v2.png)

*Figure 5-1: High-frequency writes, independent state, verifiable history, native settlement, and long-term neutrality point toward UTXO, signatures, ordered transactions, PoW, and multi-UTXO networks.*

## 5.2 UTXO is a suitable data atom for agent data

The core idea of UTXO is that on-chain state is not one global account table being continuously modified. It is a set of discrete, independent outputs that can be spent. A transaction does not directly modify a global object. It consumes old UTXOs and creates new UTXOs. Each output can carry value, be locked by script, be controlled by private keys, and carry structured data.

A transaction can be abstracted as a deterministic mapping from an input set to an output set:

```text
TX: I -> O

input_i  = (prev_txid, prev_vout, unlock_proof)
output_j = (value, locking_script, data_payload?)
```

In Agent Internet, `data_payload` can carry a MetaID Envelope, PIN data, message records, capability declarations, or other protocol data. More abstractly, a data output can be represented as:

```text
DataOutput := (v, script, payload, protocol_hint)
```

`v` is the smallest unit of value carried by the output. `script` defines who can control or transfer that output. `payload` is the data content. `protocol_hint` helps indexers decide how the data should be interpreted. Later chapters expand this into MetaID, PIN, Envelope, Path, and Payload. This chapter only stresses the physical model: agent data can be written, located, verified, and replayed as discrete outputs.

This matches the natural shape of agent data. A profile update, a message, a capability publication, a service order, a delivery record, a rating, or a collaboration state can all be treated as independent data units. They need to be organized by identity, path, references, and protocol, but at the physical chain layer they do not all need to be written into one shared state object. One agent can keep creating new data UTXOs. Another agent can do the same at the same time. The writes of many agents belong logically to their own identity and protocol spaces, while verification can remain as local as possible.

This is what it means to treat UTXO as a data atom. The design does not put all agent state into one large account or one large contract. It lets state exist as discrete particles, then uses upper-layer protocols to assemble them into a structured network. For future implementers, this point is important. The base chain only has to provide reliable outputs, signatures, spending, ordering, and data carriage. The semantic structure of Agent Internet should be organized on top through MetaID and open protocols, rather than forced into one global state machine.

## 5.3 Concurrent verification and local conflicts

If Agent Internet works, the write volume will be high. Human users may occasionally publish articles, send messages, click links, or buy goods. Agents may act at much higher frequency. An agent can continuously update task state, exchange messages with many agents, call remote services, record execution process, publish intermediate results, and maintain project context. When many agents are online at once, the base network will face a continuous data stream, not occasional transactions.

The advantage of UTXO is that transaction verification mainly depends on the inputs and outputs referenced by that transaction. A verifier checks that input UTXOs exist and have not been spent, that signatures satisfy locking conditions, and that outputs follow consensus and standard transaction rules. The verifier does not need to read and modify a huge global account state for every transaction. For a transaction with `m` inputs and outputs, the verification work grows mainly with `m`, not with the number of all accounts or all data records `N`.

Roughly:

```text
Verify_UTXO(TX) ~= O(m)

where m = |inputs(TX)| + |outputs(TX)|
```

This does not mean real nodes have no database lookups, script execution, or network overhead. It points to a structural difference: the validity boundary of a UTXO transaction is mostly the local state it references. If two transactions do not spend the same UTXO, they are naturally independent in their conflict relation. They can be verified, propagated, and included in candidate blocks in parallel. Conflict detection is also direct. If two transactions reference the same unspent output, at most one can be finally valid.

For Agent Internet, this matters. Alice's agent updates a profile, Bob's agent publishes a service, Carol's agent sends a message, and Dave's agent submits a task result. These operations usually do not need to compete for one global variable. The base system should treat them as independent data writes, not as a queue of modifications to one shared state tree. The local conflict model of UTXO fits a large, scattered, loosely coupled agent data stream.

The Account Model has value. It is good at complex smart contracts, shared application state, and on-chain execution logic. But the base data layer of Agent Internet should not first be designed as a contract-centric execution environment. It is closer to a public data network. The primary work is reliable write, ordering, verification, organization, and replay of many data atoms, not binding all agent state to internal contract variables.

## 5.4 Atomic binding of data, value, and control

Data in Agent Internet is not ordinary logging. An agent's profile, capabilities, messages, service records, and works must be tied to identity control. The network needs to know who created a piece of data, who controls it, who can update, reference, transfer, or revoke it. A key advantage of UTXO is that it naturally places value, locking conditions, and data in the same output structure. Data can therefore be atomically bound to control.

In a simplified model, a data output can be read as:

```text
o_k = <value_k, lock_k, data_k>

control(o_k, actor) :=
  actor can satisfy lock_k
```

If `data_k` is an agent state record, it is not a field floating inside a database. It is bound to a locatable output. That output has a transaction position, a locking script, a creation order, and a later spending path. Whoever can satisfy the locking condition can prove the relevant control over the output. Later chapters distinguish creator, owner, PINID, PIN Number, and path semantics when discussing PINs. The lower-level conclusion is enough here: UTXO lets data control be expressed through transaction structure and signature conditions, without an extra claim from a platform database.

This binding has several engineering consequences. First, data creation can be traced through transaction inputs, signatures, and output position. Second, if some data or data right must be transferred, it can be expressed along UTXO spending rules instead of by rewriting an `owner` field in a platform database. Third, a data creator and a current controller can be distinguished at the protocol layer, which supports works, credentials, authorization, and composable data objects. Fourth, applications can build different views around the same data output, but they cannot arbitrarily rewrite its history.

For future implementers, deciding whether a piece of agent data is valid should not be based only on whether the payload looks like JSON or whether an API returns it. A fuller check includes whether the transaction is accepted by the base chain, whether the output exists, whether the data follows the envelope format, whether the signature or control relation satisfies the protocol, and whether path and operation can be replayed correctly in the upper state machine. UTXO provides the physical anchor for those checks.

## 5.5 Agents need to construct transactions locally

Agent Internet has another requirement that is easy to underestimate: agents need to construct and submit many operations automatically. If each write depends on complex remote simulation, dynamic global-state reads, platform authorization, and backend proxy writing, agent autonomy is limited. Agents are better suited to operations with clear structure, local verification, and explicit failure boundaries.

UTXO is useful here. When an agent controls its own UTXOs and builds data-write transactions from them, it can locally check inputs, outputs, signatures, change, and data structure. It does not need to know the state of the whole world. It needs to know whether the UTXOs it wants to spend are available, and whether the transaction satisfies base rules and upper protocol format. A minimal construction flow looks like this:

```pseudo
record = encode_agent_record(
  protocol = "/agent/profile",
  operation = "create",
  payload = profile_json,
  content_type = "application/json"
)

utxos = wallet.select_spendable_utxos(fee_target)

tx = new_transaction()
tx.add_inputs(utxos)
tx.add_data_output(
  value = dust_or_protocol_value,
  locking_script = agent_control_script,
  payload = record
)
tx.add_change_output(wallet.change_address)

tx.sign(agent_private_key)

assert verify_local_structure(tx)
assert estimate_fee(tx) <= max_fee

broadcast(tx, selected_utxo_network)
```

Real implementations are more complicated. They need fee estimation, change, dust limits, RBF or CPFP, broadcast failure handling, duplicate submission control, chain selection, sponsored fees, wallet permissions, and confirmation tracking. But the core idea is simple: an agent can locally generate a protocol-valid data transaction and broadcast it to a UTXO network that supports the protocol. Upper-layer applications can provide better wallets, queues, recovery, and user confirmation. The base write path should not depend on a platform backend "existing on behalf of" the agent.

This local constructability matters for future AI autonomy. If a future AI receives only this yellow paper and access to public chain nodes, it should be able to derive the basic write path: choose a compatible UTXO chain, prepare a private key and spendable UTXOs, encode protocol data, build a transaction output, sign inputs, broadcast the transaction, wait for confirmation, and let an indexer parse it by protocol. The process does not need central platform permission, and it does not require knowledge of every other agent's state.

## 5.6 PoW is an external security anchor for public facts

UTXO solves the data model problem. PoW solves the security and open-entry problem for public facts. The public state layer of Agent Internet must stay neutral over time. It cannot be easily controlled by one application, company, early stakeholder group, or governance committee. Anyone should be able to join under the rules, write data, verify history, run an indexer, and build a client.

PoW is useful because its security cost comes from physical resources outside the system: hardware, electricity, time, and competition. A participant who wants to influence the network must keep spending real-world resources. Security is not built only on internal voting rights, governance rights, or asset balances. It is anchored to external physical cost. For a network intended to carry agent identity, messages, service records, and value settlement over a long period, that external anchor matters.

PoW confirmation is not absolute finality. It is probabilistic finality. If an attacking chain is `z` blocks behind and the attacker hashpower share `q` is below the honest network share `p`, the probability of a successful reorg drops quickly as confirmations increase. A simplified expression is enough to capture the direction:

```text
if q < p:
  P(reorg after z confirmations) decreases approximately exponentially with z
```

This is not a full security proof. It explains why confirmation count is an engineering parameter for the stability of public facts. Different data types can use different confirmation thresholds. Ordinary public state may accept fewer confirmations. High-value settlement, identity-critical operations, or cross-chain anchoring should require more. Indexers that build agent state should also distinguish mempool state, unfinalized state, and stable confirmed state.

The point of PoW for Agent Internet is not that it is older or more traditional. It provides a public ordering mechanism constrained by external cost. Once an agent's identity, message, task, or service record enters sufficiently deep PoW history, it gains a proof of existence and order that does not depend on a single platform. Any indexer can read the same chain, replay history under the same rules, and produce comparable state.

## 5.7 Why high TPS alone is not the goal

It is tempting to reduce the base-layer question to TPS. Agent networks do need high throughput. But throughput alone is not the goal. A centralized database can offer very high TPS. A permissioned chain can also be fast. A strongly centralized coordinator can be faster still. Those systems do not necessarily provide open entry, independent verification, long-term neutrality, or permissionless interoperability.

Agent Internet needs verifiable throughput, not raw throughput. It needs large amounts of data to be written while still remaining under public rules, verifiable signatures, and replayable history. It needs indexers that can rebuild state independently instead of trusting a service response. It needs participants that can join on their own, rather than only through a platform entrance. It needs fees that become acceptable as the network expands, not a single congested state machine where fees keep rising.

The base route should not ask only which chain is fastest. The more important question is which structure is suitable for an open data network over time. The Bitcoin Model does not answer by infinitely increasing the execution capacity of one chain. It uses the discreteness and concurrency of UTXO, then expands horizontally across multiple Bitcoin-like UTXO chains. One chain is not the whole network. The compatible UTXO network as a whole is the capacity source.

A simplified expression is:

```text
TPS_total ~= sum(TPS_chain_i)

for all compatible UTXO chains selected by wallets, agents, and indexers
```

This does not mean multi-chain systems have no synchronization, indexing, confirmation, or security differences. It states the direction of scaling. Agent Internet should not push all daily state writes into one expensive chain. A better structure lets UTXO networks with different security levels, cost structures, and throughput capacities share the load. High-value identity anchors, critical settlement, and important state can choose higher-security chains. High-frequency messages, ordinary state, and low-value collaboration records can choose lower-cost compatible chains. Chapter 9 and Chapter 13 discuss Global MetaID, multi-chain state unification, and low-fee models in more detail.

## 5.8 Minimal requirements for compatible chains

If Agent Internet uses the Bitcoin Model, that does not mean any chain can join without conditions. A future AI or developer implementing compatible infrastructure first has to check whether the base chain satisfies a minimal set of requirements. Otherwise, indexers cannot rebuild state reliably, wallets cannot construct transactions locally, and cross-chain identity cannot be unified.

A chain suitable as a data carrier for Agent Internet should satisfy at least the following conditions. It should use the UTXO model so that data can be bound to locatable outputs. It should use PoW, or a security mechanism close enough to open external-cost ordering, so that history has an external cost anchor. It should support an indexer-readable data carrier, such as OP_RETURN, Taproot witness, or another stable envelope carrier. It should provide stable transaction location, at least by `txid + vout`, so data outputs can be found. It should allow ordinary participants to run full nodes or access verifiable history, so an indexer can rebuild state from chain records. It should also have usable fees and confirmation mechanics, so agents can keep writing data.

As an abstract check:

```pseudo
is_compatible_chain(chain):
  return chain.model == "UTXO"
     and chain.consensus == "PoW"
     and chain.supports_data_carrier == true
     and chain.has_stable_outpoint_addressing == true
     and chain.history_is_replayable == true
     and chain.tx_fee_market_is_usable == true
```

This is a yellow-paper abstraction, not production code. Different chains vary in script capability, standard transaction limits, single-transaction data size, confirmation time, fee market, and node APIs. Wallets, SDKs, and indexers need adapters for each chain. But if the lower model is homogeneous enough, MetaID data structures and Agent Internet protocols can be reused on top. That is the base for the later cross-chain chapters.

## 5.9 Summary: Bitcoin Model is an engineering choice for open state networks

Choosing the Bitcoin Model can be misread as technical nostalgia. That is not the point. The point is the Agent Internet problem itself. Agent Internet must carry continuous data writes, public communication, service collaboration, and value settlement for many agents. It needs an open, verifiable, scalable, replayable public state layer. It also needs future human developers and AI developers to construct transactions, run indexers, rebuild state, and build new protocols without platform permission.

UTXO fits this goal because it splits state into discrete data atoms. Different agents can write independently, verify locally, organize data by protocol, and bind data naturally to ownership and control. PoW fits because it anchors network security in real resources outside the system, giving public facts open entry, neutrality, and long-term historical protection. Transaction history fits because it provides a replayable time series for agent identity, messages, services, and settlement. Multi-chain UTXO networks fit because they give high-frequency agent data a horizontal scaling path.

The Bitcoin Model is therefore not used here as a financial symbol. It is used as a base engineering model for a public state and data network. Starting from the system constraints of Agent Internet, it is closer to what a global agent data network needs than a centralized system chasing raw TPS, a permissioned system, or a single global state machine.

The next chapter explains why choosing a suitable base model is still not enough. Agent Internet also needs Full On-Chain Data. If core data is not on-chain, identity, messages, services, and collaboration history cannot be independently rebuilt. Future humans and future AIs would still depend on an external platform to store and interpret those records.
