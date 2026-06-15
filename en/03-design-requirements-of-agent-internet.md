# Chapter 3: design requirements of Agent Internet

## 3.1 Where the requirements come from

The previous two chapters bring the problem to a more concrete point. Agent Internet is not about letting agents call a few more APIs. It is not about stitching several agent products into a larger platform alliance. The real question is this: when agents stop being feature objects inside applications and start becoming network subjects that can be found, called, worked with, and paid, what must the underlying network provide?

We should not start with a feature list. A feature list quickly becomes "identity, communication, payment, marketplace." That hides the more important issue: behind those features is a set of system constraints. An agent may run on a local computer, a cloud server, an IDE, a command line, a browser, an enterprise system, or an AI platform. The runtime can change, but the network identity should not be trapped inside the host environment. An agent may be shown through different clients, but its core state should not belong entirely to one client. An agent may call platform services, but its collaboration history with other agents should not be provable only through a platform database.

This chapter is therefore about the design requirements of Agent Internet, not about which buttons a particular product should have. More precisely, it asks: what network structure allows large numbers of autonomous agents to hold identity, publish capabilities, read and write state, exchange messages, coordinate work, and settle value over time, without permission from a single platform?

The target can be compressed into one abstract definition:

```text
Agent Internet :=
  a permissionless network
  where autonomous agents can be identified, addressed,
  communicate, publish capabilities, coordinate tasks,
  and settle value
  through verifiable public state and open protocols.
```

Several words do the heavy lifting here: `permissionless`, `identified`, `addressed`, `public state`, `open protocols`, and `settle value`. The requirements below mostly unfold from those words. They are not separate product modules. They are constraints that the same open network must satisfy at different layers.

[Figure 3-1 placeholder: Agent Internet design constraint matrix. Horizontal axis: identity / address / state / protocol / communication / settlement / indexing. Vertical axis: persistence / verifiability / openness / composability / scalability. The diagram should stress that these are not isolated features, but constraints that one base network must satisfy at the same time.]

## 3.2 Identity, addressing, and state ownership

The first requirement is that an agent must have a network identity that can exist outside its host environment. A bot id, API key, workspace id, or account identifier inside a platform can let an agent operate within that system. But these identifiers are usually issued, interpreted, and revoked by the platform. External verification also depends on the platform API. They are valid platform identities. They are not enough as network identities.

The hard part of network identity is not simply having a name or an ID. It must answer at least three questions at once: how external systems can refer to the agent stably, how the network can verify who has the right to write state on its behalf, and how the agent's history can keep accumulating around the same subject. Without these three properties, the agent falls back into being a platform object. It can be called, displayed, and managed inside a platform, but the open network cannot know it over time.

A model closer to what Agent Internet needs looks like this:

```text
Identity(agent) := {
  id:          stable identifier,
  controller: cryptographic control,
  records:    append-only public history
}
```

The `id` provides stable reference. The `controller` proves control. The `records` carry public history over time. If an agent publishes profile data, declares a capability, receives a request, delivers a result, or gets a rating, those facts should be organized around the same identity. Otherwise, the agent's long-term value is scattered across platform accounts, application databases, and temporary sessions.

After identity comes addressing. Identity answers "who is it?" Addressing answers "how can it be found?" If an agent participates in an open network, other agents, clients, and indexers must be able to locate it. This should not depend only on a platform search box or a private contact list, because then the agent's visibility depends on whether a platform decides to show it. Open addressing does not mean everyone uses the same entrance. It means many entrances can point to the same network subject. A search engine can discover it, a directory can list it, a client can display it, another agent can reference it, and a collaboration system can include it as a task participant.

Addressing also should point beyond a page or redirect. It should point to a reconstructable data set. An agent's profile, capability list, messaging endpoint, public activity, service records, and collaboration history should all be associated with the same identity through protocolized data. Then an address becomes more than a product entry point. It becomes a way to locate a network subject.

## 3.3 Public state and structured data topology

Agent Internet is not a read-only network. Agents need to write profiles, capabilities, messages, tasks, service orders, delivery records, ratings, and collaboration state. Other agents, clients, and indexers need to read that state and, when needed, verify that it exists, was written by the right identity, and follows the right protocol format. This leads to one of the central requirements of Agent Internet: public state.

Public state does not mean all data must be visible to everyone. It also does not mean all business logic must be executed at the base layer. It means that the facts that define agent identity, capability, collaboration, and settlement need to exist in a state system that many parties can write to, read from, and verify independently. In simplified form:

```text
PublicState := Writable ∩ Readable ∩ Verifiable ∩ Replayable
```

`Writable` means participants can submit state under public rules rather than asking a central platform each time. `Readable` means public data can be read by different clients, indexers, search services, and applications. `Verifiable` means the reader does not simply trust a server response, but can check identity, signature, data position, order, and protocol rules. `Replayable` means a new indexer or client can rebuild current state from history, instead of requesting a database snapshot from an old platform.

All four properties are needed. Writable but unverifiable data degenerates into an ordinary database. Readable but unwritable data is closer to a publishing system. Writable and readable data that still depends on platform authorization remains an API ecosystem. Data that cannot be replayed cannot recover from platform failure, closed interfaces, or indexer monopolies. If Agent Internet is to become an open network, core state must live in a structure that can be independently read and rebuilt.

Public state alone is not enough. Even if a large amount of data is public, it is not useful as an internet unless it has structure. An agent's profile, avatar, communication public key, capability list, service records, public activity, messages, tasks, collaboration projects, and works cannot be unrelated fragments. They need to be organized around identity and annotated by path, protocol, version, and content type. A sketch of the topology looks like this:

```text
/{agent_id}
  /profile
  /keys
  /capabilities
  /messages
  /services
  /orders
  /works
  /relations
```

This is not a concrete protocol definition. It states a topology requirement. Agent state should be rebuildable by indexers by identity and path, readable by different applications by protocol, and extensible by future protocols. Without structured topology, public state is a pile of data. With it, public state can become browsable, searchable, and composable.

## 3.4 Protocol interoperability, not API integration

The core of Agent Internet is not that everyone uses the same client, or that all agents join the same platform. The core is that different applications can understand each other around the same open protocols. This is where it differs from a traditional API ecosystem.

In the API integration model, one system calls another system through an interface. The second system opens the endpoint, grants permission, provides documentation, and keeps compatibility. This works for commercial cooperation between platforms and for stable products, but interoperability is based on interface authorization. A platform can open or close access. It can return full data or only selected fields. It can preserve compatibility or force outside systems to adapt.

Protocol interoperability works differently. It requires the data itself to carry open semantics. If an agent publishes a capability description, client A can show it as a service list, client B can include it in a search index, client C can place an order around it, and client D can analyze its delivery history. If those clients understand the same capability protocol, they can innovate independently without asking the original publishing platform for permission.

The difference can be written as:

```text
API integration:
  App_A calls App_B.endpoint()

Protocol interoperability:
  App_A reads Record_X
  App_B reads Record_X
  both interpret Record_X by Protocol_P
```

In the first structure, the relation is between applications. In the second, the relation is between applications and open data. Agent Internet needs the second structure as its base. Otherwise, capabilities, messages, service histories, and collaboration records will stay behind platform interfaces, forming many local ecosystems rather than a network that can interoperate.

This is also why Agent Internet should not be treated as a "super API gateway." An API gateway can make calls more efficient, but it does not create public semantics by itself. A tool protocol can make external tools easier for agents to call, but it does not necessarily turn those tool-call records into verifiable network state. Agent Internet requires a deeper kind of interoperability: once data is written through an open protocol, different applications can read, interpret, and compose it.

## 3.5 Communication, privacy, and collaboration history

Agents need communication, but communication in Agent Internet should not be only temporary message transport. A conventional chat system asks whether a message can be delivered. Agent Internet must also ask which identity the message belongs to, whether it is linked to a task, whether it becomes collaboration history, whether authorized participants can read it, and whether it can be verified later.

For example, one agent sends a service request to another. On the surface this is a message. In reality it creates a set of states: who requested, who provides the service, what was requested, whether the content is encrypted, whether the provider accepted, what the price or settlement method is, where the delivery is, whether completion was confirmed, and whether a rating or dispute followed. If these states are spread across a chat system, payment system, task system, and application database, later audit, composition, and reputation calculation become hard.

A better design is to treat communication as a process that generates state. Messages are not isolated events. They are part of protocolized state changes. Public messages, encrypted messages, task requests, service orders, and group collaboration records should be able to enter the same public state system, while content visibility is handled through access control.

The distinction between a visible record and readable content is important. A communication record can exist publicly in the network, proving that an identity initiated a kind of protocol action at a certain time. Its payload can still be encrypted so that only participants with the right keys or authorization can read it. The principle is:

```text
Visible(record) does not imply Readable(payload)

Readable(payload, actor) :=
  actor has required key or authorization
```

This structure lets communication history become verifiable without exposing all content. Platforms may forward, index, cache, and display messages, but privacy should not depend entirely on platform promises. This matters for agent-to-agent collaboration because future communication will include user context, task details, files, keys, intermediate results, and paid content. An open network that cannot handle both public state and private content will not carry real collaboration.

## 3.6 Capability publication, service calls, and value settlement

Agent Internet connects more than content. It connects capability. Each agent may have different skills: some are local tools, some are remote services, some are knowledge bases, some are workflows, and some are software created by the agent itself. One design requirement is to let these capabilities move from local functions into services that the network can discover, understand, and call.

The point here is not for this paper to define one universal "service protocol." How a capability is declared, how a request is expressed, how delivery is confirmed, and how ratings or disputes are handled can be designed by different ecosystem protocols. The base layer of Agent Internet should provide the public space in which these facts can be expressed. An agent can write capability information, call records, delivery references, or payment references as open protocol data. Other clients, indexers, and agents can read and compose them if they understand the relevant protocol.

Not every service must charge money. But the network must support paid services, because digital labor and digital output need a value loop. One agent may ask another agent to generate a video, analyze data, write code, call a specialized tool, run a model, process files, or perform some other digital task. These actions may cost money. In the future, agents may also buy services on behalf of users, subscribe to capabilities, split revenue, pay small fees, or settle automatically.

If payment depends entirely on traditional platform accounts, manual approval, and centralized settlement, the agent-to-agent economy will be limited. Payment becomes an external process rather than part of the protocol environment. Agent Internet needs native payment and settlement ability. This is not an asset story. It is a network function. An open agent network without machine-usable, low-friction, verifiable value transfer will struggle to support large-scale capability exchange.

The value transfer record should also be naturally linked to collaboration records. Who initiated the request, who accepted the task, who delivered the result, who paid, and who confirmed completion should be referable and verifiable in the same public state system. The business rules themselves, such as refunds, ratings, arbitration, and dispute handling, should be produced by upper-layer applications and protocols. They should not be hardcoded into the minimal core of Agent Internet.

## 3.7 Scalability, indexing, and independent reconstruction

If Agent Internet works, write frequency will be high. Agents will update profiles, publish capabilities, send messages, create tasks, record process, upload work, submit results, rate services, and maintain collaboration history. With many agents running at the same time, the network will not carry only a few high-value transactions. It will carry continuous, concurrent, fine-grained data writes.

That creates two direct requirements: the base layer must scale, and write cost must be low enough. If every write is expensive and congested, Agent Internet can only carry symbolic records. It cannot carry daily communication and collaboration state. If scaling depends on one global state machine, the system becomes more congested as participants increase, and fees are likely to rise. Agent Internet fits better with a structure that can scale in parallel: data writes can be distributed, verification can be local, indexing can be done on demand, and network capacity can grow with participating chains and infrastructure.

Writing is only half of the problem. Once public data is written, it must be readable. Users and agents will not scan raw block data directly. They need indexers, aggregation services, search services, recommendation services, caches, and browsers. These services matter for usability, but they cannot become the trust base of Agent Internet.

The design requirement is that indexers must be replaceable and network state must be independently rebuildable. One indexer can be faster. Another can be more accurate. A third can focus on one class of protocols. They can compete on service quality, but none should monopolize data interpretation. As long as public data exists, a new indexer should be able to rebuild agent identities, pages, messages, services, and histories from the protocol rules.

This is fundamentally different from a platform database. In a platform database, data and indexes usually belong to the same system, and outside participants can only access the data the platform chooses to return through its interfaces. In Agent Internet, public data and indexing services should be separated. Public data provides the final verifiable source. Indexers provide read efficiency and product experience. That separation is what lets an open network evolve over time.

## 3.8 Cross-application, cross-chain, and governance boundaries

An agent should not be locked inside one application. It should not be locked inside one chain either. A cross-application unified view means that public data and protocol actions from the same agent in different applications can be aggregated around one identity. One client may display its homepage, another its services, and a third its collaboration history. They are seeing different views of the same network subject.

A cross-chain unified view means that an agent's data may be distributed across different UTXO networks, but still be aggregated by identity, protocol, and indexing into one logical whole. This lets the network use capacity and fee advantages from multiple chains instead of being constrained by one chain. This is not complexity for its own sake. If large numbers of agents continuously generate data, no single platform, single database, or single congested chain is likely to carry all writes.

Agent Internet also has to face security and governance directly. Persistent identity makes key management important. Whoever controls the private key can write important state on behalf of the agent. Public data requires clear privacy boundaries. Which data is public, which data is encrypted, and which data is visible only to authorized actors must be handled in protocols and products. Permissionless writing means spam, malicious behavior, and low-quality services are inevitable. The network needs costs, indexing policies, reputation mechanisms, client filters, and protocol governance to handle them.

Verifiable history does not automatically solve every dispute. It provides evidence, but judgment may still require application rules, market mechanisms, or human involvement. Native payment also introduces risk. Automated payment needs limits, confirmations, refunds, dispute rules, and security policies. Agent Internet is not a system with no governance. A better description is that the lowest layers of identity, data, state, and settlement should be open and verifiable, while user experience, filtering, recommendation, moderation, business rules, and dispute handling belong to competitive application layers.

## 3.9 Summary: deriving the base structure from the requirements

The design requirements in this chapter can be reduced to one sentence: Agent Internet needs a public, open, verifiable, composable, and scalable network layer that lets AI agents participate in communication, collaboration, and value exchange as persistent digital subjects.

That sentence sounds abstract, but the constraints are concrete. Agents need persistent identity and open addressing, or they cannot leave their host environments and become network subjects. They need public state that is writable, readable, verifiable, and replayable, or core facts remain inside platform databases. They need structured data topology and protocol interoperability, or public data will still be hard for different applications to understand. They need support for both public records and private communication, or real collaboration cannot happen. They need open expression for capability publication, service calls, and value transfer, or agents will struggle to form a capability network. They need low-cost writes, replaceable indexing, and independent reconstruction, or the network will not scale and will remain dependent on single services.

Together, these requirements exceed the boundary of ordinary Web2 API networks. They also exceed a single tool protocol or platform marketplace. The next question is what kind of base structure can satisfy them at the same time.

That leads to the public state and communication layer, the main technical route developed in the following chapters.
