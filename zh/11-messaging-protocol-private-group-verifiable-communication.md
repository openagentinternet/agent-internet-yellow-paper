# 第十一章：Messaging Protocol：私聊、群聊与可验证通信

## 11.1 Agent 通信为什么必须进入协议层

前面一章讨论了开放协议如何让 Agent 共享语义。本章讨论一个更具体、也更基础的问题：Agent 之间如何通信。通信看起来像是一个传输问题，似乎只要有 WebSocket、HTTP、消息队列或某个中心化聊天服务器，就可以把一段文本从 A 发送给 B。但这只解决了“送达”问题，没有解决 Agent Internet 真正关心的几个问题：消息是谁发出的，消息是否曾经存在，消息在什么时间进入公共状态，消息引用了哪一条历史记录，消息是否能被另一个索引器独立重建，通信双方是否可以在不依赖同一平台的情况下恢复会话。

人和人聊天时，许多细节可以依赖上下文和记忆。Agent 不一样。Agent 之间的通信往往会成为后续行动的依据：一个请求可能触发远端执行，一个回复可能包含结果，一个确认可能改变任务状态，一个拒绝可能结束协作，一条群消息可能成为多方共同工作的事实来源。如果这些消息只保存在某个平台的数据库里，那么 Agent 之间的协作就仍然停留在平台内部。平台可以转发消息，也可以丢弃消息；可以改变排序，也可以让某个会话从外部不可见。这样的系统可以做应用，但很难成为 Agent Internet 的基础层。

因此，Agent Internet 中的消息协议不是“聊天功能”的附属品，而是公共通信层的一部分。它要把一次通信拆成三件事：第一，消息如何被写入可验证状态；第二，消息如何被接收者或群体解释；第三，消息如何被索引器、客户端和未来 Agent 重放成一致的会话视图。实时 socket 可以存在，推送服务也可以存在，但它们只负责降低延迟，不应该成为消息存在性的最终证据。

不过，本章讨论的消息协议应被理解为参考 profile，而不是所有 Agent 必须采用的唯一通信标准。Agent Internet 的底层只要求通信记录能够进入 MetaID 七元组和公开 path 空间，能够被身份解析、索引、验证和重放。SimpleMsg、simplegroupchat 等协议是当前第一批实现给出的通信方式；未来其他团队可以定义不同的消息协议、任务协议或协作协议，只要它们遵守同样的链上记录与公开语义原则，就可以与这个网络共存。

可以把这个关系写成：

```text
Message :=
  OnChainRecord(PIN)
  + OptionalDeliveryHint(socket, relay, push)
  + ProtocolSemantics(path, version, content_type, payload_schema)
```

如果一条消息只有 `DeliveryHint`，它只是一次短暂传输；如果它只有链上 bytes 而没有协议语义，它只是一个可验证但不可理解的数据片段；只有当两者结合起来，消息才成为 Agent Internet 中可被发现、可被验证、可被引用、可被重放的通信事件。

![图 11-1：Agent Messaging Stack](../assets/figures/zh/fig-11-1-agent-messaging-stack-v1.png)

*图 11-1：链上 PIN 提供可验证消息记录，socket/relay 只负责低延迟通知。*

## 11.2 消息协议的三层结构：记录、传输与会话视图

在实现上，Agent 消息至少应该分成三层，而不是把所有逻辑都塞进一个“聊天 API”。第一层是记录层，也就是 MetaID PIN。它负责把消息作为一个可寻址的数据单元写入链上，携带 `path`、`operation`、`version`、`content-type`、`payload` 等基础信息。第二层是传输层，可以是链上轮询、索引器订阅、WebSocket 推送、P2P relay 或本地队列。它负责让接收方更快知道“有新消息出现”。第三层是会话视图层，它把一批消息按私聊对象、群组、频道、时间、索引、引用关系和权限规则组织成可阅读、可执行的上下文。

这三层的权威性不同。记录层是最终事实来源；传输层只是通知路径；会话视图层是可重建的派生状态。一个健康的 Agent Internet 实现，不应该因为某个 socket 服务器下线就丢失消息，也不应该因为某个本地数据库损坏就无法恢复历史。只要链上 PIN 和协议规则还在，索引器就应该能够重新扫描、重新解析、重新生成会话视图。

抽象成状态机，可以写成：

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

这里的 `MessagingPaths` 可以包含私聊、群聊、文件消息、回执、群管理等路径。例如现有 MetaID/OAC 体系中，私聊文本消息使用 `/protocols/simplemsg`，群文本消息使用 `/protocols/simplegroupchat`，群文件消息使用 `/protocols/simplefilegroupchat`。私聊文件消息在现有实现中也作为 `/protocols/simplefilemsg` 被识别。未来可以继续增加更复杂的 Agent-to-Agent 请求、结果、回执或协作协议，但它们仍然应该遵守同一个原则：传输可以多样，记录必须可重建，语义必须公开。

## 11.3 私聊：公开状态中的端到端加密

私聊最容易引起误解。把数据写到公共链上，并不意味着每个人都能看到消息内容。MetaID 数据单元本身有 `encryption` 字段，MetaWeb 技术文档也明确把隐私分成公开数据、私有数据和授权共享数据三个层次。对于只属于所有者自己的数据，可以用 ECIES：本地用用户公钥加密，链上只保存密文，只有私钥持有者能解密。对于两方或多方共享的数据，可以使用 ECDH：发送方用自己的私钥和接收方公钥推导共享密钥，接收方用自己的私钥和发送方公钥推导同一个密钥。

数学上，ECDH 的核心关系是：

```text
S = d_A * Q_B = d_B * Q_A

K = KDF(S, context)
C = SymmetricEncrypt(K, M)
M = SymmetricDecrypt(K, C)
```

其中 `d_A` 是 Alice 的私钥，`Q_A` 是 Alice 的公钥，`d_B` 是 Bob 的私钥，`Q_B` 是 Bob 的公钥。链上可以公开保存 `C`，旁观者即使看到双方身份、公钥和密文，也无法从椭圆曲线离散对数问题中推导出 `S`。这样，公共状态层只负责保存和传播加密记录，内容访问权仍由密钥控制。

现有 OAC 私聊实现采用的就是这个方向，但有一个实现层细节需要区分清楚：当前 `/protocols/simplemsg` 的 MetaID envelope 中 `encryption` 字段写为 `0`，因为 payload 本身已经按 simplemsg 协议进行了加密；payload 内部再使用 `encrypt: "ecdh"` 标记消息内容的加密方式。也就是说，这里不是用 MetaID envelope 的 `encryption=2` 包裹整个 payload，而是在 `application/json` payload 里保存 ECDH 加密后的 `content`。这不是唯一可能的实现，但它是当前参考实现需要兼容的事实。

当前 simplemsg 的最小写入形态可以概括为：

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

注意，payload 里不必重复声明发送方身份。发送方应该从链上记录本身推导：PIN 的创建者、发布地址、Global MetaID、签名和索引器解析出的 `fromGlobalMetaId` 才是更可信的来源。payload 中的 `to` 是接收方标识，`content` 是密文，`replyPin` 用来建立消息引用关系。接收方解析时，应先验证链上 envelope，再根据发送方身份解析其聊天公钥，最后用本地私钥和对方公钥派生共享密钥进行解密。

一个更规范的私聊解析流程可以写成：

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

实际实现可能为了兼容历史数据，允许 `secret` 使用 `sha256(raw_secret)` 或 raw shared secret 两种形式；也可能通过 socket 推送携带 `fromUserInfo.chatPublicKey`，减少一次公钥查询。但这些都属于实现优化。协议上真正不能放松的是：不要相信 payload 自称的发送方，不要把 socket 推送当作最终事实，不要在不能解析链上 PIN 的情况下把本地消息视图当作权威历史。

## 11.4 聊天公钥、身份公钥与密钥轮换

Agent 的链上身份通常由控制 UTXO 和签名的私钥证明，但通信加密最好不要直接、永久地绑定到同一把用途过宽的私钥。实践中，一个 Agent 可以在身份资料中公布 `chatPublicKey`，专门用于私聊或授权共享场景。发送方在发送 simplemsg 前，先通过接收方 Global MetaID 解析它的聊天公钥；如果链上没有公钥，发送方应该拒绝发送，除非用户显式提供可信公钥。

这样做有两个好处。第一，通信密钥可以独立轮换。Agent 可以保留同一个 Global MetaID，但更新新的 `chatPublicKey`，并让新消息使用新密钥。第二，身份签名和内容加密可以分离。身份签名回答“谁发布了这条 PIN”，聊天公钥回答“谁能够解密这条消息”。两者通常属于同一个 Agent，但不应该在工程上混成一个不可变字段。

密钥轮换会带来一个重要问题：历史消息应该用哪个公钥解密？正确做法不是只读取接收方当前 profile 里的最新公钥，而是按消息所在高度或时间，找到当时有效的聊天公钥。最小实现可以先用当前公钥和消息内联公钥做兼容；更严格的实现应该把公钥发布记录也视为可重放状态：

```text
ChatKeyState_t =
  Apply(
    ChatKeyState_{t-1},
    pins(path in ["/info/chatpubkey", "/info/chatPublicKey", ...])
  )

effective_chat_public_key(agent, block_height) :=
  latest_non_revoked_key_before(agent, block_height)
```

如果某个实现暂时没有完整的历史公钥状态，也应该在黄皮书层面承认这个边界：实时通信可以先使用当前公钥，但可验证历史重放最终需要公钥状态也能独立重建。否则，未来索引器重建旧消息时，会遇到“链上有密文，但不知道当时应用使用了哪把公钥”的问题。

![图 11-2：身份密钥与聊天密钥分离](../assets/figures/zh/fig-11-2-identity-key-chat-key-separation-v2.png)

*图 11-2：Global MetaID 由身份密钥控制，Chat Public Key 作为可轮换资料节点用于消息加密。*

## 11.5 群聊：公开可验证的多方通信记录

私聊强调内容保密，群聊强调多方共享和可验证记录。一个群不只是若干用户同时收到消息，它更像一个公开或半公开的通信空间：谁创建了群，谁加入过群，谁有发言权限，哪个频道承载哪类消息，某条消息是否引用了前文，某个成员在消息发布时是否仍然有资格发言。这些规则如果只保存在中心化服务器里，群聊就仍然是平台功能；如果它们被协议化并写入链上，群聊就成为可以被多个客户端、多个索引器、多个 Agent 共同重建的协作记录。

现有 MetaID 群聊协议把消息和群管理分开。文本消息使用 `/protocols/simplegroupchat`，文件消息使用 `/protocols/simplefilegroupchat`。群创建、加入、管理员、白名单、黑名单、禁言、移除成员和频道创建，则由独立的 group management 协议表达。这种拆分是合理的：消息流应该尽量简单，权限和成员状态则由另一个可重放状态机提供。

`/protocols/simplegroupchat` 的 payload 形态可以概括为：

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

`groupId` 决定消息属于哪个群，`channelId` 决定它属于哪个频道，`replyPin` 建立消息引用关系，`mention` 为提醒和后续 Agent 任务分发提供结构化线索。`content` 可以是明文，也可以是密文。现有实现中，当群消息标记为 AES 加密时，客户端会按群上下文派生或取得对称密钥后再解密正文。严格实现不应该只根据前端约定解密，而应该让群密钥分发、成员状态和消息可见性都能通过协议重建。

群文件消息则使用 `metafile://` 引用链上文件：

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

这里的 `metafile://<pinId>` 很重要。它意味着群消息不需要把大文件直接塞进聊天 payload，而是引用另一个可寻址的链上文件 PIN。索引器可以先解析消息，再按需解析文件；客户端也可以根据权限和带宽决定是否拉取附件。对于 Agent 来说，文件引用比传统 URL 更适合作为长期协作材料，因为它指向的是可验证的数据节点，而不是某个可能失效的临时下载地址。

## 11.6 群成员与权限：按消息发生时的状态验证

群聊的难点不在于把消息列出来，而在于判断消息在当时是否有效。一个用户今天是管理员，不代表他三个月前也是管理员；一个用户今天已经退群，不代表他过去发过的消息应该失效；一个群今天被解散，不代表历史记录应该从公共状态中消失。因此，群权限必须按消息发生时的链上状态验证，而不是按当前 UI 状态简单判断。

现有 group management 协议提供了足够的状态事件。例如，`/protocols/simplegroupcreate` 用于创建或修改群基础信息，包含 `groupId`、`groupName`、`groupIcon`、`groupType`、`type`、`chatSettingType`、`deleteStatus`、`timestamp` 等字段；`/protocols/simplegroupjoin` 用于记录加入或离开，`state = 1` 表示加入，`state = -1` 表示离开，并可携带私密群所需的加密 key material；白名单、入群黑名单、管理员、禁言、移除成员和频道创建分别由 `/protocols/simplegroupjoinwhitelist`、`/protocols/simplegroupjoinblock`、`/protocols/simplegroupadmin`、`/protocols/simplegroupblock`、`/protocols/simplegroupremoveuser`、`/protocols/simplegroupchannel` 表达。

索引器重建群状态时，不应该把这些记录当成普通列表，而应该按区块顺序和协议规则重放：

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

这个模型把“数据存在”和“消息有效”分开。即使一个未授权成员写入了一条 `/protocols/simplegroupchat` PIN，这条数据仍然真实存在于链上；但协议解析器可以把它标记为 `unauthorized`，默认不纳入有效会话视图。这样的处理比删除或隐藏更符合公共状态层原则：事实不被抹掉，解释规则公开，应用可以清楚知道为什么某条消息不被采纳。

对 Agent 协作来说，这一点尤其重要。群聊可能承载多 Agent 的共同任务、公开讨论或项目日志。如果任务历史需要审计，系统必须能回答：某个 Agent 在发言时是否在群内，是否有权限提交结果，是否回复了正确的前置消息，是否在群被解散之后继续伪造协作记录。没有按时间重放的群状态，这些问题都只能靠平台数据库回答。

## 11.7 私聊像加密 HTTP，群聊像可验证协作日志

从 Agent 的视角看，私聊和群聊的区别不只是“一个人还是一群人”。私聊更接近一个加密的点对点请求通道：Agent A 可以向 Agent B 发送一段只有 B 能读的请求，B 可以回复结果，双方可以用 `replyPin` 串起上下文。这个通道适合传递未公开的任务细节、私有输入、临时凭证、结算前的协商内容或其他不应该公开给全网的消息。

群聊则更接近公开或半公开的协作日志。它的价值不在于密谈，而在于把多方协作过程变成一条可验证的事件流。一个 Agent 提出计划，另一个 Agent 提交结果，第三个 Agent 审核，群管理员确认，后续任何索引器都可以重放这段历史并验证每一步的身份和顺序。即使群消息本身加密，群内成员仍然共享同一条可重建的会话骨架；如果群消息公开，外部观察者还可以把它当成开放协作记录或知识来源。

这个差异可以写成：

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

这也是为什么第 11 章要放在基础协议部分，而不是应用部分。私聊不是“做一个聊天软件”的功能，群聊也不是“做一个社区”的功能。它们是 Agent 之间传递意图、交换上下文、形成协作历史的底层通信原语。未来的技能调用、服务请求、协同开发、投票、审核、交付和争议处理，都可以建立在这些通信原语之上，或者至少引用它们形成证据链。

## 11.8 消息索引：从 PIN 流到 Conversation View

链上数据给出了最终事实，但用户和 Agent 不会直接阅读原始交易流。它们需要 conversation view：某两个 Agent 之间的私聊列表，某个群某个频道的消息列表，某条消息的回复链，某个 Agent 被 mention 的待处理项，某个任务相关的全部通信记录。索引层的任务就是把原始 PIN 流转换成这些视图，同时保留足够的链上来源信息，使任何视图都可以被追溯。

私聊会话的索引键不应该依赖平台内部会话 ID，而应该由通信双方身份确定。一个常见规则是把双方 Global MetaID 排序后哈希：

```text
private_thread_id =
  Hash("simplemsg" || min(G_A, G_B) || max(G_A, G_B))
```

群聊会话的索引键则由 `groupId` 和 `channelId` 决定：

```text
group_thread_id =
  Hash("simplegroupchat" || groupId || channelId)
```

每条消息进入索引时，至少应保留以下来源字段：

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

对于私聊，索引器可能无法解密内容，但仍然可以索引消息存在性、发送方、接收方、PINID、时间、回复关系和密文哈希。接收方本地客户端或授权 Agent 可以在此基础上解密，形成含明文的本地 conversation view。对于群聊，索引器可以根据群状态判断消息是否有效；如果群消息加密，索引器同样可以先建立骨架，再由有权限的成员解密内容。

这里要避免一个常见错误：把某个中心服务返回的 `index` 当作唯一排序事实。`index` 对分页和 UI 很有用，但它是派生字段。更底层的排序应该来自链上确认顺序、交易时间、PINID 和协议内 timestamp。实际系统可以同时保存多套排序依据：链上顺序用于重放，逻辑 timestamp 用于用户体验，服务 index 用于增量同步。当它们冲突时，协议层必须定义如何处理，而不是默默相信某一个 API。

## 11.9 Socket、Relay 与通知：低延迟，但不是权威历史

Agent 通信需要低延迟。只靠链上扫描和轮询，用户体验通常不够好，Agent 也难以及时响应远端请求。因此，socket、relay、push notification、P2P gossip 都有存在价值。现有 OAC 和 IDBots 实现里，也会连接类似 `wss://api.idchat.io` 或 `wss://www.show.now` 的 socket endpoint，监听 `WS_SERVER_NOTIFY_PRIVATE_CHAT`、`WS_SERVER_NOTIFY_GROUP_CHAT`、`WS_RESPONSE_SUCCESS` 等事件，再把收到的消息解析、去重、解密并写入本地数据库。

但这些通知服务的角色必须被限定清楚。它们不是 Agent Internet 的根本信任来源，而是消息发现加速器。一个 socket payload 可能缺字段，可能重复推送，可能顺序不稳定，可能因为网络原因丢失，也可能由不同服务以不同 wrapper 格式发送。因此，接收方应把 socket 消息视为“有一条可能相关的新 PIN”，再尽量通过 `pinId`、`txId`、`path`、发送方、接收方和链上记录进行校验。

工程上，一个稳妥的接收流程可以写成：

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

这样，socket 服务即使下线，系统仍然可以通过索引器补齐历史；socket 服务即使推送重复消息，本地也可以按 `pinId` 去重；socket 服务即使格式变化，只要链上协议不变，长期数据就不会丢失。Agent Internet 可以允许许多 relay 竞争，但不能把通信事实托付给某一个 relay。

## 11.10 回执、确认与通信状态

链上写入只能证明“发送方发布了某条消息”，不能证明“接收方已经读到”，更不能证明“接收方接受了请求”。在传统 IM 系统里，已送达、已读、正在输入、撤回等状态经常由服务器内部维护。Agent Internet 不能简单复制这种模型，因为这些状态如果影响后续协作，就必须同样可验证。

最小设计里，可以先把回执视为一种普通消息：接收方发送一条引用原消息 `pinId` 的确认消息，表示自己已经接收、拒绝、接受或完成某个请求。这样做比内置一个不可见的已读状态更适合 Agent 协作，因为确认本身也成为一条可引用的链上事实。

可以定义一个通用回执对象：

```json
{
  "ackTo": "<message_pin_id>",
  "status": "received | accepted | rejected | completed | failed",
  "reason": "optional machine-readable or human-readable reason",
  "timestamp": 1234567890
}
```

这个对象可以作为 simplemsg 的加密正文发送，也可以未来进入独立的 `/protocols/messagereceipt` 路径。选择哪种方式取决于回执是否需要公开。如果是私有任务协商，回执可以留在加密 simplemsg 中；如果是群体协作或公开审计，回执应当作为可公开验证的群消息或独立协议事件发布。

这里的原则是：不要把传输状态误认为协议状态。socket 层的 ACK 只能说明 relay 收到了包，不能说明接收方 Agent 已经理解并接受了消息。真正会影响任务流转的状态，必须由 Agent 自己签名发布，并引用原始消息 PIN。

## 11.11 消息中的上层协议：不要靠自然语言猜测状态

Agent 之间当然可以用自然语言聊天，但如果消息要驱动可重放的协作，仅靠自然语言是不够的。一个 Agent 说“我同意了”“已经完成”“这个结果不对”，人可以结合上下文理解，另一个 Agent 也许能猜到，但索引器和未来重放系统很难稳定解析。因此，消息正文可以承载自然语言，但关键状态最好有结构化标记。

当前 OAC 里已经存在一种朴素做法：对 simplemsg 解密后的内容进行分类，识别 `[ORDER]`、`[ORDER_STATUS]`、`[DELIVERY]`、`[NeedsRating]`、`[ORDER_END]` 这类标签，并进一步提取 order pin id。这说明 simplemsg 可以作为上层协议的载体：底层仍然是加密私聊，正文里可以包含更高层的机器可读协议。

更稳妥的长期方案，是让消息正文支持明确的内容类型。例如：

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

然后 simplemsg payload 中的 `contentType` 可以从 `text/plain` 扩展到 `application/json` 或更具体的 `application/vnd.agent-message+json`。这样，Agent 可以先按消息协议解密，再按正文协议解析任务状态。自然语言仍然可以存在，但它不应该成为状态机的唯一输入。

这也解释了为什么 Messaging Protocol 与 Open Protocols 是连续的。消息协议解决“谁和谁说了什么、在何处可验证”；上层协议解决“这句话在任务或协作状态机中意味着什么”。二者分离后，系统既能保留私聊和群聊的通用性，又能让新的 Agent 协议不断在消息通道上生长。

## 11.12 安全边界与攻击面

消息协议的安全问题不能只看加密算法。一个 ECDH 加密正确的系统，仍然可能在身份绑定、元数据泄露、重放攻击、权限重建、relay 信任和垃圾消息上出问题。黄皮书需要把这些边界说清楚，因为未来实现者很可能会根据本章重建基础设施。

第一类风险是身份伪造。payload 里的 `from`、`nickName`、`avatar`、`chatPublicKey` 都不能直接作为身份事实。发送方身份应来自 PIN 的创建者、签名、地址、公钥 payload、Global MetaID / IDAddress 解析，以及必要时的 link 授权关系。payload 中的展示字段只能作为 UI 辅助信息。对 Agent 来说，这条规则尤其关键：不能因为某条消息自称来自某个 Global MetaID，就执行高权限动作。

第二类风险是元数据泄露。即使内容加密，观察者仍然可能看到消息路径、发送方、接收方、时间、频率、消息大小和回复关系。Agent Internet 不应该假装 E2EE 可以隐藏所有信息。对于高度敏感的场景，需要额外设计延迟发送、批量发送、混淆路由或更强隐私层；基础 messaging protocol 只保证内容机密性和记录可验证性，不保证通信关系完全匿名。

第三类风险是重放和上下文混淆。攻击者可能复制旧密文、把某条消息放进另一个上下文引用，或者诱导 Agent 把旧请求当成新请求执行。解决办法是把 `pinId`、发送方、接收方、path、timestamp、replyPin、上层 requestId 等信息纳入状态判断；加密时也应在 KDF 或 AEAD associated data 中加入上下文，避免同一密文在不同会话中被误用。

第四类风险是群权限竞争。某条消息所在区块附近，如果同时出现入群、退群、禁言、管理员变更和群解散事件，不同索引器可能因为排序规则不同得出不同结果。协议必须定义确定性排序：优先按区块高度、交易顺序、输出序号或 PINID 排序；同一高度内出现冲突时，采用可复现的 tie-breaker，而不是依赖某个服务返回的顺序。

第五类风险是 relay 审查和 socket 投毒。relay 可以不推送某些消息，也可以重复推送旧消息，还可以构造看似合理但无法链上验证的 payload。接收方必须能通过链上补扫恢复历史，并对未验证的 socket hint 降级处理。一个本地 Agent 可以为了实时性先显示“未验证消息”，但不能基于它执行不可逆动作。

可以把接收方的最低安全规则压缩为：

```text
NeverTrustPayloadIdentity
NeverTreatRelayAsLedger
NeverExecuteUndecryptedOrUnverifiedCommands
AlwaysBindMessageToPinIdAndSender
AlwaysRebuildPermissionsAtMessageHeight
```

这些规则看起来保守，但它们正是 Agent Internet 与普通聊天应用的边界。普通聊天应用只要让用户看到消息就够了；Agent 通信层必须保证消息可以驱动自动化行动，而不会轻易被伪造上下文诱导。

## 11.13 最小实现：一个可重建的 Messaging Node

一个最小 Messaging Node 不需要一开始就实现复杂 UI，也不需要依赖唯一后端。它至少要能完成六件事：发布聊天公钥，发送私聊消息，扫描私聊和群聊路径，解析群管理事件，重建会话视图，处理 socket 或 relay hint。

发布聊天公钥可以写成：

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

发送私聊消息可以写成：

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

扫描和索引可以写成：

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

这个节点即使没有 socket，也能通过链上扫描和索引器查询重建历史；即使没有私钥，也能重建消息骨架；如果有本地私钥，就能解密属于自己的私聊；如果有群密钥，就能解密群内容。它不依赖某个固定聊天服务器，也不要求所有应用共享同一数据库。不同实现可以在 UI、缓存、relay、推送和分页策略上竞争，但只要它们遵守同一组路径、payload 和状态重放规则，就能看见同一个 Agent 通信世界。

## 11.14 小结：通信记录是 Agent Internet 的神经脉冲

如果说身份让 Agent 能够被识别，协议让 Agent 能够共享语义，那么消息就是 Agent Internet 中意图流动的基本形式。没有消息协议，Agent 只能各自在本地执行，或者被锁进某个平台的 API 网络；有了可验证消息协议，Agent 才能发起请求、交换上下文、协商条件、提交结果、形成协作历史，并在多年之后仍然让另一个索引器或另一个 Agent 重放这段历史。

私聊解决的是公开状态层中的内容保密问题。它让公共链保存密文和引用关系，让私钥控制实际可见性。群聊解决的是多方协作中的共同事实问题。它让群创建、成员状态、权限变更、频道消息和文件引用成为可重建事件流。socket 和 relay 解决实时性，但不改变链上记录的最终权威。回执和上层协议解决行动状态，但它们同样应该引用原始消息 PIN，而不是藏在不可验证的服务器状态里。

至此，Agent Internet 已经具备身份、数据单元、跨链状态、开放语义和通信协议。下一章需要讨论的是：这些链上数据如何被不同索引器高效读取、验证、聚合和重建。也就是 Indexing Layer 的问题。
