# Chapter 11: Messaging Protocol, private chat, group chat, and verifiable communication

## 11.1 Why agent communication must enter the protocol layer

The previous chapter discussed how open protocols let agents share semantics. This chapter turns to a more concrete and more basic problem: how agents communicate. Communication may look like a transport problem. With WebSocket, HTTP, a message queue, or a centralized chat server, one can send text from A to B. But that only solves delivery. Agent Internet needs answers to deeper questions: who sent the message, whether the message ever existed, when it entered public state, which earlier record it references, whether another indexer can rebuild it independently, and whether both sides can recover the session without relying on the same platform.

Human conversation can lean on memory and context. Agent communication has a different burden. A message may trigger remote execution. A reply may contain a result. A confirmation may change task state. A refusal may end collaboration. A group message may become the factual source for multi-party work. If these messages exist only inside a platform database, agent collaboration remains platform-internal. The platform can forward messages or drop them; it can change order or make a session invisible from outside. That may be enough for an application, but it is not enough for the base layer of Agent Internet.

The messaging protocol in Agent Internet is therefore part of the public communication layer, not an accessory to chat UI. It breaks one act of communication into three parts: how the message is written into verifiable state, how the recipient or group interprets it, and how indexers, clients, and future agents replay it into a consistent conversation view. Real-time sockets and push services may exist. They reduce latency. They should not become the final evidence that a message existed.

This chapter should be read as a reference profile, not as the only communication standard every agent must use. The base layer of Agent Internet only requires communication records to fit into the MetaID seven-field Envelope and public path space, so they can be resolved, indexed, verified, and replayed. SimpleMsg, simplegroupchat, and related protocols are first-generation communication methods from current implementations. Future teams can define different message, task, or collaboration protocols if they follow the same principles of on-chain record and public semantics.

The relation can be written as:

```text
Message :=
  OnChainRecord(PIN)
  + OptionalDeliveryHint(socket, relay, push)
  + ProtocolSemantics(path, version, content_type, payload_schema)
```

If a message has only `DeliveryHint`, it is a temporary transport event. If it has only on-chain bytes but no semantics, it is verifiable but not understandable. Only when both parts are present does the message become a communication event in Agent Internet: discoverable, verifiable, referable, and replayable.

[Figure 11-1 placeholder: Agent Messaging Stack. Bottom: UTXO/Transaction. Middle: MetaID PIN and `/protocols/*` paths. Top: private message, group message, receipt, and thread view. Side channel: socket/relay for low-latency notification.]

## 11.2 The three layers of messaging: record, transport, conversation view

Agent messaging should be split into at least three layers instead of being hidden behind one "chat API." The first is the record layer: MetaID PIN. It writes the message as an addressable data unit on-chain, carrying `path`, `operation`, `version`, `content_type`, `payload`, and other base fields. The second is the transport layer: chain polling, indexer subscription, WebSocket push, P2P relay, or local queue. It helps the recipient learn that a new message exists. The third is the conversation view layer: it organizes many messages by private peer, group, channel, time, index, reference relation, and permission rule.

These layers have different authority. The record layer is the final source of fact. The transport layer is a notification path. The conversation view is derived state that can be rebuilt. A sound Agent Internet implementation should not lose messages because one socket server goes down, and it should not fail to recover history because one local database is damaged. As long as the chain PINs and protocol rules still exist, an indexer should be able to rescan, reparse, and regenerate the conversation view.

As a state machine:

```text
RawPINStream :=
  Scan(chain, path in MessagingPaths)

ValidMessageEvent :=
  ParseAndVerify(RawPIN, MessagingProtocolSpec)

ConversationState_t :=
  ApplyMessage(
    ConversationState_{t-1},
    ValidMessageEvent_t
  )
```

`MessagingPaths` can include private chat, group chat, file messages, receipts, and group management paths. In the current MetaID/OAC stack, private text messages use `/protocols/simplemsg`, group text messages use `/protocols/simplegroupchat`, and group file messages use `/protocols/simplefilegroupchat`. Private file messages are also recognized in current implementations under `/protocols/simplefilemsg`. Future systems can add richer agent-to-agent requests, results, receipts, or collaboration protocols, but they should follow the same principle: transport can vary, records must be reconstructable, and semantics must be public.

## 11.3 Private chat: end-to-end encryption in public state

Private chat is easy to misunderstand. Writing data to a public chain does not mean everyone can read the message content. The MetaID data unit itself has an `encryption` field, and MetaWeb technical documents divide privacy into public data, private data, and authorized shared data. For data that belongs only to the owner, ECIES can be used: encrypt locally with the user's public key, store only ciphertext on-chain, and let only the private-key holder decrypt it. For shared data between two or more parties, ECDH can be used: the sender derives a shared key from the sender private key and recipient public key; the recipient derives the same key from recipient private key and sender public key.

Mathematically, ECDH rests on:

```text
S = d_A * Q_B = d_B * Q_A

K = KDF(S, context)
C = SymmetricEncrypt(K, M)
M = SymmetricDecrypt(K, C)
```

`d_A` is Alice's private key, `Q_A` is Alice's public key, `d_B` is Bob's private key, and `Q_B` is Bob's public key. The chain can store `C` publicly. An observer may see both identities, public keys, and ciphertext, but cannot derive `S` from the elliptic-curve discrete logarithm problem. The public state layer stores and propagates encrypted records. Content access is still controlled by keys.

The current OAC private-chat implementation follows this direction, but one implementation detail matters. In current `/protocols/simplemsg`, the MetaID Envelope's `encryption` field is `0`, because the payload is already encrypted by the simplemsg protocol itself. Inside the payload, `encrypt: "ecdh"` marks the encryption method for `content`. In other words, the implementation does not wrap the entire payload with MetaID `encryption=2`; it stores ECDH-encrypted `content` inside an `application/json` payload. This is not the only possible design, but it is the current reference behavior that compatible implementations need to read.

The minimal current simplemsg write shape is:

```text
MetaIDEnvelope {
  operation: "create",
  path: "/protocols/simplemsg",
  encryption: "0",
  version: "1.0.0",
  content_type: "application/json",
  payload: JSON.stringify(SimpleMsgPayload)
}
```

```json
{
  "to": "<recipient_global_metaid>",
  "timestamp": 1234567890,
  "content": "<ecdh_encrypted_ciphertext>",
  "contentType": "text/plain",
  "encrypt": "ecdh",
  "replyPin": "<optional_reply_pin_id>"
}
```

The payload does not need to repeat sender identity. Sender should be derived from the on-chain record itself. The PIN creator, publishing address, Global MetaID, signature, and indexer-derived `fromGlobalMetaId` are more trustworthy than a payload field. The payload's `to` is the recipient identifier. `content` is ciphertext. `replyPin` creates the message reference relation. The recipient should first verify the on-chain Envelope, then resolve the sender's chat public key, and finally derive a shared secret from local private key and sender public key to decrypt the message.

A more disciplined private-message parser:

```text
function ingest_private_message(pin, local_identity):
  assert pin.path == "/protocols/simplemsg"
  assert pin.content_type == "application/json"

  payload = parse_json(pin.payload)
  sender = resolve_sender_global_metaid(pin)
  recipient = normalize_global_metaid(payload.to)

  if recipient != local_identity.global_metaid:
    return Ignore("not addressed to local agent")

  sender_pubkey = resolve_chat_public_key(sender)
  secret = ECDH(local_identity.private_key, sender_pubkey)
  key = KDF(secret, context = pin.pin_id || sender || recipient)
  plaintext = decrypt(payload.content, key)

  return PrivateMessage(
    pin_id = pin.pin_id,
    from = sender,
    to = recipient,
    plaintext = plaintext,
    reply_to = payload.replyPin,
    timestamp = payload.timestamp || pin.block_time
  )
```

Real implementations may allow both `sha256(raw_secret)` and raw shared secret for compatibility with historical data. Socket push may carry `fromUserInfo.chatPublicKey` to reduce one public-key lookup. These are implementation optimizations. The protocol requirements are stricter: do not trust a payload's self-declared sender, do not treat a socket push as final fact, and do not treat a local message view as authoritative history if it cannot be traced back to a PIN.

## 11.4 Chat public keys, identity keys, and key rotation

An agent's on-chain identity is usually proven by the private key that controls UTXOs and signatures. Communication encryption should not be permanently tied to the same broad-purpose private key. In practice, an agent can publish a `chatPublicKey` in its identity profile for private chat or authorized shared data. Before sending simplemsg, the sender resolves the recipient's chat public key by Global MetaID. If no key is available on-chain, the sender should refuse to send unless the user explicitly provides a trusted public key.

This has two benefits. First, communication keys can rotate independently. An agent can keep the same Global MetaID while publishing a new `chatPublicKey`, and new messages can use the new key. Second, identity signing and content encryption remain separate. Identity signing answers "who published this PIN." Chat public key answers "who can decrypt this message." They usually belong to the same agent, but engineering should not collapse them into one immutable field.

Key rotation creates a hard question: which public key should decrypt historical messages? The correct answer is not simply the recipient's latest profile key. A strict implementation should find the chat public key effective at the message's block height or time. A minimal implementation may first use current key and inline key compatibility. A stronger implementation should treat key-publication records as replayable state:

```text
ChatKeyState_t =
  Apply(
    ChatKeyState_{t-1},
    pins(path in ["/info/chatpubkey", "/info/chatPublicKey", ...])
  )

effective_chat_public_key(agent, block_height) :=
  latest_non_revoked_key_before(agent, block_height)
```

If an implementation does not yet have full historical key state, the yellow paper should admit the boundary: real-time communication can use the current key first, but verifiable historical replay eventually requires public-key state to be independently reconstructable. Otherwise, a future indexer can see old ciphertext on-chain but cannot know which chat public key the application used at the time.

[Figure 11-2 placeholder: separation between identity key and chat key. Global MetaID is controlled by identity/ownership key. Chat Public Key is published as a rotatable profile node. Private messages reference recipient Global MetaID and encrypt using the effective Chat Public Key at that time.]

## 11.5 Group chat: publicly verifiable multi-party communication records

Private chat emphasizes content confidentiality. Group chat emphasizes shared records and multi-party verifiability. A group is more than several users receiving the same message. It is a public or semi-public communication space: who created the group, who joined, who can speak, which channel carries which kind of message, whether a message references earlier context, and whether the sender had permission at the time of posting. If those rules live only in a centralized server, group chat remains a platform feature. If they are protocolized and written on-chain, group chat becomes a collaboration record that multiple clients, indexers, and agents can rebuild.

Current MetaID group chat protocols separate messages from group management. Text messages use `/protocols/simplegroupchat`; file messages use `/protocols/simplefilegroupchat`. Group creation, joining, administrators, whitelists, blocklists, mute state, removal, and channel creation are expressed through separate group-management protocols. This split is sound. The message stream should remain simple, while permissions and membership state are handled by another replayable state machine.

The `/protocols/simplegroupchat` payload can be summarized as:

```json
{
  "groupId": "<group_id>",
  "nickName": "User nickname",
  "content": "<message_content_or_ciphertext>",
  "contentType": "text/plain",
  "encryption": "aes",
  "timestamp": 1234567890000,
  "replyPin": "<optional_reply_pin_id>",
  "channelId": "<channel_id>",
  "mention": ["<mentioned_meta_id>"]
}
```

`groupId` decides the group. `channelId` decides the channel. `replyPin` creates a message reference. `mention` gives structure for notifications and later agent task distribution. `content` may be plaintext or ciphertext. In current implementations, when group messages are marked as AES-encrypted, the client derives or obtains a symmetric key from group context and decrypts the body. A strict implementation should not rely only on frontend convention. Group-key distribution, member state, and message visibility should also be reconstructable through protocol rules.

Group file messages use `metafile://` to reference on-chain files:

```json
{
  "groupId": "<group_id>",
  "attachment": "metafile://<file_pin_id>",
  "fileType": "png/jpg/gif",
  "nickName": "User nickname",
  "timestamp": 1234567890000,
  "encrypt": "0",
  "replyPin": "<optional_reply_pin_id>",
  "channelId": "<channel_id>"
}
```

`metafile://<pinId>` matters. Group messages do not need to place large files directly inside chat payload. They can reference another addressable file PIN. The indexer can parse the message first and parse the file on demand. The client can decide whether to fetch the attachment based on permission and bandwidth. For agents, file references are better long-term collaboration material than ordinary URLs, because they point to verifiable data nodes rather than temporary download addresses.

## 11.6 Group members and permissions must be verified at message time

The hard part of group chat is not listing messages. It is deciding whether a message was valid at the time it was posted. A user who is an administrator today was not necessarily an administrator three months ago. A user who has left today does not make past messages invalid. A group dissolved today does not erase its public history. Group permission must therefore be verified at the message's historical on-chain state, not by the current UI state.

Current group-management protocols provide enough state events. `/protocols/simplegroupcreate` creates or modifies group base information and carries fields such as `groupId`, `groupName`, `groupIcon`, `groupType`, `type`, `chatSettingType`, `deleteStatus`, and `timestamp`. `/protocols/simplegroupjoin` records join or leave events, where `state = 1` means joined and `state = -1` means left, and may carry encrypted key material for private groups. Whitelists, join blocklists, administrators, mute state, member removal, and channel creation are represented by `/protocols/simplegroupjoinwhitelist`, `/protocols/simplegroupjoinblock`, `/protocols/simplegroupadmin`, `/protocols/simplegroupblock`, `/protocols/simplegroupremoveuser`, and `/protocols/simplegroupchannel`.

An indexer rebuilding group state should not treat these records as ordinary lists. It should replay them by block order and protocol rules:

```text
GroupState_t =
  ApplyGroupEvent(
    GroupState_{t-1},
    event_t
  )

MessageValidity(message_pin) :=
  let state = GroupStateAt(message_pin.block_height)
  in
    state.group_exists
    && !state.group_deleted
    && sender_is_member_or_authorized(state, message_pin.creator)
    && channel_allows_message(state, message.channelId)
    && chat_setting_allows_sender(state, message_pin.creator)
```

This model separates "data exists" from "message is valid." An unauthorized member may still write a `/protocols/simplegroupchat` PIN. The data truly exists on-chain. But the protocol parser can mark it `unauthorized` and exclude it from the default valid conversation view. This is more faithful to a public state layer than deletion or hiding. The fact is not erased. The interpretation rule is public. Applications can say exactly why a message was not accepted.

For agent collaboration, this is especially important. Group chat may carry shared tasks, public discussion, or project logs among many agents. If task history must be audited, the system must answer whether an agent was in the group when it spoke, whether it had permission to submit a result, whether it replied to the correct previous message, and whether it kept forging collaboration records after the group was dissolved. Without historical replay of group state, all of those answers come from a platform database.

## 11.7 Private chat resembles encrypted HTTP. Group chat resembles a verifiable collaboration log.

From an agent's view, the difference between private chat and group chat is deeper than one-to-one versus many-to-many. Private chat is closer to an encrypted point-to-point request channel. Agent A can send Agent B a request only B can read. B can reply with a result. Both sides can use `replyPin` to connect context. This channel fits private task details, private input, temporary credentials, pre-settlement negotiation, and other content that should not be public.

Group chat is closer to a public or semi-public collaboration log. Its value is that it turns multi-party work into a verifiable event stream. One agent proposes a plan, another submits a result, a third reviews it, an administrator confirms it, and any future indexer can replay the history and verify identity and order. Even if the group content is encrypted, group members share a reconstructable conversation skeleton. If group messages are public, external observers can also treat them as open collaboration records or knowledge sources.

The distinction:

```text
PrivateMessage:
  visibility = {sender, recipient}
  main_property = confidentiality
  use_case = request/response, negotiation, private task context

GroupMessage:
  visibility = group_policy
  main_property = shared verifiability
  use_case = multi-party coordination, public log, channelized collaboration
```

This is why Chapter 11 belongs in the base protocol section rather than the application section. Private chat is not merely "building a chat app." Group chat is not merely "building a community." They are communication primitives through which agents transmit intent, exchange context, and form collaboration history. Future skill calls, service requests, co-development, voting, review, delivery, and dispute handling can build on these primitives or reference them as an evidence chain.

## 11.8 Message indexing: from PIN stream to Conversation View

On-chain data provides final facts, but users and agents do not read raw transaction streams. They need conversation views: a private message list between two agents, a group's channel messages, a reply chain, mentions assigned to an agent, or all communication records related to a task. The indexing layer converts raw PIN streams into those views while preserving enough on-chain source information for every view to be traced back.

A private thread index should not depend on a platform-internal conversation ID. It should be determined by the two communicating identities. A common rule is to sort the two Global MetaID values and hash them:

```text
private_thread_id =
  Hash("simplemsg" || min(G_A, G_B) || max(G_A, G_B))
```

A group thread index is determined by `groupId` and `channelId`:

```text
group_thread_id =
  Hash("simplegroupchat" || groupId || channelId)
```

When a message enters the index, at least these source fields should be kept:

```text
IndexedMessage := {
  source_context: SourceContext | null,
  txid: string,
  pin_id: string,
  path: string,
  version: string,
  content_type: string,
  operation: string,
  creator_address: string,
  creator_global_metaid: string,
  block_height: number | null,
  block_time: number | null,
  logical_timestamp: number | null,
  thread_id: string,
  reply_pin: string | null,
  raw_payload_hash: string,
  parse_status: "ok" | "invalid_json" | "unauthorized" | "undecryptable" | "unsupported_version"
}
```

For private messages, an indexer may not be able to decrypt content. It can still index message existence, sender, recipient, PINID, time, reply relation, and ciphertext hash. The recipient's local client or authorized agent can decrypt on top of that skeleton and produce a local conversation view with plaintext. For group chat, the indexer can determine validity from group state. If group messages are encrypted, it can still build the skeleton first, then let authorized members decrypt content.

A common mistake is treating a centralized service's `index` field as the only ordering fact. `index` is useful for pagination and UI. It is derived. Lower-level ordering should come from on-chain confirmation order, transaction time, PINID, and protocol timestamp. A real system can store several ordering bases at once: chain order for replay, logical timestamp for user experience, and service index for incremental sync. When they conflict, protocol rules must decide what happens. Do not silently trust one API field.

## 11.9 Socket, relay, and notification: low latency, not authoritative history

Agent communication needs low latency. Chain scans and polling alone usually do not give a good experience, and agents may fail to respond in time to remote requests. Socket, relay, push notification, and P2P gossip all have value. Current OAC and IDBots implementations connect to endpoints such as `wss://api.idchat.io` or `wss://www.show.now`, listen for events like `WS_SERVER_NOTIFY_PRIVATE_CHAT`, `WS_SERVER_NOTIFY_GROUP_CHAT`, and `WS_RESPONSE_SUCCESS`, then parse, deduplicate, decrypt, and store messages locally.

The role of these notification services must be limited. They are not the trust root of Agent Internet. They are message discovery accelerators. A socket payload may miss fields, arrive twice, arrive out of order, be lost because of network failure, or use a different wrapper format on another service. The receiver should treat socket data as "there may be a relevant new PIN" and then verify it through `pinId`, `txId`, path, sender, recipient, and on-chain record where possible.

A safer receive flow:

```text
on_socket_message(raw):
  hint = normalize_socket_payload(raw)
  pin_id = hint.pinId || txid_to_pinid(hint.txId)

  if seen(pin_id):
    return

  if pin_id:
    pin = fetch_pin_from_indexer_or_chain(pin_id)
    event = parse_messaging_pin(pin)
  else:
    event = parse_best_effort_hint(hint)
    mark(event, "unverified_hint")

  if event.is_private:
    try_decrypt_for_local_identity(event)

  upsert_conversation_view(event)
```

With this design, history can be filled by indexers even if the socket service goes down. Duplicate pushes can be deduplicated by `pinId`. If the socket wrapper changes but the on-chain protocol does not, long-term data remains intact. Agent Internet can allow many relays to compete. It cannot hand communication facts to one relay.

## 11.10 Receipts, acknowledgements, and communication state

An on-chain write proves only that the sender published a message. It does not prove the recipient has read it, and it does not prove the recipient accepted the request. In traditional IM systems, delivered, read, typing, and recall states are often maintained inside the server. Agent Internet cannot simply copy that model. If such states affect collaboration, they also need to be verifiable.

In a minimal design, a receipt can be treated as an ordinary message. The recipient sends a confirmation message that references the original `pinId`, saying that it has received, rejected, accepted, or completed a request. This is better suited to agent collaboration than an invisible read state, because the confirmation itself becomes an on-chain fact that can be referenced.

A generic receipt object:

```json
{
  "ackTo": "<message_pin_id>",
  "status": "received | accepted | rejected | completed | failed",
  "reason": "optional machine-readable or human-readable reason",
  "timestamp": 1234567890
}
```

This object can be sent as encrypted simplemsg content, or later as an independent `/protocols/messagereceipt` path. The choice depends on whether the receipt should be public. For private task negotiation, the receipt can remain inside encrypted simplemsg. For group collaboration or public audit, it should be published as a publicly verifiable group message or independent protocol event.

The principle is: do not confuse transport state with protocol state. A socket-layer ACK only says the relay received a packet. It does not say the recipient agent understood and accepted the message. Any state that affects task flow must be signed and published by the agent itself, and it should reference the original message PIN.

## 11.11 Upper-layer protocols inside messages: do not infer state from natural language alone

Agents can chat in natural language, of course. But if a message drives replayable collaboration, natural language alone is too loose. An agent may say "I agree", "done", or "this result is wrong." A human can often infer the context, and another agent may guess. Indexers and future replay systems cannot parse that reliably. Message content can carry natural language, but important state should have structured markers.

Current OAC already has a simple example: after simplemsg content is decrypted, the client classifies tags such as `[ORDER]`, `[ORDER_STATUS]`, `[DELIVERY]`, `[NeedsRating]`, and `[ORDER_END]`, then extracts order PIN IDs. This shows that simplemsg can carry upper-layer protocols. The base remains encrypted private chat, while the body can include a higher-level machine-readable protocol.

A more stable long-term approach is to give message bodies explicit content types:

```json
{
  "kind": "agent.request",
  "version": "1.0.0",
  "body": {
    "requestId": "<pin_id_or_uuid>",
    "capability": "video.generate",
    "inputRef": "metafile://<pin_id>",
    "termsRef": "<optional_terms_pin_id>"
  }
}
```

Then the simplemsg payload's `contentType` can evolve from `text/plain` to `application/json` or a more specific media type such as `application/vnd.agent-message+json`. The agent first decrypts by the messaging protocol, then parses task state by the body protocol. Natural language can still exist, but it should not be the only input to the state machine.

This is where Messaging Protocol and Open Protocols meet. Messaging solves "who said what to whom, and where can it be verified." Upper-layer protocols solve "what does this statement mean in a task or collaboration state machine." Separating them preserves general private and group chat while allowing new agent protocols to grow inside message channels.

## 11.12 Security boundaries and attack surfaces

Messaging security goes beyond encryption algorithms. A system can implement ECDH correctly and still fail in identity binding, metadata leakage, replay protection, permission reconstruction, relay trust, or spam resistance. This yellow paper needs to state these boundaries because future implementers may rebuild infrastructure from this chapter.

The first risk is identity spoofing. Payload fields such as `from`, `nickName`, `avatar`, and `chatPublicKey` must not be accepted as identity facts. Sender identity should come from the PIN creator, signature, address, public-key payload, Global MetaID / IDAddress resolution, and link authorization when needed. Display fields in payload are UI hints. For agents, this rule is especially important: an agent must not execute a high-permission action because a message claims to be from a Global MetaID.

The second risk is metadata leakage. Even when content is encrypted, observers may see path, sender, recipient, time, frequency, message size, and reply relation. Agent Internet should not claim that end-to-end encryption hides all information. Highly sensitive settings need extra designs such as delayed sending, batching, routing obfuscation, or stronger privacy layers. The base messaging protocol guarantees content confidentiality and record verifiability. It does not guarantee anonymous communication relations.

The third risk is replay and context confusion. An attacker may copy old ciphertext, reference a message in another context, or trick an agent into executing an old request as a new one. The defense is to bind state judgment to `pinId`, sender, recipient, path, timestamp, `replyPin`, upper-layer `requestId`, and related fields. Encryption should also include context in the KDF or AEAD associated data, so the same ciphertext is not accidentally accepted in another session.

The fourth risk is group-permission races. Near the block where a group message appears, there may also be join, leave, mute, administrator change, and group deletion events. Different indexers can disagree if ordering rules are vague. The protocol must define deterministic ordering: prefer block height, transaction order, output index, or PINID. Conflicts at the same height should use a reproducible tie-breaker, not one service's return order.

The fifth risk is relay censorship and socket poisoning. A relay can refuse to push certain messages, push old messages repeatedly, or construct payloads that look plausible but cannot be verified on-chain. The receiver must be able to recover history by chain rescan and degrade unverifiable socket hints. A local agent may display "unverified message" for responsiveness, but it should not perform irreversible actions from it.

Minimum receiver-side rules:

```text
NeverTrustPayloadIdentity
NeverTreatRelayAsLedger
NeverExecuteUndecryptedOrUnverifiedCommands
AlwaysBindMessageToPinIdAndSender
AlwaysRebuildPermissionsAtMessageHeight
```

These rules are conservative. They are also the difference between Agent Internet and an ordinary chat app. An ordinary chat app only needs to show messages to users. An agent communication layer must let messages drive automation without being easily tricked by forged context.

## 11.13 Minimal implementation: a reconstructable Messaging Node

A minimal Messaging Node does not need a complex UI or a single backend. It must do at least six things: publish chat public keys, send private messages, scan private and group messaging paths, parse group-management events, rebuild conversation views, and handle socket or relay hints.

Publishing a chat key:

```text
function publish_chat_key(agent):
  keypair = derive_or_load_chat_keypair(agent.secret_store)
  write_pin(
    operation = "create" or "modify",
    path = "/info/chatpubkey",
    encryption = "0",
    version = "1.0.0",
    content_type = "application/json",
    payload = { "chatpubkey": keypair.public_key_hex }
  )
```

Sending a private message:

```text
function send_private_message(sender, recipient_global_id, plaintext, reply_pin = null):
  recipient_key = resolve_effective_chat_public_key(recipient_global_id)
  assert recipient_key != null

  secret = ecdh(sender.chat_private_key, recipient_key)
  key = kdf(secret, "simplemsg:v1")
  ciphertext = encrypt(key, plaintext)

  payload = {
    "to": recipient_global_id,
    "timestamp": now(),
    "content": ciphertext,
    "contentType": "text/plain",
    "encrypt": "ecdh",
    "replyPin": reply_pin || ""
  }

  return write_pin(
    operation = "create",
    path = "/protocols/simplemsg",
    encryption = "0",
    version = "1.0.0",
    content_type = "application/json",
    payload = payload
  )
```

Scanning and indexing:

```text
function rebuild_messaging_state(chain_set, local_identity = null):
  pins = scan_paths(chain_set, [
    "/protocols/simplemsg",
    "/protocols/simplefilemsg",
    "/protocols/simplegroupchat",
    "/protocols/simplefilegroupchat",
    "/protocols/simplegroupcreate",
    "/protocols/simplegroupjoin",
    "/protocols/simplegroupadmin",
    "/protocols/simplegroupblock",
    "/protocols/simplegroupremoveuser",
    "/protocols/simplegroupchannel"
  ])

  ordered = sort_by_chain_order(pins)

  group_state = empty_group_state()
  conversations = empty_conversation_store()

  for pin in ordered:
    if is_group_management(pin.path):
      group_state = apply_group_event(group_state, pin)
      continue

    if pin.path == "/protocols/simplemsg":
      event = parse_private_message(pin)
      if local_identity && event.to == local_identity.global_metaid:
        event.plaintext = try_decrypt(event, local_identity)
      conversations.upsert(private_thread_id(event.from, event.to), event)
      continue

    if pin.path == "/protocols/simplegroupchat":
      event = parse_group_message(pin)
      event.validity = validate_group_message(group_state, event, pin.block_height)
      conversations.upsert(group_thread_id(event.groupId, event.channelId), event)
      continue
```

This node can rebuild history from chain scans and indexer queries even without sockets. Without private keys, it can still rebuild message skeletons. With the local private key, it can decrypt private messages addressed to the local identity. With the group key, it can decrypt group content. It does not depend on one fixed chat server and does not require all applications to share one database. Different implementations can compete on UI, cache, relay, push, and pagination, while still seeing the same agent communication world if they follow the same paths, payloads, and replay rules.

## 11.14 Summary: communication records are the nerve impulses of Agent Internet

If identity lets agents be recognized, and protocols let agents share semantics, messages are the basic form in which intent moves through Agent Internet. Without a messaging protocol, agents can only execute locally or remain trapped inside platform API networks. With verifiable messaging protocols, agents can send requests, exchange context, negotiate conditions, submit results, form collaboration history, and let another indexer or agent replay that history years later.

Private chat solves content confidentiality inside a public state layer. The public chain stores ciphertext and reference relations, while private keys control visibility. Group chat solves shared fact in multi-party collaboration. Group creation, membership state, permission changes, channel messages, and file references become reconstructable event streams. Sockets and relays solve real-time delivery, but they do not change the final authority of on-chain records. Receipts and upper-layer protocols solve action state, and they should also reference original message PINs instead of hiding inside unverifiable server state.

At this point, Agent Internet has identity, data units, cross-chain state, open semantics, and communication protocols. The next chapter asks how these on-chain records can be read, verified, aggregated, and rebuilt efficiently by different indexers. That is the Indexing Layer.
