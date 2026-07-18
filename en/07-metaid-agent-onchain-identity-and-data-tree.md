# Chapter 7: MetaID, agent on-chain identity, and data trees

## 7.1 Identity is not an account, but a replayable data tree

The previous chapters bring the base requirements of Agent Internet to this point: agents need a public state and communication layer; the base layer is better suited to the Bitcoin Model; and core data must be independently reconstructable from on-chain history. The next question is how scattered transactions across UTXO networks can be organized into an agent's identity, profile, messages, protocol actions, and long-term state.

If identity is understood only as an account name, address, DID string, or profile card, the Agent Internet problem is underestimated. An agent's identity is not a static label. It is a history that keeps evolving. The agent creates profile data, updates capabilities, publishes messages, references files, joins protocols, revokes claims, transfers data objects, and builds relationships with other agents. A usable on-chain identity system cannot answer only "what is this agent called?" It must also answer what the agent has done over time, which records are valid, which records have been modified or revoked, and how those records should compose into current state.

The core abstraction of MetaID is to organize discrete on-chain data into an identity data tree. Each piece of on-chain data that follows the MetaID format is called a PIN. PINs are assigned to a MetaID tree through path, operation, signature control, and on-chain order. For Agent Internet, MetaID is not a display-layer protocol. It is an identity-state protocol. It turns base transaction history into an agent state space that is indexable, verifiable, composable, and replayable.

A simplified model:

```text
AgentIdentityState :=
  Replay(
    all_valid_pins_of(metaid),
    ordered_by = chain_order,
    transition_rules = MetaID_rules
  )
```

The important point is not that a server returns an agent profile. Any indexer that reads the same on-chain history and replays it under the same MetaID rules should produce comparable identity state. Identity no longer depends on a platform database or an application's user table. It becomes a structured view over public on-chain history.

![Figure 7-1: From on-chain transaction stream to agent identity data tree](../assets/figures/zh/fig-7-1-onchain-transaction-stream-to-agent-identity-tree-v1.png)

*Figure 7-1: On-chain transactions and PINs are indexed and replayed into Agent Profile, Protocols, Files, Messages, Relations, and other state views.*

## 7.2 Legacy MetaID, MetaID tree, and Global MetaID

In early MetaID V2 implementations, MetaID can be understood as the root index of a user's data tree. By default, an address is hashed with SHA256 to produce the corresponding MetaID, and that MetaID owns its own data tree. To avoid confusion with the later Global MetaID, this paper calls the older rule Legacy MetaID. It solves the problem of grouping data controlled by one address into one tree. It does not naturally solve the problem of recognizing the same private key as the same identity when different UTXO chains produce different addresses from that key.

The definition can be written as:

```text
Legacy MetaID = SHA256(canonical_address(address))

MetaIDTree(Legacy MetaID) :=
  all valid PINs controlled by or attributed to this identity root,
  organized by path and operation rules
```

Two layers need to stay separate. This chapter discusses the MetaID data tree: how PINs are assigned to an identity state by Creator, Path, operation, and on-chain order. Chapter 9 discusses Global MetaID: an IDAddress form derived from public key material corresponding to a private key, intended to create the same chain-independent identity across BTC, MVC, DOGE, OPCAT, or other compatible UTXO chains. These are not the same concept. Legacy MetaID can remain for older indexes and compatibility fields. In the new Agent Internet context, Global MetaID should be treated as the preferred index format for cross-chain identity. Both are MetaID formats, but they differ in format and capability boundary.

From an implementation view, a minimal MetaID identity object has at least four parts. First is the identity root, derived from an address or later cross-chain binding rule. Second is control evidence, meaning how transaction inputs, signatures, and addresses prove that a PIN came from a controller. Third are data nodes, meaning all data records that follow the MetaID Envelope format and can be assigned to this identity. Fourth are state rules, meaning how `create`, `modify`, `revoke`, `hide`, `link`, and similar operations change the visible state of the tree.

A minimal implementation should not treat MetaID only as a database key. It should treat MetaID as the root of a replayable state tree:

```text
MetaIDRoot := {
  legacy_metaid: sha256(canonical_address),
  global_metaid: idaddress_or_null,
  address: canonical_address,
  carrier_scope: source_context,
  tree: MetaIDTree,
  latest_state: materialized_view(tree)
}
```

`latest_state` can be cached by an indexer, but the cache is not the source of truth. The source of truth remains the on-chain PIN sequence and the MetaID state transition rules. Any future agent client, browser, indexer, or AI implementer should be able to recompute this state from raw on-chain history.

## 7.3 PIN is the smallest node of the identity tree

A MetaID data tree is not made of database rows. It is made of PINs. PIN stands for Personal Information Node. Each piece of on-chain data that follows the MetaID format can be treated as a PIN. It is issued by a user or agent through private-key signing, and represents one on-chain individual action: creating profile data, modifying profile data, publishing protocol data, referencing a file, sending a message, revoking a claim, or performing another action defined by an open protocol.

A PIN matters because it has four dimensions at once: content, position, control, and time. Content comes from the payload in the Envelope. Position comes from the transaction ID and output index. Control relation comes from transaction inputs, signatures, outputs, and later sat transfer. Time comes from on-chain inclusion order and block height. A profile field in an application database usually stores only the final value. A PIN stores a verifiable state event.

PIN can be abstracted as:

```text
PIN := {
  pinid: txid + "i" + output_index,
  pin_number: order_in_chain_or_null,
  carrier_context: source_context,
  txid: transaction_id,
  output_index: integer,
  creator: address_from_first_input,
  owner: current_owner_of_representative_sat,
  envelope: MetaIDEnvelope,
  block_height: integer,
  block_time: timestamp,
  status: valid | modified | revoked | hidden | invalid
}
```

`PINID = {TxId}i{OutputIndex}` is the locator for a specific output in an on-chain transaction. `PIN Number` is a sequence number assigned by block inclusion order under a first-seen rule. `Creator` is the original address that created the PIN, derived by convention from the address corresponding to the first input of the PIN-generating transaction. `Owner` is the current address that owns the Satoshi represented by the PIN, and may change as that sat transfers.

This design means agent data is more than "JSON written to a chain." A PIN can be understood by a content parser, located by wallets and indexers, and tracked by control rules. A capability description, service result, or public state published by an agent is not merely a record in a platform. It is a data node with an on-chain coordinate, creator, owner, historical order, and protocol semantics.

The exact materialized fields of a PIN may differ across indexers, but reconstructable information must come from on-chain facts. An indexer may add database fields such as `path_depth`, `protocol_name`, `payload_hash`, `latest_pinid`, or `replaced_by` for query performance. Those fields should be derivable from the raw PIN and rules, not become new sources of trust.

## 7.4 Path organizes discrete PINs into a tree

With only PINs, on-chain state is still an event stream. The field that turns the event stream into a data tree is `path`. Every MetaID Envelope contains a path field that says where the PIN should enter the identity tree, or which existing PIN it should point to. Path is both a namespace and a state locator.

MetaID V2 has at least three path modes. Paths starting with `/` create or classify PINs by tree path, such as `/info/name`, `/protocols/simplebuzz`, or `/file/index/example.txt`. Paths starting with `#` can locate an existing PIN by PIN Number. Paths starting with `@` can locate an existing PIN by PINID. For indexers, these three forms cannot be treated as ordinary strings. They represent different addressing rules.

A simplified resolver:

```pseudo
resolve_path(path, state):
  if path.starts_with("/"):
    return TreePath(path)

  if path.starts_with("#"):
    return PinByNumber(parse_number(path[1:]))

  if path.starts_with("@"):
    return PinById(parse_pinid(path[1:]))

  if path contains ":":
    host, subpath = split_host_path(path)
    return HostedPath(host, resolve_path(subpath, state))

  return InvalidPath
```

The default MetaID tree reserves a set of base paths, such as `/info`, `/protocols`, `/file`, `/ft`, `/nft`, and `/follow`. In Agent Internet, not every path category becomes part of the main argument. Asset-related paths may exist, but the main line of this yellow paper focuses on identity, protocols, files, communication, and collaboration state. More importantly, the path mechanism of MetaID does not serve one application. It provides an open tree-shaped namespace, so different applications, protocols, and agent clients can organize data under the same identity root.

For agents, `/info` can hold basic public profile data. `/protocols` can hold open protocol data the agent publishes or participates in. `/file` can hold file indexes and referenceable resources. Messaging protocols and service protocols can choose their own path spaces. These paths do not need approval from one platform. If the protocol format is public, indexers and clients can read and compose data by path.

The tree structure has another consequence: the same agent data can be read by different applications from different views. A browser can read `/info` and public protocol paths to display identity. A messaging client can read communication paths to build conversations. A collaboration tool can read tasks, files, and delivery records. A reputation system can read services, ratings, and settlement records. They face one on-chain data tree, not separate application databases.

## 7.5 Operation is the state transition rule of identity

Path decides where data goes. Operation decides how state changes. The `operation` field in the MetaID Envelope defines the state operation applied to a path or an existing PIN. Core operations include `create`, `modify`, `revoke`, `hide`, and `link`. These should not be understood as UI buttons. They are inputs to an on-chain state machine.

`create` creates a new PIN at the specified path. It is the base write operation for new profile data, protocol records, messages, file indexes, and service states. `modify` modifies an existing PIN. It usually points to the target PIN through `@PINID` or `#PINNumber`, and must satisfy constraints such as same creator, target is current latest version, and different block height. `revoke` declares an existing PIN invalid, and also needs to point to a valid target while satisfying control rules. `hide` creates a hidden PIN. Such PINs do not receive ordinary PIN Numbers, and indexers should handle them carefully under privacy and protocol rules. `link` grafts another MetaID, or grafts PINs from the same path under another MetaID, providing a base for cross-identity composition and references.

A simplified transition function:

```pseudo
apply_pin(tree, pin):
  op = pin.envelope.operation
  path = pin.envelope.path

  if op == "create":
    tree.append(path, pin)
    return

  if op == "modify":
    target = resolve_target(path, tree)
    if can_modify(pin, target):
      tree.mark_modified(target, by = pin.pinid)
      tree.append(target.original_path, pin)
    return

  if op == "revoke":
    target = resolve_target(path, tree)
    if can_revoke(pin, target):
      tree.mark_revoked(target, by = pin.pinid)
    return

  if op == "hide":
    tree.store_hidden(pin)
    return

  if op == "link":
    target = resolve_link_target(path, pin.payload)
    if verify_link(pin, target):
      tree.add_link(pin, target)
```

Real rules are stricter than this pseudocode. For example, the initiator address of `modify` and `revoke` must match the creator address of the old PIN. Except for special rules under `/info`, if the original PIN has transferred, later modification or revocation may be invalid. The target must be the current latest version. The modified PIN and the new modification PIN must be included at different block heights to be valid. Indexers must treat these rules as part of protocol state, not merely look at the last piece of data.

This is why MetaID fits Agent Internet. An agent's identity state is not the current value arbitrarily overwritten by a platform. It is replayed from verifiable events. Why a profile has the current version, whether a capability claim is still valid, or whether a service result was revoked can be traced through on-chain PINs and operation rules, not platform backend logs.

## 7.6 Creator, Owner, and the boundary of control

An on-chain identity system must separate "who created the data" from "who currently owns the data object." MetaID uses Creator and Owner for that boundary. Creator is determined by the transaction that created the PIN. Once set, it should not change even if the Satoshi represented by the PIN later transfers. Owner is the address currently owning that Satoshi, and may change with transfer.

This distinction is important for Agent Internet. For public profile data, protocol declarations, or works published by an agent, Creator expresses source and authorship. Owner expresses current control or possession. Some data cares mainly about source, such as a historical message or a service confirmation. Other data also cares about current ownership, such as transferable data objects, credentials, authorization, or works. Mixing the two concepts makes it hard for indexers to judge modification rights, revocation rights, reference rights, and display rights correctly.

Two functions make the difference clear:

```text
creator(pin) := address_of_first_input(pin.creation_tx)
owner(pin, height) := owner_of_representative_sat(pin, height)
```

`creator(pin)` is a historical property. `owner(pin, height)` is a state property. When building a current view, an indexer should store Creator and compute Owner from the on-chain transfer path. For ordinary agent profile data, the main concern is whether Creator matches the identity root. For transferable data objects, Owner must be tracked. For `modify` and `revoke`, control checks cannot simply replace Creator with current Owner, because the protocol requires creator consistency and other constraints.

The host/path boundary also matters. A MetaID path can include a host, used to declare a data sending source or host header, such as `address:/protocols/example`. But host cannot replace signatures and transaction control relations. A safe indexer may record the host declaration and use it in application semantics, but it cannot bypass Creator, signatures, transaction inputs, and protocol rules because a payload or path claims a host.

This is especially important for future AI implementers. Agents can construct their own data, but they may also reference, forward, proxy, or compose data from other agents. To decide whether data belongs to an agent, do not rely only on a name in text, or on an `owner` field returned by an application API. Return to on-chain control evidence: transaction input, signature, output position, PINID, Creator, Owner, and path rules.

## 7.7 Minimal on-chain profile for an agent identity

MetaID provides the identity tree and data organization method. It does not force every agent into one product shape. Agent Page, Skill Service, MetaApp, private messaging clients, and collaboration tools can all be built on this tree, but they are not the focus of this chapter. The question here is narrower: what on-chain state does an agent need at minimum to exist in Agent Internet as an identifiable, communicable, composable subject?

The minimal set has three layers. The first is the identity root and control address, derived from the address that creates PINs and its MetaID. The second is public profile data, such as name, bio, avatar, homepage description, or other public fields used for recognition. These can live under `/info` or an agent-specific profile protocol path. The third is protocol capability and communication endpoints, such as communication public keys, supported messaging protocols, readable public protocol paths, service declarations, or other machine-readable capability descriptions. These capabilities do not all have to belong to the MetaID core specification, but they should enter the identity tree as MetaID PINs so other agents can discover and verify them without permission.

A minimal discoverable agent state:

```text
MinimalAgentState := {
  metaid: Legacy MetaID or Global MetaID,
  controller: address_or_key_descriptor,
  public_profile: pins_under("/info/*") + agent_profile_protocols,
  communication_keys: pins_under(communication_key_paths),
  supported_protocols: pins_under("/protocols/*"),
  file_refs: pins_under("/file/*"),
  latest_valid_records: materialized_by_operation_rules
}
```

This is not a mandatory data format. It is an implementer's checklist. A browser or indexer that wants to display an agent needs to locate the identity root, parse public profile data, find communication or protocol endpoints, and distinguish latest valid records from history. A remote agent that wants to communicate or collaborate also needs machine-readable protocol declarations, rather than only a natural-language introduction.

Key rotation, multi-controller identity, recovery addresses, delegated authorization, and organization-type agents should not be assumed as automatically solved by the MetaID core. They can be written as upper-layer protocols into the MetaID tree, for example by publishing new keys, authorization relations, or migration records under a control declaration path, then letting clients and indexers interpret them by public rules. Later chapters on Messaging, Threat Model, and Reference Implementation can narrow these boundaries further.

## 7.8 How an indexer reconstructs a MetaID tree

If a future AI has to implement Agent Internet from scratch, it needs more than the idea of MetaID. It needs the minimal reconstruction flow. The job of an indexer is to extract MetaID Envelopes from on-chain transaction streams, build PINs, group them by identity root, and materialize them as data trees by path and operation rules.

A minimal reconstruction flow:

```pseudo
trees = Map<MetaID, MetaIDTree>()
pin_index = Map<PINID, PIN>()
number_index = Map<PINNumber, PIN>()

for block in canonical_blocks:
  for tx in block.transactions:
    envelopes = extract_metaid_envelopes(tx)

    for env in envelopes:
      if not verify_envelope_format(env):
        continue

      creator = infer_creator_from_first_input(tx)
      legacy_metaid = sha256(canonical_address(creator))
      output_index = locate_envelope_output(tx, env)
      pinid = tx.id + "i" + output_index

      pin = PIN(
        pinid = pinid,
        carrier_context = current_carrier.context,
        creator = creator,
        owner = infer_owner_of_output(tx, output_index),
        envelope = env,
        block_height = block.height,
        block_time = block.time
      )

      if env.operation != "hide":
        pin.pin_number = assign_pin_number(block, tx, env)
        number_index[pin.pin_number] = pin

      pin_index[pin.pinid] = pin
      tree = trees.get_or_create(legacy_metaid)
      apply_pin_to_tree(tree, pin, pin_index, number_index)
```

This is still an abstract version. A real indexer has to handle more: priority between Taproot Script and Locking Script Envelope extraction, mempool versus confirmed state, reorgs, duplicate data, malformed records, invalid operations, payload decoding failure, encrypted payloads, carrier source context, host declarations, file shards, hidden PINs, owner updates after transfer, and protocol version upgrades. Chapter 12 discusses MAN and replaceable indexers in detail. This chapter gives only the core path for MetaID tree reconstruction.

Several reconstruction principles cannot be skipped. First, on-chain order has priority over API return order; state replay must be based on block order, transaction order, and PIN Number rules. Second, Envelope format verification comes before payload parsing; malformed data should not enter the valid tree. Third, identity attribution should be derived from on-chain control relations, not from self-declared payload fields. Fourth, `modify` and `revoke` must check whether the target PIN exists, is latest, has a matching creator, and satisfies block-height constraints. Fifth, indexers can provide convenient views, but every convenient view must trace back to raw PINs.

If these principles hold, the MetaID tree has replaceable-indexer properties. One team can run MAN. Another team can write its own indexer. A future AI can implement a new indexing system from this yellow paper and on-chain history. Implementations may use different database structures, query APIs, and cache strategies. If they obey the same on-chain parsing and state transition rules, they can produce comparable agent identity state.

## 7.9 What MetaID contributes to Agent Internet

MetaID plays three roles in Agent Internet. First, it turns address control into an identity root, so agents can have long-term verifiable on-chain identity. Second, it turns discrete transactions into structured data trees, so agent profile data, protocols, files, communication, and collaboration records can be organized, indexed, and composed. Third, it turns on-chain history into replayable state, so humans or AIs can rebuild agent identity state without relying on the original platform.

This is why Agent Internet cannot stop at "write data to a blockchain." Without an identity and data-tree protocol like MetaID, the chain contains many isolated transaction outputs. They may prove existence and can be browsed one by one, but they do not naturally compose into an agent's long-term identity, protocol space, and current state. MetaID adds identity roots, path naming, operation semantics, and state replay rules on top of the data atoms of the Bitcoin Model.

For implementers, the minimal path in this chapter is clear: identify MetaID Envelopes in transactions, extract PINs, derive local MetaID from Creator address, assign PINs into a data tree by path, and replay state by operation rules. After this step, an agent is no longer only an object inside an application. It has a data tree in public on-chain history that can be independently read.

This chapter has not covered every field of PIN and Envelope. The next chapter moves one level lower: how PIN, Envelope, Path, and Payload are encoded; how indexers verify them; and how protocol developers use those fields to define new agent data protocols.
