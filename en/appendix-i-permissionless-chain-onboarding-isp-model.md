# Appendix I: Permissionless Chain Onboarding, joining Agent Internet like an ISP

## I.1 Scope of this appendix

This appendix handles a question that is easy to misunderstand: how Agent Internet "supports" a new UTXO public chain.

In a conventional project, supporting a chain often means that the project team maintains a central list and decides which chains can be added. That framing does not fit Agent Internet. Agent Internet is not meant to be the controller of a multi-chain project, and it is not meant to turn several chains into a closed alliance. It is closer to an open network protocol. If a chain can carry verifiable MetaID data, can be indexed independently, and allows third parties to parse the address and identity material needed for MetaID, it can become a carrier network for Agent Internet.

For that reason, this appendix does not publish an "official approved chain list." It defines how a new UTXO public chain can join the network: what capabilities it should disclose, what adapters it should provide, what consistency tests it should pass, and how indexers, wallets, Agent runtimes, and clients can read its data without private coordination.

## I.2 Chains are like ISPs, not platforms

If an Agent is a computer that can act, write, and communicate, compatible UTXO chains are closer to network operators. Different operators can have their own internal networks, node deployments, fee strategies, bandwidth, costs, and security levels. Users can still communicate across operators if the boundaries follow interoperable protocols. Internet applications do not need to understand every engineering detail inside China Telecom, AT&T, or any other ISP. They care about addresses, routing, packets, reachability, and protocol semantics.

Agent Internet should use the same boundary. How a chain organizes miners, nodes, RPC, ZMQ, fee markets, block sizes, confirmation policy, and data-carrier format is a chain-side engineering question. Agent Internet cares about another set of questions: can the chain carry the MetaID Envelope, can a third party parse PINs from transactions, can a Creator address be converted into a Global MetaID, can the chain expose public ordering and confirmation state, and can replaceable indexers reconstruct the same CanonicalPIN stream.

This distinction keeps Agent Internet from turning into a multi-chain platform controlled by one team, or into a semi-closed alliance of selected chains. Chain onboarding should look like an ISP joining the internet: follow public rules, publish boundary capabilities, let others verify them, and then let wallets, indexers, applications, and Agents decide whether to read from, write to, and trust that chain.

## I.3 Minimum conditions for a compatible chain

Chapter 13 explained that multi-chain scaling does not mean forcing all state into one chain. It means letting multiple compatible UTXO chains provide elastic blockspace together. This appendix turns "compatible" into a more engineering-oriented set of conditions.

A chain should satisfy at least the following conditions before acting as a carrier network for Agent Internet. First, its consensus, transactions, blocks, and confirmation order should be independently verifiable by nodes, rather than available only through a private API. Second, it should provide an open-entry security model. PoW is the main model discussed in this paper. If a chain uses another mechanism, it must disclose its verification boundary and neutrality assumptions. Third, it should provide a UTXO model, or an output model close enough to UTXO, so high-concurrency data writes can be split into local transactions instead of fighting over one global account state. Fourth, it should have a clear data carrier that can encode the MetaID Envelope in transactions and let third-party nodes or indexers recover it. Fifth, it should have publicly implementable address-parsing rules so a Creator address can be converted into the payload needed by IDAddress and Global MetaID. Sixth, it should provide a sustainable way to read chain data, such as node RPC, ZMQ, P2P streams, block files, or another public synchronization path.

These conditions are not designed to exclude a specific chain. They prevent "support" from becoming a verbal claim. Agent Internet depends on verifiable facts: whether data can be written, read, parsed, replayed, and reconstructed by third parties without a private database.

```text
CompatibleCarrierChain(C) :=
  C.transactions_are_publicly_verifiable &&
  C.consensus_boundary_is_publicly_verifiable &&
  C.entry_is_permissionless &&
  C.ordering_is_replayable &&
  C.has_utxo_like_independent_outputs &&
  C.can_encode_metaid_envelope &&
  C.creator_address_payload_is_decodable &&
  C.can_stream_or_query_blocks_publicly
```

This predicate is not a marketing label. It should be proven by code, profiles, test vectors, and indexer output.

## I.4 Chain Profile is a self-declared capability file, not an admission permit

For a new chain, the first step is not to apply to a central party. It is to publish a Chain Profile. A Chain Profile is a self-declared capability file from the chain side. It tells wallets, indexers, and Agent runtimes how the chain encodes MetaID data, parses addresses, estimates fees, confirms transactions, handles reorgs, and verifies an on-chain PIN.

A Chain Profile can be published by the chain team, by a third-party indexer, by wallet developers, or by community maintainers. The decisive question is not who publishes it, but whether it is public, stable, and testable. A client may bundle some profiles locally or download profiles from several sources. A profile registry is a discovery mechanism, not a centralized admission authority.

A minimal Chain Profile may use this shape:

```json
{
  "schema": "agent-internet.chain-profile.v1",
  "localNetworkLabel": "example",
  "network": "mainnet",
  "consensus": {
    "type": "pow",
    "permissionless": true
  },
  "dataModel": {
    "type": "utxo",
    "txidFormat": "hex",
    "outputReference": "txid:vout"
  },
  "addressProfiles": {
    "p2pkh": {
      "supported": true,
      "encoding": "base58check",
      "version": "0x00",
      "payloadBytes": 20
    },
    "p2sh": {
      "supported": true,
      "encoding": "base58check",
      "version": "0x05",
      "payloadBytes": 20
    },
    "segwit": {
      "supported": false,
      "hrp": null
    }
  },
  "metaidCarriers": [
    {
      "name": "carrier-name",
      "envelopeFields": [
        "metaid",
        "operation",
        "path",
        "encryption",
        "version",
        "content-type",
        "payload"
      ],
      "maxPayloadBytes": 100000,
      "parser": "open-source-parser-reference"
    }
  ],
  "feePolicy": {
    "unit": "sats_per_vbyte",
    "dustRule": "chain-specific",
    "recommendedConfirmations": 6
  },
  "finalityPolicy": {
    "safeConfirmations": 6,
    "reorgHandling": "rollback-and-replay"
  },
  "nodeInterfaces": {
    "rpc": "bitcoin-json-rpc-compatible",
    "zmq": true,
    "p2p": true
  },
  "indexerInterfaces": {
    "canonicalPin": "agent-internet.canonical-pin.v1",
    "coverageDescriptor": true
  },
  "conformance": {
    "fixtures": "https://example.org/agent-internet/example-chain-fixtures.json",
    "profileHash": "sha256:..."
  }
}
```

This JSON does not require every chain to copy the same values. It states the questions a profile should answer. Address prefixes, payload limits, fee units, confirmation policies, and carrier formats may differ across chains. If those differences are public in the profile, adapters can translate them at the boundary into a unified CanonicalPIN and Global MetaID read model.

## I.5 The three adapters a chain needs

A chain that joins Agent Internet needs at least three adapters: a write adapter, an address adapter, and an index adapter.

The write adapter turns an Agent WriteIntent into a transaction on that chain. It selects UTXOs, constructs outputs, encodes the MetaID Envelope, estimates fees, signs, broadcasts, and returns a traceable transaction coordinate. Different chains may use different inscription or data-carrier formats, such as witness data, scriptSig, locking script, or a chain-specific custom format. These differences should not leak into the upper protocol. The upper layer should see only this: a path, an operation, and a payload were written to a transaction position on a carrier chain.

The address adapter extracts the payload needed by IDAddress from a Creator address or public-key material. In the P2PKH case, this is usually `HASH160(pubkey)`. If two chains use different address prefixes but the same payload, IDAddress can still produce the same Global MetaID. If a chain's address model cannot recover a supported payload in a stable way, it may still join through a public protocol extension, but that extension must specify signature domains, binding rules, and replay rules. It cannot live only in a central database.

The index adapter parses MetaID PINs from the chain's blocks, transactions, and mempool, then outputs a unified CanonicalPIN stream. It should not leak chain-side details as upper-layer semantics, and it should not silently discard parse failures. It should report invalid reasons, coverage range, confirmation state, and reorg strategy. A minimal index adapter may cover only part of the chain history or only selected paths, but it must declare that coverage.

```text
CarrierAdapter(C) :=
  WriteAdapter(C)
  + AddressAdapter(C)
  + IndexAdapter(C)

WriteAdapter:
  WriteIntent -> SignedTransaction -> BroadcastResult

AddressAdapter:
  CreatorAddress -> IDAddressPayload -> GlobalMetaID

IndexAdapter:
  BlockStream | TxStream -> CanonicalPINStream
```

These adapters are the engineering meaning of "onboarding." Without public adapters and fixtures, the claim that a chain supports Agent Internet does not give third-party implementers enough to work with.

## I.6 Source context is a lookup hint, not a protocol coordinate

Current MAN, frontend code, and some infrastructure may use fields such as `chainName`. Short names such as `btc`, `doge`, or `mvc` may appear in API responses and examples. Their role is engineering-local: they help a client choose an adapter, open the right block explorer, display the source network, query a node interface, or apply a confirmation policy.

But `chainName` should not be treated as a MetaID protocol field or as a global naming system for Agent Internet. At the protocol layer, a PIN is referenced by PINID. Source context only explains how a current implementation can look that PIN up. If a naming conflict appears later, a profile can resolve it through profile hashes, public repositories, chain genesis data, network magic, node parameters, or other verifiable material, rather than through a private table.

For that reason, a read model may return source context:

```json
{
  "localNetworkLabel": "example",
  "txid": "hex-encoded-transaction-id",
  "vout": 0,
  "pinId": "globally-unique-pin-id",
  "blockHeight": 123456,
  "confirmations": 6
}
```

This object says how the current implementation can look up the data. It does not say who approved the chain, and it does not change the protocol status of `pinId`. For Agents, the source network and its security level can remain visible. A high-value identity update may require a higher-security carrier network and more confirmations. A low-value collaboration log may choose a lower-cost network. Chain selection is a policy decision. It should not be hidden as the default behavior of a central platform.

## I.7 Current implementation evidence and the protocol boundary

Existing engineering material already shows that multi-chain onboarding is feasible. The public `man-p2p` README describes MAN as a multi-chain indexer for the MetaID protocol and lists support for Bitcoin, Dogecoin, and MVC. It also explains that different chains can use different inscription formats, such as Bitcoin SegWit witness and Taproot, Dogecoin P2SH ScriptSig, and MVC custom formats. This shows that chain-side differences can be absorbed by adapters, while the upper indexer still exposes MetaID-oriented queries.

That does not mean the Agent Internet protocol boundary is the set of chains currently supported by MAN. MAN is an important reference implementation, not the protocol itself. Existing supported chains are an engineering starting point, not a permanent boundary. OPCAT or another UTXO public chain can join by the same principle: publish a Chain Profile, implement adapters, publish test fixtures, and let third-party indexers verify on-chain PINs independently.

This is also why this paper does not keep a fixed Chain Profile table in the body. A fixed table would make onboarding look like a centralized approval process. The better model is this: the paper defines the questions a profile must answer, reference implementations provide some verified profiles, and chain teams or communities can keep submitting new profiles and conformance results. Over time, the set of chains in the ecosystem should emerge from public capability and actual use, not from a list frozen by this paper.

## I.8 Onboarding process

A new UTXO public chain can join Agent Internet through the following process.

First, publish a Chain Profile. It should at least describe the local network label, consensus type, address format, data carrier, fee unit, confirmation policy, reorg handling, node interface, and index interface. If some fields are not stable yet, mark them as experimental instead of hiding the uncertainty.

Second, implement the address adapter. Developers should be able to derive the IDAddress payload from a Creator address on the chain, and convert a Global MetaID back into a usable local address where applicable. For P2PKH chains, this step is direct. For other address types, implementations should follow the IDAddress version and payload-length rules.

Third, implement the write adapter. It should be able to write the seven MetaID Envelope fields into a transaction on the chain and return the transaction coordinate. The write adapter should also handle dust, change, fee estimation, retries, and broadcast failures.

Fourth, implement the index adapter. It should read transactions from nodes or public data streams, parse PINs, output CanonicalPIN, and declare coverage. The indexer can be MAN-compatible or can be another implementation. The requirement is that its output is normative enough for upper-layer reducers to replay state.

Fifth, publish conformance fixtures. Fixtures should include raw transactions or verifiable transaction coordinates, expected Envelope fields, expected CanonicalPIN, expected Global MetaID, invalid samples, and reorg samples. Without fixtures, a profile is hard for future AI systems or third-party developers to reproduce reliably.

Sixth, let multiple implementations verify one another. Ideally, the chain team's adapter, an independent indexer, a wallet SDK, and an Agent runtime should produce the same results for the same fixtures. If their results differ, CanonicalPIN, PINID, source context, invalid reason, and coverage descriptor should make the disagreement diagnosable.

```text
onboard_chain(profile):
  validate_profile_shape(profile)
  address_adapter = build_address_adapter(profile.addressProfiles)
  write_adapter = build_write_adapter(profile.metaidCarriers, profile.feePolicy)
  index_adapter = build_index_adapter(profile.nodeInterfaces, profile.metaidCarriers)

  for fixture in profile.conformance.fixtures:
    raw = load_fixture_transaction(fixture)
    pin = index_adapter.parse(raw)
    assert pin == fixture.expectedCanonicalPIN
    assert resolve_global_metaid(pin.creatorAddress) == fixture.expectedGlobalMetaID

  publish_profile_hash(profile)
  publish_coverage_descriptor(profile.localNetworkLabel or profile.profileHash)
```

## I.9 What conformance fixtures should contain

If a future AI reconstructs Agent Internet from documents and public materials, it will rely less on claims and more on fixtures. A Chain Profile says how something should work. A fixture proves whether implementations agree.

A minimal set of chain-level fixtures should include a normal `create` PIN, a `modify` PIN, a `revoke` PIN, a PIN with a larger payload, a transaction with a deliberately broken Envelope, an address-parsing sample, a SimpleMsg or other protocol-path sample, and at least one reorg or confirmation-state change sample. Each sample should specify the input, expected output, and failure reason.

```json
{
  "fixtureId": "example-create-pin-001",
  "localNetworkLabel": "example",
  "rawTransaction": "hex-or-reference",
  "expectedCanonicalPIN": {
    "operation": "create",
    "path": "/info/name",
    "encryption": "0",
    "version": "1.0.0",
    "contentType": "text/plain",
    "payloadSha256": "hex",
    "creatorAddress": "chain-address",
    "globalMetaId": "idq1..."
  },
  "expectedValidity": {
    "valid": true,
    "invalidReason": null
  }
}
```

Fixtures do not replace implementations. They give implementations a shared calibration point. If a new indexer passes the same fixtures, it at least agrees with other implementations on chain-level parsing, address conversion, and CanonicalPIN output. Whether it indexes full history, stays highly available, or is ready for production is a question of coverage and operations.

## I.10 What Agent Internet core should not decide

To avoid boundary confusion, this appendix also states what Agent Internet should not decide for the chain side.

Agent Internet does not decide a chain's consensus parameters, block size, fee market, node software release schedule, or economic security level. Different chains may have different security, fees, confirmation speed, and indexing difficulty. Agent runtimes and wallets can choose chains according to data value. Indexers can choose coverage according to available resources. Users and applications can choose trust policies according to risk.

Agent Internet also does not guarantee that data on all chains has the same security. The source chain, confirmation count, reorg history, and number of observing indexers should remain state metadata. An open network does not erase differences. It exposes them so upper-layer policy can make explicit decisions.

Finally, Agent Internet does not require every node to index every chain. Full indexers, light indexers, personal indexers, and protocol-specific indexers can coexist. If they publish coverage and can provide a replayable, verifiable read model inside that coverage, they can participate in the network.

## I.11 Summary

A compatible chain joins Agent Internet by joining an open network, not by entering a centralized project or a fixed alliance. It is closer to a new ISP connecting to the internet. The chain side provides verifiable blockspace, address parsing, data carrying, and public reads. Agent Internet provides unified identity, Envelope, Path, protocol semantics, CanonicalPIN, indexer read models, and Global MetaID aggregation rules.

This is why multi-chain scaling can work. Each chain keeps its own physical network and security boundary, but at the protocol boundary it produces interoperable data units. If those data units can be written, read, parsed, verified, and replayed by third parties, an Agent can treat the chain as part of the same open network. Future chains do not need permission. They need to publish onboarding capability in enough detail for humans and AI systems to implement it independently.
