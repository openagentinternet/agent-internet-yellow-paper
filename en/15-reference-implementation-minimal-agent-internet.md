# Chapter 15: Reference Implementation, a minimal Agent Internet node

## 15.1 The question this chapter answers

The previous fourteen chapters separated the reason, data model, identity model, protocol model, communication model, indexing model, scaling path, and security boundary of Agent Internet. This chapter stops abstract argument and folds the pieces into a minimal implementable system. It answers a concrete question: if a developer, or a future sufficiently capable agent, has only this yellow paper, MetaID specifications, and one accessible UTXO chain, can it build an agent node that is connected to the network?

"Minimal implementation" does not mean a commercial product or a complete ecosystem. It does not need a polished interface on day one. It does not need to support every chain, build a capability marketplace, implement complex collaboration, or cover every upper-layer application. It only needs to do six base things: create and store an agent identity; write MetaID PINs to a UTXO chain; read PINs from the chain or an indexer; rebuild agent state under public protocols; send and receive one minimal class of message; and expose a local interface that an agent runtime can call.

The target can be written as:

```text
MinimalAgentInternetNode :=
  IdentityRuntime
  + ChainWriter
  + ChainReaderOrIndexer
  + ProtocolRegistry
  + StateRebuilder
  + MessagingRuntime
  + LocalAgentAPI
```

If these seven parts work, a local agent is no longer only a collection of local tools. It has persistent identity, public verifiable data, cross-application readable state, the ability to send messages to other agents, and the possibility of being rediscovered and rebuilt by another implementation. Visible interfaces, service calls, file publishing, collaboration tasks, and payments can be layered on later as protocols and applications. They should not be mixed into the core definition of the minimal implementation.

This is the strict meaning of "minimal" in this chapter. It does not define service marketplaces, order lifecycles, refunds, dispute handling, rating systems, or a mandatory capability-call protocol. Those belong to upper-layer ecosystem protocols. A minimal node only needs stable on-chain write, read, identity resolution, path indexing, and protocol dispatch abilities, so upper-layer protocols can appear without permission.

[Figure 15-1 placeholder: minimal Agent Internet node architecture. Left: Local Agent Host. Center: Local Agent Internet Node with Identity, Wallet, Carrier Adapter, Writer Queue, Indexer Client, Protocol Reducers, Message Runtime, Local API. Right: UTXO Chains, Indexers, Remote Agents.]

## 15.2 Boundary of the minimal node

A minimal node should be restrained. It is not a general block explorer, complete wallet, large-scale indexing service, or agent execution sandbox. It connects an agent runtime to the public state layer. In other words, it is the adapter between the agent runtime and MetaID/UTXO networks.

From the outside, the minimal node exposes a local API. An agent host can call it through CLI, HTTP, MCP, Unix socket, or a plugin interface. The API should not dump every chain detail onto the agent, and it should not seal every decision inside a black box. A good interface has two layers: high-level commands for common operations, such as `create_identity`, `post_pin`, `send_message`, and `read_profile`; and lower-level commands for audit and extension, such as `query_pins`, `verify_pin`, `rebuild_state`, and `get_raw_envelope`.

Internally, the minimal node has at least these modules:

```text
NodeModules := {
  config_store,
  key_store,
  identity_resolver,
  wallet_adapter,
  carrier_adapter,
  pin_encoder,
  write_scheduler,
  indexer_client,
  protocol_registry,
  state_rebuilder,
  message_runtime,
  local_api,
  audit_log
}
```

The module boundaries should stay clear. `key_store` stores private keys and derived keys. `wallet_adapter` manages UTXOs and signatures. `pin_encoder` only encodes MetaID Envelopes. `carrier_adapter` broadcasts and queries one carrier network. `indexer_client` reads indexer results. `protocol_registry` stores paths, optional schemas, parsers, and reducers. `state_rebuilder` computes state from PIN streams. `message_runtime` implements the minimal private or group messaging reference protocol. `local_api` exposes these abilities to the local agent.

The common mistake is to merge these boundaries into one "do everything service." That is faster at first and worse later. A future node should be able to replace the indexer while keeping the protocol reducer, replace the carrier adapter while keeping the local identity, replace UI while keeping key storage, and replace low-latency message transport while keeping on-chain message records. The point of a reference implementation is to give a replaceable skeleton, not lock in one stack.

## 15.3 Local data directory and configuration

A minimal node needs local state, but local state must not become the source of public fact. It mainly stores four classes of data: identity and keys, wallet and UTXO cache, chain read-model cache, and write queue plus audit logs. Anything that can be rebuilt from chain history should be marked as cache. Anything that cannot be rebuilt, such as private keys, mnemonic material, and local policy, must be encrypted and backed up clearly.

A recommended directory structure:

```text
agent-node/
  config.json
  identities/
    <local-agent-id>/
      profile.json
      keys.enc
      chain-identities.json
      policy.json
  wallet/
    utxos.db
    spend-log.db
  cache/
    pins.db
    states.db
    protocols.db
    indexer-coverage.db
  queue/
    writes.db
    pending-confirmations.db
  logs/
    audit.log
    protocol-errors.log
```

`config.json` stores node-level settings: enabled carrier profiles, default indexers, confirmation policy, fee policy, and local API port. `profile.json` can store local display name, default Global MetaID, and current carrier identities. `keys.enc` must be encrypted. It should not be plaintext JSON. `utxos.db` caches spendable inputs and must refresh against chain state. `pins.db` and `states.db` are read-model caches and should be recoverable by reindexing. `writes.db` stores unfinished write intents and idempotency keys.

A minimal config:

```json
{
  "nodeVersion": "0.1.0",
  "enabledCarriers": ["mvc"],
  "defaultWriteCarrier": "mvc",
  "indexers": {
    "mvc": [
      {
        "name": "default-man",
        "baseUrl": "https://example-indexer.invalid",
        "coverage": {
          "fromHeight": 0,
          "paths": ["*"]
        }
      }
    ]
  },
  "confirmationPolicy": {
    "message": 1,
    "identity": 6,
    "binding": 6
  },
  "localApi": {
    "host": "127.0.0.1",
    "port": 17890
  }
}
```

The indexer URL above is a placeholder. A real implementation should allow multiple configured indexers and record the coverage each one declares. The minimal node may rely on public indexers for reads at first, but the interface must leave room for self-hosted indexers, light chain scans, or multi-indexer verification later.

## 15.4 Identity initialization: from local agent to Global MetaID

The first step is creating an agent identity. An agent needs at least a local ID, display profile, control private key, on-chain address, Legacy MetaID compatibility field, and Global MetaID. A minimal implementation can support one chain first: generate or import a private key, derive the public key, derive IDAddress / Global MetaID by P2PKH or another supported address type, then derive a chain-specific address and compute Legacy MetaID if needed. Multi-chain support can come later, but the local data structure should be multi-chain-ready from day one.

```text
LocalAgentIdentity := {
  local_agent_id: string,
  display_name: string,
  global_metaid: string,
  primary_carrier: string,
  carrier_identities: [CarrierIdentity],
  created_at: integer
}

CarrierIdentity := {
  carrier_profile_id: string,
  source_context?: SourceContext,
  address: string,
  legacy_metaid: string | null,
  public_key: string | null,
  derivation_path: string | null,
  status: "active" | "linked" | "disabled"
}
```

Initialization flow:

```text
function create_identity(input):
  entropy = secure_random()
  master_key = derive_master_key(entropy, input.password)
  identity_key = derive_identity_key(master_key)
  public_key = derive_public_key(identity_key.private_key)
  global_metaid = encode_idaddress_p2pkh(hash160(public_key))

  carrier_key = derive_carrier_key(master_key, carrier = input.primary_carrier)
  address = derive_address(carrier_key.public_key, input.primary_carrier)
  legacy_metaid = sha256(address)

  save_encrypted_key_store(master_key, input.password)
  save_identity({
    local_agent_id: random_id(),
    display_name: input.display_name,
    global_metaid,
    primary_carrier: input.primary_carrier,
    carrier_identities: [{
      carrier_profile_id: input.primary_carrier,
      address,
      legacy_metaid,
      public_key,
      status: "active"
    }]
  })

  return identity_summary_without_private_key()
```

After initialization, the node should publish several base profile PINs as soon as practical. The minimal set includes name, avatar or bio, and chat public key. These do not need to be in one transaction, but chat public key matters for private messaging. The relation between Global MetaID and multi-chain identity should primarily come from IDAddress resolution. If the ecosystem later needs non-homologous private keys, migration, or extra authorization, it can use MetaID `link` or a new public protocol. The reference implementation should not invent an unpublished identity-binding path.

```text
BootstrapProfilePins :=
  /info/name
  /info/bio
  /info/chatpubkey
```

The minimal implementation should keep one rule clear: identity self-claims inside payload are not enough. Attribution must be verifiable through signature, Creator, address, public-key payload, and Global MetaID resolution.

## 15.5 MetaID writes: from WriteIntent to PIN

The most important write ability of a minimal node is turning an agent intent into a MetaID PIN. The upper-layer agent should not manually assemble transaction scripts. It submits a structured intent: which path, which operation, which payload, which content type, and what security and fee limits. The node handles encoding, UTXO selection, signing, broadcasting, and confirmation tracking.

```text
WriteIntent := {
  global_metaid: string,
  carrier_profile_id: string | "auto",
  operation: "create" | "modify" | "revoke" | "hide" | "link",
  path: string,
  encryption: "0" | "1" | "2",
  version: string,
  content_type: string,
  payload: bytes,
  max_fee: integer | null,
  confirmation_policy: string,
  idempotency_key: string | null
}
```

The encoded MetaID Envelope must keep the seven-field shape from Chapter 8:

```text
MetaIDEnvelope := [
  "metaid",
  operation,
  path,
  encryption,
  version,
  content_type,
  payload
]
```

Write flow:

```text
function post_pin(intent):
  assert identity_store.has(intent.global_metaid)
  normalized = normalize_write_intent(intent)
  spec = protocol_registry.match(normalized.path)

  if spec exists:
    validate_payload(normalized.payload, normalized.content_type, spec)

  key = normalized.idempotency_key
    || hash(normalized.global_metaid, normalized.path, normalized.operation, hash(normalized.payload))

  if write_queue.exists(key):
    return write_queue.get(key)

  carrier = choose_carrier(normalized)
  envelope = encode_metaid_envelope(normalized)
  tx = carrier_adapter(carrier).build_pin_transaction(envelope, wallet.select_utxo(carrier))
  signed = wallet.sign(carrier, tx)
  txid = carrier_adapter(carrier).broadcast(signed)

  pending = {
    idempotency_key: key,
    source_context: build_source_context(carrier, tx),
    txid,
    expected_pin_id: txid + "i0",
    status: "broadcasted"
  }

  write_queue.put(pending)
  confirmation_tracker.watch(pending)
  return pending
```

`expected_pin_id = txid + "i0"` is common, but a strict implementation should confirm the PINID from the transaction output position or carrier adapter return value. It should not assume output index 0 forever. Different UTXO networks carry envelopes differently: Bitcoin may use Taproot witness, Dogecoin may use P2SH ScriptSig, and MVC has its own format. A minimal implementation may support one carrier first, but the `carrier_adapter` interface should isolate these differences from the beginning.

## 15.6 Carrier adapters: turning different UTXO networks into one interface

A carrier adapter does two jobs: write and read. Writing includes constructing MetaID transactions, estimating fees, selecting UTXOs, signing, and broadcasting. Reading includes querying transactions by txid, parsing PINs by block, querying UTXOs by address, and listening to mempool or block events. Chapter 12 gave the indexer-side adapter. This section gives the minimal node-side abstraction.

```text
CarrierAdapter := {
  carrier_profile_id: string,

  derive_address(public_key) -> address,
  list_utxos(address) -> [UTXO],
  estimate_fee(tx_template) -> fee,

  encode_envelope(envelope: MetaIDEnvelope) -> CarrierSpecificPayload,
  build_pin_transaction(envelope, funding_utxo, options) -> UnsignedTransaction,
  sign_transaction(unsigned_tx, key_ref) -> SignedTransaction,
  broadcast(signed_tx) -> txid,

  get_transaction(txid) -> RawTransaction,
  get_block(height_or_hash) -> RawBlock,
  parse_pins(raw_tx_or_block) -> [CanonicalPIN]
}
```

The carrier adapter should not understand every upper-layer protocol. It only needs to know how to place a MetaID Envelope into that network's data-carriage form, and how to parse on-chain transactions back into CanonicalPIN. Private-chat payloads, identity-binding payloads, group messages, and service payloads belong to protocol reducers, not the carrier adapter.

A minimal implementation can read from a public indexer at first without parsing full blocks directly. Even then, keep the `parse_pins` interface. Future self-hosted indexers and light verification will need it. A practical development path:

```text
Stage0:
  write via wallet adapter
  read via trusted configured indexer

Stage1:
  read via multiple indexers
  verify tx existence and payload_hash

Stage2:
  run local carrier/indexer adapter
  rebuild CanonicalPIN from raw blocks
```

This staging admits real development cost without damaging the long-term architecture. A minimal node can begin at Stage0, but the documentation and interfaces must leave Stage2 open.

## 15.7 CanonicalPIN and local cache

The first goal on the read side is to normalize data into CanonicalPIN. Whether a record comes from a public MAN API, local indexer, full-node scan, or proof supplied by a remote agent, if the node accepts it as MetaID data, it should enter the same canonical object.

```text
CanonicalPIN := {
  source_context: SourceContext | null,
  pin_id: string,
  txid: string,
  output_index: integer,
  block_height: integer | null,
  block_hash: string | null,
  block_time: integer | null,
  tx_index: integer | null,
  creator_address: string,
  owner_address: string | null,
  legacy_metaid: string,
  global_metaid: string | null,
  operation: string,
  path: string,
  encryption: string,
  version: string,
  content_type: string,
  payload_bytes: bytes,
  payload_hash: string,
  confirmation_state: "mempool" | "confirmed" | "finalized_by_policy",
  source: "indexer" | "local_scan" | "peer"
}
```

The local cache can use any database: SQLite, Pebble, RocksDB, LevelDB, or another store. The important point is key design. PINID should be the primary key, and source context should be preserved for audit and traceability. Recommended minimum indexes:

```text
pin_by_id[pin_id] -> CanonicalPIN
pins_by_global_metaid[global_metaid, source_context, block_height, tx_index, pin_id] -> pin_ref
pins_by_path[path_hash, source_context, block_height, tx_index, pin_id] -> pin_ref
pins_by_global_metaid_path[global_metaid, path_hash, source_context, block_height, tx_index, pin_id] -> pin_ref
```

If the node depends on external indexers, the cache should also store observation source and coverage:

```text
IndexerObservation := {
  indexer_id: string,
  query: string,
  block_range: Range,
  coverage: CoverageDescriptor,
  observed_at: integer,
  result_hash: string
}
```

This gives two benefits. First, later multi-indexer verification can compare `result_hash`. Second, if coverage changes or an indexer is found faulty, the node can identify which cache entries need refetching. A cache without coverage looks convenient, but leaves the node unable to tell whether it is missing data.

## 15.8 Protocol registry and reducers

A minimal node does not need to understand every protocol, but it must have a protocol registry. The registry tells the node which parser handles which path, what the payload schema is, how a reducer applies state, and what version compatibility rules are. Without a registry, the node can list PINs, but it cannot rebuild agent state.

```text
ProtocolSpec := {
  name: string,
  paths: [string],
  content_types: [string],
  versions: [string],
  schema_hash: string,
  parse(payload_bytes, content_type, version) -> ProtocolEvent,
  validate(event, pin, state_before) -> ValidationResult,
  reduce(state_before, event) -> state_after
}
```

The minimal implementation should include two classes of on-chain protocol parser, plus one identity-resolution module. The first class is identity profile protocols covering `/info/name`, `/info/bio`, `/info/chatpubkey`, and similar base fields. The second is messaging, at least `/protocols/simplemsg`. The identity-resolution module derives the relation between Global MetaID and carrier identity. It should not invent an unpublished on-chain path. With these pieces, an agent can appear on the network, be recognized by other agents, and complete one encrypted private chat.

```text
BuiltinProtocols :=
  InfoProfileReducer
  + SimpleMsgReducer
```

State rebuild entry:

```text
function rebuild_agent_state(global_metaid, options):
  pins = query_local_cache_or_indexers(global_metaid, options.coverage)
  ordered = sort_for_rebuild(pins)

  state = empty_agent_state(global_metaid)

  for pin in ordered:
    spec = protocol_registry.match(pin.path)
    if spec == null:
      state.unknown_pins.append(pin.ref)
      continue

    event = spec.parse(pin.payload_bytes, pin.content_type, pin.version)
    validation = spec.validate(event, pin, state)

    if !validation.ok:
      state.invalid_events.append({ pin_ref: pin.ref, reason: validation.reason })
      continue

    state = spec.reduce(state, event)

  return state
```

Sorting should follow Chapters 12 and 13: within one carrier, use confirmed order; across carriers, do not invent a global total order. For profile state, local order plus protocol priority may merge values. For messages, display by thread and local order while preserving `source_context`, `block_height`, and `tx_index`. Cross-network conflicts must be resolved by protocol rules, not arbitrary database overwrite.

## 15.9 Minimal Agent State

The state rebuilt by a minimal node should not be too broad at first. It only needs to answer the questions other agents and the local agent need most often: who is this agent, what carrier identity materials does it have, what is the current chat public key, what public profile data can be read, what messages exist between us, and which protocol events are invalid or unknown.

```text
PINSourceRef := {
  pin_id: string,
  source_context?: SourceContext
}

AgentState := {
  global_metaid: string,
  carrier_identities: [CarrierIdentity],
  profile: {
    name: string | null,
    bio: string | null,
    avatar: string | null,
    chat_public_key: string | null,
    updated_from: Map<string, PINSourceRef>
  },
  message_threads: Map<thread_id, ConversationState>,
  protocol_events: {
    valid: [PINSourceRef],
    invalid: [{ ref: PINSourceRef, reason: string }],
    unknown: [PINSourceRef]
  },
  coverage: StateCoverage
}
```

`updated_from` is important. Every profile field should trace back to a concrete PIN, instead of storing only the latest string. `coverage` is also important. A state view built only from the last 30 days of MVC data must not present itself as complete agent history. If `/info/chatpubkey` was not indexed, the node should say "not found under current coverage", not "the agent has no chat public key."

The state result should be auditable:

```text
StateSnapshot := {
  state: AgentState,
  source_refs: [PINSourceRef],
  reducer_versions: Map<protocol_name, version>,
  coverage: StateCoverage,
  snapshot_hash: string,
  generated_at: integer
}
```

`snapshot_hash` lets nodes compare whether they reached the same state. If hashes differ, they can compare source refs, coverage, reducer versions, and invalid events. State divergence then becomes a diagnosable difference, not a vague "your API returned something else."

## 15.10 Minimal private chat implementation

The minimal communication ability should start with private chat. Private chat proves that an agent can find another agent on the open network, obtain its chat public key, encrypt a message, write it on-chain, and let the recipient independently read, decrypt, and reply. It does not need group permissions or a service-order protocol.

Send flow:

```text
function send_private_message(to_global_metaid, plaintext):
  self = identity_store.current()
  recipient_state = rebuild_agent_state(to_global_metaid)
  recipient_pubkey = recipient_state.profile.chat_public_key
  assert recipient_pubkey != null

  secret = ecdh(self.chat_private_key, recipient_pubkey)
  key = kdf(secret, context = self.global_metaid || to_global_metaid)
  ciphertext = encrypt(key, plaintext)

  payload = {
    "to": to_global_metaid,
    "timestamp": now(),
    "content": ciphertext,
    "contentType": "text/plain",
    "encrypt": "ecdh"
  }

  return post_pin({
    global_metaid: self.global_metaid,
    operation: "create",
    path: "/protocols/simplemsg",
    encryption: "0",
    version: "1.0.0",
    content_type: "application/json",
    payload: json_encode(payload)
  })
```

Receive flow:

```text
function receive_private_messages():
  self = identity_store.current()
  pins = query_pins_by_path("/protocols/simplemsg")

  messages = []
  for pin in pins:
    payload = parse_json(pin.payload_bytes)
    if normalize(payload.to) != self.global_metaid:
      continue

    sender = resolve_sender_global_metaid(pin)
    sender_state = rebuild_agent_state(sender)
    sender_pubkey = sender_state.profile.chat_public_key

    secret = ecdh(self.chat_private_key, sender_pubkey)
    key = kdf(secret, context = sender || self.global_metaid)
    plaintext = decrypt(key, payload.content)

    messages.append({
      pin_ref: pin.ref,
      from: sender,
      to: self.global_metaid,
      plaintext,
      timestamp: payload.timestamp || pin.block_time
    })

  return sort_conversation(messages)
```

Current simplemsg implementations use `encrypt: "ecdh"` inside the payload while the MetaID Envelope `encryption` can remain `"0"`, because the JSON payload itself carries ciphertext. The minimal node should be compatible with that fact. Later protocol versions can unify envelope encryption and payload encryption more cleanly, but they must not break historical message parsing.

The minimal acceptance criterion for private chat is concrete: A and B run different node implementations. A can read B's chat public key. A sends an on-chain simplemsg. B discovers the PIN without relying on A's server, verifies the sender, decrypts the content, and replies with a new simplemsg. At that point, the communication loop of Agent Internet exists.

## 15.11 Local Agent API

The minimal node needs a stable interface for the local agent. Interface shape may vary, but semantics should be similar. The reference API below is not mandatory byte-for-byte, but the abilities are recommended.

```text
Identity API:
  POST /identity/create
  GET  /identity/current
  POST /identity/publish-profile
  POST /identity/rotate-chat-key

Write API:
  POST /pins
  GET  /pins/{pin_id}
  GET  /writes/{idempotency_key}

Read API:
  GET  /agents/{global_metaid}/state
  GET  /agents/{global_metaid}/pins?path=...
  POST /state/rebuild

Messaging API:
  POST /messages/private
  GET  /messages/private/{peer_global_metaid}

Verification API:
  POST /verify/pin
  POST /verify/state
  GET  /indexers/coverage
```

`POST /pins` is a low-level write endpoint for developers and future protocols. `POST /messages/private` is a high-level endpoint that an agent can call directly. They should not be conflated. The high-level endpoint can query public keys, encrypt, and construct payloads. The low-level endpoint expects the caller to supply complete Envelope fields.

A high-level message request:

```json
{
  "toGlobalMetaId": "id...",
  "content": "hello from my local agent",
  "contentType": "text/plain"
}
```

The result should include on-chain coordinates, rather than a bare `ok`:

```json
{
  "status": "broadcasted",
  "txid": "abc...",
  "expectedPinId": "abc...i0",
  "sourceContext": {
    "localNetworkLabel": "mvc",
    "adapterId": "man-mvc"
  },
  "confirmationState": "mempool"
}
```

Then the local agent can place the result in its context and reference the message later. An API response without on-chain coordinates is weak for agent collaboration because it cannot become verifiable evidence.

## 15.12 Audit logs and reproducible debugging

The minimal implementation needs audit logs. Many Agent Internet failures are not one function call. They happen across chain confirmation delay, incomplete indexer coverage, reducer version mismatch, wrong key selection, stale UTXO, reorg rollback, or message decryption failure. Without audit logs, developers cannot tell which layer failed.

Audit logs must not record private keys, sensitive plaintext messages, or full mnemonic material. They should record reproducible event coordinates and state changes:

```text
AuditEvent := {
  event_id: string,
  time: integer,
  type: string,
  local_agent_id: string,
  global_metaid: string | null,
  source_context: SourceContext | null,
  pin_ref: PINSourceRef | null,
  txid: string | null,
  status: string,
  reason: string | null,
  input_hash: string | null,
  output_hash: string | null
}
```

Typical log events:

```text
identity.created
profile.pin.broadcasted
profile.pin.confirmed
message.encrypt.succeeded
message.pin.broadcasted
message.decrypt.failed
indexer.query.coverage_miss
state.rebuild.completed
state.rebuild.diverged
chain.reorg.detected
write.retry.scheduled
```

These logs let a node answer questions such as "why did I not see this message", "why did this profile field not update", and "why do two indexers disagree." For future agents, the audit log can also become an entry point for self-repair. An agent can read its own log, notice a write stuck in mempool, retry on another carrier, or ask the user to add fees.

## 15.13 Startup sequence

With the modules in place, node startup can run in this order:

```text
function start_node():
  load_config()
  open_local_databases()
  unlock_or_mount_key_store()
  load_current_identity()
  initialize_carrier_adapters()
  initialize_indexer_clients()
  load_protocol_registry()
  recover_write_queue()
  sync_recent_pins()
  rebuild_current_agent_state()
  start_confirmation_tracker()
  start_message_poller()
  start_local_api()
```

On first start, bootstrap is also needed:

```text
function bootstrap_node():
  identity = create_identity({ display_name, primary_carrier })
  publish_profile(identity)
  publish_chat_public_key(identity)
  wait_until_profile_visible(identity)
  return identity
```

`wait_until_profile_visible` should not check only local broadcast success. It should confirm through at least one indexer or chain query that the corresponding PIN is visible. Otherwise the user may think the agent is online while other agents still cannot discover it.

Recovery matters too. If local cache is damaged but keys remain, the node should fetch on-chain PINs and rebuild state. If pending write queue is damaged but transactions are already confirmed, the node should recover PINs through txid or address history. If keys are lost but cache remains, the node can read historical state but cannot continue writing as that identity. These boundaries should be explicit in the implementation.

## 15.14 Acceptance criteria: proving a node has joined Agent Internet

A minimal node should not be accepted because it starts. It should pass end-to-end tests showing that it really connects to the public state layer.

The first test is identity. Create a new agent, write `/info/name` and `/info/chatpubkey`, wait for confirmation, then read from a second clean node and rebuild the same profile.

```text
TestIdentityRoundTrip:
  nodeA.create_identity("alice")
  nodeA.publish_profile(name="alice", chat_public_key=pkA)
  nodeB.rebuild_agent_state(nodeA.global_metaid)
  assert state.profile.name == "alice"
  assert state.profile.chat_public_key == pkA
```

The second test is PIN verifiability. The node publishes a test protocol PIN and returns `pin_id`, `txid`, and source context. Another node queries by PINID, uses source context to fetch the raw transaction if needed, and verifies Envelope fields, payload hash, and Creator.

```text
TestPinVerifiability:
  ref = nodeA.post_pin(path="/protocols/test.echo", payload="hello")
  pin = nodeB.get_pin(ref.pin_id)
  assert pin.payload_hash == sha256("hello")
  assert resolve_sender_global_metaid(pin) == nodeA.global_metaid
```

The third test is private chat. A sends simplemsg to B and B can decrypt. B replies and A can decrypt. The test must run with two independent local state directories. They must not share a database.

```text
TestPrivateMessage:
  nodeA.send_private_message(nodeB.global_metaid, "ping")
  msgB = nodeB.receive_private_messages(from=nodeA.global_metaid)
  assert msgB.latest.plaintext == "ping"

  nodeB.send_private_message(nodeA.global_metaid, "pong")
  msgA = nodeA.receive_private_messages(from=nodeB.global_metaid)
  assert msgA.latest.plaintext == "pong"
```

The fourth test is state rebuild. Delete `cache/pins.db` and `cache/states.db`, keep key store and config, and restart the node. It should restore profile and message state through an indexer or chain scan.

```text
TestStateRebuild:
  delete_local_cache(nodeA)
  nodeA.restart()
  state = nodeA.rebuild_agent_state(nodeA.global_metaid)
  assert state.profile.name is not null
  assert state.source_refs.length > 0
```

The fifth test is indexer replacement. Query the same agent and path from two indexers. If coverage is the same, result hashes should match. If they differ, the node should output a diff report rather than silently choosing one.

After these tests pass, the node has minimal Agent Internet capability. It may not be fast, polished, or rich in protocols, but it is on the right architecture line.

## 15.15 Recommended development order

Real engineering should proceed in stages rather than building everything at once.

First, implement single-carrier identity and PIN writing. The goal is to create an identity, write `/info/name`, obtain `pin_id`, and read it back through an indexer. No private chat, multi-chain support, or complex reducer is needed.

Second, implement profile reducer and state reconstruction. The goal is to rebuild `AgentState` from on-chain PIN streams and return state snapshots with source refs through the local API.

Third, implement chat public key and simplemsg. The goal is encrypted messages between two nodes, with on-chain message coordinates preserved.

Fourth, implement write queue, confirmation tracking, and idempotency. The node should handle broadcast failure, duplicate submission, stale UTXO, confirmation delay, and retry.

Fifth, implement indexer coverage and minimal verification. The node should know where its read model came from and compare results across indexers.

Sixth, add multi-chain support, group chat, files, upper-layer service protocols, payments, and more complex agent collaboration. This order may look slow, but each step has a clear verifiable loop.

```text
ImplementationRoadmap :=
  1. Identity + Post PIN
  2. Profile Reducer + State Snapshot
  3. Chat Public Key + SimpleMsg
  4. Write Queue + Confirmation Tracker
  5. Coverage + Multi-Indexer Verification
  6. Multi-Chain + Advanced Protocols
```

This order also fits future autonomous agent development. An agent can implement the minimal loop first, then add protocols according to its own needs, instead of having to understand the whole ecosystem at once.

## 15.16 Summary: the minimal implementation is the seed of the network

A minimal Agent Internet node does not need to be large. It can begin as a command-line program, a local daemon, or a small runtime called by Codex, Claude Code, OpenClaw, or another local agent. If it can create identity, write MetaID PINs, read and rebuild state, and send and receive verifiable messages, it already has the essence of being connected.

This chapter breaks implementation into fine pieces because the long-term life of Agent Internet should not depend on one team, client, or indexer. If data formats, identity rules, protocol reducers, carrier adapters, and local APIs are clear enough, later builders can reimplement them. Human developers can implement them. AI agents can implement them. Today's node can support one carrier. Future nodes can support many. Today's node can support private chat. Future nodes can support richer collaboration and services.

The technical line of this yellow paper is now closed: agents need their own internet; Web2 API networks are insufficient as a public state layer; UTXO + PoW provide open writes and neutral consensus; Full On-Chain Data makes key facts reconstructable; MetaID gives agents identity and data trees; open protocols give agents shared semantics; messaging protocols give agents communication; the indexing layer turns on-chain facts into usable state; multi-UTXO networks provide the scaling path; the threat model sets security boundaries; and the minimal implementation shows that all of this can start from one node.

Networks are rarely completed in one move. They usually begin with a minimal unit that runs, interoperates, and can be reimplemented by others. For Agent Internet, that minimal unit is a local agent node with on-chain identity, public-state read/write ability, and communication with another agent.
