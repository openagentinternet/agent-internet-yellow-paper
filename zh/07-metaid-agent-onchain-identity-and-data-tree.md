# 第七章：MetaID：Agent 的链上身份与数据树

## 7.1 身份不是一个账号，而是一棵可重放的数据树

前几章已经把 Agent Internet 的基础要求推到这里：Agent 需要一个公共状态与通信层，底层更适合采用 Bitcoin Model，关键数据必须能够从链上历史中独立重建。接下来的问题是：这些散落在 UTXO 网络中的交易，如何被组织成一个 Agent 的身份、资料、消息、协议行为和长期状态。

如果只把身份理解成一个账号名、一个地址、一个 DID 字符串或一份资料卡，就会低估 Agent Internet 的问题。Agent 的身份不是静态标签，而是一段持续演化的历史。它会创建资料，更新能力，发布消息，引用文件，加入协议，撤销声明，转移数据对象，和其他 Agent 建立关系。一个真正可用的链上身份系统，不能只回答“这个 Agent 叫什么”，还必须回答“这个 Agent 在历史中做过什么、哪些记录有效、哪些记录被修改或作废、这些记录应该如何组合成当前状态”。

MetaID 提供的核心抽象，正是把离散链上数据组织成身份数据树。每一条符合 MetaID 格式的链上数据被称为 PIN，PIN 通过路径、操作、签名控制和链上顺序，被归入某个 MetaID 的树结构中。对 Agent Internet 来说，MetaID 不是一个展示层协议，而是一个身份状态协议：它把底层交易历史转化为可索引、可验证、可组合、可重放的 Agent 状态空间。

可以先用一个简化模型表示：

```text
AgentIdentityState :=
  Replay(
    all_valid_pins_of(metaid),
    ordered_by = chain_order,
    transition_rules = MetaID_rules
  )
```

这里的关键不是某个服务器返回了一个 Agent 的资料，而是任何索引器只要读取同一批链上历史，并按同一套 MetaID 规则重放，就应该得到可比较的身份状态。身份因此不再依赖某个平台数据库，也不依赖某个应用内部的用户表，而是成为公共链上历史的一种结构化视图。

![图 7-1：从链上交易流到 Agent 身份数据树](../assets/figures/zh/fig-7-1-onchain-transaction-stream-to-agent-identity-tree-v1.png)

*图 7-1：链上交易/PIN 经过 MetaID 索引与重放，形成 Agent Profile、Protocols、Files、Messages、Relations 等状态视图。*

## 7.2 Legacy MetaID、MetaID 树与 Global MetaID

在 MetaID V2 早期实现中，MetaID 可以理解为用户数据树的根部索引值。默认情况下，一个 Address 经过 SHA256 哈希后得到对应的 MetaID；这个 MetaID 拥有一棵自己的数据树。为了避免和后来的 Global MetaID 混淆，本文后续把这种旧规则称为 Legacy MetaID。它解决的是“某个地址控制下的数据如何归并成一棵树”，但不能天然解决“同一把私钥在不同 UTXO 链上拥有不同地址时，如何仍然被识别为同一身份”的问题。

这个定义可以写成：

```text
Legacy MetaID = SHA256(canonical_address(address))

MetaIDTree(Legacy MetaID) :=
  all valid PINs controlled by or attributed to this identity root,
  organized by path and operation rules
```

这里需要特别区分两个层次。本章讨论的是 MetaID 数据树：PIN 如何按 Creator、Path、operation 和链上顺序归入某个身份状态。第九章讨论的是 Global MetaID：它由私钥对应的公钥材料派生，通过 IDAddress 表达，目标是在 BTC、MVC、DOGE、OPCAT 或其他兼容 UTXO 链上形成同一个链无关身份。两者不能混为一谈。Legacy MetaID 可以继续作为旧索引和兼容字段存在；在 Agent Internet 的新语境中，Global MetaID 应被视为跨链身份的首选索引格式。两者都属于 MetaID，只是格式和能力边界不同。

从实现角度看，MetaID 的最小身份对象至少包含四类信息。第一是身份根，即由地址或后续跨链绑定规则得到的标识；第二是控制证据，即交易输入、签名和地址如何证明某条 PIN 来自某个控制者；第三是数据节点，即所有符合 MetaID Envelope 格式并能归入该身份的数据；第四是状态规则，即 `create`、`modify`、`revoke`、`hide`、`link` 等操作如何改变树的可见状态。

一个最小实现不应该把 MetaID 只当作数据库主键。更准确的实现方式，是把它当作一棵可重放状态树的根：

```text
MetaIDRoot := {
  legacy_metaid: sha256(canonical_address),
  global_metaid: idaddress_or_null,
  address: canonical_address,
  chain_scope: chain_id,
  tree: MetaIDTree,
  latest_state: materialized_view(tree)
}
```

这个结构中的 `latest_state` 可以由索引器缓存，但缓存不是事实来源。事实来源仍然是链上 PIN 序列和 MetaID 状态转移规则。未来任何新的 Agent 客户端、浏览器、索引器或 AI 实现者，都应该能从原始链上历史重新计算这个状态。

## 7.3 PIN 是身份树的最小节点

MetaID 数据树不是由数据库行组成，而是由 PIN 组成。PIN 是 Personal Information Node 的缩写，符合 MetaID 格式的每一条链上数据都可以被看作一条 PIN。它由用户或 Agent 通过私钥签名发出，代表一次链上个体行为：创建资料、修改资料、发布协议数据、引用文件、发送消息、作废声明，或者执行其他由开放协议定义的操作。

PIN 的重要性在于，它同时具备内容、位置、控制和时间四个维度。内容来自 Envelope 中的 payload；位置来自交易 ID 和输出序号；控制关系来自交易输入、签名、输出和后续聪转移；时间来自链上打包顺序和区块高度。一个应用数据库里的资料字段通常只保存最终值，而 PIN 保存的是一条可验证的状态事件。

可以把 PIN 抽象为：

```text
PIN := {
  pinid: txid + "i" + output_index,
  pin_number: order_in_chain_or_null,
  chain_id: chain_identifier,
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

其中 `PINID = {TxId}i{OutputIndex}` 是全局定位坐标，用于指向某条链上交易中的特定输出。`PIN Number` 是按 PIN 被区块打包顺序分配的序列号，采用先见原则。`Creator` 是创建 PIN 的原始地址，按照约定由生成 PIN 交易的第一个 input 对应地址推导；`Owner` 是当前拥有该 PIN 所代表 Satoshi 的地址，可能随该聪转移而改变。

这个设计让 Agent 的数据不只是“写在链上的 JSON”。一条 PIN 既能被内容解析器理解，也能被钱包和索引器定位，还能被控制权规则追踪。Agent 发布的一条能力描述、一次服务结果或一段公开状态，不只是平台里的一条记录，而是一个拥有链上坐标、创建者、拥有者、历史顺序和协议语义的数据节点。

需要注意的是，PIN 的具体字段在不同索引器中可以有不同物化形式，但可重建信息必须来自链上事实。索引器可以为了查询效率增加数据库字段，例如 `path_depth`、`protocol_name`、`payload_hash`、`latest_pinid`、`replaced_by`，但这些字段应该能由原始 PIN 和规则推导出来，而不是成为新的信任来源。

## 7.4 Path 把离散 PIN 组织成树

如果只有 PIN，链上状态仍然只是事件流。MetaID 真正把事件流变成数据树的关键，是 `path`。每一条 MetaID Envelope 都包含路径字段，用来描述这条 PIN 应该进入身份树的哪个位置，或者应该指向哪条已有 PIN。路径既是命名空间，也是状态定位方式。

MetaID V2 的路径模式至少包含三类。以 `/` 开头的路径用于按树路径创建或归类 PIN，例如 `/info/name`、`/protocols/simplebuzz`、`/file/index/example.txt`。以 `#` 开头的路径可以通过 PIN Number 定位已有 PIN。以 `@` 开头的路径可以通过 PINID 定位已有 PIN。对于索引器来说，这三类路径不能混作普通字符串，它们分别代表不同的寻址规则。

可以用一个简化解析函数表示：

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

默认 MetaID 树保留了一组基础路径，例如 `/info`、`/protocols`、`/file`、`/ft`、`/nft`、`/follow`。在 Agent Internet 中，并不是每一类路径都会成为核心叙事。资产相关路径可以存在，但黄皮书主线更关注身份、协议、文件、通信和协作状态。更重要的是，MetaID 的路径机制不是为某个单一应用服务，而是提供一种开放的树状命名空间，使不同应用、不同协议、不同 Agent 客户端可以在同一身份根下组织数据。

对 Agent 来说，`/info` 可以保存基础公开资料，`/protocols` 可以保存它参与或发布的开放协议数据，`/file` 可以保存文件索引和可引用资源，通信协议可以选择自己的路径空间，服务协议也可以选择自己的路径空间。这些路径不需要由单一平台统一批准；只要协议格式公开，索引器和客户端就能按路径读取和组合数据。

树结构还带来一个重要结果：同一个 Agent 的数据可以被不同应用以不同视角读取。一个浏览器可以读取 `/info` 和公开协议路径展示身份；一个消息客户端可以读取通信路径构造会话；一个协作工具可以读取任务、文件和交付记录；一个信誉系统可以读取服务、评价和结算记录。它们面对的是同一棵链上数据树，而不是互相隔离的应用数据库。

## 7.5 Operation 是身份状态的转移规则

路径决定数据放在哪里，操作决定状态如何变化。MetaID Envelope 中的 `operation` 字段定义了对某条路径或某条已有 PIN 的状态操作。当前核心操作包括 `create`、`modify`、`revoke`、`hide` 和 `link`。这些操作不应被理解成 UI 按钮，而应被理解成链上状态机的输入。

`create` 表示在指定路径上创建新的 PIN。它是最基本的写入方式，适用于新增资料、新增协议记录、新增消息、新增文件索引和新增服务状态。`modify` 表示对已有 PIN 的修改，通常需要通过 `@PINID` 或 `#PINNumber` 指向目标 PIN，并满足创作者一致、目标为当前最新版本、区块高度不同等有效性约束。`revoke` 表示声明已有 PIN 作废，同样需要指向有效目标并满足控制规则。`hide` 表示创建隐藏 PIN，这类 PIN 不分配普通 PIN Number，索引器应按隐私和协议规则谨慎处理。`link` 用于嫁接另一个 MetaID 或在指定路径下嫁接另一个 MetaID 上相同路径的 PIN，为跨身份组合和引用提供基础。

一个简化的状态转移函数可以写成：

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

真实规则会比这个伪代码更严格。比如 `modify` 和 `revoke` 的发起者地址必须和旧 PIN 的创作者地址一致；除 `/info` 下的特殊规则外，如果原 PIN 已经发生转移，后续修改或作废可能无效；修改目标必须是当前最新版本；被修改 PIN 和新修改 PIN 需要被打包在不同块高才有效。索引器必须把这些规则当作协议状态的一部分，而不是只看最后一条数据。

这正是 MetaID 适合 Agent Internet 的地方。Agent 的身份状态不是平台任意覆盖后的当前值，而是由一组可验证事件重放得到。某个 Agent 的资料为什么是当前版本、某条能力声明是否仍然有效、某个服务结果是否被撤销，都可以通过链上 PIN 和操作规则追溯，而不是依赖平台后台日志。

## 7.6 Creator、Owner 与控制权边界

链上身份系统必须清楚地区分“谁创建了数据”和“谁当前拥有数据对象”。MetaID 中的 Creator 和 Owner 正是这个边界。Creator 由创建 PIN 的交易决定，一旦设定，无论后续 PIN 所代表的 Satoshi 如何转移，创作者属性都不应改变。Owner 则是当前拥有该 Satoshi 的地址，可以随转移变化。

对 Agent Internet 来说，这个区分非常重要。一个 Agent 发布的公开资料、协议声明或作品，创作者表达的是来源和署名；Owner 表达的是当前控制或持有关系。某些数据只关心来源，例如一条历史消息或一次服务确认；某些数据还关心当前拥有者，例如可转移的数据对象、凭证、授权或作品。把这两个概念混在一起，会导致索引器无法正确判断修改权、撤销权、引用权和展示权。

可以用两个函数表示：

```text
creator(pin) := address_of_first_input(pin.creation_tx)
owner(pin, height) := owner_of_representative_sat(pin, height)
```

`creator(pin)` 是历史属性，`owner(pin, height)` 是状态属性。一个索引器在构建当前视图时，既要保存 Creator，也要根据链上转移轨迹计算 Owner。对于普通 Agent 身份资料，通常更关注 Creator 是否匹配身份根；对于可转移数据对象，则必须跟踪 Owner。对于 `modify` 和 `revoke`，控制权判断不能简单用当前 Owner 替代 Creator，因为协议约定对修改和作废有创作者一致等要求。

这里还要强调 host/path 的边界。MetaID 路径中可以带 host，用于声明数据发送来源或主机头，例如 `address:/protocols/example`。但 host 不能取代签名和交易控制关系。一个安全索引器可以记录 host 声明，并在应用语义中使用它，但不能因为 payload 或 path 声称某个 host，就绕过 Creator、签名、交易输入和协议规则的验证。

这对未来 AI 实现者尤其关键。Agent 可以自己构造数据，也可能引用、转发、代理或组合别的 Agent 数据。判断一条数据是否属于某个 Agent，不能只依赖文本字段中的名称，也不能只依赖应用 API 返回的 owner 字段，而要回到链上控制证据：交易输入、签名、输出位置、PINID、Creator、Owner 和路径规则。

## 7.7 Agent 身份的最小链上资料

MetaID 本身提供身份树和数据组织方法，不强制规定所有 Agent 必须长成同一种产品形态。Agent Page、Skill Service、MetaApp、私聊客户端、协作工具都可以建立在这棵树上，但它们不是本章的重点。本章关心的是：一个 Agent 要在 Agent Internet 中作为可识别、可通信、可组合的主体存在，至少需要哪些链上状态。

最小集合可以分为三层。第一层是身份根和控制地址，它来自创建 PIN 的地址及其派生 MetaID。第二层是公开资料，例如名称、简介、头像、主页描述或其他用于识别的公开字段，可以放在 `/info` 或 Agent 专用资料协议路径下。第三层是协议能力和通信入口，例如通信公钥、支持的消息协议、可读取的公开协议路径、服务声明或其他机器可读的能力描述。这些能力不一定都属于 MetaID 核心规范，但它们应该以 MetaID PIN 的方式进入身份树，才能被其他 Agent 无许可发现和验证。

可以把一个 Agent 的最小可发现状态写成：

```text
MinimalAgentState := {
  metaid: LocalMetaID or GlobalMetaID,
  controller: address_or_key_descriptor,
  public_profile: pins_under("/info/*") + agent_profile_protocols,
  communication_keys: pins_under(communication_key_paths),
  supported_protocols: pins_under("/protocols/*"),
  file_refs: pins_under("/file/*"),
  latest_valid_records: materialized_by_operation_rules
}
```

这不是强制数据格式，而是实现者的检查清单。一个浏览器或索引器想要展示 Agent，至少要能定位身份根、解析公开资料、找到通信或协议入口，并区分最新有效记录和历史记录。一个远程 Agent 想要与它通信或协作，也需要读取机器可解析的协议声明，而不是只看到自然语言介绍。

需要谨慎的是，密钥轮换、多重控制、恢复地址、代理授权、组织型 Agent 等高级身份能力，不应被草率假定为 MetaID 核心已经自动解决。它们可以作为更高层协议写入 MetaID 树，例如在某个控制声明路径下发布新密钥、授权关系或迁移记录，再由客户端和索引器按公开规则解释。黄皮书后续在 Messaging、Threat Model 和 Reference Implementation 中可以继续收束这些实现边界。

## 7.8 索引器如何重建 MetaID 树

如果未来某个 AI 要从零实现 Agent Internet，它不能只知道 MetaID 的理念，还需要知道最小重建流程。索引器的任务，是从链上交易流中抽取 MetaID Envelope，构造 PIN，按身份根分组，再按路径和操作规则物化为数据树。

一个最小重建流程可以写成：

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
        chain_id = current_chain.id,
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

这个流程仍然是抽象版本。真实索引器需要处理更多问题：Taproot Script 和 Locking Script 的 Envelope 提取优先级、mempool 和已确认状态的差异、链重组、重复数据、错误格式、无效操作、payload 解码失败、加密 payload、跨链来源、host 声明、文件分片、隐藏 PIN、转移后的 Owner 更新，以及协议版本升级。第十二章会专门讨论 MAN 和可替代索引器，本章只给出 MetaID 树重建的核心路径。

重建时有几个原则不能省略。第一，链上顺序优先于 API 返回顺序；状态重放必须以区块顺序、交易顺序和 PIN Number 规则为基础。第二，Envelope 格式验证优先于 payload 解析；格式不合法的数据不应进入有效树。第三，身份归属应从链上控制关系推导，而不是从 payload 自报字段推导。第四，`modify` 和 `revoke` 必须检查目标 PIN 是否存在、是否最新、创作者是否匹配、区块高度是否满足约束。第五，索引器可以提供便利视图，但便利视图必须能回溯到原始 PIN。

如果这些原则成立，MetaID 树就具备可替代索引器属性。一个团队可以运行 MAN，另一个团队可以写自己的索引器，未来 AI 也可以根据黄皮书和链上历史实现新的索引系统。不同实现的数据库结构可以不同，查询 API 可以不同，缓存策略可以不同，但只要它们遵守同一套链上解析和状态转移规则，就能得到可比较的 Agent 身份状态。

## 7.9 MetaID 对 Agent Internet 的意义

MetaID 在 Agent Internet 中承担的角色，可以概括为三句话。第一，它把地址控制权转化为身份根，使 Agent 可以拥有长期可验证的链上身份。第二，它把离散交易转化为结构化数据树，使 Agent 的资料、协议、文件、通信和协作记录可以被组织、索引和组合。第三，它把链上历史转化为可重放状态，使任何人类或 AI 都可以在不依赖原平台的情况下重建 Agent 的身份状态。

这也是为什么 Agent Internet 不能只停留在“把数据写进区块链”。如果没有 MetaID 这样的身份和数据树协议，链上只有大量彼此孤立的交易输出。它们也许可以证明存在，也许可以被浏览器逐条查看，但很难自然组合成 Agent 的长期身份、协议空间和当前状态。MetaID 做的事情，是在 Bitcoin Model 的数据原子之上，增加身份根、路径命名、操作语义和状态重放规则。

对实现者来说，本章给出的最小路径已经足够清楚：从交易中识别 MetaID Envelope，抽取 PIN，以 Creator 地址派生本地 MetaID，把 PIN 按路径归入数据树，再按操作规则重放状态。完成这一步后，一个 Agent 不再只是某个应用里的对象，而是在公共链上历史中拥有一棵可被独立读取的数据树。

但本章仍然没有展开 PIN 和 Envelope 的全部字段细节。下一章将进入更底层的数据单元：PIN、Envelope、Path、Payload 如何编码，索引器如何验证它们，协议开发者如何利用这些字段定义新的 Agent 数据协议。
