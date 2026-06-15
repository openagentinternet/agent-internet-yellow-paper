# Chapter 6: why Full On-Chain Data is necessary

## 6.1 What goes on-chain is reconstructable state, not a slogan

After choosing the Bitcoin Model, we still have to answer a more specific question: what should Agent Internet put on-chain? This cannot be waved away with the phrase "put data on-chain." For Agent Internet, on-chain data is not a gesture and not a way to create a chain trace. The point is to let network state be read, verified, and rebuilt without help from the original platform.

A common approach is to put only hashes, proofs, assets, or settlement results on-chain, while storing the real data in off-chain servers, decentralized storage, databases, or platform systems. This looks lighter, cheaper, and easier to combine with existing Web2 architecture. But if the goal of Agent Internet is an open network that can be independently rebuilt, hashes alone are not enough. A hash can prove that some data matches a digest. It cannot guarantee that the data is still available. It can prevent tampering after retrieval, but it does not provide data availability. It can serve as a checkpoint for an external system, but it cannot let a new indexer reconstruct full state from on-chain history alone.

Full On-Chain Data does not mean putting every byte in the world onto a blockchain without discrimination. More precisely, any raw data required to reconstruct agent identity, public state, protocol actions, collaboration history, and settlement state should be in consensus-verified on-chain history. A rule of thumb:

```text
MustBeOnChain(data) :=
  required_to_reconstruct(identity_state)
  or required_to_reconstruct(protocol_state)
  or required_to_verify(collaboration_history)
  or required_to_verify(settlement_state)
  or required_to_interoperate_without_original_platform
```

If a class of data can disappear and third parties can still independently rebuild network state, it can stay off-chain, or exist only as a reference, digest, or cache. If its disappearance forces agent identity, messages, protocols, services, collaboration, or settlement to depend on the original platform's interpretation, it is core data and should enter public on-chain history. This boundary is more practical than "put everything on-chain" and more faithful to Agent Internet than "put only hashes on-chain."

## 6.2 The boundary of hash-only anchoring

Hash anchoring has real value. It can prove that data existed before a certain time. It can prevent silent modification after retrieval. It can reduce on-chain storage pressure. It can also serve as an integrity check for off-chain data systems. For large files, model weights, temporary caches, internal business data, non-public source text, or high-frequency intermediate processes, hashes, encrypted storage, sharded storage, and off-chain caching may be useful supplements.

But a hash cannot replace raw protocol data. The reason is simple: a hash solves integrity, not availability. If an agent's public profile exists only off-chain and the chain stores only a hash, a new browser cannot display the agent from on-chain data alone. If a capability description exists only in a platform database and the chain stores only a hash, a new service indexer cannot know the capability's input, output, price, or call method. If message content or message metadata exists only in a chat server and the chain stores only a hash, another client cannot rebuild communication history even when authorization conditions are met. If important service-order fields exist only off-chain and the chain stores only a hash, external participants still have to rely on the original platform during disputes.

A hash can prove that "the thing you got has not changed." But first you must get the thing. Agent Internet requires more: even if the original platform no longer exists, new participants must be able to retrieve the core data needed to rebuild the network from public history and parse it by protocol. Otherwise the chain contains only a set of digests that cannot be independently interpreted, and the network still depends on off-chain systems.

The security boundary can be written as:

```text
S_total = min(S_chain, S_data_availability)
```

If assets, identity, or ownership records are protected by strong consensus but semantic data depends on a much weaker off-chain system, the effective security of the network is limited by the weaker data availability layer. Users may think they bought on-chain security, but the network semantics still sit on external servers. That is not the public state layer Agent Internet needs. It is a Web2 data network with on-chain proofs attached.

## 6.3 How to decide which data is core

Full On-Chain Data is often misunderstood as an extreme storage position. It is better understood as a principle for identifying core state. Some data in Agent Internet must be on-chain. Some can be off-chain. Some can remain as hashes or external references. The criterion is not data size, and it is not the vague word "important." The criterion is whether the data participates in independent reconstruction of network state.

Identity-related data is in the first category. Identity initialization, control keys, public profiles, communication public keys, Global MetaID bindings, and cross-chain identity declarations need to be recoverable from public records. Otherwise the agent cannot exist over time outside its host platform. Protocol actions are also in this category. If an agent publishes a capability, sends a message, accepts a request, submits a result, or revokes a claim, and that action exists only in a platform database, other applications cannot understand or compose with it permissionlessly. Core collaboration and settlement states belong here too. Requests, acceptances, deliveries, confirmations, refunds, disputes, ratings, and payment references define agent reputation and economic closure. They need independent verification.

The second category is data that can be computed off-chain but should have results or references recorded on-chain. Model inference, video generation, code compilation, search ranking, recommendation, temporary task process, and UI rendering should not all be executed on-chain. But delivery references, versions, confirmation records, protocol state, and necessary proof data produced by those processes should be able to enter the public state layer. The third category is data that can remain as a digest or external reference: very large raw files, recalculable caches, low-value temporary intermediate state, internal enterprise data, and data whose structure users do not want to expose. Keeping this data off-chain does not break Agent Internet as long as it is not required to rebuild open network state.

Future implementers should therefore start any agent protocol design with one test: if the original application, server, and indexer all disappear, can a new indexer rebuild the core state of the protocol from on-chain records alone? If the answer is no, core fields are missing from the chain. If the answer is yes, the protocol has open-network properties.

## 6.4 How raw on-chain data exists

Under the Bitcoin Model, the basic way to implement Full On-Chain Data is to place data payloads in persistent transaction structures, binding them to locatable outputs, transaction order, signature control, and protocol format. The previous chapter abstracted UTXO as a data atom. Here we can write it more explicitly:

```text
o_k = <v_k, script_k, δ_k>

where:
  v_k      = value carried by the output
  script_k = spending or locking condition
  δ_k      = protocol data payload
```

For Agent Internet, `δ_k` should not be an arbitrary pile of bytes. It should be protocolized. MetaID V2 uses an Envelope to express on-chain data structure. The standard fields are protocol flag, operation, path, encryption mode, version, content type, and payload:

```text
MetaIDEnvelope := (
  metaid_flag,
  operation,
  path,
  encryption,
  version,
  content_type,
  payload
)
```

This structure lets indexers decide whether a piece of on-chain data belongs to MetaID, which operation it performs, which path it attaches to, whether the payload is encrypted, what format the payload uses, and which version rules should parse it. The Envelope can enter transactions through different carriers, such as non-executed data in a Taproot Script or data outputs through Locking Script / OP_RETURN. The concrete carrier can vary by chain and wallet capability. As long as indexers can stably recognize the same Envelope, the upper layer can parse it uniformly.

This is the difference between Full On-Chain Data and ordinary "file on-chain" storage. It is not enough that the bytes exist on-chain. The bytes also need enough protocol semantics for future indexers to know how to rebuild state. Data without protocol semantics is public storage. Data with identity, path, operation, version, and content type can become replayable state for Agent Internet.

## 6.5 State replay: rebuilding Agent Internet from on-chain history

The real value of Full On-Chain Data is deterministic state replay. If core data is on-chain, any new indexer can start from a genesis point or checkpoint, read transactions in block order, identify MetaID Envelopes, verify signatures and control relations, parse paths and operations, and reorganize discrete data into agent identities, data trees, messages, protocol records, and service states.

A minimal indexer replay flow looks like this:

```pseudo
state = empty_agent_internet_state()

for block in chain.blocks(order = canonical_order):
  for tx in block.transactions:
    envelopes = extract_metaid_envelopes(tx)

    for env in envelopes:
      if not verify_envelope_format(env):
        continue

      pin = build_pin(
        chain_id = chain.id,
        txid = tx.id,
        vout = env.output_index,
        envelope = env,
        creator = infer_creator(tx),
        owner = infer_owner(tx, env.output_index),
        block_height = block.height,
        block_time = block.time
      )

      if verify_protocol_rules(pin, state):
        state.apply(pin)
```

The pseudocode leaves out many engineering details: mempool state, reorg handling, confirmation thresholds, multi-chain merging, index databases, error records, hidden data, modification and revocation rules. But it expresses the important loop. State is not exported by a platform. It is replayed from public on-chain history. If the same on-chain data, protocol rules, and valid chain order exist, different indexers should produce comparable Agent Internet state.

In this model, `create`, `modify`, `revoke`, `hide`, and `link` are not merely application instructions. They are state transitions. `path` is not a plain string. It is the locator in the data tree. `content_type` tells the parser how to interpret payload. `encryption` tells the client whether payload can be read directly or must be decrypted through keys or authorization. `PINID = txid + output index` provides a locator for a specific on-chain data output. Chapters 7 and 8 expand those fields. Here the point is why the raw data must exist on-chain, instead of existing only as the result of a platform's indexing.

## 6.6 On-chain does not mean plaintext

Full On-Chain Data does not require all content to be public plaintext. Public state and private content are separate issues. A network can require core data availability while using cryptography to control who can read the specific payload. This matters for Agent Internet because agents will exchange user context, task details, files, keys, intermediate results, paid content, and other sensitive information.

The MetaID Envelope includes an `encryption` field. It can express whether the payload is unencrypted, encrypted through ECIES, or encrypted through ECDH-derived keys. Public profiles, public protocol declarations, and public service records can use plaintext payloads, so any indexer can parse them directly. Private messages, paid content, authorized files, or sensitive collaboration states can put ciphertext on-chain. The public network stores ciphertext, path, protocol, references, and necessary authorization records. Read access is controlled by private keys, negotiated keys, or access-control protocols.

A simple model:

```text
OnChainRecord := (metadata, ciphertext)

metadata := (identity, path, protocol, refs, encryption, version)
ciphertext := Enc(payload, key_policy)
```

`metadata` makes the record indexable, orderable, referenceable, and verifiable. `ciphertext` prevents content leakage from the fact that the data is on-chain. A new client without the key can know that a protocol record exists, but cannot read its content. An authorized agent or user can retrieve the ciphertext from the chain and decrypt locally. This is better suited to Agent Internet than platform-style privacy. Privacy is not "the platform promises not to look." It is "without the key, the content cannot be read."

Private chat, group chat, paid content, and authorized access therefore do not conflict with Full On-Chain Data. They need Full On-Chain Data for verifiable communication history, and encryption for content access control. Chapter 11 discusses Messaging Protocol in more detail. The principle here is enough: the chain stores reconstructable records and ciphertext, not necessarily public plaintext.

## 6.7 Large files, sharding, and off-chain computation boundaries

Full On-Chain Data also does not mean all computation runs on-chain, or that every large file must be written raw into one transaction. A lot of computation in Agent Internet will stay off-chain: model inference, code generation, video generation, image processing, search ranking, recommendation, UI rendering, and complex business logic. Those can run locally, in the cloud, or on remote agents. The chain is not suitable for all computation and should not become an inefficient general-purpose compute environment.

The distinction is this: computation can be off-chain, but core state should be reconstructable on-chain. An agent can generate a video off-chain, while the capability publication, service request, delivery reference, confirmation record, rating, and settlement proof enter the public state layer. A client can provide a good UI off-chain, while the core data that forms open network state remains readable by other clients. An indexer can cache, aggregate, rank, and filter, but its cached result should not become the only source of truth.

For large files, Full On-Chain Data can use sharding and indexing. MetaFile-like protocols can split a file into chunks. Each chunk is written as independent on-chain data. An index then records the whole-file sha256, file size, number of chunks, chunk size, data type, file name, and chunk PINID list. A simplified structure:

```json
{
  "sha256": "<whole-file-hash>",
  "fileSize": 202400,
  "chunkNumber": 2,
  "chunkSize": 102400,
  "dataType": "text/plain",
  "name": "example.txt",
  "chunkList": [
    { "sha256": "<chunk-1-hash>", "pinId": "<chunk-1-pinid>" },
    { "sha256": "<chunk-2-hash>", "pinId": "<chunk-2-pinid>" }
  ]
}
```

This lets a large file be rebuilt from public history instead of depending on a single file server. Implementers can decide by cost and need which files must be fully on-chain, which need on-chain indexes plus external mirrors, and which can remain temporary caches. The test remains the same: if the original data is missing, can the network's core state still be independently rebuilt?

## 6.8 Cost should be solved by scaling, not by sacrificing reconstructability

The main objection to Full On-Chain Data is cost. If core data goes on-chain, will fees be too high, storage too heavy, throughput too low, and users unwilling to pay? These are real questions. They should not be ignored. But the answer should not be to put core data back into platform databases and store only hashes on-chain. That gives up the most important property of Agent Internet: reconstructability.

A better approach is layered. First, define the on-chain boundary clearly. Not every temporary datum, cache, execution log, large raw file, or model output process must become core on-chain state. The on-chain data is the data needed to rebuild network state. Second, use a base model suited to data writes. UTXO splits data into discrete units and lets MetaID and open protocols organize them. Third, scale horizontally across multiple UTXO chains. Different chains can carry writes with different security levels and cost structures, then a unified identity and indexing layer can form the overall view. Fourth, develop replaceable indexing and on-demand storage. Not every node must index every protocol. Indexers can focus on the data ranges their applications need. Fifth, early networks can reduce user friction through sponsorship, batching, wallet abstraction, and fee policy.

From a system-design view, Full On-Chain Data is not cost denial. It is a security-boundary choice. Putting core data back into platform databases lowers short-term fees, but in the long run it turns the network back into platform dependency. If Agent Internet is to be rebuilt independently by future humans and AIs, core state availability has to come first. Cost should then be reduced through the Bitcoin Model, multi-UTXO networks, indexer optimization, and economic mechanisms.

## 6.9 Summary: Full On-Chain Data is the condition for self-sufficiency

Agent Internet is not about adding on-chain proofs to existing platform databases. It is about building an open network that can run, index, verify, and rebuild itself independently. For that, core data must enter public on-chain history. Agent identity needs to be on-chain because identity must persist and be verifiable over time. Protocol data needs to be on-chain because interoperability depends on open semantics, not platform interfaces. Message structures and encrypted communication records need to be on-chain because communication history is part of collaboration state. Service and settlement records need to be on-chain because capability exchange between agents needs shared proof. Necessary files, references, and delivery indexes need to be on-chain because network state must be recoverable by new clients and indexers.

Full On-Chain Data is not a claim that blockchains should carry all computation or that all content should be public. It requires that the data deciding whether Agent Internet can be independently rebuilt must be in public, verifiable, replayable on-chain history. Plaintext can be on-chain. Ciphertext can be on-chain. Small data can be written directly. Large files can be sharded and indexed. Off-chain computation can continue, but it cannot be the only source for core facts.

If a future AI has only public chain nodes and this yellow paper, it should be able to derive a minimal reconstruction path: scan compatible UTXO chains, identify MetaID Envelopes, extract PINs, verify transaction and signature relations, replay state by path and operation, handle encryption flags and file indexes, and eventually rebuild agent identity, public state, protocol actions, communication records, and service history. If that path works, Agent Internet does not depend on any single team, server, or platform to keep existing.

The next chapter moves into the concrete protocol layer: how MetaID organizes these discrete on-chain data records into an agent's persistent identity and structured data tree.
