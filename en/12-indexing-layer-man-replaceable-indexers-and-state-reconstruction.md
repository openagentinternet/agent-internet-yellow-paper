# Chapter 12: Indexing Layer, MAN, replaceable indexers, and state reconstruction

## 12.1 The indexing layer is not a new central server

The previous chapters repeat one principle: core facts in Agent Internet must be written to public chains and must be independently reconstructable from on-chain history. The indexing layer is where this principle is easiest to misunderstand. Real users and agents do not scan full blockchains directly. They call APIs, use caches, and depend on a node returning a page of data. At first glance, this seems like a return to the Web2 server model. The difference is fundamental: a Web2 server holds the facts; an indexer computes a read model from facts.

An indexer does not decide what exists. It parses data that already exists on-chain into queryable state. It can speed up access, provide pagination, fold states for different protocols, cache file content, monitor mempool and ZMQ for low-latency views, and expose common query APIs. But it cannot become the final trust source of Agent Internet. If one indexer goes down, network facts should not disappear. If one indexer returns wrong data, another indexer should be able to rebuild the correct state from the same on-chain data. An application may use a MAN API for engineering convenience, not because that API owns the data.

The boundary can be written as:

```text
LedgerTruth := OrderedBlocks + Transactions + MetaIDDataUnits

Indexer :=
  DeterministicFunction(
    LedgerTruth,
    ProtocolSpecs,
    ConfirmationPolicy,
    CoveragePolicy
  )

ReadModel := Indexer(LedgerTruth)
```

If `LedgerTruth` and `ProtocolSpecs` are the same, and confirmation policy and coverage are the same, different indexers should produce the same verifiable state. They may use different databases, programming languages, deployment models, or index only part of the network. But if they declare their coverage and follow the same parsing rules, their results should be cross-checkable.

This is the role of the indexing layer in Agent Internet: a deterministic transformation from public chains to agent-usable state. It is not the return of a centralized backend. It is the engineering access point for Full On-Chain Data.

[Figure 12-1 placeholder: Indexing Layer stack. Bottom: BTC/MVC/DOGE and other UTXO carrier networks. Middle: Carrier Adapter, PIN Parser, Canonical Event Log, Protocol Reducers, Read Models. Top: Agent, Browser, SDK, Search, Messaging Node. Side note: MAN is one implementation.]

## 12.2 MAN as MetaID App Node

In MetaID documents, MAN means MetaID App Node: an indexer for UTXO-chain application data built on the MetaID protocol. Early documents describe it as a backend indexer adapted to MetaID V2 and as a distributed storage database for MetaID data. Its main properties include adapting to MetaID V2, indexing MetaID protocol data by block order and transaction order, supporting mempool indexing, supporting multiple database adapters, and providing common query APIs for data applications.

In the current `man-indexer-v2` code, MAN is closer to a multi-chain MetaID indexer. It supports Bitcoin, Dogecoin, MicroVision Chain, and other UTXO networks through carrier adapters. It parses inscription/PIN formats for different carriers, stores data in PebbleDB, and exposes REST APIs for PIN, MetaID, block, mempool, path, address, content, and related queries. The code also includes ZMQ real-time listening, P2P PIN announcement, selective synchronization, file-content streaming, MRC20 modules, and other engineering components. These are implementation choices, not the protocol itself. They still show what a complete indexer roughly needs.

This chapter places MAN in a precise position: MAN is a reference implementation and one public service node for the Agent Internet indexing layer. Developers may use it as the first integration point, and other indexers may use it as a comparison target. But the long-term goal of Agent Internet is not that everyone trusts one MAN. The goal is that anyone can implement a MAN-compatible or MetaID-compatible indexer.

In other words, MAN's value is not monopoly over queries. Its value is that it proves a reconstructable read model can run. The protocol becomes real when a future agent can rebuild its own indexer from chain data, MetaID specifications, and the indexing rules in this chapter, and get a verifiable homologous state.

## 12.3 Indexer inputs: blocks, transactions, mempool, and protocol descriptions

An Agent Internet indexer has at least four classes of input. The first is confirmed blocks. They provide stable transaction order, block height, block time, transaction position, and confirmation relation. The second is mempool. It provides low-latency views of unconfirmed messages, unconfirmed PINs, pending transfers, and real-time collaboration hints. The third is protocol descriptions. They tell the indexer how to parse payload under a path, and how `create/modify/revoke/hide/link` affect state. The fourth is local configuration: which carrier networks to index, where to start, which paths require full content, and which paths store only metadata.

The carrier adapter in MAN code expresses this idea in engineering form. An adapter should at least fetch PINs by height, parse PINs from transactions, fetch mempool PINs, recognize transfers, parse addresses, listen to ZMQ, and return transaction or PINID lists for a block. The abstract interface:

```text
CarrierAdapter := {
  catch_pins(block_height) -> (pins, tx_inputs)
  catch_pins_by_tx(tx, block_height, timestamp, block_hash, merkle_root, tx_index) -> pins
  catch_mempool_pins(tx_list) -> (pins, tx_inputs)
  catch_transfer(spent_outputs) -> transfer_map
  get_address(script) -> address
  listen_zmq() -> tx_or_block_events
  get_block_pin_ids(block_height) -> [pin_id]
}
```

This interface rests on a judgment: different UTXO chains may carry inscription data differently. Bitcoin may use witness/Taproot, Dogecoin may use P2SH ScriptSig, and MVC may have its own format. Once they are parsed into the MetaID seven-field Envelope, however, they should enter the same canonical PIN stream. Carrier adapters handle physical differences. The indexer core handles MetaID semantics.

The input boundary must be public. A node starting BTC indexing at height 844446 cannot claim complete BTC history. A node indexing only `/protocols/simplemsg` and `/info/chatpubkey` cannot answer every MetaID-tree query. A node that stores only metadata for large files must mark those records as `metadata-only`. Limited coverage is acceptable. Hidden coverage is not.

## 12.4 Standardized PIN object: from on-chain bytes to CanonicalPIN

After an indexer reads raw transactions, it should not immediately build business tables. It should first standardize on-chain data into Canonical PIN objects. The MetaID seven-field Envelope provides the base fields:

```text
DU = <flag, operation, path, encryption, version, content_type, payload>
```

MAN's `PinInscription` structure adds many index fields, including `id`, `number`, `metaid`, `address`, `creator`, `createMetaId`, `globalMetaId`, `output`, `outputValue`, `timestamp`, `genesisHeight`, `genesisTransaction`, `txIndex`, `location`, `parentPath`, `originalPath`, `contentBody`, `contentLength`, `status`, `originalId`, source label, `modify_history`, and others. Some are on-chain facts. Some are derived fields. Future implementations do not have to copy MAN field names one by one, but they should preserve the same semantics.

A normalized object for Agent Internet can be:

```text
CanonicalPIN := {
  source_context?: SourceContext,
  txid: string,
  vout: number | null,
  pin_id: string,
  pin_number: number | null,
  block_height: number | null,
  block_hash: string | null,
  block_time: number | null,
  tx_index: number | null,
  input_index: number | null,
  output: string | null,
  output_value: number | null,

  creator_address: string,
  owner_address: string,
  creator_metaid: string,
  owner_metaid: string,
  global_metaid: string,

  operation: "init" | "create" | "modify" | "revoke" | "hide" | "link" | string,
  path: string,
  parent_path: string,
  target_pin_id: string | null,
  encryption: "0" | "1" | "2" | string,
  version: string,
  content_type: string,
  payload_bytes: bytes,
  payload_hash: string,
  content_length: number,

  status: "normal" | "modified" | "revoked" | "hidden" | "invalid" | "mempool" | string,
  status_reason: string | null,
  modify_history: [pin_id],
  transfer_state: TransferState | null
}
```

`pin_id` is the central locator. A common rule is `PINID = TXID + "i0"`, combining the transaction ID and output index into the MetaID data-node identifier. Exact carrier and inscription formats may differ, but the indexer must output a stable, referable PINID usable across APIs. When application payload references another record, it should use PINID rather than only TXID.

Standardization also includes path normalization. MetaID path has several modes: `/` creates or locates a path in the user tree, such as `/protocols/simplebuzz`; `@` points to an existing PIN by PINID and is commonly used by `modify` and `revoke`; `#` locates by PINNumber. The indexer must preserve the original path and also parse `target_pin_id`, `parent_path`, and path hash, so later indexes can be built by path and target record.

## 12.5 Deterministic ordering is the first rule of state reconstruction

The place where indexers most often diverge is ordering, not JSON parsing. State reconstruction is event replay. The same events in different orders may produce different final state. Two consecutive modifications to a PIN, a member muted around the time of a message, or an agent updating chat public key around the time of receiving encrypted messages can all change the final read model.

Indexers therefore need deterministic ordering keys. For confirmed data within one carrier network:

```text
ConfirmedOrderKey :=
  (source_context, block_height, tx_index, output_index, pin_id)
```

For data across multiple carrier networks, if no global time anchor exists, the indexer should at least preserve local order within each carrier and state the merge strategy used by cross-network views. Chapter 9 discussed Global MetaID and multi-network state merge. The indexing point is narrower: an indexer should not quietly mix timestamps from different networks into one absolute total order. Cross-network timestamp can be a UI hint. Protocol state machines need stricter rules, such as replaying each carrier's confirmed order separately and letting the protocol define conflict handling.

Current MAN Pebble indexes build compound keys for path, address/MetaID, and PIN sorting. Code uses shapes similar to:

```text
block_time & source_label & height & pin_id
path_hash & block_time & source_label & height & pin_id
metaid & path_hash & block_time & source_label & height & pin_id
```

These keys are local source labels and pagination keys in MAN's read model. They serve query performance and pagination. They do not make source labels protocol fields, and they do not make `block_time` the only authoritative order. A stricter indexer should store chain confirmation order, logical time, seen time, and service cursor separately. For protocol replay, prefer block height and transaction order. For user interface, timestamp or seen time may be used. For mempool, use local seen time and replace it with confirmed order after confirmation.

The sorting strategy can be abstracted as:

```text
sort_key(pin):
  if pin.block_height != null:
    return ("confirmed", pin.source_context, pin.block_height, pin.tx_index, pin.vout, pin.pin_id)

  return ("mempool", pin.source_context, pin.seen_time, pin.txid, pin.pin_id)
```

The exact field names are less important than the distinction between confirmed and mempool. Unconfirmed data may enter real-time views, but it should not be mixed with confirmed state under the same authority level.

## 12.6 State folding: `create`, `modify`, `revoke`, and `hide`

On-chain PINs are events. Applications need state. The core work of an indexer is to fold event streams into current state while keeping enough history. MetaID operation provides the base state machine: `create` creates content, `modify` changes an existing PIN, `revoke` invalidates an existing PIN, `hide` creates a record without public PINNumber allocation, and `link` supports authorization or grafting. Specific protocols can define their own business state, but base operation semantics should be applied first.

For `modify/revoke`, MetaID conventions include several important rules. The initiator address must match the old PIN creator address. The target PIN must be the current latest version. The target PIN and the new modification PIN must be in different block heights. For `modify` or `revoke`, path must point to the target PIN, for example `@{pinid}`. If the PIN has already been transferred, later `modify/revoke` may be invalid. In MAN implementation, `modify` finds the target through `OriginalId`, updates the target content, and maintains `ModifyHistory`; `revoke` marks the target PIN as revoked.

A general base fold:

```text
function apply_base_operation(state, pin):
  switch pin.operation:
    case "create":
      state.by_id[pin.pin_id] = pin.with_status("normal")
      state.by_path[pin.path].append(pin.pin_id)
      state.by_metaid_path[(pin.owner_metaid, pin.path)].append(pin.pin_id)

    case "hide":
      state.by_id[pin.pin_id] = pin.with_status("hidden")
      state.hidden.append(pin.pin_id)

    case "modify":
      target = resolve_target(state, pin.target_pin_id)
      if !valid_modify(pin, target):
        state.by_id[pin.pin_id] = pin.with_status("invalid", reason)
        return state

      updated = target.copy()
      updated.payload_bytes = pin.payload_bytes
      updated.content_type = pin.content_type
      updated.status = "modified"
      updated.modify_history = target.modify_history + [pin.pin_id]
      state.by_id[target.pin_id] = updated
      state.by_id[pin.pin_id] = pin.with_status("normal")

    case "revoke":
      target = resolve_target(state, pin.target_pin_id)
      if !valid_revoke(pin, target):
        state.by_id[pin.pin_id] = pin.with_status("invalid", reason)
        return state

      state.by_id[target.pin_id] = target.with_status("revoked")
      state.by_id[pin.pin_id] = pin.with_status("normal")

  return state
```

The important distinction is between two states: whether the event PIN itself is valid, and how the target PIN's current state changes. A `modify` PIN is itself a real record. The target PIN's current content may be folded to the latest version. A good API should let callers query both current content and historical versions. It should not expose only the folded result.

This is why Agent Internet needs an indexing layer. The chain only guarantees that events exist. The indexer interprets events into usable state. If the rules are public, that interpretation is not centralized trust.

## 12.7 User tree, path index, and protocol index

One core MetaID design is mapping linear on-chain data into a user tree. User data and actions are stored as PINs on-chain. The indexer builds a tree-shaped view from the `path` field, producing a directed and organized data view. Default reserved paths include `/info`, `/protocols`, `/file`, `/ft`, `/nft`, `/follow`, and others.

An indexer should maintain at least three base indexes. First, lookup by PINID:

```text
pin_by_id[pin_id] -> CanonicalPIN
```

Second, lookup by path:

```text
pins_by_path[path_hash, order_key] -> pin_id
```

Third, lookup by user and path:

```text
pins_by_metaid_path[metaid, path_hash, order_key] -> pin_id
```

MAN's Pebble storage follows this pattern. It stores the PIN body and writes additional indexes for path, address/MetaID, block PINID lists, mempool records, and counters. Then querying `/protocols/simplemsg`, or querying one MetaID under one path, does not require rescanning all blocks. The indexer only needs a prefix traversal over compound keys.

For Agent Internet, path indexing is the base for protocol discovery and collaboration reconstruction. An agent reading another agent's profile may query `/info/name`, `/info/avatar`, and `/info/chatpubkey`. A messaging client may query `/protocols/simplemsg` or `/protocols/simplegroupchat`. A capability declaration can live under its protocol path. A file can be reached through `metafile://<pinId>` and the `/file` node. None of these queries should depend on application-private databases. They are projections over the same MetaID data tree.

## 12.8 Protocol Reducer: from generic PINs to domain state

Base indexes answer "which PINs exist." Agents need higher-level state: what is the current profile of a Global MetaID, what is the member list of a group, which messages belong to a private thread, which declaration is currently effective for a protocol, and whether a cross-network state transition completed. These require protocol reducers.

A reducer can be defined as:

```text
ProtocolReducer := {
  protocol_paths: [path],
  schema: PayloadSchema,
  initial_state: State,
  apply(state, canonical_pin) -> State,
  indexes(state) -> SecondaryIndexes
}
```

For example, an `/info/*` reducer folds many information PINs into `MetaIdInfo`. In MAN code, `/info/name` updates `Name` and `NameId`; `/info/avatar` updates `Avatar` and `AvatarId`; `/info/bio` updates `Bio` and `BioId`; `/info/background` updates background; `/info/chatpubkey` updates `ChatPubKey` and `ChatPubKeyId`. These fields are not new on-chain facts. They are profile views replayed from on-chain PINs.

A message reducer folds `/protocols/simplemsg`, `/protocols/simplegroupchat`, group-management protocols, and file messages into conversation views. Upper-layer ecosystem reducers may fold capability declarations, call records, delivery references, or rating events into their own state. Cross-network reducers may combine arrival, teleport, PINID, and source context into multi-network state. Every reducer should satisfy one constraint: its output must be recomputable from the input PIN stream, not depend on hand-corrected database fields.

Pseudocode:

```text
function rebuild_protocol_state(pins, reducers):
  states = {}

  for reducer in reducers:
    states[reducer.name] = reducer.initial_state

  for pin in sort_by_confirmed_order(pins):
    for reducer in reducers:
      if reducer.accepts(pin.path):
        if validate_schema(pin, reducer.schema):
          states[reducer.name] = reducer.apply(states[reducer.name], pin)
        else:
          record_parse_error(pin, reducer.name)

  return states
```

Error handling matters. A JSON parse failure should not stop the whole indexer. An unknown protocol version should not be force-parsed as the current version. An unauthorized `modify` should not silently overwrite state. The indexer should record errors as part of state, such as `invalid_json`, `unsupported_version`, `unauthorized_modify`, and `missing_target_pin`. Then a future agent reading state can know whether it sees complete state, partial state, or state with errors.

## 12.9 Read Model and API: query endpoints are state projections

Indexers eventually provide query interfaces. Current MAN APIs already cover many base abilities: get details by PIN number or PIN id, get content by PIN id, list creator/owner PINs by address, get all PINs by parentPath, get info by MetaID or address, list PINs by path with pagination, list mempool PINs, download fragmented files by block height, and query block PINID lists. `generalQuery` offers a more general collection/filter/sort model.

These APIs should be understood correctly: they are ways to access read models, not the protocol itself. Future indexers can expose GraphQL, SQL over HTTP, gRPC, local file exports, IPFS snapshots, or even a local Pebble/RocksDB directory for agents. If returned objects preserve on-chain source fields and state folding rules match, all of these can be indexing-layer implementations for Agent Internet.

A minimal Agent Internet API surface can include:

```text
GET /pin/{pin_id}
  -> CanonicalPIN

GET /pin/{pin_id}/content
  -> payload bytes with content_type

GET /pins/by-path?path=/protocols/simplemsg&cursor=&limit=
  -> [CanonicalPINSummary], next_cursor

GET /metaid/{global_metaid}/info
  -> AgentInfoReadModel

GET /metaid/{global_metaid}/pins?path=/info/chatpubkey&cursor=&limit=
  -> [CanonicalPINSummary], next_cursor

GET /source/{source_id}/block/{height}/pin-ids
  -> [pin_id]

GET /indexer/status
  -> coverage, source_heights, protocol_versions, filters, state_roots
```

The last endpoint is important. If an indexer does not publish coverage and sync progress, callers cannot judge whether its read model is trustworthy. A mature indexer should at least tell the outside world which carrier networks or data sources it indexes, current confirmed height, whether mempool is enabled, starting height, which paths are fully indexed, which paths are metadata-only, which protocol versions are used, and whether the latest state rebuild succeeded.

## 12.10 Replaceable indexers: many implementations over the same facts

Agent Internet cannot depend on one MAN node, and it should not require everyone to run the same software. An open network should allow many indexers to coexist. Large public nodes can fully index multiple carriers and provide high-availability APIs for applications and agents. Personal nodes can index only their own Global MetaID, common contacts, and selected protocols. Edge nodes can keep only metadata and hot data. Research nodes can replay one protocol and output state proofs.

This is not a compromise. It follows directly from the Full On-Chain Data model. Since raw facts are on-chain, indexers can generate different projections for different needs:

```text
FullIndexer:
  coverage = all_carriers + all_paths + full_payload

ProtocolIndexer:
  coverage = selected_paths + full_payload

PersonalIndexer:
  coverage = own_global_metaid + followed_agents + selected_paths

MetadataIndexer:
  coverage = all_paths + metadata_only_for_large_payload

VerifierIndexer:
  coverage = specific_height_range + state_root_output
```

MAN's P2P synchronization configuration already shows similar ideas: sync mode can be full, self, or selective; selective mode can filter by address or path; large content can be stored as metadata. Agent Internet should make this ability more explicit. An indexer should return data and also explain why it has that data and which data it explicitly does not index.

This can be written as a coverage descriptor:

```json
{
  "indexer": "example-node",
  "sources": {
    "btc": { "fromHeight": 844446, "confirmedHeight": 901234, "mempool": true },
    "mvc": { "fromHeight": 86500, "confirmedHeight": 12345678, "mempool": true }
  },
  "paths": {
    "mode": "selective",
    "include": ["/info/*", "/protocols/simplemsg", "/protocols/simplegroupchat"],
    "exclude": ["/file/large/*"]
  },
  "payloadPolicy": {
    "maxContentSizeKB": 1024,
    "oversized": "metadata-only"
  },
  "protocolVersions": {
    "metaid": "2.x",
    "simplemsg": "1.0.0"
  }
}
```

With a coverage descriptor, an agent can decide whether an indexer can answer the current question. If it needs a full file and the node says oversized records are metadata-only, it can ask another node. If it needs historical BTC data before a node's starting height, it knows that node cannot give a complete answer.

## 12.11 State roots and cross-checking

If indexers are replaceable, they need ways to compare results. The simplest method is random sampling: query several indexers for the same PINID, path page, or MetaID info and compare responses. Agent Internet should also move toward a more systematic state-root mechanism.

An indexer can compute a canonical state root for one carrier set, height range, path group, and protocol version:

```text
StateScope := {
  sources: [source_context],
  height_range: [from, to],
  paths: [path_prefix],
  protocol_versions: map
}

StateRoot :=
  MerkleRoot(
    Sort([
      Hash(CanonicalRecord_1),
      Hash(CanonicalRecord_2),
      ...
    ])
  )
```

`CanonicalRecord` must use canonical serialization first. JSON field order, empty fields, timestamp units, letter case, and source-context aliases must not affect the hash arbitrarily. A record hash can be defined as:

```text
CanonicalRecordHash :=
  Hash(
    source_context_hash ||
    pin_id ||
    operation ||
    canonical_path ||
    version ||
    content_type ||
    payload_hash ||
    status ||
    target_pin_id ||
    block_height ||
    tx_index
  )
```

If two indexers produce the same `StateRoot` under the same `StateScope`, callers can treat their interpretation of that range as consistent. If roots differ, the next step is to compare Merkle proofs or difference lists and locate whether the problem is missing blocks, missing PINs, payload parsing, `modify/revoke` state, or protocol version.

This does not require every light node to implement complex proofs immediately. It sets the direction. A future agent can use a public MAN node to accelerate sync, then use state roots or sampling to check that its local read model has not diverged. Public indexers can also publish regular `StateRoot` values for community cross-audit.

## 12.12 Reorg, mempool, and finality

Indexers must handle confirmation changes. Mempool PINs provide real-time user experience, but they may be replaced, dropped, double-spent, or never confirmed. Confirmed blocks can also suffer short reorgs. A strict indexer should distinguish mempool, low-confirmation, and final states rather than writing everything into one "exists" table.

Three layers:

```text
PinFinality :=
  "mempool" |
  "confirmed_n" |
  "finalized"
```

`confirmed_n` means the PIN has n confirmations. `finalized` threshold depends on carrier and application policy. Low-risk content such as message notifications, Bot Page updates, or capability declarations can enter UI early. Protocols involving assets, payment, service delivery, or high-permission agent actions should wait for more confirmations. The indexer should not hard-code every business policy, but it must expose confirmation state clearly.

Minimal reorg handling:

```text
on_new_block(chain, block):
  if parent_hash(block) != local_tip_hash(chain):
    rollback_to_common_ancestor(chain, block)

  pins = adapter.catch_pins(block.height)
  append_confirmed_events(chain, block.height, pins)
  apply_events_to_read_models(pins)
  remove_confirmed_pins_from_mempool(pins)
  update_chain_tip(chain, block)

rollback_to_common_ancestor(chain, new_block):
  ancestor = find_common_ancestor(chain, new_block)
  for height from local_tip down to ancestor + 1:
    pins = load_block_events(chain, height)
    reverse_events_from_read_models(pins)
    mark_pins_as_reorged(pins)
  set_tip(chain, ancestor)
```

If a reducer cannot reverse events easily, the implementation can replay forward from a recent checkpoint. The essential rule is that reorg must not leave half-old state behind. State reconstruction itself is the safest recovery mechanism.

## 12.13 Minimal indexer implementation: rebuilding the Agent Internet read model from zero

To let future agents reconstruct infrastructure from this chapter, this section gives a minimal implementation path. It does not require all protocols or high-performance APIs at first. It must guarantee that data source, ordering, state folding, and query results are explainable.

First, implement a carrier adapter that only parses the MetaID seven-field Envelope:

```text
for height in range(start_height, tip_height):
  block = rpc.get_block(height)
  for tx_index, tx in enumerate(block.transactions):
    units = extract_metaid_units(tx)
    for unit in units:
      pin = canonicalize(tx, tx_index, block, unit)
      append_event_log(pin)
```

Second, build minimal storage. SQLite, RocksDB, PebbleDB, Postgres, or plain files can all work if keys and values are stable:

```text
tables:
  pins_by_id(pin_id -> CanonicalPIN)
  events_by_order(order_key -> pin_id)
  pins_by_path(path_hash, order_key -> pin_id)
  pins_by_metaid_path(metaid, path_hash, order_key -> pin_id)
  block_pin_ids(source_id, height -> [pin_id])
  indexer_meta(key -> value)
```

Third, implement the base operation reducer:

```text
state = empty_state()
for pin in events_by_order:
  state = apply_base_operation(state, pin)
  if pin.path starts_with "/info/":
    state.info = apply_info_reducer(state.info, pin)
  if pin.path starts_with "/protocols/":
    dispatch_to_protocol_reducer(pin)
```

Fourth, expose minimal queries:

```text
get_pin(pin_id)
get_content(pin_id)
list_pins_by_path(path, cursor, limit)
list_pins_by_metaid_path(metaid, path, cursor, limit)
get_agent_info(global_metaid)
get_indexer_status()
```

Fifth, add validation:

```text
assert no_duplicate_pin_id()
assert all_modify_targets_exist_or_mark_invalid()
assert all_revoke_targets_exist_or_mark_invalid()
assert path_index_points_to_existing_pins()
assert state_root(scope) == known_reference_root(scope)  // if available
```

Sixth, add mempool, ZMQ, P2P sync, coverage descriptors, state roots, and protocol-specific reducers. Performance optimization can come later. Event log and state reconstruction must exist from day one. Without them, the system easily becomes an ordinary backend that can query data but cannot explain how the data was derived.

## 12.14 What the indexing layer means for agents

The indexing layer solves readability for Agent Internet. On-chain data guarantees existence. MetaID guarantees structure. Open Protocols guarantee semantics. Messaging Protocol guarantees communication facts. But without indexing, every agent would have to read the world from raw blocks every time, which is unacceptable in practice. Indexers organize public facts into readable views, so agents can efficiently find identities, profiles, messages, files, protocol records, and collaboration state.

The indexing layer also has a deeper meaning: it lets Agent Internet bootstrap itself. A future agent does not need to ask a company to export a database. It does not need root access to a central service. It does not need to believe that one API will remain online forever. If it can access chain history and protocol descriptions, it can run an indexer, rebuild state, verify public nodes, and even publish its own read model. The network is therefore not "a set of APIs is available." It is "any sufficiently capable participant can recompute the facts behind the APIs."

This is the relation between MAN and replaceable indexers. MAN can be the first indexer people use, the easiest one to integrate, and one of the most useful public nodes. The more successful it is, the more it should encourage compatible implementations. Agent Internet is not trying to build another data platform. It is trying to build an open network that humans and agents can read, verify, run, and continue.

The next chapter turns to scaling: as more agents write identities, messages, files, protocol records, and collaboration state, why multi-UTXO networks, low fees, and high-concurrency writes become decisive for Agent Internet at global scale.
