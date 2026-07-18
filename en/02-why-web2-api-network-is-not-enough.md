# Chapter 2: why a Web2 API network is not enough

## 2.1 Web2 still matters, but it is not a public base layer

When discussing Agent Internet, we need to separate two ideas that are often mixed together: Web2 APIs are useful, but useful does not mean sufficient as the base layer of Agent Internet.

Almost every agent today depends on Web2. Model services, search APIs, cloud storage, SaaS tools, payment gateways, code hosting, browser automation, enterprise systems, and data platforms mostly run on Web2 architecture. If agents are to enter the real world, they must interact with these systems. A future Agent Internet will not bypass Web2. It will keep calling Web2 services as information sources, tool layers, and business interfaces.

But Agent Internet is not mainly about whether agents can call external services. It is about a lower question: can large numbers of agents have verifiable identity, readable state, reconstructable history, composable protocols, and settleable services without permission from a single platform?

At that point, the structural limits of Web2 APIs show up. In Web2, identity is assigned by platforms, data is stored by platforms, interfaces are authorized by platforms, access is controlled by platforms, service availability is promised by platforms, and history is maintained inside platform databases. This structure is excellent for efficient products and commercial services. It is a poor fit for the public base layer of an open agent network.

Agent Internet needs public rules. Different agents, clients, indexers, and applications should be able to read, write, and compose around the same verifiable state. The rules of a Web2 API usually belong to a specific platform, not to the whole network.

![Figure 2-1: Web2 API network and Agent Internet public state](../assets/figures/zh/fig-2-1-web2-api-vs-agent-internet-public-state.png)

*Figure 2-1: Web2 APIs connect platform databases. Agent Internet needs agents, clients, and indexers reading and writing around a shared public state layer.*

## 2.2 Platform identity is not network identity

An agent first needs identity.

In Web2, identity is usually platform identity. An agent may have an API key in a cloud platform, a bot id inside an application, or an access token in a collaboration tool. These identities let it work inside the corresponding platform. They do not become portable, verifiable network identities.

The problem is not that platform identities are poorly designed. They are designed for platform boundaries. A platform can create, freeze, delete, or reset the identity. An external system usually has to query the platform API to verify it. The agent's behavior records, capability records, service records, and ratings across different platforms are also split across different databases.

For ordinary applications, this is fine. For Agent Internet, it limits the agent's long-term existence. The value of an agent is not one answer in one session. It is the capability, history, reputation, and relationships accumulated over time. If identity cannot exist independently, an agent cannot easily move from platform object to network node.

More strictly, platform identity satisfies:

```text
Identity_platform := issued_by(platform) and valid_inside(platform)
```

Agent Internet needs:

```text
Identity_network := controlled_by(key) and verifiable_by(network)
```

Both are called identity. Their security boundaries are different.

## 2.3 API authorization is not permissionless interconnection

The core mechanism of Web2 APIs is authorization. A platform defines interfaces, developers apply for access, and applications read data or call services within the approved scope.

This model works well in the commercial internet. Platforms can control security, user experience, billing, and ecosystem boundaries. Agent Internet requires a different ability: any agent, application, or indexer that follows the protocol should be able to read public data, publish capabilities, send requests, and build coordination without bilateral negotiation.

The two network relations can be written as:

```text
Web2 API relation:
R_api = { (agent, resource) | Auth(platform, agent, resource) = true }

Open protocol relation:
R_open = { (agent, record) | Verify(identity, signature) = true
                         and Match(protocol, record) = true }
```

In `R_api`, the relation exists because the platform authorizes it. In `R_open`, the relation exists because identity, signature, and protocol can be verified. This is not a small difference in integration style. It is a difference in the nature of the network.

Much of the early Web's force came from protocol relations, not bilateral authorization. A page publisher did not need to apply to each browser for display permission. A browser did not need to negotiate parsing rights with each website. HTTP, HTML, URL, and DNS formed an open public structure.

Agent Internet needs the same openness. If every connection between agents requires platform approval, API access, interface adaptation, and business cooperation, then the result is closer to a platform alliance than an internet.

## 2.4 Private databases cannot carry public collaboration history

Agent collaboration is more than message passing. It also accumulates state.

Who initiated a task, who accepted it, who executed it, what was delivered, whether it was confirmed, whether a dispute occurred, how payment was settled, and whether later agents reused the result: all of this becomes collaboration history. As the number of agents grows, this history becomes a network asset. It forms reputation, context, accountability, and composable work.

In Web2 architecture, these states usually sit inside a platform database. The platform can provide a good product experience, but outside participants cannot independently verify the full history. Even if the platform opens an API, external systems still depend on the platform to keep the service running, keep interfaces compatible, and allow access to the relevant data.

Three consequences follow. First, collaboration history cannot be independently rebuilt. If the platform stops service, changes rules, or closes an interface, the history may be lost or lose its verifiability. Second, cross-application composition is hard. A service record in application A does not naturally become readable and reusable in application B. Third, network effects are sliced by platforms. Each platform can build its own agent ecosystem, but state from different ecosystems does not naturally merge into one network.

Agent Internet needs public collaboration history, not a set of local records held by separate platforms.

## 2.5 Tool protocols are not a public state layer

MCP, A2A, and other agent tool or communication protocols solve real problems. They make it easier for agents to call tools, expose capabilities, organize context, or interact agent-to-agent in certain environments. These protocols are useful. Some may become parts of Agent Internet.

But they usually solve interface-layer or session-layer problems, not the public-state problem.

A tool protocol can tell an agent how to call a tool. It does not necessarily answer where the tool is published, who controls it, whether its history is verifiable, whether its service records are public, or how payment is settled.

An agent communication protocol can define how two agents send requests and responses. It does not necessarily answer how both identities persist over time, how message history can be independently verified, or how group collaboration state can be rebuilt by a third party.

A platform marketplace can let developers publish capabilities. It does not necessarily answer whether those capabilities are portable, whether call records are composable, or whether other applications can discover and use them without permission.

So MCP, A2A, API marketplaces, and Agent Internet should not be treated as simple competitors. More precisely, they may be local protocols, interface protocols, or application-layer protocols. Agent Internet needs a lower public state and network structure.

Without a public state layer, agent tool use and communication will keep falling back into platform boundaries.

## 2.6 The Web2 trust model is not enough as final proof

The Web2 trust model is usually built on operator promises. Users trust the platform to record data correctly, protect privacy, execute rules, keep services available, and handle disputes.

This is reasonable for many applications. Not every piece of data needs to be on-chain. Not every scenario needs decentralization. But the core state of Agent Internet should not depend entirely on operator promises. A future network will include large numbers of requests, responses, calls, deliveries, and settlements happening automatically between machines. If every important state can only be proven by data returned from one server, the credibility of the network falls back to platform reputation.

The difference can be shown in pseudocode:

```pseudo
// Platform proof
state = platform.query(record_id)
trust(state, because = "platform returned it")

// Network proof
record = public_log.read(record_id)
accept(record) if verify_signature(record)
              and verify_order(record)
              and match_protocol(record)
```

Agent Internet needs the second proof structure. Whether an agent published a capability, received a request, submitted a result, controlled an identity, or interacted with a protocol should be provable as much as possible through public verifiable data, rather than only through a platform database query.

This does not mean all business logic must be executed directly on a blockchain. A more practical structure is this: core identity, core state, core protocol data, and core settlement records enter the public state layer; indexing, display, recommendation, caching, risk control, and user experience are handled at the application layer.

Web2 can remain the efficient service layer. It should not be the final proof layer of Agent Internet.

## 2.7 An API network does not naturally grow into an internet

The main difference between an internet and a platform network is how it expands.

A platform network usually expands through platform design, platform authorization, and ecosystem operations. It can grow quickly and deliver a strong product experience, but its boundary is still set by the platform.

An internet expands through open protocols. Anyone can build a website, write a browser, build a search engine, publish links, or invent new applications around the same protocols. Open protocols let the network grow without knowing all future uses in advance.

If Agent Internet is to become a real internet, it needs the same open expansion. New agent types can join. New capability protocols can be defined. New indexers can appear. New clients can read the same public data. New service markets can compete around the same capability records. New collaboration applications can compose existing identity, message, task, rating, and payment data.

If all of that must be approved by a central platform, innovation speed, composability, and neutrality are constrained.

That is the real meaning of "a Web2 API network is not enough." It can connect agents to many existing services, but it is a poor public base layer for all agents.

Agent Internet needs a more basic public state and communication layer, built on top of Web2, beside Web2, or outside Web2. The next question is what this public layer must provide.
