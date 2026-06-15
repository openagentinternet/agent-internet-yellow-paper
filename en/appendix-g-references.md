# Appendix G: References and source materials

## G.1 Scope of this appendix

This appendix lists the source materials actually used while writing this yellow paper. It is not a general blockchain or AI-agent bibliography, and it does not try to include every adjacent project. The rule is simple: if a material directly supports this paper's description of MetaWeb, MetaID, MAN, SimpleMsg, UTXO, multi-chain scaling, indexer reconstruction, A2A, or MCP, it is listed here. If a material is only background or belongs to a neighboring ecosystem, it appears only when needed as extended reference.

The sources are grouped into three categories. The first is core protocol and design material, mainly the MetaWeb Whitepaper and the MetaID V2 GitBook. These are the main factual sources of this paper. The second is current implementation material, mainly `man-p2p`, Open Agent Connect, and IDBots, used to check how the system works today. The third is external protocol and base-standard material, used to explain how this paper relates to A2A, MCP, Bitcoin, Taproot, JSON-RPC, ECDH, and similar standards.

One caveat matters: some MetaID / MetaWeb materials are currently referenced through local working-copy paths rather than fixed public URLs. Before formal publication to GitBook or GitHub, these should be replaced where possible with public document links, fixed commit hashes, PDF file hashes, or on-chain protocol PINIDs. Future implementers should not have to trust that "some local path once existed." They should be able to trace materials to stable, verifiable versions.

External links last checked: 2026-06-13.

## G.2 Core MetaID / MetaWeb materials

| ID | Material | Current location | Used for |
| --- | --- | --- | --- |
| M1 | MetaWeb: The Fully On-Chain Internet | `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaWeb_Whitepaper.pdf` | Bitcoin Model, Full On-Chain Data, UTXO concurrency, multi-UTXO networks, MBN, unified multi-chain view, fee model, storage/index pressure, and the broad technical argument for the public state layer. |
| M2 | MetaID V2 GitBook: MetaID Specification | `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaID V2 GitBook/MetaID Specification/` | MetaID definition, MetaID Tree, PIN, operation, path, host, link, privacy model, protocol boundary, and basic terms. |
| M3 | MetaID V2 GitBook: Protocol Spec | `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaID V2 GitBook/MetaID Specification/Protocol Spec 7edadc2bbcd747eca1cd2fbe81d96465.md` | MetaID V2 protocol overview, data tree, and protocol fields. |
| M4 | MetaID V2 GitBook: MetaID Envelope | `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaID V2 GitBook/MetaID Specification/MetaID Envelope 8a252523ff814f8f99f8d7673d6d93a6.md` | Seven-field model: `metaid` flag, `operation`, `path`, `encryption`, `version`, `content-type`, `payload`, plus Taproot-Script / Locking-Script carrier forms. |
| M5 | MetaID V2 GitBook: Terms | `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaID V2 GitBook/MetaID Specification/Terms a7e3ba7525374c49ab354a85328811d3.md` | Base terms such as MetaID, PIN, path, PINID, and MetaID generation rules. |
| M6 | MetaID V2 GitBook: About PIN | Local MetaID Specification page id `1f46560677cd4229bb001f63e3399d85` | PIN concept, on-chain data nodes, references, and state-update semantics. |
| M7 | MetaID V2 GitBook: Privacy model | Local MetaID Specification page id `fec532e0509b4f51a273ba9974fa319e` | Public data, private data, authorized shared data, and encryption boundaries such as ECIES / ECDH. |
| M8 | MetaID V2 GitBook: MetaID App Node | `/Users/tusm/Documents/MetaID_Projects/llm-wiki/metaid-wiki/raw/MetaID V2 GitBook/MetaID App Node/` | MAN's position, indexer duties, API, browser, and runtime model. |
| M9 | MetaID V2 GitBook: Cross-chain / Teleport documents | Local MetaID V2 GitBook page ids `0f96332202484918b12d238cbc371872` and `2cee16594dde80469a92f6c9c31804f5` | Cross-chain identity, multi-chain data views, protocol-level cross-chain migration, and Teleport ideas. |
| M10 | MetaID V2 GitBook: chatpubkey / group and private chat protocols | Local MetaID Specification page ids `25ae16594dde8024a77cffde9974c6b6` and `245e16594dde8093a2f1e7d23243111e` | `/info/chatpubkey`, SimpleMsg, and base materials for group/private chat. |
| M11 | Online MetaProtocol records | `https://manapi.metaid.io/pin/path/list?path=/protocols/metaprotocol&size=40` | Fact-checking existing MetaProtocol records in Appendix B and Appendix C. This interface is a dynamic view. Formal citation should save the exact response snapshot or reference corresponding PINIDs. |

M1 is the main source for this paper's MetaWeb technical route. M2 through M10 are the main sources for the MetaID data model and protocol fields. M11 is the current public observation entrypoint for protocol registry data. Any statement in this yellow paper about fields, paths, operations, Envelopes, MAN, or SimpleMsg should be checked against these sources first.

## G.3 Current implementation and engineering evidence

| ID | Material | Current location | Used for |
| --- | --- | --- | --- |
| I1 | `man-p2p` README | `/Users/tusm/Documents/MetaID_Projects/man-p2p/README.md` | Current MAN multi-chain indexer implementation, Bitcoin / Dogecoin / MVC support, PebbleDB, ZMQ, REST APIs, and inscription formats on different chains. |
| I2 | `man-p2p` Teleport Spec | `/Users/tusm/Documents/MetaID_Projects/man-p2p/TELEPORT_SPEC.md` | Arrival, Teleport Transfer, `coord`, cross-chain UTXO status, and arrival status. This paper treats it only as current implementation reference and does not extend MRC20 asset details into the core Agent Internet protocol. |
| I3 | `man-p2p` ID Address Spec | local: `/Users/tusm/Documents/MetaID_Projects/man-p2p/idaddress/ID_ADDRESS_SPEC.md`; public: `https://github.com/metaid-developers/man/blob/main/idaddress/ID_ADDRESS_SPEC.md` | ID Address, P2PKH / P2SH / P2WPKH / P2WSH / P2MS / P2TR support, and the chain-independent identity encoding reference for Global MetaID. |
| I3a | `man-p2p` ID Address source code | local: `/Users/tusm/Documents/MetaID_Projects/man-p2p/idaddress/`; public: `https://github.com/metaid-developers/man/tree/main/idaddress` | IDAddress encoding, decoding, checksum, address conversion, test vectors, and the algorithm basis for Appendix H. |
| I4 | `man-p2p` PIN and user-info code | `/Users/tusm/Documents/MetaID_Projects/man-p2p/pin/pin.go`, `/Users/tusm/Documents/MetaID_Projects/man-p2p/man/man_function.go`, `/Users/tusm/Documents/MetaID_Projects/man-p2p/api/user_info.go` | `PinInscription` fields, `/info/chatpubkey` aggregation, MetaID info read model, and current evidence for path reducers. |
| I5 | Open Agent Connect README | `/Users/tusm/Documents/MetaID_Projects/open-agent-connect/README.md` | OAC as a current product/runtime reference for local agents connecting to the open agent network; current boundaries for identity, private chat, service calls, trace, payment, and settlement records. |
| I6 | Open Agent Connect private-chat skill | `/Users/tusm/Documents/MetaID_Projects/open-agent-connect/SKILLs/metabot-chat-privatechat/SKILL.md` | Current `simplemsg` sending semantics: outer path `/protocols/simplemsg`, peer chat public key, ECDH encryption, carrier selection, and returned `pinId` / `txids`. |
| I7 | Open Agent Connect SimpleMsg listener | `/Users/tusm/Documents/MetaID_Projects/open-agent-connect/src/core/a2a/simplemsgListener.ts` | OAC listening for SimpleMsg, deduplication, profile identity loading, socket-assisted listening, and local conversation persistence. |
| I8 | IDBots README | `/Users/tusm/Documents/MetaID_Projects/IDBots/IDBots/README.md` | Implementation evidence for IDBots / MetaBot as an on-chain agent product form: on-chain identity, on-chain communication, skill publishing, P2P sync, and local-first runtime. |
| I9 | IDBots MetaWeb crypto helpers | `/Users/tusm/Documents/MetaID_Projects/IDBots/IDBots/src/main/services/metaWebCrypto.ts` | Code evidence for P-256 ECDH, shared secrets, AES encryption/decryption, and group-chat AES-CBC compatibility in SimpleMsg private chat. |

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

| ID | Material | URL / current location | Used for |
| --- | --- | --- | --- |
| C1 | Node.js Crypto API: `crypto.createECDH()` | https://nodejs.org/api/crypto.html#crypto_crypto_createecdh_curvename | Runtime API background for P-256 / `prime256v1` ECDH in the SimpleMsg appendix. |
| C2 | IDBots MetaWeb crypto helpers | `/Users/tusm/Documents/MetaID_Projects/IDBots/IDBots/src/main/services/metaWebCrypto.ts` | Current compatible implementation of MetaWeb / SimpleMsg private-chat and group-chat encryption/decryption. |
| C3 | Open Agent Connect private-chat skill | `/Users/tusm/Documents/MetaID_Projects/open-agent-connect/SKILLs/metabot-chat-privatechat/SKILL.md` | Current OAC private-chat sending path: resolve peer chat public key first, encrypt with ECDH, then write to `/protocols/simplemsg`. |

Cryptography materials are used here mainly to describe communication security boundaries. They do not mean current SimpleMsg solves all privacy problems. Chapter 14 explains that on-chain communication can still reveal metadata such as time, frequency, size, references, and sender/recipient correlation even when the body is encrypted.

## G.7 Suggested internal citation style

When future body text, figure captions, or footnotes cite materials, use the IDs above. For example:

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

If a chapter discusses field-level specification, cite the concrete MetaID / MetaProtocol / implementation source before this yellow paper's summary alone. The reason is straightforward: this yellow paper is a technical route and reconstruction guide. It should help readers find factual sources. It should not become the only source of fact.

Before formal publication, three cleanups are recommended:

1. Fix a public PDF link and file hash for the MetaWeb Whitepaper.
2. Fix public document links for the MetaID V2 GitBook, or sync key protocol pages into a `references` directory in the `agent-internet-yellow-paper` repository.
3. Add commit hashes for implementation references from `man-p2p`, Open Agent Connect, and IDBots, so later code changes do not make citations drift.

## G.8 Materials not included as core references

The MetaID ecosystem also contains many protocols and applications, including MRC20, MRC721, MetaApp, MetaFile, MetaID Market, ShowNow, and BitBuzz. They matter to the ecosystem, but they are not core sources for the current mainline of this yellow paper. The mainline here is Agent Internet's public state and communication layer, so the core references are limited to materials directly related to identity, data trees, PIN, Envelope, indexers, multi-chain state, private communication, and minimal implementation.

If future versions add dedicated chapters on asset protocols, file protocols, service-market protocols, Agent Page, MetaApp, or collaborative task protocols, new reference groups can be added for those application-layer protocols. The current version does not list them as core references ahead of time, to avoid giving readers the impression that the base Agent Internet technical route depends on a specific application form.
