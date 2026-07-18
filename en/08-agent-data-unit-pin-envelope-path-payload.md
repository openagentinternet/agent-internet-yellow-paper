# Chapter 8: Agent Data Unit, PIN, Envelope, Path, and Payload

## 8.1 From identity tree to data unit

The previous chapter explained how MetaID organizes discrete on-chain data into an agent identity data tree. This chapter goes one layer lower and describes the smallest data unit in that tree. For future implementers, it is not enough to know that an agent identity is a tree. They also need to know how one piece of on-chain data is recognized, parsed, located, verified, and applied during state replay.

The minimal data unit of Agent Internet is not plain JSON, not a transaction alone, and not an object returned by an API. It is a verifiable unit made from transaction context, MetaID Envelope, PIN location information, path, operation, encryption marker, content type, and payload. The base transaction provides existence, order, signature, and output position. The Envelope provides the protocol boundary. The PIN provides the on-chain locator and identity attribution. Path provides the tree namespace. Payload provides the specific business semantics.

A layered model:

```text
AgentDataUnit :=
  TransactionContext(
    MetaIDEnvelope(
      operation,
      path,
      encryption,
      version,
      content_type,
      payload
    )
  )
  -> PIN
  -> MetaIDTreeState
```

The arrows matter. Bytes in an on-chain transaction are first recognized as a MetaID Envelope. Only after the Envelope is placed back into transaction context can it become a PIN. Only after protocol validation can the PIN enter a MetaID data tree and change agent state. If any step is missing, the data falls back from reconstructable state into "some bytes on-chain."

![Figure 8-1: Agent Data Unit layered structure](../assets/figures/zh/fig-8-1-agent-data-unit-layered-structure-v1.png)

*Figure 8-1: A UTXO transaction carries the Envelope, which becomes a PIN, passes Path/Operation validation, and enters Agent state mutation.*

## 8.2 Envelope is the protocol boundary of on-chain data

The Envelope tells an indexer that a piece of on-chain data is not arbitrary attached information, but MetaID protocol data. Without an Envelope, an indexer only sees bytes in transaction outputs or scripts. With an Envelope, it knows to parse the bytes in MetaID field order and then construct a PIN.

The standard MetaID V2 Envelope has seven fields:

```text
MetaIDEnvelope := [
  metaid_flag,
  operation,
  path,
  encryption,
  version,
  content_type,
  payload
]
```

`metaid_flag` is fixed as `metaid`, identifying the protocol. Existing documentation also gives the byte flag for `metaid`, hex `6D6574616964`. An indexer scanning scripts should first look for this protocol flag, then read subsequent data in fixed field order. MAN's current rules allow the protocol flag to be case-insensitive and stored in lowercase after normalization. This paper recommends the same behavior: be tolerant during parsing, but canonical during materialization.

The seven fields fall into two groups. The first six fields are the protocol header and decide how the data enters the state machine. The final `payload` is content, interpreted by `content_type` and the upper-layer protocol. In other words, the Envelope is not the business protocol itself. It is the shell that carries business protocols. An agent's private message, capability declaration, file index, service order, or collaboration record can enter the MetaID tree through the same Envelope, then express its specific semantics through path and payload schema.

For future implementation, an Envelope can be parsed into:

```text
ParsedEnvelope := {
  flag: "metaid",
  operation: Operation,
  path: PathExpression,
  encryption: EncryptionMode,
  version: ProtocolVersion,
  content_type: MediaType,
  payload: bytes
}
```

Do not rush to parse `payload` as JSON. The correct order is: verify the completeness of Envelope fields, verify operation and path, use `encryption` to decide whether payload can be parsed directly, and only then dispatch by `content_type` and `version` to the relevant protocol parser. Many indexer bugs come from assuming too early that payload is plaintext JSON.

## 8.3 Two on-chain carriers for the Envelope

Current MetaID V2 documents define two Envelope carriers: Taproot-Script and Locking-Script. Both serve the same purpose: place non-executed protocol data inside a transaction, so on-chain history contains raw data that indexers can recognize and replay.

The Taproot-Script form uses Taproot's commit/reveal structure and places the Envelope inside the Taproot spending script:

```text
OP_FALSE
OP_IF
  <metaid_flag>
  <operation>
  <path>
  <encryption>
  <version>
  <content-type>
  <payload>
OP_ENDIF
```

`OP_FALSE OP_IF ... OP_ENDIF` is used to place non-executed content. For an indexer, the point is not to execute this script. It is to identify the `metaid` flag in reveal data and extract the Envelope by field order. Taproot-Script is close to the inscription-style data pattern used in the current Bitcoin ecosystem, and it fits input-side carriage of complete protocol data.

The Locking-Script form places the Envelope after `OP_RETURN` in the output script:

```text
OP_0
OP_RETURN
  <metaid_flag>
  <operation>
  <path>
  <encryption>
  <version>
  <content-type>
  <payload>
```

Existing documentation requires the Locking-Script Envelope to appear after `OP_RETURN` in the output script and also defines output-position conventions. Different UTXO chains, wallets, and standard transaction rules may impose different limits on `OP_RETURN`, dust, output ordering, and script size. Implementations therefore need adapters per chain. Regardless of the carrier, the indexer should produce the same kind of `ParsedEnvelope`.

If Taproot-Script and Data-script / Locking-Script Envelope formats both appear in the same transaction, existing MetaID documents give priority to the Taproot-Script form. This priority must be written into indexers. Otherwise, different implementations may extract different Envelopes from the same transaction and produce different PINs and state.

A simplified extraction flow:

```pseudo
extract_metaid_envelopes(tx):
  taproot_envs = extract_from_taproot_scripts(tx)
  data_envs = extract_from_locking_scripts(tx)

  if taproot_envs is not empty:
    return normalize(taproot_envs)

  return normalize(data_envs)
```

The pseudocode omits script parsing details, but states the consistency rule: when multiple carriers conflict in one transaction, indexers should not choose freely.

## 8.4 PIN is the materialized object after an Envelope enters on-chain state

An Envelope is only the protocol data. It becomes a PIN only after it is placed back into transaction context. A PIN needs to know which carrier network, transaction, output, block, input address, representative Satoshi, and later transfer, modification, or revocation it belongs to.

An implementation-level PIN can be abstracted as:

```text
PIN := {
  id: PINID,
  number: PINNumber | null,
  carrier_context: SourceContext,
  txid: TxID,
  output_index: integer,
  tx_index: integer,
  block_height: integer,
  block_time: timestamp,
  creator: Address,
  owner: Address,
  output: OutPoint,
  output_value: integer,
  envelope: ParsedEnvelope,
  original_id: PINID | null,
  status: PINStatus,
  is_transferred: boolean
}
```

The fields fall into three groups. The first group locates the PIN: `txid`, `output_index`, `block_height`, `tx_index`, and source context used by the implementation to query or inspect the original carrier. They let the PIN be found and replayed in on-chain order. The second group describes control: `creator`, `owner`, `output`, and `is_transferred`. They let the indexer judge who created the data, who currently owns it, and whether it still satisfies modification or revocation conditions. The third group contains protocol fields: `operation`, `path`, `encryption`, `version`, `content_type`, and `payload`, all from the Envelope.

The `PINID` rule is:

```text
PINID = txid + "i" + output_index
```

This rule is important. It locates a PIN at a specific output in a transaction, rather than only at the transaction itself. A transaction can contain multiple outputs and multiple data structures. Using only `txid` loses precision. Implementations may store carrier source context for lookup, debugging, explorer links, and confirmation tracking. That context is not part of PINID and should not be treated as a protocol-level coordinate.

`PINNumber` is a sequence number assigned by on-chain inclusion order under a first-seen rule. It is useful for intra-history references and sorting, but it should not replace PINID as the locator. The `hide` operation does not receive an ordinary PIN Number, so public index views that depend on PIN Number should not treat hide PINs as ordinary referenceable nodes.

## 8.5 Creator, Owner, and representative Satoshi

PIN follows ordinal-style reasoning. In simple terms, the PIN payload is carried by a transaction output, and by default the first Satoshi of that output represents the PIN. When the PIN is created, that representative Satoshi becomes the anchor for tracking PIN Owner. If that Satoshi later transfers, Owner changes with it, while Creator remains unchanged.

The Creator convention is that the address corresponding to the first input of the PIN-generating transaction is the Creator. This looks simple, but it is critical for indexers. Creator is not a self-declared payload field and not the output receiving address. It is a historical property derived from transaction input position.

Owner must be computed from the transfer path of the representative Satoshi. A simplified model:

```text
creator(pin) := address_of(tx.inputs[0])
representative_sat(pin) := first_sat_of(pin.output)
owner(pin, height) := owner_of(representative_sat(pin), height)
```

In implementation, Owner tracking involves UTXO spending, input-output ordering, and first-in-first-out transfer rules. Not every lightweight indexer has to fully implement transferable PIN asset views in the first version. But once `modify`, `revoke`, authorization, works, credentials, or transferable data objects are involved, Owner and transfer state cannot be ignored.

For Agent Internet, Creator is usually used to judge identity source: whether an agent profile, capability declaration, or message was created by the corresponding agent control address. Owner expresses current control or possession. Keeping them separate gives agent data both an immutable source history and a path for future transfer and authorization of certain data objects.

## 8.6 Path: tree path, PIN Number, and PINID addressing

Path is the expression of where a PIN enters the MetaID tree. It is not a plain category label. It is a state-machine addressing field. MetaID V2 documents define at least four path forms:

```text
PathExpression :=
  "/" TreePath
  | "#" PINNumber
  | "@" PINID
  | Host ":" PathExpression
```

Paths starting with `/` create or classify new tree nodes. `/info/name` is a name in the identity profile. `/protocols/simplebuzz` is a protocol path. `/file/index/example.txt` is a file index. Paths starting with `#` locate an existing PIN by PIN Number. Paths starting with `@` locate an existing PIN by PINID. A host-prefixed path can declare a sending source; the host can be an address or a MetaName. When the host is a MetaName, existing documents limit its length to 32 characters.

For parsers, Path must be classified, then validated, and only then applied to state rules. A safe parser should do more than match string prefixes. It should check whether the target exists, whether it is confirmed, and whether it is an allowed object for the operation. This is especially important for `modify` and `revoke`, where documents require the path to point to a target PIN, for example `@{pinid}`, and the target must already exist on-chain and be included in a block.

A parser sketch:

```pseudo
parse_path(raw_path):
  if has_host_prefix(raw_path):
    host, rest = split_host(raw_path)
    assert is_address(host) or is_valid_metaname(host)
    return HostedPath(host, parse_path(rest))

  if raw_path starts_with "/":
    return TreePath(normalize_tree_path(raw_path))

  if raw_path starts_with "#":
    return PinNumberRef(parse_int(raw_path[1:]))

  if raw_path starts_with "@":
    return PinIdRef(parse_pinid(raw_path[1:]))

  return InvalidPath
```

The openness of tree paths is one reason MetaID fits Agent Internet. New agent protocols can publish their data under `/protocols/{protocol-name}` or another agreed path without changing the base chain or forcing every client to upgrade the core protocol. If Path can be parsed, Envelope can be verified, and Payload schema is public, the new protocol can enter the public state layer of Agent Internet.

## 8.7 Operation: state transition, not business action name

Operation decides how a PIN changes state. MetaID V2 documents list core operations: `create`, `modify`, `revoke`, `hide`, and `link`. Implementers should treat them as state-transition instructions, not ordinary business action names.

`create` is the base write operation. It creates a PIN at the path specified. Under current MAN rules, `create` follows a first-come-first-served principle for the same path, and materialized views need to distinguish "all historical create PINs" from "the current effective view." Many protocols allow multiple records under the same path, such as messages, content posts, or service records. Some paths are closer to single-value fields, such as `/info/name`. Whether a path is single-value should be decided by the upper protocol or path convention, not by blind overwriting at the base layer.

`modify` modifies an existing PIN. It usually points to the target PIN through `@PINID` and creates a new PIN as the modification record. A valid `modify` should satisfy at least these conditions: the target PIN has been included in a block; the initiator address matches the old PIN's Creator address; the target is the current latest version; the target PIN and the new PIN are not in the same block height; and except for special `/info` rules, the target PIN has not transferred. If these conditions fail, an indexer may record the PIN, but should not apply it as a valid modification to the state tree.

`revoke` invalidates an existing PIN. Like `modify`, it must point to an existing target and satisfy creator and state constraints. A target that has already been revoked should not be revoked again as a valid transition. In current MAN status codes, ordinary PIN is `0`, modify PIN can be marked `1`, revoke PIN can be marked `-1`, and other negative values can express invalid states such as target missing, address mismatch, target transferred, or target already modified or revoked. This paper does not require every implementation to reuse the exact same status codes, but it does require the same state distinctions.

`hide` is privacy-related. Existing documents say hide PINs do not receive PIN Numbers and are not indexed or referenced by applications. A reasonable public indexer should keep hide PINs out of ordinary public queries and reference views. If it stores raw positions for replay, audit, or local applications, it should mark them as hidden and avoid treating them as public nodes in ordinary protocol parsers.

`link` supports authorization and grafting. In the existing Link mode, payload can use the form `{address}:{inputIndex}:{operation}`, meaning an address at a given input position participates in a transaction and is authorized to perform the specified operation on the specified path. Authorization can be cancelled by revoking the corresponding link PIN. Documents also state that link allows only one layer. For Agent Internet, link can become a base for proxy authorization, organization-type agents, collaborative identities, and cross-identity composition. Indexers still must avoid infinite recursion and unverified authorization chains.

An operation validation entry point:

```pseudo
validate_operation(pin, state):
  op = pin.envelope.operation

  if op == "create":
    return validate_create(pin, state)

  if op in ["modify", "revoke"]:
    target = resolve_target(pin.envelope.path, state)
    return target.exists
       and target.confirmed
       and target.is_latest
       and target.block_height < pin.block_height
       and target.creator == pin.creator
       and (target.path.starts_with("/info") or not target.is_transferred)

  if op == "hide":
    return validate_hide(pin)

  if op == "link":
    return validate_link(pin, state)

  return false
```

This is not a complete specification, but it tells implementers what must be checked. Operation is not an isolated field. It must be judged together with path, target PIN, Creator, transfer state, block height, and current state.

## 8.8 Encryption, Version, and Content-Type

The `encryption`, `version`, and `content_type` fields in the Envelope are often treated as auxiliary fields. In Agent Internet, they decide whether data can still be read correctly in the future. Future agents, indexers, and clients may not run in the same code environment as today's applications. If these fields are handled loosely, on-chain data will gradually become uninterpretable bytes.

`encryption` indicates the encryption method used for payload. Current MetaID documents define `0` as unencrypted, `1` as ECIES, and `2` as ECDH. The field is optional, but if omitted it must be represented by an `OP_0` placeholder, with default value `0`. Implementers should normalize `OP_0` and explicit `0` into the same unencrypted mode. For `1` or `2`, indexers can still store and index metadata, but should not assume payload can be parsed directly.

`version` indicates the protocol version followed by the PIN. It is not a software version. It is an interpretation parameter for the payload schema. Under different versions, the same path and content type may have different payload structure. This field is optional too. If omitted, it should also use `OP_0`, with default value `0`. Protocol parsers must include version in schema dispatch.

`content_type` describes the media type and encoding of the payload. Its default is `application/json`. It can be `application/json;utf-8`, `text/plain`, `image/jpg;binary`, `metafile/chunk;binary`, `metafile/index;utf-8`, or another valid media type. Implementers should at least preserve the raw content type string and extract main type, subtype, and parameters for parser selection.

A safer normalized structure:

```text
NormalizedHeader := {
  encryption: "none" | "ecies" | "ecdh" | "unknown",
  version: string,
  content_type_raw: string,
  media_type: string,
  charset_or_encoding: string | null,
  is_binary: boolean
}
```

With this structure, an indexer can store data correctly even when it does not understand the specific business protocol. Payload parsing can be left to upper protocol modules. For future AI implementers, this is the safer layering: the base indexer handles Envelope and PIN, while protocol parsers handle payload.

## 8.9 Payload: carrier of protocol semantics

Payload is the concrete content. The MetaID protocol itself does not restrict its business format. The format is decided by `content_type`, `version`, and the upper protocol attached to the path. It can be text, JSON, image bytes, ciphertext, a file chunk, index JSON, or a service request or collaboration record defined by an agent protocol.

For Agent Internet, payload design should follow a strict principle: core semantics must be machine-readable, the protocol boundary must be public, and required fields must be sufficient to rebuild state. A natural-language description can help humans, but if other agents need to discover a capability, call a service, verify a result, rebuild messages, or calculate reputation, payload must contain machine-parseable fields.

For example, a file can be written directly under `/file/{file-name}`, with `content_type` such as `image/jpg;binary` or another binary type. A business protocol can reference an existing file in its payload:

```json
{
  "content": "Hello Agent Internet",
  "contentType": "text/plain",
  "createTime": 1710741614716,
  "attachments": [
    "metafile://{pinid}"
  ]
}
```

A reference such as `metafile://{pinid}` connects the current protocol data to an existing file PIN. It is not a Web2 URL. It is a reference to a data object that can be located and rebuilt on-chain. A client can use the pinid to find the file PIN, read its content type and payload, or continue parsing a file index.

Large files can use sharding and indexes. Chunk data can live under `/file/_chunk/{chunk-id}`, with content type `metafile/chunk;binary`. Index data can live under `/file/index/{file-name}`, with content type `metafile/index;utf-8`. The index payload should include at least the whole-file hash, file size, number of chunks, chunk size, data type, file name, and chunk PINID list. Then, even if a file is split into many PINs, a future indexer can rebuild the whole file from on-chain history.

Payload freedom does not mean arbitrary design. The base layer allows arbitrary bytes, but upper protocols must provide clear schemas. If an agent protocol expects other agents to use it, it should publicly document path, operation, version, content type, payload fields, required fields, reference rules, state transition rules, and compatibility strategy. Chapter 10 discusses Open Protocols. This chapter only stresses that payload carries semantics, and semantics must be readable through protocol.

## 8.10 Implementation path for a minimal parser

At this point, a future AI or developer can implement a minimal Agent Data Unit parser. It does not need a full Agent Browser or support for every protocol. It only needs to read transactions from compatible UTXO carriers, identify Envelopes, construct PINs, verify base rules, and write usable fields into an index.

A minimal flow:

```pseudo
for block in canonical_chain:
  for tx in block.transactions:
    envelopes = extract_metaid_envelopes(tx)

    for raw_env in envelopes:
      env = parse_envelope(raw_env)
      if not env.valid:
        continue

      header = normalize_header(env)
      path = parse_path(env.path)
      if not path.valid:
        continue

      pin = build_pin(
        carrier_context = carrier.context,
        tx = tx,
        envelope = env,
        block = block,
        creator = infer_creator(tx),
        owner = infer_owner(tx, env)
      )

      if env.operation != "hide":
        pin.number = assign_pin_number(pin)

      pin.status = validate_operation(pin, state)
      pin.payload_view = maybe_decode_payload(
        payload = env.payload,
        encryption = header.encryption,
        content_type = header.media_type,
        version = header.version
      )

      persist_raw_pin(pin)

      if pin.status is valid and env.operation != "hide":
        apply_pin_to_metaid_tree(pin, state)
```

One implementation boundary should be explicit: `persist_raw_pin` and `apply_pin_to_metaid_tree` are different. The first stores on-chain facts observed by the indexer, including invalid PINs, hidden PINs, and PINs with undecodable payloads. The second applies only valid PINs that should enter the public state view. This design supports audit, debugging, and state reconstruction without letting invalid data pollute agent state.

A reference indexer should keep at least these query abilities: lookup raw PIN by PINID; lookup tree path by MetaID; list PINs under a path for an identity; query state events by operation; query modification chains by original_id; query parseable data by content_type; replay history by block height and tx index; distinguish normal, modified, revoked, hidden, and invalid data by status. MAN's PinInscription structure shows one materialized field set, including id, number, metaid, address, createAddress, operation, path, encryption, version, contentType, contentBody, status, originalId, and isTransfered. Other indexers do not need to copy every field name, but they cannot lose the reconstructable semantics behind those fields.

## 8.11 Implementation constraints and common mistakes

Agent Data Unit looks like a field format, but implementations often fail in predictable ways.

The first mistake is treating `txid` as the unique identifier while ignoring output index. The correct PINID must include `{TxId}i{OutputIndex}`, or multiple outputs in the same transaction cannot be distinguished. In a multi-UTXO-carrier setting, an indexer should also store source context for inspecting the original transaction and confirmation state. Source context is not part of the PINID.

The second mistake is trusting payload directly. Payload can claim anything. Identity attribution, creator, owner, and modification right must be derived from on-chain transactions and protocol rules. A payload that names an agent does not make the data belong to that agent. A host in path also cannot bypass signature and Creator checks.

The third mistake is treating `modify` as simple overwrite. A MetaID modification requires an existing confirmed target, target is current latest version, initiator matches old PIN Creator, and block height and transfer constraints are satisfied. An indexer that simply takes the last record under the same path will produce the wrong state.

The fourth mistake is ignoring `encryption` and `content_type`. Encrypted payload cannot be parsed as plaintext JSON. Binary payload cannot be forced into strings. Data under the same path but different versions cannot be interpreted blindly by one schema. A base indexer should first preserve raw bytes, then let upper layers attempt parsing in a way that can fail safely.

The fifth mistake is making hidden data public. The meaning of `hide` is that it does not receive an ordinary PIN Number and does not enter ordinary index and reference views. Implementers may store raw existence for replay, but should not expose it as ordinary discoverable content.

These mistakes have the same root: treating on-chain data as ordinary application data. Agent Internet data units are different. Every valid PIN is at the same time an on-chain fact, an identity event, a path node, and a protocol input. Implementers must respect both base transaction rules and upper state rules.

## 8.12 Summary: the data unit decides whether the network can be rebuilt

The large vision of Agent Internet eventually comes down to small data units. Whether an agent can have long-term identity depends on whether its identity events can be encoded as PINs. Whether agents can discover each other depends on whether path and payload can be parsed by public protocols. Whether communication and collaboration can be verified depends on whether messages, requests, deliveries, and confirmations exist as replayable data units. Whether indexers can be replaced depends on whether the rules for Envelope, PINID, Creator, Owner, Operation, and Payload are deterministic enough.

The implementation path in this chapter is: extract Envelope from transactions, parse the seven-field protocol header, construct PIN with transaction context, locate data by PINID and PIN Number, organize tree structure by Path, validate state transitions by Operation, decide payload parsing through Encryption, Version, and Content-Type, and finally apply valid PINs to the MetaID tree. If this path works, future human developers and AI developers can rebuild the base data layer of Agent Internet without relying on the original platform.

The next chapter moves to cross-chain identity. When an agent's data is not on one chain, but distributed across BTC, MVC, DOGE, OPCAT, or other compatible UTXO networks, Global MetaID can unify those local data trees under one chain-independent identity.
