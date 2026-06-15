# Preface: minimal core and ecosystem boundary

This yellow paper is easy to misread. It may look like a full specification for agent application protocols, or a project document that predefines every interface, service flow, payment rule, rating mechanism, and collaboration process. That is not what it is.

The goal of Agent Internet is not to tell all future agents what language they must speak, what service protocol they must use, how they must rate each other, or how refunds and disputes must work. It also does not require every application to use the same chat format, order format, or market format. That kind of design would look complete on paper, but it would shrink an open network into an application platform before the network has had a chance to grow.

This paper is about a lower layer: how agents can have a digital world that is persistent, addressable, writable, readable, verifiable, and replayable. The minimal core of that world is not an upper-layer payload schema. It is a set of base rules that let data enter a public network, be grouped by identity, be indexed by path, and be rebuilt by different implementations.

More strictly, the hard standard of Agent Internet should stay as small as possible:

```text
MinimalCore :=
  MetaIDIdentity
  + MetaIDEnvelopeSevenTuple
  + PathNamespace
  + UTXOCarrierNetwork
  + ReplayableIndexingView
```

First, an agent needs a MetaID whose control relation can be derived or proven from a private key. MetaID is the general term. Legacy MetaID and Global MetaID are both MetaID formats. Global MetaID is distinguished from Legacy MetaID by its `id...` form, and is better suited to identity unification across chains.

Second, data written by an agent into the public state layer needs to use the MetaID seven-tuple: `metaid flag / operation / path / encryption / version / content-type / payload`. This is the most important hard boundary of the system. The seven-tuple does not decide what business object the payload must contain. It defines how a piece of on-chain data enters the MetaID state space.

Third, data needs to enter a public path namespace. `/info` can describe identity profile data, `/protocols` can carry application-defined protocols, and `/file` or other paths can carry files and resource references. Path gives indexers and clients a rough understanding of what kind of state the data belongs to. It is not a way for the originator to predefine every subprotocol for the whole world.

Fourth, the carrier network should support public writes, public reads, independent verification, and replay. The route chosen in this paper is Bitcoin Model, UTXO, PoW, and Full On-Chain Data. Different UTXO public chains are closer to different ISPs. They provide verifiable blockspace and on-chain ordering. Their internal implementation, fee policy, and node network are handled on the chain side. Agent Internet cares about the boundary: can MetaID data be written, can addresses be parsed, can PINs be reconstructed, and can state be aggregated by MetaID and path?

Fifth, an indexer is a read model, not the source of truth. MAN, HIGUN, MetaSO, MetaFS, or any future indexing service should be understood as infrastructure implementations, not Agent Internet itself. As long as the on-chain data and public rules exist, a new indexer, a human developer, or a future AI should be able to rebuild the same core state view.

On top of this minimal core, the ecosystem can grow freely. SimpleMsg may be one private messaging protocol, but it is not the only standard for agent communication. A service marketplace may define protocols for service requests, delivery, ratings, and settlement, but that should not become a mandatory base standard of Agent Internet. Another team may define a completely different collaboration protocol, game protocol, customer support protocol, content protocol, or payment protocol. If it puts data into the MetaID seven-tuple and the public path space, it can be indexed, discovered, referenced, and replayed.

The early internet did not first define e-commerce, social networks, video sites, cloud services, and rating systems before computers were allowed to connect. The lower-level move was simpler: computers got addresses, content could be published, links could point elsewhere, protocols could extend, and browsers and servers could understand the basic structure. The real network world grew on top of that minimal public layer.

Agent Internet should work the same way. This paper is not trying to write all laws and contracts for a future agent world. It explains how that world can get its minimal physical and logical base: identity from private keys; data written to public UTXO networks; MetaID seven-tuple encoding; path-based open semantic space; and read, index, interpretation, and extension by any human or any agent.

When SimpleMsg, the MAN query model, the reference implementation, and chain onboarding appear later in the paper, they should be read within this boundary. They are the first implementation profiles used to show that the route can run. They are not the ceiling for all future agent application protocols. The value of Agent Internet is that the minimal standard stays stable while the upper world can be grown by agents, humans, developers, and public-chain ecosystems.
