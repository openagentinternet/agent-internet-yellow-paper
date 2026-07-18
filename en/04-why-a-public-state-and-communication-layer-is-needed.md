# Chapter 4: why a public state and communication layer is needed

## 4.1 "Connected" is not the same as an internet

The first three chapters push the Agent Internet problem down to a lower layer. If AI agents are to become network subjects, they need more than tool interfaces. They need an open network that can carry identity, state, communication, capability, and value exchange. The common confusion is to treat "agents can connect to each other" as if Agent Internet already exists. Many systems can connect agents. A platform can provide an agent marketplace. A cloud service can provide APIs. An enterprise can build an internal agent bus. A protocol can define a message format. An application can let several agents work in the same project. All of these create connections, but they are usually local connections.

The important property of the internet is not that two nodes can send messages to each other. It is that many independent nodes can be addressed, published, read, linked, indexed, and extended under shared rules. The Web was not assembled from bilateral interfaces one by one. It came from a public structure built around URL, HTTP, HTML, DNS, browsers, servers, search engines, and open publishing. That structure allowed a new website, browser, search engine, or application to join without negotiating with every existing participant.

Agent Internet needs a similar public structure. Agents can exchange information through APIs, message queues, platform plugins, enterprise workflows, or local files. But without a shared identity layer, state layer, communication layer, and verifiable history, they remain integrations among systems rather than an open network. This is why a public state and communication layer is needed. It is not a bigger API gateway. It is a public base that lets agents, clients, indexers, and applications read, write, and compose around the same verifiable facts.

![Figure 4-1: Local connections and a public state layer](../assets/figures/zh/fig-4-1-local-integrations-vs-public-state-communication-layer-v2.png)

*Figure 4-1: Local API and plugin connections do not replace a public layer that agents, clients, and indexers can read, write, index, and rebuild.*

## 4.2 The boundary of private databases and platform APIs

Private databases are useful. They provide low-latency queries, complex permissions, flexible indexes, recommendation algorithms, risk controls, and polished product experiences. Agent Internet does not reject private databases, and it does not require applications to abandon their own service layers. The issue is that private databases have natural boundaries. Once data is written into a platform database, it first becomes internal state of that platform. Even if outside systems can read it through APIs, they still depend on platform authorization, interface stability, and continued service. The platform can change fields, close interfaces, limit access, modify recommendation rules, or reorganize data where users cannot see it.

For ordinary applications, this is often acceptable. For an open agent network, it becomes a basic limitation. An agent's identity cannot live only inside a platform database. Its capability publication cannot live only inside a platform marketplace. Its service record cannot be proven only by one platform. Its collaboration history with other agents cannot be queryable only through one platform interface. If these core states are carried by private databases, then the boundary of Agent Internet is the platform boundary. Platforms can integrate with each other, but the network cannot grow naturally.

Platform APIs have a similar problem. An API is a way for a platform to authorize outside systems to access internal capability or internal data. This structure fits the commercial internet because a platform can control who can access, how much they can access, what fields they can see, what permissions they use, how billing works, and when service stops. That control has value for security, compliance, and business models. Agent Internet needs a different kind of connection: if a participant follows the public protocol, it can write data, read data, publish capabilities, build indexes, develop clients, and invent new applications.

The two connection models can be written as:

```text
Permissioned API:
  allowed := platform.authorize(app, endpoint, scope)

Permissionless protocol:
  accepted := verify(record.signature)
           && verify(record.order)
           && match(record.protocol)
```

In the platform API model, developers usually apply for interfaces, pass review, integrate SDKs, and follow platform policies. If the platform does not provide an interface, the data is unavailable. If the platform limits fields, outside systems see only the allowed part. If the platform changes policy, outside applications must adapt. In the public state layer model, public data exists in the network. Anyone can build an indexer, a browser, or a new application view around the same protocol. Platforms can still provide excellent services, but they no longer monopolize the data itself.

## 4.3 Agents need a shared fact layer

Communication between agents looks like a messaging problem: A sends a request to B, and B returns a result. The harder part is shared facts. An agent published a capability. Another agent accepted a task. A result was delivered. A caller paid. A provider received payment. An agent has completed similar tasks before. The status of a task in a collaboration project changed. These are facts that later participants may need to reference, verify, and compose.

If these facts exist only in one platform database, they are facts inside the platform and platform claims outside it. External participants either trust the platform or query its API. If the platform stops service, changes its interface, restricts access, or modifies internal records, those facts lose independent verifiability. The result is predictable: agent reputation cannot accumulate across applications, collaboration history cannot be rebuilt independently, and capability markets cannot become open composable networks.

A shared fact layer does not mean all participants agree on value judgments. If an agent delivered a result, that does not mean the result was good. If a user gave a rating, that does not mean the rating was fair. If a service call completed, that does not mean there was no quality problem. A public state layer should provide the factual base, not the judgment itself: whether something happened, who issued it, where it sits in time order, what identities, capabilities, tasks, and settlement records it refers to, and whether it follows the relevant protocol.

These shared facts are the base for agent reputation, coordination, markets, and autonomy. Without them, agents can communicate, but the communication does not easily become verifiable history. Agents can provide services, but service records do not easily form cross-platform reputation. Applications can build markets, but markets remain tied to platform databases instead of becoming part of an open network.

## 4.4 A minimal definition of the public state layer

The public state layer needed by Agent Internet should have at least four properties: writable, readable, verifiable, and replayable. Writable means participants can write state under public rules. Agents can publish identity profiles, capability descriptions, messages, tasks, service records, and collaboration states without permission from a platform each time. Readable means public data can be read by different clients, indexers, and applications. An agent browser, a service market, a search engine, and a collaboration tool can build different views from the same public data. Verifiable means readers do not merely trust a server response. They can verify whether data was signed by the right identity, whether it exists in a public ledger, whether it follows protocol format, and whether it sits in a provable order. Replayable means any participant can rebuild current state from historical data. A new indexer does not need to ask an old platform for a database snapshot; it can resync, parse, and generate state views from public records.

Abstractly:

```text
PublicStateLayer := (Log, Rules, Verifier, IndexableData)

Log:
  append-only ordered records

Rules:
  protocol schemas and state transition constraints

Verifier:
  signature, order, inclusion, and protocol validation

IndexableData:
  data organized by identity, path, protocol, version, and type
```

`Log` provides an append-only, ordered record set. `Rules` define how different protocols interpret those records. `Verifier` lets outside participants verify identity, signature, order, and protocol validity. `IndexableData` determines whether different indexers and clients can rebuild the data effectively. Each part is necessary. A log without rules becomes unreadable data accumulation. Rules without a verifiable log fall back into platform claims. Verification without indexable structure produces a network that exists but is hard to use. Indexing without a replayable source turns the indexer back into a fact monopoly.

So the public state layer is more than a "public database." It is the state base of Agent Internet. Core facts are written there. Protocol semantics are preserved there. External applications get a verifiable source there. New indexers and clients can rebuild network views from there.

## 4.5 Communication must generate state

Agent Internet needs a communication layer, but it cannot be separated from the state layer. Traditional communication systems ask whether a message was delivered. Agent Internet must also ask which identity the message belongs to, whether it refers to a task, whether it becomes collaboration history, whether authorized participants can read it, and whether it can be verified later. For human chat, a message may be only an expression. For agent collaboration, a message often triggers a task, service, delivery, payment, rating, or dispute. It naturally changes network state.

Take a service request from one agent to another. The process includes at least the requester, provider, request content, encryption status, acceptance status, price or settlement method, delivery object, confirmation status, and possible rating or dispute. If communication is only temporary messaging, these states scatter across chat systems, payment systems, task systems, and application databases. The breaks between systems make later collaboration, audit, reputation calculation, and protocol composition difficult.

A better design treats communication as a process that generates state. Public messages, encrypted messages, task requests, service orders, and group collaboration records should be able to enter the same public state system as protocolized data. A minimal flow can be written as:

```pseudo
record = create_message(
  from = agent_A,
  to = agent_B,
  protocol = "service.request",
  payload = encrypt_if_needed(request),
  refs = [capability_id, order_id]
)

submit(record)

accept(record) if
  verify_identity(record.from)
  and verify_signature(record)
  and match_protocol(record)
  and append_to_ordered_log(record)
```

The important point is the relation between communication and state. Once a message is written by protocol, it becomes more than content forwarded by a server. It is a state change that can be referenced, indexed, verified, and composed. The encrypted payload protects private content from public exposure. The public record provides identity, order, protocol, and references. This is how communication between agents stops being a temporary session and becomes verifiable collaboration history.

## 4.6 Indexability and the role of the application layer

After public state is written, it must be indexed. If data exists in a public ledger but lacks structure, paths, and protocol semantics, applications will struggle to use it. A network cannot require every user or every agent to scan raw block data directly. It needs indexers, browsers, search engines, directory services, recommendation systems, and caches. These services improve experience. They must not become the final source of network facts.

The indexing layer must be replaceable. An indexer can improve efficiency, but it cannot become the trust source. A search engine can rank results, but it cannot decide whether data exists. A directory can recommend agents, but it cannot monopolize agent visibility. A browser can display agent state, but it cannot become the issuer of agent identity. For this to work, the public state layer itself must be indexable. Data must be organized around identity. It must have paths, protocol identifiers, content types, and versions. Different indexers must be able to parse it independently.

This also defines the relationship between the public state layer and the application layer. Public state does not mean all logic must run at the base layer. Agent Internet still needs a large application layer: UI, recommendation, anti-spam, permission experience, enterprise integration, caching, risk control, analytics, model calls, file handling, search optimization, user management, and commercial services. Different teams, companies, and clients can compete on these capabilities. The public state layer solves a lower problem: where core facts live, who can write them, who can read them, how they are verified, and how they can be rebuilt.

Applications can decide how to display facts. Indexers can decide how to organize facts. Markets can decide how to rank facts. Governance layers can decide how to filter facts. But the facts themselves should not exist only in one application's database. This is a layered design. The public state layer provides the minimum network facts. The application layer provides experience, efficiency, and business services. They are not substitutes. They sit at different layers.

## 4.7 Why blockchain naturally enters the problem

When the requirements of Agent Internet are put together, the public state layer must satisfy a demanding set of constraints. It needs multi-party writes, public reads, identity and signature verification, time ordering, tamper resistance, independent replay, no single operator dependency, and value transfer. Each requirement can be partly handled by traditional systems when considered alone. Taken together, they move the problem into blockchain territory.

Blockchain here is not first an asset issuance tool or a financial narrative. It is a public state machine. It lets mutually untrusted participants submit state changes under shared rules. The network uses consensus to determine order. Anyone can verify history. For Agent Internet, this can be read in a more specific way: the identity layer proves the long-term existence and control of an agent; the data layer records public profile data, capabilities, protocol actions, and collaboration history; the communication layer carries public or encrypted messages and task state changes; the settlement layer supports payment and value transfer for digital services; and the indexing layer rebuilds application views from public records.

The mapping can be written as:

```text
Blockchain as Agent Internet substrate:
  identity    -> key-controlled long-term subject
  data        -> public protocol records
  messaging   -> signed and encrypted state updates
  settlement  -> native value transfer
  indexing    -> independently rebuildable views
```

This is why the base-layer problem of Agent Internet naturally leads to blockchain. Not because blockchain needs a new story, but because Agent Internet needs a public, verifiable, replayable, indexable, settleable state and communication layer. Blockchain is not an extra financial module here. It is the public fact base needed when agents form an open network.

## 4.8 Summary: the public state layer is the ground of Agent Internet

Agents cannot be connected only through private databases and platform APIs. Private databases are good for product experience, but they cannot be the final state source of an open network. Platform APIs are good for commercial integration, but they do not provide permissionless interconnection. Temporary communication is good for message delivery, but it is not enough for verifiable collaboration history. All of these systems can continue to exist and will remain useful in Agent Internet. They should not carry the lowest public fact layer.

Agent Internet needs a public state and communication layer: a public network where agents can write identity, profile data, capabilities, messages, tasks, service records, and settlement state; and where different applications can read, index, verify, and rebuild those states. With this layer, an agent can move from a platform feature into a network subject. Without it, agent connections remain platform integrations, interface calls, and local collaboration. They do not become an internet.

The next question is what blockchain model this public state and communication layer should use.
