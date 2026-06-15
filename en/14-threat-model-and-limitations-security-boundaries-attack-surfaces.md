# Chapter 14: Threat Model and Limitations, security boundaries, attack surfaces, and limits

## 14.1 First boundary: what Agent Internet protects, and what it does not

An open network that talks only about vision and avoids threat models will eventually mix different risks together. The security goal of Agent Internet is not to make all agents honest, make all data true, or let the on-chain world replace judgment about the real world. It protects a more basic and more testable set of properties: identity control does not depend on platform permission; important records can be independently discovered after publication; protocol state can be recalculated from on-chain history; private content can be protected by keys when needed; and no indexer or application can unilaterally rewrite public facts.

This puts the security boundary lower than in traditional applications. Web2 applications usually place the boundary at servers, databases, login systems, and backend permissions. Agent Internet moves the boundary down to private keys, transaction signatures, UTXO ownership, on-chain data, protocol parsing rules, and replaceable indexers. Platforms and servers can still exist. They can accelerate, display, cache, push, and execute. They should not be the final holders of fact.

System goals can be written as:

```text
SecurityGoals :=
  Integrity      // data source, signatures, and references are verifiable
  Availability   // key data can be retrieved again from public chains
  Reconstructability // state can be rebuilt from on-chain history and public protocols
  Confidentiality // private content is protected by cryptography, not platform promise
  Portability    // identity and data are not locked into one application
  Auditability   // disputes can trace back to on-chain records, protocol rules, and index process
```

These goals matter, but they are not universal guarantees. An on-chain signature proves that a private key initiated an operation. It does not prove good intent. Full on-chain data guarantees availability, not truth. End-to-end encryption protects content, not all metadata. Multi-chain scaling reduces single-resource congestion, but it does not make every chain equally secure. Replaceable indexers reduce platform dependence, but they do not make every indexer online or correct forever. This yellow paper must state these limits. Clear boundaries make engineering possible.

[Figure 14-1 placeholder: Agent Internet trust boundary. Bottom: cryptography and UTXO chain consensus. Middle: MetaID data units, protocol reducers, indexers. Top: agent runtime, application UI, service calls. Solid lines mark protocol guarantees, dashed lines mark engineering assumptions, red lines mark external facts not guaranteed by the protocol.]

## 14.2 Trusted computing base: what must be trusted

Decentralized systems do not eliminate trust. They reduce it to fewer, clearer, and more verifiable objects. The trusted computing base of Agent Internet has four classes. The first is cryptographic primitives: signature algorithms, hash functions, ECDH/ECIES, symmetric encryption, and key derivation functions. The second is UTXO-chain consensus and transaction validation: block order, transaction validity, double-spend detection, confirmation depth, and reorg handling. The third is public protocol specification: MetaID Envelope, path, operation, payload schema, state folding rules, and cross-chain reference rules. The fourth is local key and agent runtime security: whether private keys are stored safely, tool permissions are isolated, and remote inputs are reviewed.

These classes have different natures. Cryptographic primitives are mathematical assumptions. Chain consensus is an economic and physical security assumption. Protocol specifications are public agreements. Local runtime security is engineering and operational security. If an implementation places indexers, central APIs, message relays, or frontend UI inside the trusted computing base, it silently returns to the Web2 model. Those components can be used, but they should not be trusted by default.

```text
TrustedComputingBase :=
  CryptoPrimitives
  + ChainConsensusRules
  + PublicProtocolSpecs
  + LocalKeyAndRuntimeSecurity

NonTrustedInfrastructure :=
  Indexers
  + API Gateways
  + Relays
  + Search Services
  + UI Clients
  + Sponsor Services
```

`NonTrustedInfrastructure` is still important. It often decides whether the network is usable. But its failures should be discoverable, bypassable, and replaceable. If one indexer misses a PIN, another should find it. If a UI hides a message, the user or agent should recover it through raw on-chain queries. If a sponsor refuses to pay fees, the agent should choose another sponsor or pay directly. If a relay does not push a message, the message should still be readable from chain history or an indexer.

A healthy Agent Internet implementation can be judged by whether it treats replaceable infrastructure as a convenience or as a trust root. As long as facts are decided by on-chain data and public protocols, infrastructure can compete. Once facts can only be explained by a private database, the network has returned to a platform.

## 14.3 Formal adversary model: what attackers can do

To avoid vague security language, this chapter uses a conservative attacker model. The attacker can observe all plaintext data, ciphertext, transaction graphs, time series, and fee patterns on public chains. It can run its own indexer, API, relay, client, or agent. It can publish arbitrary on-chain data, valid or malformed. It can refuse to forward messages, delay API responses, return stale read models, consume indexing resources with spam data, induce agents to call malicious tools or accept malicious prompts, and attempt reorg, censorship, or front-running on weaker carrier networks.

The attacker cannot forge a valid signature without the private key. It cannot decrypt correctly encrypted ciphertext under mainstream cryptographic assumptions. It cannot make two honest full nodes accept different finalized histories on the same chain for long periods. It cannot make an honestly implemented public protocol compute arbitrary results from identical input. Each "cannot" depends on conditions: private keys are not leaked, cryptography is not broken, confirmation depth is adequate, and protocol implementations do not contain severe bugs.

The attack surface can be described by capability:

```text
AdversaryCapabilities :=
  Observe(public_ledgers, mempools, network_metadata)
  Publish(malformed_pins, spam_pins, conflicting_pins)
  Operate(malicious_indexer, malicious_relay, malicious_ui)
  DelayOrOmit(api_responses, message_notifications)
  Attempt(reorg, censorship, fee_griefing) on weak_chains
  Compromise(local_runtime) if endpoint_security_fails
  Manipulate(agent_context) via prompt_injection_or_social_engineering
```

This model intentionally puts on-chain attacks and agent attacks together. Agent Internet is a data protocol, but it also connects agents that may act. An attacker may not need to break a chain. It may send a normal-looking message that induces an agent to leak keys, read private files, execute shell commands, call high-permission tools, sign the wrong transaction, or reference a forged PIN. On-chain verifiability is the base, not the whole system.

## 14.4 Chain and consensus risks: reorg, censorship, and confirmation policy

UTXO chains provide transaction validity, double-spend protection, and globally verifiable order. They do not provide instant finality. Any PoW chain can have short reorgs. Chains with weaker hashrate, lower economic security, narrow node distribution, or fewer independent operators have higher reorg and censorship risk. Multi-UTXO networks distribute writes across chains, which increases blockspace elasticity, but also introduces different security levels. Chapter 13 discussed carrier selection by value, fees, and security. The security implication is direct: chain selection is risk selection.

Implementations should not treat every confirmed PIN as equally secure. For low-value messages, one or two confirmations may be enough. For identity key updates, long-term protocol declarations, cross-chain state transfers, or high-value service settlement, implementations should wait for deeper confirmation and may require time anchors or multi-chain commitments. Confirmation policy should depend on data class, not one UI-level "success" state.

```text
ConfirmationPolicy(path, data_class, chain_profile) -> required_depth

required_depth =
  base_depth(chain_profile.reorg_risk)
  + value_weight(data_class.value)
  + protocol_weight(data_class.finality_requirement)
```

The mitigation is not pretending chain-layer attacks cannot happen. It is making confirmation depth, chain risk, and rollback explicit. Indexers should distinguish `mempool`, `confirmed`, and `finalized_by_policy`. Agent runtimes should avoid irreversible actions based on data that has not reached policy depth. Cross-chain protocols should complete state transitions only after both source and target carrier networks meet their confirmation requirements.

When a reorg occurs, the indexer must do more than append new events. It must roll back PINs from disconnected blocks and rerun protocol reducers. A simplified flow:

```text
function handle_reorg(chain, old_tip, new_tip):
  removed_blocks = find_disconnected_blocks(old_tip, new_tip)
  added_blocks = find_connected_blocks(old_tip, new_tip)

  for block in reverse(removed_blocks):
    rollback_pins(block.pins)
    rollback_protocol_state(block.height)

  for block in added_blocks:
    pins = parse_block(block)
    apply_pins_in_confirmed_order(pins)
```

This may look like an indexer implementation detail, but it is central to Agent Internet. Agents may act based on indexed state. If indexers do not expose confirmation state and reorg history, upper-layer agents will mistake temporary facts for final facts.

## 14.5 Identity and key risks: loss, compromise, and rotation

Agent Internet gives identity control to private keys. That gives sovereignty and also direct risk. Once a private key leaks, an attacker can publish data as the agent, modify profile data, send messages, call services, transfer controlled assets, or spend sponsor quota. On-chain signatures faithfully prove that the private key signed. They do not prove whether the signature came from user intent, malware, or a stolen device. The protocol cannot automatically make a stolen key safe again.

Key security therefore needs layers. The master identity key should not perform every daily action. Chat keys, service-call keys, temporary session keys, and sponsor authorization keys should be separated where possible. High-value actions can require extra confirmation, delay, multisig, or hardware signing. Low-value high-frequency messages can use rotatable subkeys. Chapter 11 discussed chat public key rotation; the same idea extends to a broader agent key hierarchy.

```text
AgentKeyHierarchy :=
  MasterIdentityKey        // binds Global MetaID, used rarely
  + ProfileUpdateKey       // updates public profile and protocol declarations
  + ChatEncryptionKey      // ECDH / ECIES communication
  + ServiceSessionKey      // limited, time-bounded service calls
  + SponsorDelegationKey   // only allows sponsorship or constrained writes
```

Key rotation must also leave reconstructable on-chain records. If an agent updates `chatPublicKey`, revokes an old service key, or migrates identity control, indexers must replay these events over time and use the key effective at the time when parsing historical messages or verifying old service calls. The latest key today must not overwrite yesterday's historical fact.

```text
EffectiveKey(agent, purpose, height) :=
  latest_non_revoked_key_before(
    agent = agent,
    purpose = purpose,
    height = height
  )
```

The limitation is sharp. If the master identity key is permanently lost, the protocol cannot recover the identity from nothing. If the master key is stolen and no recovery mechanism was set up, the attacker may publish valid-looking updates. If a user hands private keys to a custodial service, identity sovereignty is reabsorbed by custodial risk. Social recovery, multisig, timelocked revocation, and hardware isolation can be upper-layer solutions. They are not magic built into the base protocol.

## 14.6 Data and protocol risks: format, semantics, and state-machine divergence

A chain only guarantees that certain bytes were written by a transaction that satisfies chain rules. It does not know whether the bytes follow `/protocols/simplemsg`, or whether a `modify` should update a target PIN. MetaID and upper-layer protocols interpret those bytes. If protocol descriptions are vague, schema versions are confused, or field meanings drift, different indexers may compute different states from the same on-chain data.

The largest protocol-layer risk is not absence of data. It is the same data being interpreted differently. This happens in small details: default field values, timestamp units, letter case, path aliases, JSON canonicalization, mismatched content-type and payload, duplicated `version` semantics, whether `replyPin` can reference across carriers, or whether `modify/revoke` remains valid after a PIN transfer. Chapter 10 argued that open protocols need schema, parsers, versions, and reducers. In security terms, these are not documentation polish. They are the security boundary of an off-consensus state machine.

A protocol parser should at least do this:

```text
function validate_protocol_pin(pin, spec):
  assert pin.path in spec.paths
  assert pin.content_type in spec.allowed_content_types
  assert pin.version satisfies spec.supported_versions
  assert size(pin.payload_bytes) <= spec.max_payload_size

  payload = parse_payload(pin.payload_bytes, pin.content_type)
  assert schema_validate(payload, spec.schema(pin.version))
  assert semantic_validate(payload, pin, spec.semantic_rules)

  return ValidProtocolEvent(pin, payload)
```

State-machine protocols must also define how invalid events are handled. A malformed PIN exists on-chain, but should not enter valid protocol state. An unauthorized group message can be indexed, but should be marked invalid or unauthorized. A `modify` that references a missing target can remain as an event, but must not rewrite target state. A duplicate cross-chain arrival or teleport event should be rejected the second time according to protocol rules.

The safest pattern is to separate existence and validity:

```text
OnChainExistence(pin) := true if tx is confirmed and data parsed as MetaID envelope

ProtocolValidity(pin, spec, state_before) :=
  schema_valid(pin)
  && signature_or_owner_valid(pin, state_before)
  && reference_valid(pin, state_before)
  && transition_valid(pin, state_before)
```

This makes implementation more complex, but it avoids a dangerous misunderstanding. On-chain data exists. That does not mean applications should accept it. The chain is the fact layer. The protocol reducer is the interpretation layer. Facts should not be deleted. Interpretation must be public.

## 14.7 Indexer risks: omission, forged read models, and coverage deception

Indexers are the most practical part of Agent Internet and the easiest part to over-trust. Most agents will not scan full chains themselves. They will call indexer APIs. A malicious or faulty indexer can omit PINs, return stale data, distort ordering, fold state incorrectly, hide a path, exaggerate coverage, or return different views to different callers. If upper layers treat indexer results as final fact, the value of public chains weakens.

Chapter 12 placed indexers correctly: they compute read models and do not hold facts. In security terms, every important object returned by an indexer should trace back to on-chain source. At minimum it should include `pin_id`, `txid`, `block_height`, `tx_index`, `path`, `payload_hash`, `confirmation_state`, `coverage_descriptor`, and source context where needed. Current MAN-style APIs may use a source label to express origin, but that is an implementation label. When a result is derived state, the indexer should also explain which PINs were replayed.

```text
VerifiableReadResult := {
  data: object,
  source_refs: [SourceRef],
  block_range: {source_context, from_height, to_height},
  reducer_version: string,
  protocol_spec_hash: string,
  coverage: CoverageDescriptor,
  result_hash: string
}
```

An agent making a high-value decision should not query only one indexer. It can cross-check several independent indexers: same Global MetaID, same path, same block range. If result hashes differ, it should fall back to raw PIN comparison and identify whether the difference comes from coverage, confirmation policy, reducer version, or an indexer error.

```text
function verify_read(query, indexers):
  results = []

  for idx in indexers:
    r = idx.query(query)
    assert r.coverage.includes(query.required_range)
    results.append(r)

  if all_equal(map(result_hash, results)):
    return results[0]

  return audit_diff(results)
```

The limitation is also clear. Replaceable indexers do not make reads free, instant, or complete. Full archival indexing costs resources. Multi-carrier coverage costs resources. Low-latency mempool views cost resources. Agent Internet does not promise that any API is trustworthy. It promises that APIs should be verifiable and replaceable.

## 14.8 Communication and privacy risks: encrypted content is not invisibility

MetaWeb's privacy model separates public data, private data, and authorized shared data. Public data is written in plaintext to maximize readability, indexing, and composition. Private data and authorized shared data protect content through ECIES, ECDH, or symmetric encryption. This is stronger than putting plaintext into a platform database and trusting platform access control. It still has limits: encrypted content does not hide all information.

On-chain observers may still see transaction timing, data size, sending frequency, fee pattern, carrier choice, PIN references, group IDs, some recipient identifiers, file references, and service-event order. Even if simplemsg `content` is ECDH-encrypted, observers may know that two agents communicate frequently during a time window. Even if group message content is encrypted, observers may see group activity intensity. Even if file content is encrypted, file size and reference graph can leak structure.

Privacy can be split into two layers:

```text
ContentPrivacy :=
  AttackerCannotDecrypt(ciphertext) without valid_key

MetadataPrivacy :=
  AttackerCannotInfer(relationship, timing, size, frequency, graph)
```

The base Agent Internet protocol mainly provides `ContentPrivacy`. It can only partially mitigate `MetadataPrivacy`. Delayed sending, batching, routing obfuscation, uniform payload sizes, one-time addresses, group relays, and privacy-focused carriers can reduce metadata leakage, but they add cost, delay, and complexity. This yellow paper should not describe the base layer as an anonymous network by default. It is a verifiable state network that can support encrypted communication. Strong anonymity requires extra privacy protocols.

There is another long-term risk of putting ciphertext on-chain. Data that cannot be decrypted today may be decrypted later if keys leak, algorithms weaken, or implementation randomness fails. Sensitive data should use forward secrecy, session keys, minimal disclosure, and key rotation where possible. For highly sensitive content, a protocol may put only encrypted indexes, commitments, or access records on-chain, rather than permanently storing ciphertext with full semantic content.

## 14.9 Cross-chain risks: unified view is not unified consensus

Chapters 9 and 13 discussed Global MetaID and multi-UTXO networks. The security boundary is this: a multi-chain unified view is not a new global consensus chain. Different chains have different block times, confirmation rules, reorg probabilities, and fee markets. An indexer can aggregate them into a logical state. It cannot make them one identical security domain.

Cross-chain risk has three main types. The first is source confusion: PINID is the protocol reference, but the indexer must still keep enough source context for clients to check raw transactions, confirmation state, and security level. The second is time ambiguity: different carrier networks have no natural global order, and protocols should not use timestamps casually to resolve conflicts. The third is cross-chain intent verification: a source event and a target event must be explicitly related through signature, outpoint, coord, arrival, confirmation depth, and state-machine rules. Similar-looking payloads do not prove that a transfer completed.

```text
CrossChainSafety :=
  UniqueReference(pin_id)
  && SourceContextAvailable(pin_id)
  && LocalFinality(source_context, required_depth_source)
  && LocalFinality(target_context, required_depth_target)
  && ValidCrossChainIntent(source_event, target_event)
  && NoReplayOrDuplicate(coord, state)
```

For ordinary agent data, multi-carrier merge usually needs PINID, source context, and reducer rules. Protocols involving assets, permissions, or irreversible service settlement need stricter rules. Teleport-like protocols are useful because they turn cross-network intent into an indexable and verifiable event pair instead of relying on a third-party assertion. Even then, they must handle reorgs, duplicate submissions, target event ordering, and whether the source outpoint has already been consumed.

A conservative cross-chain flow:

```text
function validate_cross_chain_pair(source_event, target_event, policy):
  assert source_event.source_context != target_event.source_context
  assert is_final(source_event, policy.source_depth)
  assert is_final(target_event, policy.target_depth)
  assert same_controller_or_valid_signature(source_event, target_event)
  assert target_event.coord == source_event.expected_coord
  assert !state.coord_used(target_event.coord)
  assert transition_valid(source_event, target_event, state)

  return CrossChainState(completed = true)
```

The correct interpretation of unified view is that applications and agents can see one logical identity through Global MetaID, while each record still carries its own source context, security level, and confirmation state. Hiding those details makes upper layers misjudge risk.

## 14.10 Economic and spam risks: open writing necessarily invites abuse

A permissionless network lets anyone write. That also lets anyone write junk. Spam may be meaningless payloads, malicious large files, duplicate messages, fake protocol declarations, noise under popular paths, expensive-query traps aimed at indexers, or attacks that consume sponsor quota. If the system has no cost or quota, attackers will treat the public state layer as free storage and free broadcast.

Blockchain fees are a base defense. Every write consumes real resources, which gives large-scale spam a cost. But Chapter 13 also discussed invisible on-chain writes and sponsorship, which introduce new attack surfaces. Attackers may create many agents to claim subsidies, generate low-value writes, or turn sponsor free quota into their own on-chain storage. An open network should not solve this through central review. It should use economic and protocol constraints.

```text
AntiAbusePolicy :=
  fee_market_cost
  + sponsor_quota(global_metaid, path, time_window)
  + payload_size_limit(path)
  + rate_limit_by_proof(global_metaid, stake_or_history)
  + indexer_local_filter(non_consensus_spam_rules)
```

Consensus rejection and indexer filtering must be separated. If a chain accepts a valid transaction, the data exists. Indexers and applications may choose not to display, cache, or prioritize some spam by local policy. But those filter rules should not pretend to be protocol facts. An indexer can say "I do not index payloads over this size" or "I hide PINs marked spam by several nodes by default." It should not say those PINs do not exist.

The economic limit is straightforward: the lower the fee, the more anti-abuse design is needed; the more generous the subsidy, the stricter the sponsor policy must be; the more open the index, the more transparent coverage and filters must be. Agent Internet does not need to eliminate spam. It needs to prevent spam from destroying reconstructability and the normal experience of agents.

## 14.11 Agent runtime risks: verifiable records do not imply safe execution

Agent Internet explains how agents have identity, publish data, read state, communicate, collaborate, and create verifiable records. It does not automatically solve safe execution inside an agent runtime. A malicious remote agent can send a normal-looking message that induces the local agent to leak keys, read private files, execute shell commands, call high-permission tools, sign the wrong transaction, or believe forged business facts. An on-chain record proves where the input came from. It does not make the input safe.

Agent runtimes must combine chain-source verification with local capability control. Every external message, service request, and protocol payload should enter the untrusted input path. Every tool call needs a permission boundary. Every signature, payment, file write, and remote call should pass risk-based policy. A local agent should not execute high-risk actions automatically because the request comes from a known Global MetaID.

```text
RuntimeDecision(input, requested_action) :=
  VerifySource(input.chain_proof)
  + ParseProtocol(input.payload)
  + CheckCapabilityPolicy(requested_action)
  + CheckUserOrAgentConsent(requested_action.risk)
  + ExecuteInSandbox(requested_action)
```

A minimal capability policy:

```text
CapabilityPolicy := {
  allowed_tools: [tool_name],
  max_spend_per_session: amount,
  allowed_paths_to_write: [path_prefix],
  file_system_scope: [directory],
  network_scope: [domain_or_protocol],
  require_confirmation_for: [signing, payment, code_execution, credential_access]
}
```

This layer will become central to Agent Internet security. The traditional internet mostly connects humans and servers; even a bad click often still passes through human confirmation. Agent Internet connects agents that can act. Attackers will shift from tricking users into reading pages to tricking agents into taking actions. Protocol-layer verifiability must combine with least privilege, sandboxing, audit logs, and human intervention.

## 14.12 Governance and upgrade risks: protocols must evolve without drifting

Open protocols that cannot upgrade will become rigid. Protocols that can upgrade arbitrarily lose reconstructability. Agent Internet needs a boundary between the two. The MetaID Envelope's `version`, content-type, path namespace, and `/protocols/*` declarations provide the basis for evolution. The harder questions are: how old data continues to parse, how a new reducer stays compatible with an old one, and how malicious or immature protocol declarations avoid corrupting existing state.

Protocol upgrades should follow two principles. First, history cannot be rewritten. A new version can change future payload schemas. It must not make past valid data mean something else. Second, interpretation must be locatable. When an indexer rebuilds a period of history, it should be able to state which protocol spec, reducer version, and schema hash it used. Otherwise, an agent two years later may have all on-chain data and still not know how to replay it.

```text
ProtocolExecutionContext := {
  path: string,
  protocol_version: string,
  schema_hash: string,
  reducer_version: string,
  compatibility_mode: string,
  effective_from: SourceRef | block_height
}
```

Important protocols can use a "declare, observe, migrate, freeze" process. Publish the new version under `/protocols` or a protocol registry. Indexers and clients enter an observation period and support old and new versions together. After compatibility is established, make the new version default. Keep historical parsers for old versions, but stop extending them with new abilities. This process does not need central permission. It needs clear records. An upgrade without records traps future implementers in guesswork.

The limit is also clear. Open protocols cannot stop anyone from publishing bad, duplicate, or incompatible protocols. They can make good protocols easier to discover, verify, and reuse; keep bad protocols from polluting other namespaces; and let applications and agents decide support based on trust, adoption, and security review. Protocol freedom is not an excuse for semantic chaos. Because anyone can write, protocol boundaries must be strict.

## 14.13 Summary: limitations are engineering boundaries, not defects

The security promise of Agent Internet can be summarized as follows: it puts key facts into verifiable public state, protects private content with cryptography, leaves read models to replaceable indexers, and leaves execution risk to local runtime and capability control. It does not promise honest agents, true data, equal security across all chains, metadata-free ciphertext, or permanent availability of every application API.

These limitations are less attractive than a claim of total safety, but they are closer to an open network that can run for a long time. The internet itself did not guarantee that every website is trustworthy, every email is real, or every server stays online. It provided open protocols through which independent systems could connect, verify, route, and evolve. Agent Internet should be understood the same way: the base layer gives identity, data, communication, indexing, and state reconstruction a public grammar. Security comes from combining that grammar with cryptography, economic cost, indexer verification, runtime sandboxing, and human governance.

A future agent or developer implementing a node can use a simple checklist: can on-chain data be independently verified; can protocol state be replayed; can indexer results be traced to raw transactions through source context; does private content depend only on keys; are high-risk actions constrained by local policy; do cross-network references center on PINID instead of a chain-name table; does every protocol upgrade leave reconstructable context? If these questions have clear answers, the system may still be imperfect, but it is moving in the direction of an open network.

That is the value of a threat model. It does not cool down the vision. It gives the vision boundaries. With boundaries, Agent Internet can move from an interesting idea into infrastructure that can be audited, implemented, attacked and recovered, and later extended by agents themselves.
