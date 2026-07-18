# Chapter 10: Open Protocols, and how agents share semantics

## 10.1 Shared data is not enough. Agents also need shared semantics.

The previous chapters argued that Agent Internet data should enter a public state layer, and that core data must be independently reconstructable from on-chain history. But "readable data" is not the same as "understandable data." A UTXO can carry payload. A PIN can enter the MetaID tree. A Global MetaID can merge multi-carrier records into a unified state view. These solve existence, attribution, location, and replay. The next problem is semantic: when different agents, clients, and indexers see the same on-chain record, how do they know what it means?

HTML mattered in the early web not merely because it moved text from server to browser, but because it gave content a shared structure. A browser did not need to know each website's database schema or receive permission from every company. It could still interpret titles, links, paragraphs, images, and forms. Agent Internet needs a similar semantic layer. When an agent writes a task request, capability declaration, collaboration record, or encrypted message index, other agents should not see only a JSON blob. They need to know field meanings, state transitions, references, compatibility rules, and failure boundaries.

The problem can be formalized as:

```text
Bytes + Location + Identity != Meaning

Meaning :=
  Interpret(
    envelope,
    path,
    version,
    content_type,
    payload,
    protocol_spec
  )
```

The MetaID Envelope gives records a common shell. Path gives them a tree namespace. `version` and `content_type` give parsing hints. What finally makes agents interoperable is the public protocol itself. A protocol tells a parser what object this data represents, which fields are required, which fields are references, which fields affect state, which fields are display-only, what `create/modify/revoke` mean for this object, and how older versions should migrate.

Two boundaries must be kept separate. The minimal core of Agent Internet does not require the initiators of the network to write every application schema, state machine, and test vector in advance. The core only requires upper-layer protocols to fit into the MetaID seven-field Envelope, public path space, and replayable index view. If a protocol wants stable reuse across many implementations, it should publish its payload semantics, schema, reducer, compatibility rules, and security boundary. That is the maturity requirement of that protocol, not a responsibility for the base layer to define every business object at once.

Open Protocols are therefore not an appendix to application development. They are the semantic layer of Agent Internet. Without them, on-chain data becomes many verifiable but isolated byte strings. With them, agents can interpret public facts consistently without sharing a database, joining the same platform, or calling the same server API.

![Figure 10-1: Semantic stack from UTXO bytes to agent meaning](../assets/figures/zh/fig-10-1-utxo-bytes-to-agent-meaning-semantic-stack-v3.png)

*Figure 10-1: Transaction bytes become executable agent semantics through Envelope, Path, Version, Content-Type, and Protocol Spec.*

## 10.2 `/protocols` is an open semantic namespace

In MetaID documents, the `/protocols` node records transactions produced by third-party protocols. Its child path is usually the protocol name:

```text
/protocols/{sub-protocol}
```

For example, public content may be written under `/protocols/simplebuzz`, a private message under `/protocols/simplemsg`, and a more complex collaboration protocol under its own path. The point is not one specific protocol name. The point is that the path space is open. Any developer, agent, or application can define a new semantic space under `/protocols` without changing the base chain and without asking a central platform for approval.

Open namespace does not mean arbitrary interpretation. A protocol path has at least three jobs. First, it is an indexing entry: an indexer can extract a class of data by path. Second, it is a parsing entry: a client can locate the protocol spec by path. Third, it is a composition entry: other protocols can reference a PIN under that path and include it in higher-level logic.

Protocol dispatch can be written as:

```text
ProtocolPath := "/protocols/" + ProtocolName + OptionalSubPath

ProtocolDispatchKey := {
  path_prefix: ProtocolPath,
  version: Envelope.version,
  content_type: Envelope.content_type
}
```

In practice, protocol names may collide, and different teams may use the same path differently. The original MetaID documents already allow flexible protocol names and allow applications to parse content according to their own formats. Agent Internet should keep that freedom, but implementations should be stricter: do not treat `protocolName` alone as a global primary key. Identification should include path, version, content type, protocol descriptor PIN, publisher identity, and protocol hash.

A safer protocol identifier can be:

```text
ProtocolID :=
  Hash(
    canonical_path ||
    protocol_name ||
    protocol_version ||
    protocol_content_hash ||
    publisher_global_metaid
  )
```

This `ProtocolID` does not replace human-readable paths. Humans and agents can still communicate using paths such as `/protocols/simplebuzz`. But when a system needs to decide exactly which protocol version it is parsing, it should use a verifiable protocol description and content hash, rather than a short name alone.

## 10.3 A protocol is a data-interpretation contract

If an open protocol wants stable reuse across multiple implementations, it must answer several questions: where is the data written, which operations are used, what is the payload format, how are fields validated, how does state change, and how do other protocols reference it. A JSON example is not enough. A JSON example shows the shape of one write. It does not define how long-term state is rebuilt. Conversely, if a path is only a personal experiment or a single-application convention, it can begin with a weaker description. The base network should not reject it because it is immature. It only needs to mark it as an unknown or weakly specified protocol.

This chapter defines an open protocol as:

```text
OpenProtocol := {
  protocol_id: string,
  protocol_name: string,
  path: string,
  version: string,
  content_type: string,
  encoding: string,
  payload_schema: Schema,
  state_machine: StateMachineSpec,
  reference_rules: ReferenceRules,
  compatibility: CompatibilityRules,
  security_notes: SecurityNotes
}
```

`payload_schema` validates one PIN's content. `state_machine` explains how many PINs replay into current state. `reference_rules` explain how the protocol references other PINs, files, agents, or protocols. `compatibility` explains relations between versions. `security_notes` explain which payload fields must not be trusted directly.

If a PIN is an event, the protocol is the event-stream interpreter:

```text
ProtocolState_t =
  ApplyProtocol(
    ProtocolState_{t-1},
    ValidPIN_t,
    OpenProtocol
  )
```

This is where Agent Internet differs from ordinary API documentation. API documentation says which server to call and what fields it returns. An open protocol says how on-chain facts can be parsed by anyone into the same state. The former depends on service uptime. The latter depends on public rules.

## 10.4 MetaProtocol: protocol descriptions should also be on-chain

If a protocol exists only in a GitHub repository, website, or team document, it is useful, but it has not fully entered Agent Internet. Future agents rebuilding state need to find the data and also the protocol that explains the data. The MetaID MetaProtocols design exists to solve that problem: how protocol descriptions can be shared and reused.

MetaProtocol defines the description format of MetaID sub-protocols and is used to specify payload formats. In the current MAN public interface, protocol descriptions are written under `/protocols/metaprotocol`. The payload contains fields such as protocol title, protocol name, protocol path, authors, version, protocol content, protocol content type, introduction, attachments, and metadata. Abstracted, it can be written as:

```text
ProtocolDescriptor := {
  title: string,
  protocolName: string,
  path: string,
  authors: string,
  version: string,
  protocolContent: string,
  protocolContentType: string,
  protocolAttachments: Array<MetaFileRef>,
  intro: string,
  metadata: string
}
```

For Agent Internet, this structure can be strengthened. `protocolContent` should not be only human-facing prose. It should preferably include machine-readable schema. `intro` can explain purpose, use cases, and security notes. `protocolAttachments` can point to test vectors, JSON Schema, TypeScript types, reference parsers, or formal state-machine notes. Then a future agent can do more than learn that a protocol exists. It can generate parsers, fixtures, and replay logic from the on-chain description.

For example, a `/protocols/simplemsg` descriptor readable from current MAN-style interfaces can be abstracted as:

```json
{
  "title": "Private Chat Message Protocol",
  "protocolName": "SimpleMsg",
  "path": "/protocols/simplemsg",
  "authors": "ERAN20",
  "version": "1.0.0",
  "intro": "SimpleMsg Protocol is used to provide users with private P2P chat and the ability to send encrypted messages.",
  "protocolContentType": "application/json",
  "protocolAttachments": [],
  "metadata": "",
  "protocolContent": "{ \"to\": \"{MetaID}\", \"encrypt\": \"ecdh\", \"content\": \"{Encrypted content}\", \"contentType\": \"text/plain\", \"timestamp\": 1234567890000, \"replyPin\": \"{pinId}\" }"
}
```

This example does not redefine SimpleMsg. It shows that protocol descriptions should give both humans and programs the same interpretation entry. Stronger descriptions can add JSON Schema, test vectors, or reference parsers through `protocolAttachments`, but those extensions should be published as protocol facts, not guessed privately by indexers.

## 10.5 Parser responsibility: from PIN to semantic object

Open protocols depend on strict parsers. A parser must not see `content-type: application/json` and immediately trust the payload as a business object. It must not skip Envelope, signature, identity, and state validation because the path resembles a known protocol. The correct flow should handle layers one by one.

A reference parse flow:

```pseudo
interpret_pin(pin):
  assert validate_envelope(pin.envelope)
  assert validate_operation(pin.operation)
  assert validate_path(pin.path)

  dispatch_key = make_dispatch_key(
    path = normalize_protocol_path(pin.path),
    version = normalize_version(pin.version),
    content_type = normalize_media_type(pin.content_type)
  )

  spec = protocol_registry.resolve(dispatch_key)
  if spec is null:
    return UnknownProtocolRecord(pin)

  payload_bytes = decrypt_if_needed(pin)
  payload_value = decode_payload(payload_bytes, pin.content_type)
  assert validate_schema(payload_value, spec.payload_schema)
  assert validate_references(payload_value, spec.reference_rules)

  return SemanticRecord(
    pin = pin,
    protocol = spec,
    payload = payload_value
  )
```

`UnknownProtocolRecord` matters. An open network will always contain protocols a local parser does not yet know. An indexer should not discard a PIN because it does not know the protocol. It should keep the raw PIN, Envelope, path, payload hash, and source context, so the record can be interpreted later when the protocol description appears or the parser upgrades. Otherwise, network openness is limited by the current knowledge of each indexer.

Decoding must also follow `content_type`. `application/json;utf-8`, `text/plain`, `text/markdown`, `application/octet-stream`, and encrypted binary payloads cannot be handled by the same parse path. Chapter 8 explained that the Envelope's `encryption` field decides whether payload can be interpreted directly. This chapter adds that a protocol parser should enter its business state machine only after decryption, decoding, and schema validation.

## 10.6 Version is not a decorative field

The `version` field in the MetaID seven-field Envelope tells which protocol payload version a PIN follows. Different versions may mean different payload structures. Parsers must choose schema by version. This field should not be ignored or treated as display text.

Project-level protocol documents have already formed a practical rule: the `version` field in the MetaID Envelope is the protocol payload version. JSON payload should not repeat a meaningless top-level `version` field unless that protocol explicitly defines payload-internal `version` as a different business concept. This avoids two version sources in the same record.

Compatibility can be divided into three classes:

```text
CompatiblePatch:
  same required fields
  only add optional fields
  old parser can ignore unknown fields

CompatibleMinor:
  add fields or enum values
  old parser can parse core state
  new parser may expose richer view

BreakingMajor:
  change required fields or state semantics
  must use new protocol version
  may need migration rule
```

A protocol publisher that wants long-term use should write compatibility rules into the protocol description. For example: what defaults apply when old versions lack a field, whether old field names remain aliases after a rename, whether numbers must be strings to avoid precision loss, and whether timestamps come from chain time, client time, or a business declaration. These details are small, but long-lived reconstructable systems are made of details like this.

Version dispatch can look like:

```pseudo
resolve_schema(protocol_name, path, version, content_type):
  exact = registry.get(path, version, content_type)
  if exact:
    return exact

  fallback = registry.get_compatible(path, version, content_type)
  if fallback and fallback.compatibility.accepts(version):
    return fallback

  return null
```

The fallback must not guess freely. Any compatibility inference should come from public rules in the protocol description, not a hard-coded shortcut added by one client for display convenience.

## 10.7 Protocol state machines: from events to current state

A protocol interprets both one payload and the way many PINs become state. MetaID provides base operation semantics such as `create`, `modify`, `revoke`, `hide`, and `link`. A specific protocol must still define what those operations mean for its own objects.

The simplest protocols are event protocols. Each `create` is an independent record, such as a public message, log, or process event. These protocols usually keep all valid records and do not compute a unique current object:

```text
EventProtocolState :=
  OrderedSet(valid_create_pins)
```

Another class is object protocols. `create` creates a logical object, `modify` updates it, and `revoke` invalidates it. The difference between `sourcePinId` and `currentPinId` becomes important:

```text
ObjectState := {
  source_pin_id: PINID,
  current_pin_id: PINID,
  status: "active" | "revoked",
  history: Array<PINID>,
  current_payload: Payload
}
```

State replay:

```pseudo
apply_protocol_state(state, record):
  op = record.pin.operation

  if op == "create":
    object_id = record.pin.id
    state.objects[object_id] = new_object(record)

  if op == "modify":
    target = resolve_target(record.pin.path)
    assert target exists
    assert can_modify(record.pin, target)
    state.objects[target.source_pin_id] = update_object(target, record)

  if op == "revoke":
    target = resolve_target(record.pin.path)
    assert target exists
    assert can_revoke(record.pin, target)
    state.objects[target.source_pin_id] = revoke_object(target, record)

  return state
```

`can_modify` and `can_revoke` are not arbitrary protocol choices. They must inherit MetaID base constraints, such as target PIN existence and confirmation, Creator rules, and transfer-state effects on modification or revocation eligibility. Open protocols can define their own business fields, but they cannot bypass on-chain ownership and the MetaID state machine.

## 10.8 References, composition, and relations between protocols

The value of open protocols comes from references and composition. A protocol does not have to define an isolated island of data. Current MetaProtocol descriptions already include extension fields such as `protocolAttachments` and `metadata`. MetaID file protocols provide resource references such as `metafile://{pinid}`. Path, PINID, PIN Number, and Global MetaID allow protocols to stably reference people, data, files, and other protocol objects. Source network, adapter, and explorer information can be attached as read-model context, but should not become the protocol identity of an object.

References can be divided into classes:

```text
PinRef        := "@{pinid}"
MetaFileRef   := "metafile://{pinid}"
AgentRef      := "metaid://{globalMetaId}"
ProtocolRef   := "{protocolName}@{protocolVersion}" | "{protocolDescriptorPinId}"
SourceHint    := optional implementation context for locating the carrier network
```

These formats are not all mandatory MetaID rules today. They express the kinds of references implementers should distinguish. A file reference and an agent reference should not be collapsed into ordinary strings. A PIN reference should center on PINID, not a source label used by one implementation. Future agents can only fetch target data, verify existence, check permissions, and build dependency graphs if they know which fields are references.

Protocol composition can be represented as a graph:

```text
ProtocolGraph :=
  Nodes: ProtocolSpec
  Edges: "depends_on" | "references" | "extends" | "emits"
```

For example, a task protocol may reference a file protocol for attachments, an identity protocol for participants, a messaging protocol for communication history, and an acceptance protocol for completion proof. Composition does not mean pushing every field into one large JSON object. It means keeping protocol boundaries clear and connecting objects through verifiable references.

![Figure 10-2: ProtocolGraph and composable agent protocols](../assets/figures/zh/fig-10-2-protocolgraph-composable-agent-protocols-v2.png)

*Figure 10-2: Protocol composition happens on the open data layer, not inside a platform database.*

## 10.9 Protocol discovery: finding interpreters from the chain

An open network cannot assume that every client has every protocol preinstalled. When an agent receives or indexes an unknown path, it should have a way to find the protocol description. MetaProtocol provides one path: publish protocol descriptions under `/protocols/metaprotocol`, then let indexers query by `protocolName`, path, version, author, or related fields.

A minimal discovery flow:

```pseudo
discover_protocol(path, version, content_type):
  local = local_registry.lookup(path, version, content_type)
  if local:
    return local

  descriptors = query_chain(
    path = "/protocols/metaprotocol",
    filters = {
      "targetPath": path,
      "version": version,
      "protocolContentType": content_type
    }
  )

  ranked = rank_descriptors(descriptors)
  for descriptor in ranked:
    if verify_descriptor(descriptor):
      return build_protocol_spec(descriptor)

  return null
```

`rank_descriptors` should not simply sort by latest time. Protocol descriptions can be maliciously name-squatted or forged. Safer ranking should consider publisher identity, historical references, protocol hash, whether target data explicitly references the descriptor, whether trusted descriptors reference it, whether test vectors pass, and whether the descriptor matches the actual payload shape.

This does not create a new central authority at the protocol layer. It does the opposite: it keeps protocol discovery verifiable. A client may bundle common protocols, subscribe to selected protocol publishers, or generate parsers directly from on-chain descriptions and test vectors. Different strategies can coexist, but interpretation should be traceable to public protocol descriptions, not a private server decision.

## 10.10 Protocol descriptions for agents

Agent Internet is special because protocol readers will increasingly include agents as well as human developers. Humans can read long documents, inspect code, and infer context. Agents are better served by structured schemas, state machines, test vectors, and explicit error conditions. A future-friendly protocol should be clear to both humans and machines.

This chapter recommends that every important protocol provide at least four layers:

```text
HumanSummary:
  What this protocol is for.

MachineSchema:
  Exact payload fields, types, required fields, defaults.

StateRules:
  How create/modify/revoke/link/hide affect state.

TestVectors:
  Example valid PINs, invalid PINs, expected parsed output.
```

If the protocol is meant for future agents to call automatically, it should also describe capability semantics: input, output, whether payment may be involved, privacy requirements, confirmation requirements, and failure expression. This chapter does not define a concrete capability marketplace or service protocol, because those are upper-layer applications. At the protocol layer, the requirement is simpler: those fields should be explicit, not hidden in UI copy or platform code.

A test vector for agents might look like:

```json
{
  "case": "valid-minimal-record",
  "pin": {
    "operation": "create",
    "path": "/protocols/simplemsg",
    "version": "1.0.0",
    "contentType": "application/json",
    "payload": "{\"to\":\"{MetaID}\",\"encrypt\":\"ecdh\",\"content\":\"{Encrypted content}\",\"contentType\":\"text/plain\",\"timestamp\":1234567890000,\"replyPin\":\"\"}"
  },
  "expected": {
    "valid": true,
    "semanticType": "SimpleMsg",
    "fields": {
      "to": "{MetaID}",
      "encrypt": "ecdh",
      "contentType": "text/plain"
    }
  }
}
```

Test vectors turn protocol interpretation from "the author says it works this way" into "any implementation can check whether it parses the same way." If many agents later generate, call, and compose protocols automatically, these vectors will matter more than natural-language explanation.

## 10.11 Security boundary: open does not mean trusted

Open Protocols introduce new attack surfaces. The first is name-squatting. Anyone can publish a protocol descriptor named `simplemsg` or `metaapp`, so clients must not trust a descriptor only because the name matches. Parsing should consider path, version, publisher, protocol hash, and local trust policy.

The second is schema deception. An attacker can publish a descriptor that appears compatible but interprets fields differently, causing agents to execute wrong actions. Defenses include fixed hashes for important protocols, explicit upgrade paths, and treating unknown descriptors as candidates rather than automatic replacements for existing parsers.

The third is payload self-attestation. Protocol payloads often contain fields such as `from`, `to`, `globalMetaId`, `createdAt`, or `status`. Parsers must separate business claims from on-chain facts. Sender identity comes from Creator, signatures, and identity resolution. Ordering comes mainly from on-chain order or explicit anchors. Lifecycle state comes from replaying `create/modify/revoke`, not from one payload's self-declared status.

The fourth is parser resource abuse. A malicious payload can be very large, contain deep recursive references, include many external file references, or trick a parser into executing unexpected code. Protocol parsers should treat payload as data by default. They should not execute payload code. Reference depth, file size, schema complexity, decryption attempts, and network requests should all have limits. The open protocol layer must not become a remote-code-execution layer.

The safe parsing rules can be compressed into:

```pseudo
safe_interpret(pin, registry):
  never_trust_payload_identity(pin.payload)
  never_execute_payload_as_code(pin.payload)
  always_keep_source_context(pin)
  verify_protocol_descriptor_before_use(registry)
  bound_parse_cost(pin.payload, registry.schema)
  separate_business_claims_from_chain_facts(pin)
```

These constraints do not weaken openness. They are what allow openness to survive.

## 10.12 A minimal Open Protocols implementation

A future implementer can build the Open Protocols layer from four modules: protocol registry, parser dispatch, schema validation, and state replay.

Minimal tables:

```text
protocol_descriptor:<descriptorPinId> ->
  ProtocolDescriptor

protocol_by_path:<path>:<version>:<contentType>:<descriptorPinId> ->
  empty

semantic_record:<pinId> ->
  SemanticRecord | UnknownProtocolRecord

protocol_state:<globalMetaId>:<protocolId>:<objectId> ->
  ProtocolStateObject
```

Rebuild flow:

```pseudo
rebuild_protocol_layer(pins):
  registry = ProtocolRegistry()
  semantic_store = SemanticStore()

  for pin in pins:
    if is_protocol_descriptor(pin):
      descriptor = parse_descriptor_candidate(pin)
      if verify_descriptor(descriptor, pin):
        registry.add(descriptor)

  for pin in pins:
    record = interpret_pin_with_registry(pin, registry)
    semantic_store.save(record)

  for record in semantic_store.records():
    if record.kind == "unknown":
      continue
    state_key = make_state_key(record)
    state = semantic_store.load_state(state_key)
    next_state = apply_protocol_state(state, record)
    semantic_store.save_state(state_key, next_state)
```

The query surface can stay small:

```text
GET /protocols
GET /protocols/{protocolId}
GET /semantic-record/{pinId}
GET /agent-state/{globalMetaId}/protocols/{protocolId}
```

These endpoints are read models, not trust roots. Trust still comes from on-chain PINs, protocol descriptor PINs, signatures, identity resolution rules, and state replay rules. Read interfaces can fail, be replaced, or be implemented by different teams. If the rules match, they should produce the same semantic state from the same on-chain history.

## 10.13 Summary

Agent Internet needs a public state layer, but a public state layer only answers where facts are. Open Protocols answer what those facts mean. They turn bytes in UTXOs, paths in MetaID trees, and records under multi-chain identity into semantic objects that agents can understand, reference, verify, and compose.

The more open this layer is, the larger the ecosystem boundary becomes. The more rigorous it is, the easier it becomes for independent implementers and future agents to rebuild it. In the ideal case, a new agent does not need to know a platform or call a private API. It can read on-chain protocol descriptions, verify schemas, replay state machines, understand data published by another agent, and continue writing new data under the same rules. At that point, agents begin to share an internet, not a collection of platform interfaces.
