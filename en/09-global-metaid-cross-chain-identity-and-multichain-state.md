# Chapter 9: Global MetaID, cross-chain identity, and multi-chain state unification

## 9.1 Cross-chain identity is not an add-on

If Agent Internet ran on a single chain, identity would be easier. An agent would control one address. That address would derive one MetaID. The MetaID data tree would record the agent's profile, messages, protocol declarations, and service records. An indexer would only need to scan one chain in block order, place each PIN under the corresponding MetaID, and rebuild agent state.

That model quickly reaches its boundary. AI agents do far more than register low-frequency assets. They write, communicate, and collaborate continuously. One agent may publish its identity root, key declarations, and high-value commitments on a high-security chain, while writing high-frequency messages, logs, task traces, and collaboration records on a lower-cost carrier network. It may publish file indexes or computation results on another compatible UTXO network. If these records are treated as separate identities because they live on different networks, multi-chain scaling only fragments state. It does not create a larger network.

Cross-chain identity is therefore not a convenience that Agent Internet can add later. It is the condition under which multi-chain state can exist. Agents may distribute data across many UTXO carrier networks, but readers, callers, and indexers must still be able to answer one question: do these records belong to the same agent? If that answer cannot be independently verified, multi-chain systems collapse back into API aggregation. If it can be verified, the networks can become one scalable public state space.

The problem can be written as:

```text
AgentState != State(chain_1, address_1)

AgentState :=
  Merge(
    State(carrier_1, address_1),
    State(carrier_2, address_2),
    ...,
    State(carrier_n, address_n)
  )
```

The `Merge` on the right side cannot be decided freely by a centralized server and a private database table. It needs public identity resolution rules, verifiable address-control evidence, and a read model that keeps enough source context to let records be traced back to their original transactions and outputs. Global MetaID solves this problem: it lets local identities across compatible UTXO carrier networks be recognized as one agent, without erasing where each record originally came from.

![Figure 9-1: Global MetaID and multi-chain state unification](../assets/figures/zh/fig-9-1-global-metaid-multichain-state-unification-v2.png)

*Figure 9-1: One Global MetaID can aggregate data controlled by the same private-key relationship across multiple UTXO carrier networks.*

## 9.2 Legacy MetaID and Global MetaID

In early MetaID V2, MetaID is the root index of a user's data tree. In a single-chain setting, it can be understood as a local identity identifier derived from an address string. The intuitive form is:

```text
Legacy MetaID = SHA256(Address)
```

This definition is enough for a single-chain data tree. As long as the Creator address can be derived from the first input of the transaction, an indexer can group the relevant PINs under the corresponding MetaID. The rules discussed in the previous chapter, such as `PINID = txid + "i" + output_index`, Path, operation, Creator, and Owner, can all replay state under that local identity. But it has a natural limit: the input is an address string. Different UTXO chains may generate different address strings from the same private key because of network prefixes, address formats, or wallet conventions. `SHA256(Address)` then produces several indexes and cannot express "this is the same controller."

This paper calls the older rule Legacy MetaID. It was not a wrong design. It was a natural design for the single-chain stage. Once MetaID enters a multi-UTXO network, it is no longer the preferred format for cross-chain identity. MetaID itself is the general term. Legacy MetaID and Global MetaID are both MetaID formats. The distinction is not whether the value comes from an old indexer or a new indexer. The distinction is in the value format. A Legacy MetaID is usually a hexadecimal string derived from `SHA256(Address)`. A Global MetaID follows the IDAddress rule, starts with the `id` prefix, and carries version and checksum information.

That format difference is intentional. When an indexer reads a `metaid` value, it should not need to know which generation of infrastructure produced it. It can check the value itself: if it starts with `id...` and passes IDAddress validation, treat it as Global MetaID; if it is a hexadecimal hash-shaped value, treat it as Legacy MetaID. Agent Internet should prefer Global MetaID for cross-chain indexing, routing, and state merge. This does not mean Legacy MetaID cannot be called MetaID, nor that old data loses compatibility value.

The point of Global MetaID is not to wrap one chain address in another layer. It extracts a chain-independent identity coordinate from private-key control. In the common P2PKH case, the same private key derives the same public key, and `HASH160(public_key)` gives the same pubkey hash. BTC, MVC, DOGE, and other networks can encode that payload with their own network prefixes. IDAddress removes the chain prefix and encodes address type plus payload as a unified identity:

```text
private_key
  -> public_key
  -> HASH160(public_key)
  -> IDAddress(P2PKH, pubkey_hash)
  -> GlobalMetaID
```

The basic IDAddress shape is:

```text
IDAddress := "id" + version_char + "1" + base32(data_with_version_and_checksum)
```

`version_char` represents the address type, such as P2PKH, P2SH, P2WPKH, P2WSH, P2MS, or P2TR. `data` is the payload for that address type. `checksum` prevents common read and input errors. For P2PKH, `data` is the 20-byte pubkey hash. As long as different UTXO networks support a P2PKH control relation derived from the same private key, the displayed addresses may differ, but the Global MetaID can be the same. That is the reason Global MetaID can unify multi-chain data.

Implementations should separate three objects:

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

`CarrierIdentity` describes how the same Global MetaID appears as an address on one UTXO carrier network. `GlobalIdentity` describes how those identity materials are unified by the same IDAddress. `PINRecord` describes one concrete on-chain record and its implementation-level source context. These three objects should not be mixed. In particular, `global_metaid` is not a transaction identifier and should not replace `pin_id`. A responsible indexer should keep raw transaction, block position, and source context where possible, so that records can be checked later. Those source fields are not part of PINID.

## 9.3 Unified identity comes from private keys, not a network list

The preferred path for cross-chain identity is that the same private key controls the same public-key material on several Bitcoin-like networks. A wallet or identity library derives a public key from the private key, obtains the payload through P2PKH or another supported address type, and encodes it as IDAddress. Current applications may expose structures such as `globalMetaIdInfo`, containing addresses, Legacy MetaID values, and Global MetaID information for networks such as `mvc`, `btc`, and `doge`. For users and agents, the model is natural: "I have a chain-independent identity that can write data on several UTXO carrier networks", rather than "I registered an account on one chain."

This also explains why Global MetaID should not be described as derived from an MVC address. Some current implementations call `convertToGlobalMetaId` from an MVC address because the MVC address carries a Bitcoin-like P2PKH-compatible payload. The implementation can recover the pubkey hash from the address and encode it as IDAddress. At the protocol level, Global MetaID is not subordinate to MVC, BTC, DOGE, or any other single network. The more accurate statement is: an address is the local presentation of the same control payload on one network; Global MetaID is the chain-independent identity expression of that payload.

The relation can be written as:

```text
address_btc  = EncodeCarrierAddress(carrier="btc",  type=P2PKH, payload=HASH160(pubkey))
address_mvc  = EncodeCarrierAddress(carrier="mvc",  type=P2PKH, payload=HASH160(pubkey))
address_doge = EncodeCarrierAddress(carrier="doge", type=P2PKH, payload=HASH160(pubkey))

global_metaid = EncodeIDAddress(type=P2PKH, payload=HASH160(pubkey))
```

This model has an important consequence. Whether a compatible UTXO network can enter Agent Internet should not be approved by a central team. It should be decided by protocol capability. If a network uses a verifiable UTXO model, supports enough data-carriage capacity, allows Creator to be derived from transactions, can encode and parse MetaID Envelopes, and can map local addresses back to supported IDAddress payloads, then it can implement its own carrier adapter and indexer and join the same Agent Internet. Current infrastructure covers BTC, MVC, DOGE, OPCAT, and other networks in different degrees. These are early implementations, not the protocol boundary.

## 9.4 Link and optional identity binding

The main Global MetaID path is private-key derivation, not on-chain registration. In principle, once an identity creates a valid PIN on-chain, an indexer can derive its Global MetaID from Creator, address, public key, or address payload, and place that PIN under the corresponding data tree. Global MetaID itself does not need an account-creation action or identity revocation action. It is not a centralized account and not a DID registry that must be written into one contract before use.

Still, ecosystems may need extra binding relationships. A user may have used several private keys in earlier phases and later want to link old and new identities. An organization may want to authorize another address to write under certain paths. MetaID already has the `link` operation, which can express authorization for PIN creation. Its basic form is a link PIN transaction jointly initiated by authorizer and authorized party. The first input belongs to the authorizer, the second input belongs to the authorized party, and the payload uses `{address}:{inputIndex}:{operation}` to express the authorized address, input index, and allowed operation.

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

To cancel the authorization, the corresponding link PIN can be revoked:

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

This `link` ability may later support more complex identity association, delegated writing, or migration. It should not be presented as a required Global MetaID mechanism today. It is an optional extension. When IDAddress cannot express an identity relation naturally, a protocol can use link, signatures, and replayable state machines to add relationship evidence. This paper keeps the direction open so future implementations have a path, but it should not describe unimplemented identity-binding, recovery, or delegation paths as existing facts.

## 9.5 PINID is the protocol reference. Source context is the read model.

At the MetaID protocol layer, `PINID = txid + "i" + output_index` is the reference identifier of a PIN. Agent Internet does not first register each UTXO network into a centralized namespace and then build a new coordinate from a source label plus PINID. A more accurate view is that all compatible UTXO networks connected to Agent Internet together form a dynamic MetaID carrier network. PINID is treated as the globally unique data reference within that larger network.

This does not mean implementations can discard source information. Indexers, frontends, and wallets often need to know which adapter, node, block, and transaction position produced a PIN, so they can open an explorer, fetch the raw transaction, estimate confirmation status, or handle reorgs. The source label returned by current MAN-style APIs is an engineering convenience for that purpose. It belongs to the read model and infrastructure layer. It is not part of on-chain data, and it is not a MetaID protocol field.

```text
ProtocolPINRef := pin_id

IndexedPINSource := {
  pin_id: string,
  txid: string,
  output_index: integer,
  block_height: integer,
  tx_index: integer,
  source_context?: {
    local_network_label?: string,
    adapter_id?: string,
    profile_hash?: string,
    explorer_url?: string
  }
}
```

When an upper-layer protocol payload needs to reference another PIN, it should prefer PINID itself, for example `@{pinid}` or a protocol field named `pinId`. If an application also stores a source label, explorer URL, or node hint for user experience, those values should be treated as hints, not as required conditions for object identity. In other words, source context may help an implementation find a record, but it does not define what the record is.

The relation between identity, reference, and source context can be written as:

```text
resolve_identity(pin.creator, pin.source_context) -> global_metaid

pin_ref(pin) -> pin_id

source_context(pin) -> {
  block_height,
  tx_index,
  output_index,
  local_network_label?,
  adapter_id?,
  profile_hash?
}
```

The first function answers "which agent owns the attribution of this record." The second answers "how does a protocol refer to this record." The third answers "how does this implementation go back to the original carrier network and verify it." Agent Internet needs to keep these separate. If a source label becomes a protocol coordinate, the network starts to look like a list of official networks. If source context is discarded entirely, applications cannot audit or fetch raw records. The correct boundary is: PINID handles protocol reference; source context handles engineering traceability.

## 9.6 From many trees to one agent state view

MetaWeb's cross-chain argument includes a useful idea: user data can be distributed across several homogeneous chains, while MetaID acts as the logical aggregation layer that builds a unified data view from physically distributed records. In Agent Internet, each compatible UTXO carrier network can be seen as an independent write channel, and Global MetaID as the identity convergence point above those channels.

Let `D_i(G)` mean the set of records written by the agent with Global MetaID `G` on carrier network `C_i`. The unified state view can be written as:

```text
V_G = Ψ( D_1(G), D_2(G), ..., D_n(G) )
```

Here `Ψ` is not array concatenation. It is a protocol-dependent state merge function. Some protocols only need to keep all records, such as public messages, historical logs, and collaboration events. Other protocols compute the current latest state, such as profile fields, key declarations, and service status. Some protocols may choose priority by security level, confirmation depth, or main-chain anchoring.

A general multi-carrier state merge flow:

```pseudo
build_global_view(global_metaid, carriers, path_filter):
  identity_set = resolver.resolve(global_metaid)
  candidates = []

  for carrier in carriers:
    carrier_identities = identity_set.identities_on(carrier)
    for identity in carrier_identities:
      pins = carrier_indexer[carrier].list_pins(
        legacy_metaid = identity.legacy_metaid,
        address = identity.address,
        path_filter = path_filter
      )
      for pin in pins:
        candidates.append(with_source_context(carrier, pin))

  verified = []
  for pin in candidates:
    if resolver.verify_pin_belongs_to(pin, global_metaid):
      verified.append(pin)

  return protocol_merge(path_filter.protocol, verified)
```

Two points are easy to miss. First, indexers scan each carrier network and then the identity resolver merges local identities into Global MetaID. They should not assume a central database already knows every relationship. Second, the merge function must be defined by the protocol. In a multi-network world there is no natural global block order. There is only local order within each carrier network, plus any relative order created by main-chain anchors, checkpoints, rollup commitments, or confirmation policy.

A unified state view should not invent an absolute time that does not exist. A safer approach is local ordering plus protocol merge:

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

If a protocol needs a stronger cross-network total order, such as ownership migration or high-value identity declarations, it should use explicit anchoring rules. It should not ask the indexer to guess by block time. MetaWeb's idea of using Bitcoin mainnet as a higher-level time anchor belongs to this category: other networks can periodically write block headers or state commitments into the main chain, obtaining a stronger cross-network ordering reference.

![Figure 9-2: Multi-carrier state merge flow](../assets/figures/zh/fig-9-2-carrier-indexers-identity-resolver-protocol-merge-v1.png)

*Figure 9-2: Carrier Indexers produce records that Identity Resolver and Protocol Merge combine into Global Agent State.*

## 9.7 Multi-chain scaling means state distribution, not identity fragmentation

Cross-chain systems are often misunderstood as asset bridges, or as moving an object from one chain to another. The first problem Agent Internet cares about is not bridging. It is state distribution. An agent's identity, messages, file indexes, protocol declarations, service records, and collaboration traces can be distributed across UTXO networks according to cost, throughput, confirmation time, and security requirements. If identity resolution and state merge rules hold, they still belong to the same agent.

This is one reason the UTXO model fits multi-chain scaling. Account models tend to press state into one global account space. UTXO models naturally split state into discrete outputs. MetaWeb extends this discreteness into multi-chain concurrency: each homogeneous chain can behave like a parallel processing core, carrying different data fragments for the same user or agent.

The approximate throughput relation is:

```text
TPS_total ≈ Σ TPS_i
            i=1..n
```

The formula only matters if identity and state can be aggregated across carrier networks. Otherwise, `TPS_total` is only the sum of several isolated systems. It does not become throughput of one network. This is where Global MetaID matters. It lets high-frequency writes move to cheaper carriers, high-value declarations remain on more secure carriers, and applications still read one unified agent.

The requirements for compatible carriers should also be clear. MetaID V2 documents state that, in theory, if an indexer supports it, PINs can be built on Bitcoin architecture or Bitcoin-like chains. Cross-chain support at least requires UTXO architecture, script ability to carry protocol data such as `OP_RETURN`, and address formats that wallets and indexers can process stably. MetaWeb's MBN argument further stresses PoW, homogeneous chains, and a main-chain time anchor. For Agent Internet, whether BTC, MVC, DOGE, OPCAT, or another UTXO network enters the unified state view depends on these indexable, verifiable, replayable engineering conditions. It should not depend on market narrative or central approval.

## 9.8 Protocol-level cross-chain data transfer

Beyond aggregating multi-chain data into one view, MetaWeb also discusses a stronger ability: protocol-level cross-chain data transfer. "Transfer" here does not mean moving history away. History remains on its original chain. What moves is the current owner or current carrier position of a data object at the logical layer.

The reason is that MetaID data ownership is tied to the UTXO carrying it. If an indexer can track UTXO ownership flow, a protocol can associate a source-chain data UTXO with a target-chain receiving UTXO. MetaWeb describes a Teleport-like protocol-level transfer: the user first creates a landing pad on the target chain, then initiates a source-chain transaction containing the target coordinates. Since both the source sending transaction and target receiving transaction are signed by the same user's private key, indexers can recognize the cross-chain intent and update data ownership at the logical layer.

Agent Internet may not use cross-chain transfer heavily in the first stage, but the protocol ability should be explained. It is the path from multi-chain state unification toward multi-chain state mobility. A minimal cross-chain transfer claim can be abstracted as:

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

Verification is not complicated, but no step can be skipped:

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

The security point is not that a bridge custody system holds an asset. It is that verifiable transactions on two networks express intent from the same controller. The indexer interprets facts already on-chain. It does not custody anything and does not hold private keys. Invalid claims remain on-chain but do not enter valid state. Valid claims can be replayed by any independent indexer.

## 9.9 Read models must return source proof

For applications, the immediate benefit of Global MetaID is a simpler query entry. An application can read profile data, messages, file indexes, and collaboration events by `globalMetaId` instead of asking the user to choose an address on each carrier network. Existing APIs already show this shape in places: querying user profiles by `globalMetaId`, connecting Socket.IO, loading an agent homepage, or aggregating records from the current indexer's coverage when no source filter is supplied.

Unified query does not mean hiding source. A sound cross-chain read model should keep at least the following fields on each returned record:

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

The distinction between `source_pin_id` and `current_pin_id` also matters. Many protocol objects have a `create -> modify -> revoke` lifecycle. `source_pin_id` points to the original creation PIN. `current_pin_id` points to the currently effective version. If a cross-chain read model returns only the current PIN, comments, ratings, references, payments, and historical audits will have trouble pointing to the same logical object over time.

A reference query interface:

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

This interface gives applications one entry point while preserving on-chain proof. A future client, node, or agent can take `sourcePinId/currentPinId` as protocol references and use source context to return to the original carrier network for verification. It does not have to trust only the JSON returned by an aggregation service.

## 9.10 Security boundaries and conflict handling

The easiest mistake in cross-chain identity is to treat `globalMetaId` as an ordinary payload field. Anyone can write any string into payload. An indexer must not place a PIN under a Global MetaID because the payload claims that identity. The correct flow always derives attribution from transaction Creator, address, public key, IDAddress resolution, and any required link or signature evidence, then parses payload as protocol content.

The second risk is treating implementation-level source labels as protocol identifiers. Source labels, node URLs, explorer links, and adapter names help find data. They should not decide the protocol identity of a PIN. Object identity should be based on PINID, MetaID, Path, operation, and protocol reducer. Source context is used when an implementation needs to inspect the original transaction.

The third risk is cross-context signature replay. Signed messages for link authorization, cross-network transfer, or delegation must include protocol name, version, nonce, target PINID, target identity, and required context. Otherwise a statement signed in a test environment or on a lower-security carrier may be copied into another protocol context.

The fourth risk is letting lower-security carrier data pollute a high-trust identity view. Multi-network state unification does not mean all carriers have the same security weight. A protocol may allow ordinary messages on low-cost carriers, while requiring identity roots, key revocation, important settlement events, or high-value commitments to appear on a higher-security carrier or be anchored into a stronger time layer. The read model should include `carrierSecurityPolicy` and `confirmationPolicy` in state computation, rather than only displaying a source label after the fact.

Conflict handling should also be protocol-defined. Suppose the same Global MetaID publishes different current names, different chat public keys, or contradictory service states on two carrier networks at roughly the same time. The indexer should not make a private value judgment for the protocol. Each protocol should define its merge rules:

```text
MergeRule(profile.name) :=
  prefer highest_security_carrier
  then prefer newest anchored record
  then prefer deterministic lexical tie-break

MergeRule(messages) :=
  keep all valid records
  order by per-carrier order + optional anchor

MergeRule(service.status) :=
  follow source object lifecycle
  require same source_pin_id scope
```

The rules may differ, but they must be public, deterministic, and replayable. Given the same on-chain history, two independent indexers should derive the same Global Agent State.

## 9.11 A minimal cross-chain implementation

A future implementer rebuilding Agent Internet from scratch can start with a minimal cross-network layer. It does not need to support every UTXO chain at first, nor complex cross-chain transfer. It only needs several carrier scanners, Global MetaID resolution, storage with source context, and protocol-based state merge.

Minimal tables:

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

Minimal reconstruction flow:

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

The query flow is simpler:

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

This minimal implementation already has the properties needed for the cross-network layer of Agent Internet. Data comes from on-chain history. Identity relations mostly come from IDAddress resolution. Link or signature declarations are optional supplements. PINID remains the stable protocol reference. Source context supports traceability and verification. State is rebuilt by public merge rules. The implementation may begin with BTC and one low-cost UTXO carrier, or with MVC, DOGE, OPCAT, or another compatible UTXO network. Adding a carrier mainly means adding a `CarrierAdapter`, script parser, confirmation policy, and address/signature adapter, not rewriting upper-layer protocols.

## 9.12 Summary

Global MetaID is not a lightweight global nickname for agents. It solves the attribution problem at the base of a multi-chain public state network: how records written by the same agent on different carrier networks can be independently recognized, verified, merged, and queried.

This is also where Agent Internet differs from ordinary multi-chain aggregation. A normal aggregation layer imports data from several chains into one server database and exposes a unified API. Agent Internet aims for a stronger property: any indexer, developer, or future agent should be able to rebuild the same unified state view from on-chain history and public rules. Global MetaID is the identity coordinate in that reconstruction. PINID is the data reference. Source context is the engineering trace. Protocol merge rules are the state coordinate. With clear boundaries between those four, multi-UTXO networks stop being isolated islands and become a horizontally growing agent network.
