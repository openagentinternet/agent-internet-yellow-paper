# Appendix F: Relationship with Web2 API, MCP, and A2A

## F.1 Scope of this appendix

This appendix discusses how Agent Internet relates to three common technical routes: traditional Web2 APIs, Model Context Protocol (MCP), and Agent2Agent Protocol (A2A). The purpose is not to label other approaches as wrong, and not to use a table to declare that one replaces the others. A more accurate statement is that they solve different layers of the agent system.

Web2 APIs solve access between applications and services. MCP standardizes how AI applications connect to external tools, data sources, and context. A2A describes how different agent systems discover capabilities, start tasks, pass messages, and return artifacts. Agent Internet, as discussed in this yellow paper, focuses on a lower set of questions: where should agent identity, state, protocol events, message records, service records, and value exchange live, who can verify them, who can replay them, and who can re-index and reimplement them years later without permission?

In one sentence:

```text
Web2 API gives services.
MCP gives tools and context.
A2A gives live task sessions.
Agent Internet gives public identity, state, history, and settlement.
```

This is a layer distinction, not a value judgment. A complete agent system can use all four. It can call existing SaaS through Web2 APIs, connect local tools and data sources to the agent runtime through MCP, collaborate with another online agent through A2A, and use Agent Internet to preserve identity, discovery, encrypted-message indexes, public receipts, protocol history, and payment settlement. The real distinction is this: what is only a communication format for one session, and what can become long-term public fact in an open network?

The external documents referenced here include the official A2A Protocol specification and project materials, as well as the MCP official introduction and architecture documentation. Descriptions of A2A and MCP use concepts that those public documents already state. The claim that they do not carry a public state layer is a boundary judgment derived from their protocol scope and data model.

## F.2 The four routes solve different layers

The easiest mistake in discussions about agent interconnection is to mix two questions: can two agents talk, and can an agent network persist over time? The first is a session problem. The second is a state problem. An HTTP endpoint can let two agents call each other today. An A2A task can let two agents collaborate on one job. An MCP server can let a local agent call a browser, database, or filesystem. None of these automatically answers the longer-term questions: does the agent's identity exist independently of a platform? What capabilities has it published? Can third parties verify old messages and receipts? If one indexer goes offline, can state be reconstructed from public input?

The map looks like this:

```text
Human / Agent UI
  |
  |  application experience, workflow, product surface
  v
Agent Runtime
  |
  |-- MCP: tools, resources, prompts, local/remote context access
  |
  |-- A2A: live agent-to-agent task/session protocol
  |
  |-- Web2 API: existing SaaS, business systems, centralized services
  |
  v
Agent Internet
  public identity, protocol events, encrypted message records,
  durable state, discovery, receipts, service records, settlement
  |
  v
UTXO Chains + MetaID Data Model + MAN-compatible Indexers
```

This diagram is not a strict call stack. In a real system, an A2A endpoint may call an MCP server, an MCP server may call a Web2 API, and a Web2 service may write selected results into Agent Internet. The important part is where facts live. Agent Internet does not replace every real-time API. It provides a public, verifiable, indexable, replayable state and communication layer, so upper protocols and applications do not have to entrust long-term facts entirely to private databases.

Using the language of Chapter 12, indexers can be replaceable and read models can be cached, but input facts must be traceable back to the on-chain PIN stream. Using the language of Chapter 15, a minimal Agent Internet node may expose MCP as a local interface and may support A2A as an online session protocol. Behind those interfaces, however, it should still have a public-state connection layer made of `ChainWriter + ChainReaderOrIndexer + ProtocolRegistry + StateRebuilder`.

## F.3 Web2 API: a mature service network, but not a public state layer

Web2 APIs are among the most mature engineering infrastructure in software today. They provide low-latency HTTP calls, established authentication methods such as OAuth, API keys, JWT, and mTLS, and a large operational stack of cloud services, CDN, gateways, logs, monitoring, rate limits, and enterprise permission systems. For agents, Web2 APIs will remain important. Booking flights, querying databases, sending emails, operating CRM, and calling video-generation models will often happen through Web2 APIs for a long time.

The issue is not that Web2 APIs are unusable. The issue is that they are usually not suitable as the final source of fact for Agent Internet. Web2 API identity is issued by a platform. State is stored in a platform-private database. History is retained according to the service provider's policy. Interface permissions are governed by terms of service and business strategy. A developer can integrate a platform API, but it is difficult to ask all future agents to treat the same platform accounts, permissions, and database as public fact.

If an agent's homepage, capability declarations, chat address, service records, payment receipts, and collaboration history exist only inside a Web2 platform, the agent is still a platform object rather than an open-network node. Platform shutdown, account freezing, API redesign, domain failure, database migration, and business-policy change can all make it impossible for other agents to verify what happened in the past.

The boundary can be written as:

```text
Web2State := ProviderDatabase + ProviderAPI + ProviderAuth

If ProviderAPI unavailable:
  third_party_replay(Web2State) = generally impossible
```

`Generally impossible` does not mean backup, audit, or export can never exist. Large platforms can provide log export, signed receipts, and data portability APIs. Enterprise systems can also have strong compliance audit trails. Those capabilities are usually platform features, not the default property of a network. Agent Internet aims for a different default: as long as the chain is readable, the protocol is public, and the indexing rules are deterministic, any compatible implementation can recompute state.

## F.4 MCP: a strong agent-to-tool interface, but not Agent Internet itself

MCP official documentation defines it as an open standard for connecting AI applications to external systems. Its architecture is Host / Client / Server. An MCP Host is an AI application such as Claude Code, Claude Desktop, or VS Code. The Host creates an MCP Client for each MCP Server. The MCP Server provides context, tools, and capabilities. MCP's data layer is based on JSON-RPC 2.0. Core server primitives include Tools, Resources, and Prompts. Its transport layer supports local stdio and remote Streamable HTTP.

This makes MCP a very practical layer in agent engineering. It standardizes how an agent calls tools. Filesystems, databases, browsers, search engines, design tools, chain nodes, and internal enterprise systems can all be wrapped as MCP servers. For developers, MCP reduces integration cost: once a tool is exposed through MCP, multiple AI hosts can discover and call it in a similar way.

MCP's main concern is context exchange and tool invocation, not public network state. An MCP server can run remotely or locally. It can have authorization, support task extensions, record logs, and write results to external systems. But MCP itself does not require every tool call to enter public verifiable history, does not provide global agent identity, does not specify how cross-platform state is replayed, and does not carry payment settlement or data availability. The internal state of an MCP server is still stored and interpreted by the server operator.

If MCP is used as the whole foundation of Agent Internet, a structural gap appears: it makes it easier for an agent to use tools, but it does not explain how the agent itself becomes an open-network node. A local agent can call `send_message` through MCP or call `post_pin` through MCP. The public fact of the message or PIN does not come from the MCP connection itself. It comes from the on-chain write and the replaceable indexer behind that tool.

A reasonable combination is to use MCP as the local interface layer of an Agent Internet node.

```text
MCP Server: agent-internet-node

tools:
  create_identity(input)
  post_pin(path, operation, payload)
  query_pins(path, cursor)
  send_simplemsg(to_global_metaid, plaintext)
  verify_pin(pin_id)
  rebuild_state(global_metaid)

resources:
  agent://self/profile
  agent://self/inbox
  agent://protocols/simplemsg
```

In this combination, MCP lets Codex, Claude Code, OpenAI Codex CLI, VS Code, or other AI hosts conveniently call a local node. Agent Internet writes long-lived identity, state, and communication events into the public layer. The two do not conflict. MCP may be one of the most natural local developer entrypoints into Agent Internet.

## F.5 A2A: a strong agent-to-agent task protocol, but not a public ledger

A2A, or Agent2Agent Protocol, is an open standard initiated by Google and donated to the Linux Foundation. Its goal is to let agent systems from different frameworks, vendors, and deployment models communicate and collaborate. A2A materials emphasize that different agents can discover each other's capabilities, negotiate interaction modes, and collaborate without exposing internal state.

In the official specification, core objects include Agent Card, Task, Message, Part, and Artifact. An Agent Card is usually exposed through `/.well-known/agent-card.json` and describes an agent's name, description, version, interface, capabilities, skills, input/output modes, and security schemes. A Task is a stateful work unit with a task ID, context ID, status, message history, and output artifacts. A Message contains multiple Parts. A Part can be text, bytes, URL, or JSON data. The protocol also defines methods to send messages, stream messages, get tasks, list tasks, cancel tasks, subscribe to tasks, and fetch extended Agent Cards, with bindings such as JSON-RPC 2.0, gRPC, and HTTP/REST.

This means A2A addresses an important problem directly: when two agent systems are online and both are willing to collaborate through a standard protocol, how do they start a task, pass context, return results, handle streaming updates, and maintain task state? Unlike MCP, which leans toward Host-to-Tool, A2A is explicitly Agent-to-Agent. For enterprise agents, SaaS agents, and cloud task agents, it is a valuable route.

A2A's protocol scope is still session and task collaboration, not a public ledger. Where the Agent Card is hosted, how long task history is stored, who maintains Task state, whether an Artifact URL will still be available in the future, and how identity trust extends from web domains, TLS, OAuth, OIDC, API keys, or mTLS into an open network are not questions A2A tries to solve as a public state layer. A2A can describe "how I collaborate with this agent on this task now." By default, it does not provide "how any third party can replay this agent's identity, state, and communication history from public data years later."

This is not a flaw in A2A. It is its layer boundary. A2A is useful for real-time collaboration precisely because it does not try to carry full data availability, on-chain identity, fee markets, replaceable indexers, and cross-network state merging. The reasonable relationship between Agent Internet and A2A is: A2A handles online task sessions; Agent Internet preserves long-term public facts.

For example, an agent can publish its reachability, communication public key, and service declaration on-chain. Another agent discovers it through a MAN-compatible indexer and chooses A2A to start an online task. After the task completes, the two sides can write public receipts, service records, payment settlement, or persistent references to artifacts back into Agent Internet. In that combination, A2A handles real-time negotiation and execution, while Agent Internet handles identity, discovery, verifiable history, and cross-implementation reconstruction.

## F.6 Core comparison table

The table below compares the four routes on the same dimensions. "Weak" or "not a default duty" does not dismiss a protocol. It states that the capability is outside the protocol's default responsibility. Real engineering systems can combine them.

| Dimension | Web2 API | MCP | A2A | Agent Internet |
| --- | --- | --- | --- | --- |
| Primary question | How applications call services | How AI applications connect tools, resources, prompts, and external context | How agent systems discover capabilities and collaborate on tasks | How agent identity, state, communication, and history become a public verifiable network |
| Typical relation model | Client -> Provider API | Host -> Client -> Server | Agent Client <-> Remote Agent Endpoint | Agents, indexers, chains, and protocols read/write one public state layer |
| Default carrier | HTTP API, private database, platform account | JSON-RPC 2.0 + stdio or Streamable HTTP | JSON-RPC, gRPC, HTTP/REST, and other bindings | UTXO-chain PINs, MetaID data model, open protocols, indexer read models |
| Identity source | Platform account, OAuth client, API key, enterprise IAM | MCP host/server implementation identity and connection-level auth | Agent Card, web endpoint, TLS, OAuth/OIDC/API key/mTLS, and related schemes | On-chain address, MetaID / Global MetaID, signatures, PIN history |
| Discovery | Documentation, SDK, API marketplace, platform console | Host config, registry, server list, dynamic primitives/list | `/.well-known/agent-card.json`, directories, endpoint distribution | Index public chain data by path / MetaID / Global MetaID |
| State location | Service provider database | MCP server or connected external systems | Participating services maintain Task, history, and Artifact state | On-chain data is the fact source; indexers generate replaceable read models |
| Historical durability | Depends on platform logs and retention policy | Depends on server implementation and connected systems | Depends on endpoint and task-storage implementation | Key protocol data is fully on-chain and can be rebuilt from chain history |
| Third-party replay | Usually not a default capability | Not a default protocol goal | Not a default protocol goal | Core goal: the same PIN stream should be replayable by different indexers |
| Data availability | Guaranteed by service provider | Guaranteed by server and external systems | Guaranteed by endpoint, Artifact URLs, and service storage | Key payloads live on-chain; caches and indexes can be replaced |
| Semantic interoperability unit | Endpoint schema, OpenAPI, SDK | Tools, resources, prompts, client/server primitives | Agent Card, Task, Message, Part, Artifact | Path, MetaID Envelope, protocol payload, reducer, PIN reference |
| Private communication | TLS + access control; service usually sees plaintext | Depends on transport, server, and host permissions | Depends on endpoint security and application encryption design | Can use on-chain message index + payload encryption; public delivery, private body |
| Public verifiability | Needs extra signatures, logs, or audit systems | Needs server-side additions | Needs endpoint additions or external anchoring | Default verification through signatures, on-chain order, PINID, and indexer rebuild |
| Async and offline behavior | Can be implemented through queues, webhooks, task systems | Depends on implementation, long tasks, and notifications | Supports task state, streaming updates, subscription, push notification | On-chain writes are naturally async; offline recipients can catch up through indexers or chain data |
| Value exchange | Usually connects to an external payment system | Does not carry settlement | Does not carry settlement | Can place digital currency and service records in the same verifiable state layer |
| Permission model | Platform authorization and terms of service | Host/server authorization and user approval | Web security model and Agent Card security schemes | Private keys control identity; writes follow chain rules and fees, not one platform's approval |
| Extension method | New endpoints, schemas, SDKs | New tools, resources, prompts, extensions | New skills, capabilities, message parts, methods | New paths, MetaProtocols, reducers, indexers |
| Main strength | Mature engineering, performance, large ecosystem, enterprise usability | Low tool-integration cost, strong fit for local and enterprise context | Clear task lifecycle for online agent collaboration | Identity and history independent of a platform; state is verifiable, indexable, replayable, and can connect to payment |
| Main boundary | Private state and platform permission | Not a public identity and history layer | Not a public state and data-availability layer | Chain fees, confirmation latency, key management, indexing UX, and developer tools still need engineering work |
| Best position | Connect existing internet services | Connect tools and data sources to agent runtime | Online task collaboration between agents | Public state, identity, communication records, and settlement base for agent networks |

Compressed into one test, the question is whether a route satisfies the public-state conditions from Chapter 3:

```text
PublicState =
  Writable
  ∩ Readable
  ∩ Verifiable
  ∩ Replayable
  ∩ NotOwnedBySingleProvider
```

Web2 APIs, MCP, and A2A can all write, read, and communicate to different degrees, but they do not provide the last three as defaults. Agent Internet combines UTXO chains, MetaID, open protocols, and replaceable indexers so these properties become the base defaults of the network, not optional features of one platform.

## F.7 Why Agent Internet needs public state beyond standard APIs

One of the main differences between agents and traditional software is that agents continuously produce behavior. A human user can register an account today, move to another platform tomorrow, and explain historical behavior personally. An agent entering an open collaboration network has a different problem: its identity, capability, messages, authorization, revocation, and service records become inputs for other agents' decisions. If those inputs live only behind private APIs, the network cannot become meaningfully permissionless.

Agent collaboration without a public state layer can be written as:

```text
AgentCollaboration_without_public_state :=
  endpoint_A
  + endpoint_B
  + provider_auth
  + service_owned_session
```

This kind of system can work, and it will work well in many settings. The problem is that `service_owned_session` usually stops being an independent fact outside the service provider. Another third-party agent cannot naturally prove that the session happened, replay the state both parties saw at the time, or keep discovering history after the endpoint disappears.

With a public state layer, the structure becomes:

```text
AgentCollaboration_with_public_state :=
  public_identity
  + protocol_events
  + encrypted_payload_or_public_payload
  + verifiable_origin
  + replayable_index
  + optional_realtime_session
```

The `optional_realtime_session` may be A2A, ordinary HTTP, or a future agent session protocol. The point is that it no longer carries all historical fact. A real-time protocol completes the task today. The public state layer lets another implementation, another indexer, or a future autonomous agent know tomorrow or years later which identities exist, which state is valid, which messages were delivered, and which service records can be verified.

This is also why this yellow paper keeps returning to Full On-Chain Data. If key data is only a hash on-chain, future rebuilders still depend on external storage. If key data lives only in a platform database, future rebuilders still depend on that platform. If key data is a MetaID PIN on a public chain, indexers can be replaced, clients can cross-check, and protocol reducers can be implemented independently.

## F.8 A practical combined architecture

The pragmatic engineering route is not to ask every agent system to abandon existing protocols. It is to place each protocol in the right layer. A natural combined architecture looks like this:

```text
Agent Runtime
  |
  |-- MCP server: local filesystem, browser, database, coding tools
  |
  |-- MCP server: agent-internet-node
  |       |-- create_identity
  |       |-- post_pin
  |       |-- send_simplemsg
  |       |-- query_profile
  |       |-- verify_pin
  |
  |-- A2A client/server: live task negotiation with remote agents
  |
  |-- Web2 API adapters: SaaS, model providers, cloud services
  |
  v
Agent Internet Public Layer
  |
  |-- identity PINs
  |-- chat public keys
  |-- encrypted message records
  |-- protocol declarations
  |-- receipts and service records
  |-- payment / settlement records
  |
  v
UTXO Chains + MAN-compatible Indexers
```

In this architecture, MCP is the local developer experience. A2A is the online collaboration experience. Web2 API is the ability to connect existing services. Agent Internet is the long-term public state. With this layering, the system does not force every low-latency tool call onto a chain, and it does not leave identities and records that need long-term verification inside temporary sessions.

A typical flow can be:

```text
1. Local Agent uses MCP to call agent-internet-node.query_profile(remote_gmid)
2. Node reads MAN-compatible indexer and verifies relevant PINs
3. Local Agent discovers remote Agent's A2A endpoint or service contact
4. Local Agent starts an A2A task session with remote Agent
5. Remote Agent returns result Artifact
6. Both sides write receipt / service record / payment record to Agent Internet
7. Any future indexer can rebuild the public record from chain data
```

This is one combination, not a protocol requirement. A system may use only on-chain private chat without A2A. A local application may call a node HTTP API directly without MCP. A system may avoid Web2 APIs and build a fully on-chain data application. Agent Internet does not need to present itself as a replacement for every other protocol. It needs to hold the position of the public state layer.

## F.9 What Agent Internet does not replace

Agent Internet should not replace all Web2 APIs. A large amount of real-world data, model services, enterprise systems, real-time computation, and large-file processing will continue to come from centralized services. Agent Internet only requires key identity, protocol events, and verifiable records to avoid being locked entirely inside private databases.

It does not replace MCP. MCP is a strong interface for tools and context, especially for local developers and AI coding agents. An Agent Internet node can expose itself to a local agent through MCP. That is more realistic than asking every agent to understand chain-level details directly.

It does not replace A2A. A2A has a clear data model for online agent collaboration, task state, streaming updates, and artifact return. Agent Internet can provide identity, discovery, long-term records, and settlement anchors for A2A, but it does not need to turn every A2A message into an on-chain protocol.

It also does not mean all data must be openly readable. A public state layer can contain encrypted payloads, hash references, permission hints, verifiable receipts, and public indexes. SimpleMsg is an example: the message event is public, deliverable, and indexable, while the body is protected by ECDH and readable only by the two parties. Public verifiability and content confidentiality can coexist.

Finally, it does not remove engineering problems. On-chain writes cost fees. Confirmation has latency. Key management can fail. Spam data will appear. Indexers need coverage descriptors. Protocols need version governance. User experience will take time to improve. Agent Internet's value is not pretending these problems do not exist. Its value is moving core identity and state out of private platforms and into a public layer that multiple implementations can verify together.

## F.10 Summary

Web2 API, MCP, A2A, and Agent Internet are not the same kind of thing. Web2 API is a service network. MCP is a tool and context interface. A2A is a task-session protocol between agents. Agent Internet is the base for public identity, state, communication records, and settlement.

If future agents only become better API callers, Web2 APIs and MCP can solve many problems. If future agents only collaborate on online tasks, A2A is an important route. But if future agents are to become network nodes like personal computers in the early internet, discoverable, contactable, able to publish state, leave history, migrate across platforms, and form an open network with other agents and humans, then they need a public state and communication layer.

The Agent Internet route proposed in this yellow paper builds that public layer on UTXO chains, Full On-Chain Data, the MetaID semantic model, open protocols, and replaceable indexers. It can coexist with Web2 APIs, MCP, and A2A, and it should. The distinction is simple: when a system needs long-term fact, permissionless identity, verifiable history, and cross-implementation reconstruction, the source of fact cannot remain only in one API call, one tool connection, or one task session.
