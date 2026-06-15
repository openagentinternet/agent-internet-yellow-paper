# Appendix A: MetaID field specification

## A.1 Scope of this appendix

This appendix collects the MetaID fields that an Agent Internet implementation needs to depend on directly. It does not redefine the MetaID protocol. Its purpose is narrower: to put the MetaID V2 documents, MAN indexer fields, and the implementation objects used in this yellow paper into one specification view.

When MetaID data moves from raw on-chain transactions into Agent Internet state, it passes through at least three layers of objects:

```text
RawTransaction
  -> MetaIDEnvelope
  -> PIN / CanonicalPIN
  -> ProtocolEvent / AgentState
```

`MetaIDEnvelope` is the on-chain protocol header. `PIN` is the materialized object produced after the Envelope is placed back into transaction context. `CanonicalPIN` is the normalized read model recommended by Agent Internet. `ProtocolEvent` is produced by the parser under a concrete path. This appendix covers the first three layers.

## A.2 The seven fields of a MetaID Envelope

The standard MetaID V2 protocol format has seven fields in a fixed order:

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

Implementations must parse these fields by position, not by JSON keys or custom separators. The Envelope only says that a piece of on-chain data belongs to MetaID and supplies the minimal header needed by the state machine. It does not try to interpret every business meaning of the payload.

| Field | Required | Default / placeholder | Type | Meaning |
| --- | --- | --- | --- | --- |
| `metaid_flag` | yes | none | bytes / string | Protocol marker. The fixed value is `metaid`, whose hex form is `6D6574616964`. Parsers may accept different letter cases, but materialized objects should normalize it to lowercase. |
| `operation` | yes | none | string | State operation. Current values include `create`, `modify`, `revoke`, `hide`, and `link`. |
| `path` | yes | none | string | The position of the PIN in the MetaID tree or reference space. It supports the base forms `/`, `#`, and `@`, and may also carry a host prefix. |
| `encryption` | no | `OP_0` / `"0"` | string | Payload encryption marker. `0` means no Envelope-level encryption, `1` means ECIES, and `2` means ECDH. |
| `version` | no | `OP_0` / `"0"` | string | Payload schema version. This is an Envelope-level field. It should not be repeated inside a JSON payload unless the upper protocol gives that field its own business meaning. |
| `content_type` | no | `OP_0` / `application/json` | string | Media type and encoding of the payload. IANA media types such as `application/json`, `text/plain`, and `image/png` are recommended. |
| `payload` | no | `OP_0` / empty bytes | bytes | Arbitrary content. MetaID itself does not set a length limit. The practical limit comes from the carrier network's transaction size, script rules, and fee market. |

Some early MetaID documents describe the operation set with slightly inconsistent wording. The field list and later rules already include `link`. Implementations should follow field values and protocol rules rather than hard-coding an older phrase such as "four operations."

## A.3 Envelope carriers

A MetaID Envelope can be carried by different script forms on different UTXO networks. Implementations should keep carrier-script parsing separate from MetaID field parsing.

Taproot-Script carrier:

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

Locking-Script / OP_RETURN carrier:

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

Current documents use a fixed priority rule: if one transaction contains both a Taproot-Script Envelope and a Data-script or Locking-Script Envelope, the Taproot-Script Envelope is preferred. An indexer must make this priority deterministic. Otherwise two implementations may extract different Envelopes from the same transaction.

```text
extract_envelope(tx):
  taproot = extract_taproot_envelopes(tx)
  if taproot not empty:
    return normalize(taproot)

  return normalize(extract_locking_script_envelopes(tx))
```

## A.4 The `operation` field

`operation` is a base state-machine instruction. It is not the name of an upper-layer business action.

| Value | Meaning | Common path form | State effect |
| --- | --- | --- | --- |
| `create` | Create content | usually `/...` | Creates a new PIN under the given path. Whether that path is single-value is decided by the upper protocol. |
| `modify` | Modify content | usually `@<pinId>` | Creates a modification event that targets an existing PIN. The target must already be confirmed and must satisfy creator, status, and transfer constraints. |
| `revoke` | Invalidate content | usually `@<pinId>` | Creates a revocation event and marks the target PIN as revoked. The target must exist and must not already be revoked. |
| `hide` | Create a hidden PIN | usually `/...` | Creates a PIN without assigning a normal PINNumber. By default it does not enter the public reference view. |
| `link` | Authorize or graft | usually an authorizable path | Authorizes another address or identity to operate under a path. Existing documents restrict `link` to one layer. |

The minimum validation rule for `modify` and `revoke` is:

```text
valid_modify_or_revoke(pin, target):
  target.exists == true
  && target.confirmed == true
  && target.block_height < pin.block_height
  && target.creator_address == pin.creator_address
  && target.is_latest == true
  && (target.path starts_with "/info" || target.is_transferred == false)
```

This rule describes the implementation boundary, not the full business logic of every protocol. A protocol may add constraints, but it should not relax the base ownership and historical-order constraints.

## A.5 The `path` field

`path` is the addressing field for the MetaID tree and reference space. It supports at least three base forms:

```text
PathExpression :=
  "/" TreePath
  | "#" PINNumber
  | "@" PINID
  | Host ":" PathExpression
```

| Form | Example | Use |
| --- | --- | --- |
| `/` tree path | `/info/name`, `/protocols/simplemsg` | Creates or classifies data in a user's data tree. |
| `#` PINNumber reference | `#12345` | References an existing PIN by in-network PINNumber. |
| `@` PINID reference | `@<txid>i0` | References an existing PIN by PINID, commonly used by `modify` and `revoke`. |
| host prefix | `1PK...:/protocols/simplebuzz` | Declares a data source or host header. The host may be an address or MetaName. A MetaName should not exceed 32 characters. |

MetaID has several default top-level paths. Early MAN documents list:

```text
/info
/protocols
/file
/ft
/nft
/follow
```

Agent Internet implementations should not treat these paths as a closed set. They are default top-level namespaces. New Agent protocols can extend under `/protocols/{protocol-name}` or other agreed paths. A parser should still preserve the raw path, normalized form, parent path, and path hash, then check protocol-specific path rules during state reduction.

Recommended path parsing object:

```text
ParsedPath := {
  raw: string,
  kind: "tree" | "pin_number_ref" | "pin_id_ref" | "hosted" | "invalid",
  host: string | null,
  tree_path: string | null,
  parent_path: string | null,
  pin_number: integer | null,
  pin_id: string | null,
  path_hash: string
}
```

## A.6 The `encryption` field

`encryption` describes the encryption mode of the Envelope payload:

| Value | Name | Meaning | Implementation note |
| --- | --- | --- | --- |
| `0` | plaintext / protocol-defined | The Envelope does not declare encryption. The payload may be plaintext, or the upper protocol may define its own internal encryption. |
| `1` | ECIES | Encrypts with the recipient or owner public key, so only the matching private key can decrypt it. Suitable for private personal data. |
| `2` | ECDH | Derives a shared key through both parties' keys, then encrypts the payload. Suitable for peer-to-peer or authorized shared data. |

Envelope encryption and payload-internal encryption are different layers. In existing simplemsg practice, the Envelope `encryption` field may be `"0"`, while the JSON payload's `content` field is encrypted through ECDH and marked with `encrypt: "ecdh"`. An indexer should not conclude that content is plaintext just because the Envelope says `encryption=0`.

Recommended parsing order:

```text
parse_payload(pin):
  if pin.encryption == "1":
    return EncryptedPayload(mode = "ecies", bytes = pin.payload_bytes)

  if pin.encryption == "2":
    return EncryptedPayload(mode = "ecdh", bytes = pin.payload_bytes)

  return protocol_parser(pin.path).parse(pin.payload_bytes, pin.content_type)
```

If the upper protocol encrypts inside the payload, its own parser performs that second layer of processing.

## A.7 `version` and `content_type`

`version` is the payload schema version. It is not the base MetaID protocol version, the application version, the node version, or the UI version. A reducer under one path should use `version` to choose the matching schema and compatibility mode.

```text
ProtocolParserKey := {
  path,
  content_type,
  version
}
```

`content_type` decides how the payload is first decoded. Common values include:

| content_type | Payload decoding |
| --- | --- |
| `application/json` | UTF-8 JSON, followed by schema validation. |
| `text/plain` | UTF-8 text. |
| `application/octet-stream` | Raw bytes. |
| `image/png`, `image/jpeg` | Binary media. |

If `content_type` is missing, the implementation should treat it as `application/json`, while preserving the original field value for historical compatibility and debugging.

## A.8 The `payload` field

`payload` is the content field of the Envelope. MetaID does not require the payload to be JSON and does not set a protocol-level length limit. Practical limits come from transaction size, script rules, node policy, fee conditions, and indexer policy on the carrier network.

Implementation requirements:

```text
payload_bytes := raw bytes exactly extracted from envelope
payload_hash  := sha256(payload_bytes)
content_length := length(payload_bytes)
```

Every indexer should store the raw bytes, or an equivalent representation that can reconstruct the exact raw bytes. Parsing the payload into an object and discarding the original bytes breaks later hash checks, cross-implementation comparisons, and historical replay.

For JSON payloads, a parser should accept broad input but emit strict state:

```text
parse_json_payload(bytes):
  text = decode_utf8(bytes)
  object = json_parse(text)
  schema_validate(object)
  return object
```

If JSON parsing fails, the PIN still exists as on-chain MetaID data. It should not enter the valid state of the corresponding protocol.

## A.9 Materialized PIN fields

A PIN is the materialized indexer object for an on-chain transaction that carries MetaID protocol data. The `PinInscription` fields in MetaID documents can be grouped by purpose.

### A.9.1 Coordinate fields

| Field | Type | Meaning |
| --- | --- | --- |
| `Id` / `id` | string | PINID. The recommended rule is `txid + "i" + output_index`. |
| `Number` / `number` | int64 | PINNumber within the indexed network, allocated by index order. A `hide` PIN does not receive a normal PINNumber. |
| `GenesisTransaction` | string | Transaction ID that created the PIN. |
| `GenesisHeight` | int64 | Block height of the creation transaction. |
| `TxIndex` | int | Position of the transaction inside the block. |
| `Output` | string | Outpoint that carries the PIN. |
| `OutputValue` | int64 | Amount held by the carrier output. |
| `Timestamp` | int64 | Block time or indexer-recorded time. It cannot replace confirmed order inside the carrier network. |

From the protocol view of Agent Internet, the PINID itself is the reference identifier for a PIN. It does not need another protocol-level source coordinate appended to it. Current MAN, wallet, or frontend implementations may attach source context in their read models so that a transaction can be looked up again, such as an adapter label, node source, block height, transaction index, or explorer URL. These fields help an implementation find the PIN. They do not define what the PIN is.

```text
SourceContext := {
  local_network_label?: string,
  adapter_id?: string,
  block_height?: integer,
  tx_index?: integer,
  node_endpoint?: string,
  explorer_url?: string
}
```

For that reason, protocol-level object references should store `pin_id` first. Source context should remain a read-model field for verification, debugging, and routing. It should not enter the PINID construction rule.

### A.9.2 Identity fields

| Field | Type | Meaning |
| --- | --- | --- |
| `MetaId` / `metaid` | string | MetaID value. If it has a hexadecimal hash form, it is usually a Legacy MetaID derived from an address by the traditional rule `SHA256(Address)`. If it has the `id...` form, it should be parsed by the Global MetaID / IDAddress rules. |
| `Address` / `address` | string | Current owner address or address field in the indexer's context. Implementations should state the exact meaning they use. |
| `CreateAddress` / `createAddress` | string | Address that created the PIN, usually derived from the first transaction input. |
| `RootTxId` | string | Root transaction ID, used to associate MetaID root state. |

Agent Internet implementations should derive a clearer internal view:

```text
creator_address := CreateAddress
owner_address   := Address
legacy_metaid   := MetaId
carrier_profile := infer_address_profile(source_context, creator_address)
global_metaid   := resolve_global_metaid(carrier_profile, creator_address)
```

In the Agent Internet context, `global_metaid` should be obtained through the IDAddress / Global MetaID parsing rules, not through a self-claim inside the payload. `legacy_metaid`, or a hex-form `MetaId`, can be kept as a Legacy MetaID compatibility index. A sender or identity field declared inside payload cannot replace `creator_address`, public-key derivation, or the signature source on-chain.

### A.9.3 Envelope fields

| Field | Type | Meaning |
| --- | --- | --- |
| `Operation` | string | The Envelope `operation`. |
| `Path` | string | The Envelope `path`. |
| `ParentPath` | string | Parent path derived by the indexer. |
| `OriginalPath` | string | Raw or unnormalized path. |
| `Encryption` | string | The Envelope `encryption`. |
| `Version` | string | The Envelope `version`. |
| `ContentType` | string | The Envelope `content_type`. |
| `ContentBody` | bytes | Raw payload content or payload bytes stored by the indexer. |
| `ContentLength` | uint64 | Payload length. |
| `ContentSummary` | string | Summary generated by the indexer. It is not a protocol fact. |

### A.9.4 Status fields

| Field | Type | Meaning |
| --- | --- | --- |
| `Status` | int | Base operation status or error status. |
| `OriginalId` | string | Target PINID of `modify` or `revoke`. |
| `IsTransfered` | bool | Whether the target PIN has been transferred. The spelling is preserved from existing implementations for compatibility. |

Status fields are reducer output, not raw on-chain fields. Different indexers may use different internal status codes, but externally they should be able to express the same semantics: normal, modified, revoked, hidden, invalid, mempool, and transferred.

### A.9.5 Content helper fields

| Field | Type | Meaning |
| --- | --- | --- |
| `ContentTypeDetect` | string | Content type detected by the indexer. It is only helper information. |
| `Preview` | string | Preview content. It must not be used for state verification. |
| `Content` | string | API convenience field. It must be traceable back to `ContentBody`. |
| `Pop` | string | Proof-of-PIN related field, used for PoP calculation or display. |

These helper fields should not enter protocol consensus. They can improve query ergonomics, but they cannot replace the Envelope or the raw payload bytes.

## A.10 PIN status-code reference

The status codes listed in MAN documents can be used as a reference implementation:

| Status code | Meaning |
| --- | --- |
| `0` | Normal PIN. |
| `1` | Modify PIN. |
| `-1` | Revoke PIN. |
| `-101` | The target PIN's block height is less than or equal to the current PIN's block height. |
| `-102` | The target PIN has already been transferred. |
| `-201` | The modify PIN has the correct format, but the target referenced by `@PINID` does not exist. |
| `-202` | The modify initiator address does not exist. |
| `-203` | The modify initiator address exists, but the target PIN address differs from the current PIN address. |
| `-204` | The target PIN already has a modify event. |
| `-301` | The revoke PIN has the correct format, but the target referenced by `@PINID` does not exist. |
| `-302` | The revoke initiator address does not exist. |
| `-303` | The revoke initiator address exists, but the target PIN address differs from the current PIN address. |
| `-304` | The target PIN has already been revoked. |
| `-305` | The revoke target is `init` or a non-revocable object such as `/info/**`. |

Agent Internet recommends exposing semantic status while preserving the raw code:

```text
PINStatus := {
  code: integer,
  semantic:
    "normal"
    | "modify_event"
    | "revoke_event"
    | "invalid_target_missing"
    | "invalid_address_mismatch"
    | "invalid_target_transferred"
    | "invalid_duplicate"
    | "invalid_order"
    | "hidden"
    | "unknown",
  reason: string
}
```

This keeps compatibility with MAN while allowing non-MAN implementations to express the same semantics.

## A.11 Recommended CanonicalPIN structure

To let different implementations reconstruct equivalent state, Agent Internet recommends `CanonicalPIN` as the normalized read-model object:

```text
CanonicalPIN := {
  source_context: SourceContext | null,
  pin_id: string,
  pin_number: integer | null,
  txid: string,
  output_index: integer | null,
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
  parent_path: string | null,
  original_path: string | null,
  target_pin_id: string | null,
  encryption: string,
  version: string,
  content_type: string,
  payload_bytes: bytes,
  payload_hash: string,
  content_length: integer,

  status: PINStatus,
  confirmation_state: "mempool" | "confirmed" | "finalized_by_policy",
  source: "local_scan" | "indexer" | "peer",
  source_indexer: string | null
}
```

`CanonicalPIN` does not require every field to come directly from raw on-chain data. It combines on-chain facts, indexer-derived fields, and Agent Internet cross-network fields. Implementations should mark which fields are raw and which fields are derived.

## A.12 Minimal validation flow

Before an indexer or node accepts a PIN, it should at least perform the following checks:

```text
function validate_metaid_pin(raw_tx, carrier_profile):
  envelopes = extract_envelope(raw_tx)

  for env in envelopes:
    assert env.metaid_flag lower == "metaid"
    assert env.operation in ["create", "modify", "revoke", "hide", "link"]
    assert valid_path(env.path)
    assert env.encryption in ["0", "1", "2", "", OP_0]
    assert valid_media_type_or_default(env.content_type)

    source_context = build_source_context(carrier_profile, raw_tx)
    pin = materialize_pin(raw_tx, source_context, env)
    pin.payload_hash = sha256(pin.payload_bytes)
    pin.legacy_metaid = sha256(pin.creator_address)

    if env.operation in ["modify", "revoke"]:
      target = resolve_target(env.path)
      pin.status = validate_target_transition(pin, target)
    else:
      pin.status = validate_create_like_operation(pin)

    emit CanonicalPIN(pin)
```

Upper-protocol validation should run after `CanonicalPIN` exists:

```text
function validate_protocol_event(pin, protocol_spec):
  assert pin.path in protocol_spec.paths
  assert pin.content_type in protocol_spec.content_types
  assert pin.version in protocol_spec.supported_versions

  payload = protocol_spec.parse(pin.payload_bytes)
  assert protocol_spec.schema_validate(payload)
  assert protocol_spec.semantic_validate(payload, pin)

  return ProtocolEvent(pin.ref, payload)
```

The order matters. Validate the MetaID Envelope and PIN first, then validate the concrete protocol payload. Otherwise, a parser bug in one application protocol can pollute the base indexing layer.

## A.13 Implementation compatibility requirements

For Agent Internet nodes and indexers to verify one another, this appendix recommends the following compatibility requirements:

1. Preserve the original values of the seven Envelope fields, or an equivalent representation that can reconstruct them.
2. Preserve `payload_bytes` and `payload_hash`.
3. Use `pin_id` as the protocol object reference. Source context is only a clue for lookup and verification.
4. Distinguish `creator_address`, `owner_address`, the Legacy MetaID compatibility field, and `global_metaid`.
5. Distinguish on-chain existence from protocol validity.
6. Distinguish mempool, confirmed, and finalized-by-policy states.
7. Publish indexer coverage. A partial index must not be presented as complete state.
8. Be compatible with common MAN status semantics, without needing to copy MAN's internal database structure.
9. Treat `version` as the payload schema version, not the node version.
10. Treat `content_type` as the selector for the payload parser, not as a display field.

The core point of Appendix A is simple: MetaID has a small field set, but each field has to stay in the right layer. The Envelope defines the protocol boundary. PINID identifies the object. Source context supports engineering lookup. CanonicalPIN gives implementations a normalized read model. ProtocolEvent carries business semantics. If these layers are kept separate, future agents and human developers can reconstruct the same Agent Internet state from the same on-chain data.
