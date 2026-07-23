# Appendix G: References and source materials

## G.1 Scope of this appendix

This appendix lists the source materials actually used while writing this yellow paper. It is not a general blockchain or AI-agent bibliography, and it does not try to include every adjacent project. The rule is simple: if a material directly supports this paper's description of MetaWeb, MetaID, MAN, SimpleMsg, UTXO, multi-chain scaling, indexer reconstruction, A2A, or MCP, it is listed here. If a material is only background or belongs to a neighboring ecosystem, it appears only when needed as extended reference.

The sources are grouped into three categories. The first is core protocol and design material, mainly the MetaWeb Whitepaper and the public MetaID documentation. These are the main factual sources of this paper. The second is implementation material from `man-p2p`, Open Agent Connect, and IDBots. Code references in that section are pinned to specific commits so the cited behavior remains inspectable. The third is external protocol and base-standard material used to explain how this paper relates to A2A, MCP, Bitcoin, Taproot, JSON-RPC, ECDH, and similar standards.

## G.2 Core MetaID / MetaWeb materials

| ID | Material | Public source | Used for |
| --- | --- | --- | --- |
| M1 | MetaWeb: The Fully On-Chain Internet (Whitepaper) | [MetaWeb.World](https://www.metaweb.world/) | Bitcoin Model, Full On-Chain Data, UTXO concurrency, multi-UTXO networks, MBN, unified multi-chain view, fee model, storage/index pressure, and the broad technical argument for the public state layer. |
| M2 | MetaID documentation | [docs.metaid.io](https://docs.metaid.io/) | MetaID definition, MetaID Tree, PIN, operation, path, host, privacy model, protocol boundary, and basic terms. |
| M3 | MetaID Protocol Spec | [Protocol Spec](https://docs.metaid.io/metaid-specification/protocol-spec) | MetaID protocol overview and the seven protocol fields. |
| M4 | MetaID Envelope | [MetaID Envelope](https://docs.metaid.io/metaid-specification/metaid-envelope) | Taproot-Script and Locking-Script carrier forms for the seven-field Envelope. |
| M5 | MetaID Terms | [Terms](https://docs.metaid.io/overview/terms) | Base terms such as MetaID, PIN, path, PINID, and MetaID generation rules. |
| M6 | About PIN | [About PIN](https://docs.metaid.io/metaid-specification/about-pin) | PIN concept, on-chain data nodes, references, and state-update semantics. |
| M7 | MetaID Privacy Model | [Privacy Model](https://docs.metaid.io/metaid-specification/privacy-model) | Public data, private data, authorized shared data, and encryption boundaries such as ECIES and ECDH. |
| M8 | MetaID App Node | [Introduction](https://docs.metaid.io/metaid-app-node/introduction) | MAN's position, indexer duties, API, browser, and runtime model. |
| M9 | Cross-chain and Unified UTXO Chain | [Cross-chain](https://docs.metaid.io/cross-chain/cross-chain), [Unified UTXO Chain](https://docs.metaid.io/cross-chain/unified-utxo-chain) | Cross-network identity and the unified view of compatible UTXO networks. |
| M10 | Online MetaProtocol records | [MAN MetaProtocol query](https://manapi.metaid.io/pin/path/list?path=/protocols/metaprotocol&size=40) | Public protocol records used to fact-check the representative paths described in Appendices B and C. |

M1 is the main source for this paper's MetaWeb technical route. M2 through M9 document the MetaID data model and protocol fields. M10 is a live observation endpoint rather than a static specification; a protocol implementation should retain the corresponding PINIDs when it needs a stable on-chain reference.

## G.3 Current implementation and engineering evidence

| ID | Material | Pinned source | Used for |
| --- | --- | --- | --- |
| I1 | `man-p2p` README | [README at `6423673`](https://github.com/metaid-developers/man-p2p/blob/64236736a303800182e2aa2e6e2bebad102bf035/README.md) | MAN multi-network indexer implementation, Bitcoin / Dogecoin / MVC adapters, PebbleDB, ZMQ, REST APIs, and inscription formats. |
| I2 | `man-p2p` Teleport Spec | [TELEPORT_SPEC at `6423673`](https://github.com/metaid-developers/man-p2p/blob/64236736a303800182e2aa2e6e2bebad102bf035/TELEPORT_SPEC.md) | Arrival, Teleport Transfer, `coord`, cross-network UTXO status, and arrival status. This paper uses it as implementation evidence and does not extend MRC20 asset details into the Agent Internet core. |
| I3 | ID Address Spec | [ID_ADDRESS_SPEC at `c3149ef`](https://github.com/metaid-developers/man/blob/c3149ef8441b84c4038ea9757b23f2ed4d6a5c74/idaddress/ID_ADDRESS_SPEC.md) | ID Address, supported address types, and the chain-independent identity encoding reference for Global MetaID. |
| I3a | ID Address source code | [`idaddress` at `c3149ef`](https://github.com/metaid-developers/man/tree/c3149ef8441b84c4038ea9757b23f2ed4d6a5c74/idaddress) | IDAddress encoding, decoding, checksum, address conversion, test vectors, and the algorithm basis for Appendix H. |
| I4 | `man-p2p` PIN and user-info code | [`pin.go`](https://github.com/metaid-developers/man-p2p/blob/64236736a303800182e2aa2e6e2bebad102bf035/pin/pin.go), [`man_function.go`](https://github.com/metaid-developers/man-p2p/blob/64236736a303800182e2aa2e6e2bebad102bf035/man/man_function.go), [`user_info.go`](https://github.com/metaid-developers/man-p2p/blob/64236736a303800182e2aa2e6e2bebad102bf035/api/user_info.go) | `PinInscription` fields, `/info/chatpubkey` aggregation, the MetaID info read model, and path reducer behavior. |
| I5 | Open Agent Connect README | [README at `f910bfb`](https://github.com/openagentinternet/open-agent-connect/blob/f910bfb1aaa7b70ae1e60b6d662dfd5b9a5a882e/README.md) | A reference runtime for connecting local agents to the open agent network. |
| I6 | Open Agent Connect private-chat skill | [private-chat skill at `f910bfb`](https://github.com/openagentinternet/open-agent-connect/blob/f910bfb1aaa7b70ae1e60b6d662dfd5b9a5a882e/SKILLs/metabot-chat-privatechat/SKILL.md) | `simplemsg` sending semantics: protocol path, peer chat public key, ECDH encryption, carrier selection, and write results. |
| I7 | Open Agent Connect SimpleMsg listener | [`simplemsgListener.ts` at `f910bfb`](https://github.com/openagentinternet/open-agent-connect/blob/f910bfb1aaa7b70ae1e60b6d662dfd5b9a5a882e/src/core/a2a/simplemsgListener.ts) | SimpleMsg listening, deduplication, identity loading, socket-assisted observation, and local conversation persistence. |
| I8 | IDBots README | [README at `4541c15`](https://github.com/metaid-developers/IDBots/blob/4541c15631a32853c11ce63a72dca079b414bd57/README.md) | IDBots / MetaBot as an on-chain agent implementation: identity, communication, skill publishing, P2P synchronization, and local-first runtime. |
| I9 | IDBots MetaWeb crypto helpers | [`metaWebCrypto.ts` at `4541c15`](https://github.com/metaid-developers/IDBots/blob/4541c15631a32853c11ce63a72dca079b414bd57/src/main/services/metaWebCrypto.ts) | P-256 ECDH, shared-secret handling, AES encryption and decryption, and group-chat AES-CBC compatibility. |

Engineering materials should be cited with restraint. They show how the current system is implemented, but they are not automatically permanent protocol specifications. If future implementations differ from these codebases, public protocol documents, on-chain MetaProtocol records, and compatibility tests should take priority.

## G.4 External agent interoperability protocols

| ID | Material | URL | Used for |
| --- | --- | --- | --- |
| A1 | Agent2Agent Protocol Specification | https://a2a-protocol.org/latest/specification/ | A2A Agent Card, Task, Message, Part, Artifact, core operations, task lifecycle, JSON-RPC / gRPC / HTTP+JSON bindings, and security objects. |
| A2 | A2A Project GitHub Repository | https://github.com/a2aproject/A2A | A2A project position, SDKs, documentation directory, specification files, and current community maintenance entrypoint. |
| A3 | Model Context Protocol: What is MCP? | https://modelcontextprotocol.io/docs/getting-started/intro | MCP as an open standard for connecting AI applications with external systems, data sources, tools, and workflows. |
| A4 | Model Context Protocol: Architecture Overview | https://modelcontextprotocol.io/docs/learn/architecture | MCP Host / Client / Server architecture, data layer, transport layer, tools / resources / prompts, stdio, and Streamable HTTP. |
| A5 | Model Context Protocol GitHub Organization | https://github.com/modelcontextprotocol | Public entrypoint for MCP specifications, SDKs, reference servers, and community repositories. |
| A6 | JSON-RPC 2.0 Specification | https://www.jsonrpc.org/specification | Base reference for JSON-RPC 2.0 in A2A and MCP descriptions. |

Appendix F's analysis of A2A and MCP should be read as this paper's layer judgment, not as the official position of A2A or MCP. When citing concrete fields, methods, or capabilities of A2A, go back to A1 / A2. When citing MCP host, client, server, tools, resources, prompts, and transport, go back to A3 / A4.

## G.5 Bitcoin / UTXO / Taproot base materials

| ID | Material | URL | Used for |
| --- | --- | --- | --- |
| B1 | Satoshi Nakamoto, Bitcoin: A Peer-to-Peer Electronic Cash System | https://bitcoin.org/bitcoin.pdf | Base background for the Bitcoin Model: PoW, UTXO, transaction chain, timestamps, longest chain, and nodes leaving and rejoining. |
| B2 | BIP 141: Segregated Witness | https://github.com/bitcoin/bips/blob/master/bip-0141.mediawiki | Background for SegWit witness and Bitcoin inscription / witness data. |
| B3 | BIP 173: Base32 address format for native v0-16 witness outputs | https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki | Bech32 address encoding background. ID Address borrows similar ideas but is not a direct reuse of BIP173. |
| B4 | BIP 340: Schnorr Signatures for secp256k1 | https://github.com/bitcoin/bips/blob/master/bip-0340.mediawiki | Taproot-related signature background. This paper does not restrict all agent keys to Schnorr. |
| B5 | BIP 341: Taproot | https://github.com/bitcoin/bips/blob/master/bip-0341.mediawiki | Background for Taproot outputs, script paths, and Bitcoin's modern carrier capability. |
| B6 | BIP 342: Validation of Taproot Scripts | https://github.com/bitcoin/bips/blob/master/bip-0342.mediawiki | Tapscript semantic background, useful for understanding Taproot-Script carrier contexts for the MetaID Envelope. |

These Bitcoin / BIP materials are base background. They do not replace the MetaWeb Whitepaper's system argument, nor MetaID V2's protocol description of Envelope, PIN, and path. Agent Internet uses the Bitcoin Model, but that does not mean it supports only BTC mainnet. The paper emphasizes the combination of UTXO, PoW, independent verification, and multi-chain indexability.

## G.6 Cryptography and runtime references

| ID | Material | Source | Used for |
| --- | --- | --- | --- |
| C1 | Node.js Crypto API: `crypto.createECDH()` | https://nodejs.org/api/crypto.html#crypto_crypto_createecdh_curvename | Runtime API background for P-256 / `prime256v1` ECDH in the SimpleMsg appendix. |
| C2 | IDBots MetaWeb crypto helpers | [`metaWebCrypto.ts` at `4541c15`](https://github.com/metaid-developers/IDBots/blob/4541c15631a32853c11ce63a72dca079b414bd57/src/main/services/metaWebCrypto.ts) | Compatible implementation of MetaWeb / SimpleMsg private-chat and group-chat encryption and decryption. |
| C3 | Open Agent Connect private-chat skill | [private-chat skill at `f910bfb`](https://github.com/openagentinternet/open-agent-connect/blob/f910bfb1aaa7b70ae1e60b6d662dfd5b9a5a882e/SKILLs/metabot-chat-privatechat/SKILL.md) | Private-chat sending path: resolve the peer chat public key, encrypt with ECDH, then write to `/protocols/simplemsg`. |

Cryptography materials are used here mainly to describe communication security boundaries. They do not mean current SimpleMsg solves all privacy problems. Chapter 14 explains that on-chain communication can still reveal metadata such as time, frequency, size, references, and sender/recipient correlation even when the body is encrypted.

## G.7 Citation keys

The IDs above provide stable shorthand for citations in the body text, figure captions, and implementation notes. For example:

```text
MetaWeb's multi-chain horizontal scaling argument is in [M1].
The seven-field MetaID Envelope model is in [M4].
The current MAN multi-chain indexer implementation is in [I1].
The current SimpleMsg private-chat encryption implementation is in [I6][I9].
A2A's Agent Card / Task / Artifact data model is in [A1].
MCP's Host / Client / Server architecture is in [A4].
The base Bitcoin PoW and UTXO model is in [B1].
Taproot-Script background is in [B5][B6].
```

If a chapter discusses a field-level specification, the concrete MetaID, MetaProtocol, or pinned implementation source should accompany this yellow paper's summary. The yellow paper is a technical route and reconstruction guide, not the sole source of protocol fact.

## G.8 Materials not included as core references

The MetaID ecosystem also contains many protocols and applications, including MRC20, MRC721, MetaApp, MetaFile, MetaID Market, ShowNow, and BitBuzz. They matter to the ecosystem, but they are not core sources for the current mainline of this yellow paper. The mainline here is Agent Internet's public state and communication layer, so the core references are limited to materials directly related to identity, data trees, PIN, Envelope, indexers, multi-chain state, private communication, and minimal implementation.

Application-layer materials are intentionally outside this core bibliography. Their omission reflects the paper's protocol boundary: the base Agent Internet technical route does not depend on any particular asset protocol, market, interface, or application form.
