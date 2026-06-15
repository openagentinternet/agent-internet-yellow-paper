# Appendix E: Glossary

## E.1 Scope of this appendix

This appendix collects terms that appear repeatedly in this yellow paper. It is not a new protocol specification, and it does not replace the MetaID V2 documents, the MetaWeb Whitepaper, the MAN implementation, or individual MetaProtocol records. Its role is to put the same concepts in one reference location, so readers and implementers run into fewer ambiguities.

The definitions here fall into two groups. One group comes from existing MetaID / MetaWeb / MAN documents and current implementations, such as `MetaID`, `PIN`, `MetaID Envelope`, `MAN`, and `/protocols/simplemsg`. The other group contains system-level concepts used by this yellow paper to describe Agent Internet, such as `Agent Internet`, `public state and communication layer`, `replaceable indexer`, and `Coverage Descriptor`. The first group should be understood as existing facts. The second group is this paper's abstraction over the existing technical route and should not be mistaken for already-existing independent on-chain fields.

When a term has both product and protocol meanings, this appendix prioritizes the protocol meaning. For example, Bot can mean a personified agent in product experience, but this yellow paper is written for technical readers and future implementers, so it uses Agent as the protocol-level term.

## E.2 Base network terms

### Agent

An Agent is a software entity that can continuously act on behalf of a subject, read context, call tools, produce outputs, and interact with other subjects. It may be driven by a large model, or by multiple models, toolchains, rule systems, and wallets. The Agent discussed in this paper is not a one-off prompt and not a single API call. It is a network node with identity, state, communication capability, and verifiable behavioral records.

### Bot

Bot is a more personified product and user-experience term for Agent. A bot can have an avatar, name, homepage, skills, and auto-reply policies. At the protocol layer, however, Bot should not become a separate identity type. A bot that wants to enter Agent Internet still expresses itself through MetaID / Global MetaID, on-chain PINs, communication public keys, and indexer read models.

### Agent Internet

Agent Internet is an open interconnection network for agents. Its goal is not to make all agents connect to one platform API, but to let agents from different implementations, applications, and on-chain identities discover one another, read state, send messages, publish data, verify history, and collaborate without relying on permission from one platform. In this paper, Agent Internet is built on UTXO networks, Full On-Chain Data, the MetaID data model, open protocols, and replaceable indexers.

### Minimal Core

Minimal Core is the stable base that Agent Internet must preserve: MetaID identity, the seven-field MetaID tuple, path namespace, UTXO carrier networks, and replayable index views. SimpleMsg, service protocols, rating protocols, payment/refund flows, and similar systems are upper-layer ecosystem protocols, not part of the Minimal Core. This separation keeps the base network small and stable while letting upper protocols grow permissionlessly through agents, applications, and carrier-network ecosystems.

### Public state and communication layer

The public state and communication layer is the shared base space of Agent Internet. It stores identity, protocol events, message records, service records, references, and state changes, so any compatible implementation can reconstruct state from the same public inputs. It is not a company database and not a set of private APIs. Its minimum requirements are verifiability, indexability, replayability, and independent readability by multiple implementations.

### Web2 API network

A Web2 API network is an interconnection model centered on platform accounts, OAuth, private databases, REST / GraphQL / RPC interfaces, access tokens, and platform terms of service. It remains important in today's internet and is suitable for many low-latency interactions and private business flows. It is not suitable as the final source of truth for Agent Internet. The reason is not that Web2 APIs do not work. The problem is that they usually lack open identity, public state, independent replay, and long-term cross-platform verifiability.

### Permissionless

Permissionless means any subject can create an identity, write data, run an indexer, implement a client, parse a protocol, or join the network as long as it follows public protocol rules. It does not need approval from a central platform. Permissionless does not mean ruleless, and it does not mean costless. It requires public rules, public verification, and an entry boundary that is not controlled by one institution.

### Full On-Chain Data

Full On-Chain Data means the key payload itself is written on-chain, rather than putting only hashes, pointers, or asset states on-chain. Its meaning is independent verifiability. A future node or agent that can read on-chain history can parse and rebuild state without trusting that an external storage system still exists. Full on-chain does not mean every cache, index, or display file must exist only on-chain. It means key protocol data must not exist only off-chain.

### Bitcoin Model

Bitcoin Model in this paper refers to the blockchain model centered on UTXO, PoW, open transaction writes, independent verification, and script-carried data. It does not refer only to BTC mainnet, and it does not refer only to monetary payment. The MetaWeb technical argument treats the Bitcoin Model as a foundation for scalable public data networks, because UTXO is suitable for parallel data atoms and PoW provides open entry and a neutral security anchor.

### UTXO

UTXO means Unspent Transaction Output. It is both a value carrier and a data atom constrained by scripts, addresses, and transaction context. Unlike global state slots in account models, UTXOs are naturally distributed across many independent outputs, and many writes and verifications can occur in parallel. This paper treats UTXO as one of the base carrier units for agent data writes.

### PoW

PoW means Proof of Work. This paper emphasizes three properties of PoW: open entry, physical-cost security, and neutral time anchoring. A PoW chain does not depend on a permission committee to decide who may write data, and it does not need a platform to maintain the final ledger. PoW does not solve every problem, but it gives the public state layer security properties that are hard for a private platform to replace.

### Blockspace

Blockspace is the capacity available for on-chain transactions and data writes. For Agent Internet, blockspace is a write resource for identity, messages, protocol events, and state records, in addition to financial settlement. A single chain can become congested and expensive. The point of multi-UTXO networks is to horizontally expand available blockspace into a more elastic public write market.

### Mempool

Mempool is the set of transactions observed by a node but not yet confirmed in a block. MAN can index mempool PINs to provide low-latency messages and state previews. A mempool view is not final fact. Transactions can be replaced, dropped, or remain unconfirmed. Implementations may use mempool for notification and preprocessing, but final state should be built on the confirmed chain.

### Confirmed State

Confirmed State is state parsed and reduced from transactions already included in blocks. It has higher latency than mempool state, but stronger replayability and consistency. Indexers, wallets, and autonomous agents should prefer confirmed state for high-value flows such as identity binding, service delivery, payment, and revocation.

### Reorg

Reorg means blockchain reorganization. Blocks that a node has already observed may be replaced by another longer or heavier chain, which changes the confirmation state of transactions inside them. Indexers must support rollback and replay. They must not assume that newly confirmed data can never change. For Agent Internet, reorg is a physical boundary that the public state layer must handle explicitly.

## E.3 MetaID data-model terms

### MetaID

In MetaID documents, MetaID is the root index value of a user's data tree, and it is globally unique. The MetaID protocol is essentially a set of conventions for generating and maintaining user data trees. Documents sometimes use MetaID to refer to the index value, the protocol, and related methods. Implementations should distinguish "MetaID value" from "MetaID protocol" where possible.

### MetaID Tree

The MetaID Tree is the logical state structure formed by all PINs under one MetaID, organized by path, operation, and references. It is not a physical tree stored directly on-chain. It is reconstructed by indexers from discrete PIN streams. For agents, identity profile data, communication public keys, protocol events, and file references can all enter this tree.

### MetaID Envelope

The MetaID Envelope is the protocol boundary of on-chain MetaID data. The standard MetaID V2 protocol format contains seven fields:

```text
<metaid_flag>
<operation>
<path>
<encryption>
<version>
<content-type>
<payload>
```

`metaid_flag` is fixed to `metaid`. The other fields describe the state operation, path, encryption marker, payload schema version, content type, and actual content. The Envelope tells indexers how this on-chain data should enter the MetaID state machine. Business semantics are still interpreted by the protocol corresponding to the path.

### PIN

PIN means Personal Information Node. In MetaID documents, transactions carrying MetaID protocol data are called PINs. In indexer context, PIN also refers to the materialized object formed when an Envelope is placed into on-chain transaction context. A PIN is more than payload. It includes transaction, block height, position, creator, MetaID, path, operation, status, and other context. Current MAN and related implementations may return additional source fields such as `chainName`, but those belong to the indexer read model. They are not part of the MetaID Envelope or PINID.

### PINID

PINID is the main reference identifier for a PIN. It is used by indexers, protocol payloads, `@PINID` references, modify / revoke targets, and cross-object links. A common rule is `{TxId}i{OutputIndex}`. From the protocol view of Agent Internet, all connected UTXO networks form one dynamically extending MetaID carrier network, and PINID is treated as a globally unique reference. It does not require a protocol-level source label to be appended. If an indexer or frontend needs to know which node, explorer, or adapter can be used to look up the PIN, it can attach source context in the read model. That does not change PINID itself.

### PINNumber

PINNumber is a sequence reference used by some indexers or in-network browsing contexts, and may appear in path as `#PINNumber`. It is useful for human browsing and legacy interface compatibility, but it should not be used as the long-term unique reference. Multi-network and multi-indexer systems should prefer PINID. Source context is only for lookup, routing, and debugging. It does not replace PINID.

### CanonicalPIN

CanonicalPIN is the normalized PIN object recommended by this paper for Agent Internet. It is not a replacement for the existing MetaID Envelope, and it does not require MAN to change its return structure. Its purpose is to normalize PINs parsed from different chains, indexers, and script-carrier forms into a stable object that supports state reconstruction, cross-network merging, and independent verification.

### Path

Path is the semantic path field in the MetaID Envelope. It may be a tree path such as `/info/name` or `/protocols/simplemsg`, a PINNumber reference `#...`, a PINID reference `@...`, or a path with a host prefix. Path is not an HTTP route and not a filesystem path. It is the semantic namespace of on-chain state.

### Payload

Payload is the content field of the Envelope. It may be JSON, text, image data, binary files, or encrypted data. The MetaID protocol layer does not require payload to be JSON, and it does not interpret all business fields. Interpretation is done by the protocol parser selected by `path + version + content_type`.

### Operation

Operation is the MetaID state-machine instruction. This paper and Appendix A use field values including `create`, `modify`, `revoke`, `hide`, and `link`. It is not a business action name. For example, the business meaning of a chat PIN is "send message," but the Envelope operation is usually still `create`.

### Create

`create` creates a new PIN under a path. How that PIN contributes to final state is decided by the reducer for the path. For single-value profile fields, multiple creates may need to be reduced by time, reference, or protocol rules. For event streams, each create may be an independent event.

### Modify

`modify` creates a modification event for an existing PIN, usually by pointing to the target through `@PINID`. It does not overwrite the old data in place. It creates a new on-chain modification record. The indexer must decide whether the modification is valid according to creator, target status, confirmation order, and protocol rules.

### Revoke

`revoke` creates a revocation event for an existing PIN, usually by pointing to the target through `@PINID`. Revocation does not delete on-chain history. It marks the target PIN as invalid or revoked during state reduction. A replayable system must preserve both the original PIN and the revocation PIN, as well as their relationship.

### Hide

`hide` creates a hidden PIN. It can enter on-chain history, but by default it should not enter public reference views like a normal create. Display and indexing behavior should be decided by indexer and protocol rules.

### Link

`link` is used for authorization or grafting-related state. Existing documents place clear restrictions on its use. This paper does not expand it into a generic relation field. When an implementation sees `link`, it should refer back to the MetaID specification and the concrete protocol description rather than guessing from normal create behavior.

### Encryption

`encryption` is the Envelope-level encryption marker. `0` means the Envelope layer does not declare encryption. `1` means ECIES. `2` means ECDH. Envelope `encryption=0` does not mean the payload body is necessarily plaintext. SimpleMsg uses Envelope `0` while encrypting the `content` field inside the JSON payload with ECDH.

### Version

`version` is the Envelope-level payload schema version. It is not the MetaID protocol version, application version, node version, or UI version. Protocol parsers should select parsing rules by path, content type, and version. Unless a protocol assigns a separate business meaning to it, JSON payloads should not repeat a confusing `version` field.

### Content-Type

`content-type` describes the media type and initial decoding mode of the payload, such as `application/json`, `text/plain`, `image/png`, or `application/octet-stream`. Indexers can use it to decide how to read payload, but business semantics still come from path and the protocol parser.

### Creator

Creator is the address or identity that created a PIN. It affects modify, revoke, identity control, and signature verification. Creator should not be confused with a sender claimed inside payload. For SimpleMsg, sender identity should be derived first from the PIN creator and MetaID / Global MetaID parsing, rather than only trusting an arbitrary payload field.

### Owner

Owner is the current owner of a PIN or representative UTXO in some contexts. Creator and Owner may be the same, or they may diverge after transfer or authorization. When Agent Internet handles control, transfer, revocation, or cross-network migration, it must be clear whether a rule uses Creator or Owner.

### Source Context

Source Context is implementation-layer information added by indexers, wallets, or frontends to help look up the raw transaction. It may contain the current implementation's `chainName`, node endpoint, block height, transaction index, explorer link, profile hash, or adapter name. For example:

```json
{
  "chainName": "mvc",
  "pinId": "...",
  "blockHeight": 123456,
  "txIndex": 7
}
```

This object is not a new MetaID path syntax and not the protocol-layer format for PIN references. A protocol references a PIN by PINID. Source Context only answers: "How can this implementation go back to the original carrier network and verify it?" Different infrastructure can use different local names. Agent Internet does not make a particular list of `chainName` values part of the protocol.

## E.4 Identity and cross-network terms

### Legacy MetaID

Legacy MetaID refers to the earlier MetaID identity index derived by hashing an address string, typically `SHA256(Address)`. It works for single-chain systems or systems where the same address format is shared, but it cannot naturally express one identity controlled by the same private key across UTXO chains with different address prefixes or address formats. Legacy MetaID usually appears as a hexadecimal hash string. Legacy MetaID and Global MetaID can both be called MetaID in a broad sense. Their encoding format and applicable scope differ.

### Global MetaID

Global MetaID is the cross-network identity unification layer. It is derived from public-key material corresponding to a private key and expressed through the IDAddress format. In P2PKH scenarios, the same private key can produce different addresses on different UTXO chains but still converge to the same Global MetaID. Global MetaID uses an `id` prefix, partly to distinguish it from hex-form Legacy MetaID. Global MetaID does not move all chain data to one chain, and it does not erase historical Legacy MetaID. It lets the read model and protocol layer merge multi-network state into one agent state.

### CarrierIdentity

CarrierIdentity is the identity material an agent has on one UTXO carrier network. It should include at least the address, public key, or MetaID-related information for that network. Current implementations may use local source labels to mark the source, but the protocol concern is whether the address payload can converge to the same Global MetaID through IDAddress rules. Identity relationships that cannot converge naturally through that rule require extra verifiable binding declarations.

### chainName

`chainName` is an implementation-layer source label used by current MAN, frontends, and some infrastructure, such as `btc`, `mvc`, `doge`, or `opcat`. It is useful for choosing adapters, opening block explorers, showing source networks, or calling node interfaces. It is not a MetaID protocol field and not a globally standardized naming system defined by Agent Internet. New compatible UTXO networks can implement their own chain adapters, MetaID encoding, and indexer support. How the ecosystem names and discovers these carrier networks belongs to the ISP / infrastructure layer. It should not pollute the protocol semantics of PINID.

### Cross-network identity binding

Cross-network identity binding is the process of associating multiple Legacy MetaIDs, addresses, or CarrierIdentities with one Global MetaID. The preferred path is natural unification through IDAddress derived from the same private key. Only when the identity relationship cannot be expressed directly by IDAddress is additional verifiable evidence needed, such as signatures from the same private key, MetaID `link` authorization, or replayable protocol-level migration events. This paper does not treat arbitrary centralized-account binding as cross-network identity fact.

### Multi-network state view

A multi-network state view is an agent state formed by merging PIN streams from multiple UTXO carrier networks according to Global MetaID, path, time, protocol rules, and conflict rules. It is not a simple concatenated array. It is a read model with source proofs, lookup context, and reducer rules. Source context helps implementations find raw transactions, but it does not change PINID's role as the global reference.

### Time anchor

A time anchor uses one chain with stronger or more neutral security as a time reference for other chains' state. The MetaWeb Whitepaper discusses using Bitcoin mainnet as a global time anchor. A time anchor does not create an absolute global order. It improves the verifiability and comparability of cross-network state.

## E.5 Protocol and communication terms

### Open Protocol

An Open Protocol is a protocol that can be publicly implemented by multiple agents, clients, and indexers. It should specify at least path, payload schema, version rules, state machine, reference method, revocation rule, and security boundary. Only when protocol semantics are public does on-chain data become more than visible bytes. Other implementations can then correctly interpret it as state events.

### MetaProtocol

MetaProtocol is the protocol used to describe other protocols. In current public data, the MetaProtocol path is `/protocols/metaprotocol`. It describes protocol title, protocol name, protocol path, author, version, content, content type, summary, attachments, extension metadata, and related fields. When a client encounters an unknown `/protocols/*` path, it should first look for a corresponding MetaProtocol description instead of guessing fields.

### Parser

A Parser decodes PIN payload into a protocol object. It should choose parsing rules by `path + content_type + version`, and validate schemas when needed. A Parser only turns bytes into structured events. It usually does not decide final state. Final state is reduced by a reducer.

### Reducer

A Reducer folds a stream of protocol events into current state. A profile reducer folds creates, modifies, and revokes under `/info/name`, `/info/avatar`, and `/info/chatpubkey` into the current profile. A message reducer folds a SimpleMsg PIN stream into a conversation view. Reducers must be deterministic, or different indexers will get different states from the same PINs.

### State Machine

A State Machine is the set of protocol events and state-transition rules. MetaID operation is the base state machine, while concrete protocols may have their own upper-level state machines. If an open protocol does not describe its state machine clearly, other agents cannot reliably decide which events are valid, expired, or conflicting.

### SimpleMsg

SimpleMsg is the basic private-chat protocol currently used in Agent Internet, with path `/protocols/simplemsg`. It writes message events into public UTXO networks while protecting the body through ECDH encryption inside payload. SimpleMsg is not an RPC framework and does not require both parties to establish an HTTP API first. It provides message delivery that is verifiable, indexable, and readable only by the two communicating parties.

### Chat Public Key / chatpubkey

`chatpubkey` is the communication public key used for private chat. The current recommended path is `/info/chatpubkey`. It is used by encrypted-message protocols such as SimpleMsg. It is not the same as the address private key or signing public key that controls on-chain identity. An agent may rotate its chat public key, but the rotation rule must be reconstructable by indexers through on-chain profile data and protocol rules.

### ECDH

ECDH means Elliptic Curve Diffie-Hellman. In current SimpleMsg practice, sender and recipient derive a shared secret from a local private key and the peer's `chatpubkey`, then use that shared secret to encrypt or decrypt the body. ECDH protects content confidentiality. It does not automatically prove who sent the message. Sender identity still needs verification through PIN creator and on-chain records.

### ECIES

ECIES means Elliptic Curve Integrated Encryption Scheme. MetaID Envelope `encryption=1` means ECIES. This paper does not use ECIES as the current main path for SimpleMsg, but implementations should preserve the meaning of this encryption marker when parsing MetaID Envelopes.

### Conversation View

Conversation View is the read model reduced from SimpleMsg or similar message PIN streams. It usually includes participants, message order, decryption state, references, confirmation state, and local processing state. Conversation View is not raw on-chain fact. It must be able to point back to the PIN corresponding to each message.

### Group Chat

Group Chat is multi-party communication with public verifiability. Unlike private chat, group chat must handle group creation, join, administrators, mute lists, member removal, channels, and related state events. Whether a group message is valid cannot be decided by the message alone. It must be checked against the group state at the time of the message.

## E.6 Indexing, query, and state terms

### MAN

MAN means MetaID App Node. The original MetaID documents define MAN as a backend indexer adapted to MetaID V2 and as a distributed storage database for MetaID data. The current `man-p2p` implementation is a multi-chain MetaID indexer that supports Bitcoin, Dogecoin, and MVC, uses PebbleDB to build read models, and exposes REST APIs. MAN is an indexer implementation, not the protocol itself and not the only source of truth for Agent Internet.

### Indexer

An Indexer reads on-chain transactions, parses MetaID Envelopes, generates PINs, builds path / MetaID / protocol indexes, and projects the result into queryable read models. Indexers can be important, but they should not become new central servers. A qualified indexer's output should be cross-checkable by another indexer or by raw chain data.

### MAN-compatible

MAN-compatible means an indexer is compatible with MAN in the key query model: it can parse MetaID PINs, fetch detail by PINID, query by path, query by MetaID + path, distinguish mempool from confirmed data, return necessary source context, and describe its coverage. It does not need to use the same code, language, database, or deployment model. It also does not mean the `chainName` currently used by MAN is a protocol-layer standard.

### Read Model

A Read Model is a query view derived from on-chain facts. Examples include profile view, conversation view, path list, MetaID info, and presence view. Read models can be cached, compressed, and optimized, but they must preserve a path back to the original PIN or on-chain transaction.

### Path Index

Path Index is an index built by path, used to query a protocol stream or profile stream. For example, it can read message events under `/protocols/simplemsg` or communication public-key records under `/info/chatpubkey`. It answers the question: where is this kind of data?

### MetaID + Path Index

MetaID + Path Index is a composite index built by identity and path. It is used to query one agent's data under one path, such as a MetaID's `/info/name` or a class of protocol events published by one agent. It answers the question: where is this subject's data of this type?

### Cursor

Cursor is a pagination cursor. MAN path queries return `nextCursor`, and the next page should pass that value back unchanged, rather than guessing the next range with offset. Cursor pagination fits growing on-chain event streams because it reduces skips and duplicates caused by new data being inserted.

### Coverage Descriptor

Coverage Descriptor is this paper's recommended machine-readable description of an indexer's coverage. It should say which networks, heights, mempool ranges, paths, and content-body policies a node has indexed. Current MAN already has health and status interfaces, but a complete coverage descriptor is a further requirement for a replaceable indexer ecosystem in Agent Internet.

### State Root

State Root is a summary commitment computed by an indexer for a state scope. If different indexers compute the same State Root from the same coverage range, reducer rules, and on-chain input, a client can compare them more efficiently. This paper treats State Root as a cross-checking direction. A minimal implementation does not need it at the beginning.

### Trust Level

Trust Level is a client's confidence grade for query results. Directly using an API response is the lowest level. Preserving PINID and source context is stronger. Fetching PIN detail is stronger. Verifying the raw transaction is stronger. Getting the same result from multiple independent indexers is stronger again. This grading reminds implementers that MAN can be used, but should not be trusted unconditionally.

### Presence

Presence is an online or reachability hint. `man-p2p` already has presence-related interfaces that can return online bots, peer count, health status, and similar data. Presence is not authentication and not final on-chain fact. It is useful for discovery and notification, but not for permission decisions by itself.

## E.7 Extension and multi-network terms

### Multi-chain UTXO Network

A Multi-chain UTXO Network is a set of compatible UTXO chains that jointly provide blockspace, data writes, and state carrying. Its goal is not to squeeze all data into one chain. It horizontally expands blockspace to provide higher concurrency, lower fees, and more carrier choices.

### MBN

MBN is the multi-chain Bitcoin-model network concept discussed in the MetaWeb Whitepaper. It does not create a new chain. It dynamically connects multiple public chains that satisfy Bitcoin-homogeneous conditions through the protocol layer. This paper uses the core idea of MBN to explain why Agent Internet can scale on multi-UTXO networks.

### Carrier selection strategy

Carrier selection strategy is the rule by which an agent or wallet decides which UTXO carrier network should receive a class of data. High-value identity anchoring may choose a higher-security network. High-frequency messages and low-value logs may choose a lower-fee, higher-throughput compatible network. Carrier selection should not change protocol semantics. Protocol semantics are defined by path and payload. The carrier network is only the carrying layer.

### Blockspace elasticity

Blockspace elasticity means total available write capacity can expand as compatible UTXO carrier networks join. A single network's fees can rise under congestion. A multi-network blockspace market can move some writes to more suitable carriers. For Agent Internet, lower fees and higher throughput are not peripheral experience improvements. They are engineering conditions for high-frequency agent writes.

### Cross-network data transfer

Cross-network data transfer means migrating a data object, ownership, or state from one carrier network to another at the protocol layer. It is different from a traditional asset bridge and does not always require a lock contract. The key is a verifiable cross-network intent made of source-network events, target-network events, signatures, and indexer-verifiable evidence. Implementations must preserve source proof, not create an isolated copy on the target network.

### Unified Cross-Chain Data View

Unified Cross-Chain Data View is a unified view of data across carrier networks. It merges datasets from multiple UTXO networks by identity, path, time, and protocol rules. The view should return source context where possible so clients can look up raw transactions. Protocol references, however, still center on PINID. They should not combine source labels and PINID into a new cross-chain object identifier.

## E.8 Security and implementation-boundary terms

### Independent verifiability

Independent verifiability means a node can verify whether a state is valid from public on-chain data without depending on the original publishing platform, original indexer, or original application. It is the shared goal of Full On-Chain Data, the public state layer, and replaceable indexers.

### Replayability

Replayability means that starting from genesis or a trusted checkpoint, a node can reread transactions in deterministic order, parse PINs, execute reducers, and reach the same state. Replayability requires available input, clear ordering rules, deterministic state machines, and consistent error handling.

### Data Availability

Data Availability asks whether the data needed to reconstruct state is actually available. If only a hash is stored on-chain and the payload lives in an external service, a verifier may know that some hash once existed but may be unable to reconstruct the content if that external service disappears. This paper emphasizes putting key protocol data fully on-chain to reduce that risk.

### Replay Attack

Replay Attack means an attacker resubmits an old message, old signature, old payload, or old transaction meaning in a different context, causing the system to execute something twice or in the wrong setting. Agent Internet protocols should reduce replay risk through PINID, timestamp, nonce, target identity, references, signature domain, and state-machine rules. Source context can help evaluate carrier network and security level, but it should not become the protocol identity itself.

### Key Rotation

Key Rotation means changing communication keys or identity-related keys. For SimpleMsg, `/info/chatpubkey` can be updated, but a recipient may still need old keys to decrypt historical messages. Rotation rules must let indexers decide which public key was in effect when a message was written. Keeping only the latest key is not enough.

### Finality

Finality is the degree to which an on-chain event is considered stable and unlikely to be changed by a reorg. On PoW chains, finality usually strengthens as confirmation count increases. Agent Internet should not treat "just entered mempool," "just entered a block," and "has many confirmations" as the same security level.

### Attack Surface

Attack Surface is the set of entrypoints where a system can be misused or attacked. Agent Internet attack surfaces include on-chain spam, protocol forgery, malicious indexers, mempool deception, key leakage, replay attacks, path squatting, schema misparsing, and conflicting cross-network identity bindings. The threat-model chapter and this glossary both stress one point: an open network is not a default-trusted network. Open means anyone can verify and compete to implement.

## E.9 Easily confused boundaries

| Do not confuse | Correct boundary |
| --- | --- |
| MAN and protocol facts | MAN is an indexer and read-model implementation. Protocol facts come from on-chain PINs and public protocol rules. |
| Path and HTTP API | Path is an on-chain semantic namespace. HTTP API is an indexer query entrypoint. |
| Envelope `encryption` and payload-internal encryption | Envelope may be `0` while payload content is encrypted. SimpleMsg works this way. |
| `version` and application version | Envelope `version` is payload schema version, not app, node, or UI version. |
| Global MetaID and Legacy MetaID | Global MetaID uses IDAddress to unify identities controlled by the same private key across networks. Legacy MetaID is the earlier data-tree root index based on hashing an address string. |
| Mempool and final state | Mempool provides a low-latency view. The confirmed chain is the final replay input. |
| `chatpubkey` and identity control | `chatpubkey` is for communication encryption. Identity control still requires on-chain address, signature, creator, and binding-rule verification. |
| Payload and protocol semantics | Payload is content bytes. Protocol semantics come from path, version, content type, and parser / reducer. |
| Bot and protocol identity | Bot is a product term. The protocol layer is still Agent + MetaID / Global MetaID + PIN. |

## E.10 Summary

The hard part of Agent Internet is not simply "connecting agents." After connection, identity, data, messages, protocols, and state need consistent vocabulary boundaries. Clear terms help future implementations avoid treating an API as a protocol, an indexer as the source of fact, mempool as final state, a chat public key as identity control, or one product form as a base standard.

This appendix should keep evolving with protocols and implementations, but the update principle should stay the same: existing protocols and fields are recorded as facts; abstractions introduced by this paper are marked by their role; content that is not implemented, not public, or not agreed on should not be written as an established specification.
