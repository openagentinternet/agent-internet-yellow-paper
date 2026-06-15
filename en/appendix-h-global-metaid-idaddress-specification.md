# Appendix H: Global MetaID / IDAddress generation and parsing specification

## H.1 Scope of this appendix

This appendix describes the generation, parsing, and validation rules for Global MetaID in Agent Internet. It does not redefine the MetaID Envelope, PIN, Path, or MAN query model. Those are covered by Chapter 8, Appendix A, and Appendix D. This appendix handles one question only: when the same agent writes data on multiple UTXO public chains, how can indexers and clients derive the same chain-independent identity from on-chain addresses or public-key material?

Global MetaID currently uses IDAddress. IDAddress is a custom address encoding scheme inspired by Bech32 ideas. It uses `id` as the HRP and supports address types such as P2PKH, P2SH, P2WPKH, P2WSH, P2MS, and P2TR. For Agent Internet, the most important case is P2PKH. The same private key derives the same public key, and the public key produces the same 20-byte pubkey hash through `HASH160`. Different UTXO chains may add different local network prefixes to that payload and display it as BTC, MVC, DOGE, or another local address. IDAddress encodes that same payload into the same Global MetaID.

For that reason, Global MetaID is not an alias of one chain address and not a wrapper above MVC, BTC, or DOGE. Its identity source is private-key control. A chain address is only the local representation of that control relationship on one chain.

## H.2 Relationship with Legacy MetaID

In earlier MetaID implementations, a common identity-index rule was:

```text
Legacy MetaID = SHA256(Address)
```

This rule works for single-chain systems or systems with the same address format. The problem is that different UTXO chains may display different address strings for the same private key, because their address prefixes and encoding rules differ. If `SHA256(Address)` is used as the cross-chain identity, the same agent will get different Legacy MetaIDs on BTC, MVC, DOGE, and other chains, and its multi-chain data will be split.

The terminology boundary matters. MetaID is the broad term. Legacy MetaID and Global MetaID are both MetaID. Their relationship is similar to Legacy Address and SegWit Address in the Bitcoin address system: the generation method, encoding format, and applicable setting differ, but both can be called Address. Likewise, Legacy MetaID and Global MetaID can both act as unique index values. The difference is that Legacy MetaID is a hexadecimal value obtained by hashing an address string, while Global MetaID is an `id...` value encoded by IDAddress rules.

Therefore, indexers and clients should not decide the MetaID type by asking whether a field came from an old or new indexer. They should inspect the value format. If a MetaID value starts with `id` and passes IDAddress checksum, version, and payload-length validation, it is a Global MetaID. If it matches the hexadecimal hash form of Legacy MetaID, treat it as Legacy MetaID. Future systems should prefer Global MetaID for cross-chain identity unification, agent routing, and multi-chain state merging, but that does not change MetaID as the broad term.

```text
classify_metaid(value):
  if value starts with "id" and DecodeIDAddress(value).valid:
    return "Global MetaID"

  if value matches hex_sha256_format:
    return "Legacy MetaID"

  return "Unknown or unsupported MetaID format"
```

Global MetaID solves the identity-fragmentation problem across chains. It moves the identity input from "address string on a specific chain" to "public-key payload corresponding to a private key." That way, when the same private key appears as different local addresses on different chains, the same public-key payload can still converge to one `id...` MetaID.

```text
private_key
  -> public_key
  -> address_payload
  -> IDAddress
  -> Global MetaID

chain_address
  -> address_payload
  -> IDAddress
  -> Global MetaID
```

The second path is common in implementation. If the system already has a P2PKH address from one chain, it can decode the payload from that address and encode it as IDAddress. This does not mean Global MetaID depends on that chain. It only reuses the chain-independent payload already contained in the address.

## H.3 IDAddress format

The canonical IDAddress form is:

```text
IDAddress := "id" + version_char + "1" + data_part + checksum
```

Current implementations and test vectors use forms such as `idq1...`, `idp1...`, and `idz1...`. Parsers should follow this shape: the first two characters are fixed to `id`, the third character is the version character, the fourth is the fixed separator `1`, and the rest is the data part plus a 6-character checksum.

Version-character mapping:

| Version value | Version character | Address type | Payload length |
| --- | --- | --- | --- |
| `0` | `q` | P2PKH | 20 bytes |
| `1` | `p` | P2SH | 20 bytes |
| `2` | `z` | P2WPKH | 20 bytes |
| `3` | `r` | P2WSH | 32 bytes |
| `4` | `y` | P2MS | variable length |
| `5` | `t` | P2TR | 32 bytes |

The character set is the Bech32 character set:

```text
qpzry9x8gf2tvdw0s3jn54khce6mua7l
```

IDAddress has fixed HRP `id`, but it is not a BIP173 address. It borrows the Bech32 character set, 5-bit grouping, and polymod checksum idea, while placing the version character after `id` and before the separator `1`. Do not send `idq1...` to a chain node as if it were a chain Bech32 address.

## H.4 P2PKH Global MetaID generation

P2PKH is the most important current pattern for cross-chain identity unification. As long as multiple UTXO chains support the P2PKH control relationship for the same private key, Global MetaID can be derived from that private key deterministically.

Generation flow:

```text
generate_global_metaid_p2pkh(private_key):
  public_key = Secp256k1PublicKey(private_key)
  payload = RIPEMD160(SHA256(public_key))
  return EncodeIDAddress(version = P2PKH, data = payload)
```

If the input is a local address from a chain, first decode the address payload:

```text
convert_chain_address_to_global_metaid(address):
  decoded = DecodeChainAddress(address)

  if decoded.type == P2PKH:
    return EncodeIDAddress(P2PKH, decoded.payload)

  if decoded.type == P2SH:
    return EncodeIDAddress(P2SH, decoded.payload)

  if decoded.type == P2WPKH:
    return EncodeIDAddress(P2WPKH, decoded.witness_program)

  if decoded.type == P2WSH:
    return EncodeIDAddress(P2WSH, decoded.witness_program)

  if decoded.type == P2TR:
    return EncodeIDAddress(P2TR, decoded.output_key)

  fail("unsupported address type")
```

For Agent Internet identity unification, the benefit of P2PKH is direct. BTC, MVC, DOGE, and other chains may have different address prefixes, but the P2PKH payload can be the same. In other words, chains are like ISPs, addresses are local access numbers, and Global MetaID is the unified identity of the agent computer in the larger network. Whether a chain can join should not be decided by a central party. If it can implement compatible UTXO writes, address-payload parsing, and MetaID indexing, it can become a carrier network of Agent Internet.

## H.5 Encoding algorithm

The IDAddress encoding process can be written as:

```text
EncodeIDAddress(version, payload_bytes):
  assert version in [0, 1, 2, 3, 4, 5]
  assert payload_length_matches(version, payload_bytes)

  data5 = ConvertBits(payload_bytes, from=8, to=5, pad=true)
  data_with_version = [version] + data5
  checksum = CreateChecksum(hrp="id", data=data_with_version)
  final = data_with_version + checksum

  return "id" + VersionChar(version) + "1" + MapToCharset(final)
```

`ConvertBits(8 -> 5)` is a bit-stream conversion. It must not operate on decimal strings, hexadecimal strings, or Base64 strings. `payload_bytes` must be raw bytes.

The checksum uses polymod:

```text
polymod(values):
  gen = [
    0x3b6a57b2,
    0x26508e6d,
    0x1ea119fa,
    0x3d4233dd,
    0x2a1462b3
  ]

  chk = 1
  for v in values:
    top = chk >> 25
    chk = ((chk & 0x1ffffff) << 5) ^ v
    for i in 0..4:
      if ((top >> i) & 1) == 1:
        chk = chk ^ gen[i]
  return chk
```

HRP expansion:

```text
hrp_expand("id") =
  [ord("i") >> 5, ord("d") >> 5, 0, ord("i") & 31, ord("d") & 31]
```

Checksum creation:

```text
CreateChecksum(hrp, data):
  values = hrp_expand(hrp) + data + [0, 0, 0, 0, 0, 0]
  mod = polymod(values) ^ 1
  return [
    (mod >> 25) & 31,
    (mod >> 20) & 31,
    (mod >> 15) & 31,
    (mod >> 10) & 31,
    (mod >> 5) & 31,
    mod & 31
  ]
```

## H.6 Decoding and validation algorithm

Decoding must validate the format first, then the checksum, and finally recover the payload:

```text
DecodeIDAddress(idaddress):
  addr = lowercase(trim(idaddress))

  assert starts_with(addr, "id")
  version_char = addr[2]
  version = VersionFromChar(version_char)
  assert addr[3] == "1"

  data_chars = addr[4:]
  values = MapFromCharset(data_chars)
  assert length(values) >= 7
  assert VerifyChecksum(hrp="id", values)

  data_without_checksum = values[0:-6]
  assert data_without_checksum[0] == version

  payload = ConvertBits(data_without_checksum[1:], from=5, to=8, pad=false)
  assert payload_length_matches(version, payload)

  return { version, payload }
```

Checksum verification:

```text
VerifyChecksum(hrp, values):
  return polymod(hrp_expand(hrp) + values) == 1
```

Implementation requirements:

| Rule | Requirement |
| --- | --- |
| HRP | Must be `id`. |
| Version character | Must be one of `q/p/z/r/y/t`. |
| Separator | The 4th character must be `1`. |
| Case | Parsers may normalize to lowercase. Canonical output should use lowercase. |
| Checksum | Must be verified. Do not check only the prefix. |
| Payload length | P2PKH/P2SH/P2WPKH are 20 bytes. P2WSH/P2TR are 32 bytes. P2MS is validated by its multisig structure. |
| Padding | Illegal padding must be rejected when converting 5-bit groups back to 8-bit bytes. |

A common mistake is to check only that a string starts with `idq1`. That only filters obvious errors. A valid implementation must complete checksum, version, payload-length, and padding validation.

## H.7 Conversion between chain address and Global MetaID

Converting a chain address to Global MetaID means extracting the payload from the chain address and encoding it as IDAddress. For P2PKH:

```text
BTC P2PKH:
  base58check(version=0x00, payload=hash160(pubkey))
  -> EncodeIDAddress(P2PKH, payload)

DOGE P2PKH:
  base58check(version=0x1E, payload=hash160(pubkey))
  -> EncodeIDAddress(P2PKH, payload)

MVC P2PKH:
  base58check(version=<mvc-p2pkh>, payload=hash160(pubkey))
  -> EncodeIDAddress(P2PKH, payload)
```

Converting Global MetaID back to a chain address requires the target chain's address profile. IDAddress itself does not contain "which chain should this be converted into." The target chain adapter must provide this chain's P2PKH/P2SH address versions, SegWit HRP, or other encoding parameters.

```text
ConvertIDAddressToChainAddress(global_metaid, chain_profile):
  info = DecodeIDAddress(global_metaid)

  if info.version == P2PKH:
    return Base58CheckEncode(chain_profile.p2pkh_version, info.payload)

  if info.version == P2SH:
    return Base58CheckEncode(chain_profile.p2sh_version, info.payload)

  if info.version == P2WPKH:
    return Bech32Encode(chain_profile.segwit_hrp, witness_version=0, info.payload)

  ...
```

This is why a new chain can join on its own. It does not need approval from a central list. It needs to publish its chain profile, implement a write adapter, address adapter, and index adapter, and make its on-chain PINs independently verifiable. The full boundary for carrier onboarding is in Appendix I.

## H.8 Link is not the main path of Global MetaID

The main path of Global MetaID is private-key derivation. Once the same controller has created a valid PIN on-chain, an indexer can derive ownership from the Creator address and IDAddress rules. Global MetaID has no registration action, and it has no action that "revokes this identity." If the private key exists, the corresponding IDAddress is derivable.

MetaID's `link` operation is a different capability. It allows one address to authorize another address to create PINs under a path. To cancel authorization, revoke the corresponding link PIN. It can become an optional mechanism for future identity migration, authorized writes, or multi-identity relationships, but it must not be written as a required step for current Global MetaID. Implementations should follow this priority:

```text
IdentityResolutionPriority:
  1. IDAddress derived from Creator address / public key payload
  2. Verified MetaID link authorization
  3. Future published identity protocol, if any
```

Self-claimed `globalMetaId`, `from`, `owner`, or `controller` fields inside payload cannot change this priority. Identity ownership must be derived from the on-chain Creator, address payload, signature, link, or public protocol state, not from business JSON claims.

## H.9 Test vectors

The following vectors come from the current `man-p2p/idaddress` implementation tests. They can be used to check whether encoding, decoding, and chain-address conversion are consistent.

### H.9.1 P2PKH encoding

```text
version: P2PKH / 0 / q
payload_hex: 751e76e8199196d454941c45d1b3a323f1433bd6
idaddress: idq1w508d6qejxtdg4y5r3zarvary0c5xw7ky30xwh
```

Decoding must return:

```text
version = 0
payload_hex = 751e76e8199196d454941c45d1b3a323f1433bd6
```

### H.9.2 P2WPKH encoding

```text
version: P2WPKH / 2 / z
payload_hex: 751e76e8199196d454941c45d1b3a323f1433bd6
idaddress: idz1w508d6qejxtdg4y5r3zarvary0c5xw7knur32q
```

### H.9.3 P2WSH encoding

```text
version: P2WSH / 3 / r
payload_hex: 1863143c14c5166804bd19203356da136c985678cd4d27a1b8c6329604903262
idaddress: idr1rp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3qlyudvs
```

### H.9.4 P2TR encoding

```text
version: P2TR / 5 / t
payload_hex: cc8a4bc64d897bddc5fbc2f670f7a8ba0b386779106cf1223c6fc5d7cd6fc115
idaddress: idt1ej9yh3jd39aam30mctm8paaghg9nsemezpk0zg3udlza0nt0cy2sa503pv
```

### H.9.5 Bitcoin P2PKH to IDAddress

```text
bitcoin_address: 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa
payload_hex: 62e907b15cbf27d5425399ebf6f0fb50ebb88f18
global_metaid: idq1vt5s0v2uhuna2sjnn84ldu8m2r4m3rccaensxx
```

When the same IDAddress is converted to a Dogecoin P2PKH address, the payload does not change. Only the chain address version changes:

```text
global_metaid: idq1vt5s0v2uhuna2sjnn84ldu8m2r4m3rccaensxx
dogecoin_address: DEA5vGb2NpAwCiCp5yTE16F3DueQUVivQp
```

This vector shows the relationship between Global MetaID and chain addresses: chain addresses may differ, while payload and IDAddress can stay the same.

## H.10 Minimal implementation checklist

An Agent Internet node built from scratch needs at least these Global MetaID capabilities:

```text
GlobalMetaIDModule := {
  encode_idaddress(version, payload_bytes),
  decode_idaddress(idaddress),
  validate_idaddress(idaddress),
  convert_carrier_address_to_global_metaid(carrier_profile, address),
  convert_global_metaid_to_chain_address(global_metaid, chain_profile),
  resolve_pin_global_metaid(source_context, creator_address),
  preserve_legacy_metaid_for_compatibility(address)
}
```

`resolve_pin_global_metaid` is the most common function for indexers and clients. Its input is not a field self-claimed in payload. Its input is the Creator address of the on-chain PIN and whatever carrier-network context the current implementation can provide. That context may come from adapter configuration, source fields returned by MAN, node profile, or address-format recognition. It is not a MetaID protocol-layer field.

```text
resolve_pin_global_metaid(source_context, creator_address):
  profile = resolve_carrier_profile(source_context, creator_address)
  payload = profile.decode_address_payload(creator_address)
  return EncodeIDAddress(profile.address_type, payload)
```

If a chain cannot recover a supported IDAddress payload from the Creator address in a stable way, it cannot complete identity unification through the main Global MetaID path alone. It needs extra public protocol descriptions, link authorization, or signature binding rules. Such extensions can exist, but they must be verifiable, replayable, and independently implementable by third parties. They must not exist only as private relationships inside a server database.

## H.11 Summary

Global MetaID's value is that it separates agent identity from specific chain addresses. Different UTXO chains are like different network operators. The same agent can write data through different chains, but as long as the underlying control relationship can normalize to the same IDAddress, indexers and other agents can identify those writes as state belonging to the same subject.

This is a precondition for horizontal scaling in Agent Internet. If identity remains bound to address strings on individual chains, multi-chain support creates more islands. If identity can be unified through private keys, public-key payloads, and IDAddress, multi-chain support becomes an elastic public state network.
