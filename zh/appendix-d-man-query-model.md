# 附录 D：MAN 查询模型

## D.1 本附录的范围

MAN 是 MetaID App Node 的缩写。在 MetaID 原始文档中，MAN 被定义为适配 MetaID V2 协议的后端索引器，也是面向 MetaID 数据的分布式存储数据库；它按照区块顺序和交易顺序索引 MetaID 协议数据，同时支持 mempool 中的数据索引，并为常用数据应用提供通用查询 API。当前 `man-p2p` 实现进一步扩展为多链 MetaID indexer：它支持 Bitcoin、Dogecoin 和 MVC，使用链适配器解析不同 UTXO 网络上的 PIN，使用 PebbleDB 存储读模型，并通过 Gin 暴露 REST API。

本附录只讨论 MAN 对 Agent Internet 有用的查询模型。这里不把 MAN 写成新的信任中心，也不把某一个公开 MAN 服务写成协议的一部分。MAN 的位置很明确：它是从链上 PIN 流派生出来的读模型实现。客户端可以调用它，是因为它快、方便、已经索引好了；但它返回的数据原则上应该可以由任何兼容索引器从同一批链上数据重新计算。

本附录中出现的 `chainName` 是 MAN 当前实现使用的来源标签，用于选择 adapter、展示来源网络、打开区块浏览器或回查节点数据。它不是 MetaID Envelope 字段，不是 PINID 的组成部分，也不是 Agent Internet 的协议层字段。协议层引用一条 PIN 时仍然使用 PINID；MAN 可以额外返回 `chainName`，只是为了让客户端知道怎样回到原始承载网络验证它。

换成实现语言，可以把 MAN 看成这样一个函数：

```text
MAN(chain_data, mempool_data, metaid_parser, protocol_reducers, coverage_config)
  -> queryable_read_models
```

其中 `chain_data` 和 `mempool_data` 是输入，`metaid_parser` 负责把链上 bytes 解析成 PIN，`protocol_reducers` 负责把 `/info/*`、`/protocols/*` 等路径折叠成更容易查询的状态，`coverage_config` 说明这个节点索引了哪些链、哪些高度、哪些 path、哪些内容体。一个 MAN 节点可以是全量节点，也可以是面向某些 Agent、某些应用或某些协议的选择性节点；只要它清楚声明自己的覆盖范围，它就仍然可以是 Agent Internet 的一部分。

## D.2 MAN 不是什么

MAN 查询模型最容易被误解成“Agent Internet 的中心 API”。这种理解是不准确的。中心 API 的数据通常由平台私有数据库持有；MAN 的数据来自链上 PIN，数据库只是索引结果。中心 API 下线后，应用可能失去事实来源；MAN 下线后，事实仍然在链上，其他索引器可以重新扫链、重新解析、重新构建同样的读模型。

所以，MAN 的接口不应该被理解为协议本身。`/api/pin/path/list?path=/protocols/simplemsg` 是一种查询入口，不是 SimpleMsg 协议；`/api/info/metaid/:metaId` 是一种 profile 读模型，不是身份本身；`/api/mempool/list` 是未确认数据的观察窗口，不是最终状态。真正的协议事实仍然是 MetaID Envelope、PINID、path、payload、链上顺序和协议 reducer。

这个边界对后续 AI 实现尤其重要。一个未来的 Agent 如果要重建 Agent Internet，不需要复制 MAN 的全部代码结构，也不需要照搬 Gin、PebbleDB 或某个公开域名。它需要复制的是查询模型背后的确定性：如何解析 PIN，如何建立 path 索引，如何按 MetaID 和 path 查询，如何分页，如何处理 mempool，如何把返回结果标明为 confirmed 或 unconfirmed，如何让调用方知道数据覆盖范围。

## D.3 当前 MAN 的主要输入

当前 `man-p2p` 的主流程可以概括为：初始化 TOML 配置，初始化链适配器，启动 API server，启动 ZMQ 监听，然后周期性运行索引循环。链适配器把不同 UTXO 网络的物理格式转换成统一的 PIN 流。Bitcoin、Dogecoin、MVC 的 inscription 承载方式并不相同，但 MAN 核心层看到的目标都是同一种 `PinInscription` 对象。

最少需要处理三类输入。第一类是已确认区块，它给出确定的区块高度、交易顺序、交易位置和链上时间。第二类是 mempool，它给出低延迟但可能回滚的未确认 PIN。第三类是 P2P 或其他节点同步来的 PIN 数据，当前 `man-p2p` 中已有 `/metaid/pin-sync/1.0.0` 的 P2P 同步协议和 presence 相关接口。不同输入进入同一个索引器时，必须保留来源状态：一条已确认 PIN 和一条 mempool PIN 不能被混成同一类最终事实。

可以把输入边界写成：

```text
ConfirmedInput := {
  chainName,
  blockHeight,
  blockHash,
  blockTime,
  txIndex,
  txid,
  rawTransaction,
  parsedPins
}

MempoolInput := {
  chainName,
  seenTime,
  txid,
  rawTransaction,
  parsedPins
}

PeerInput := {
  peerId,
  receivedAt,
  pinId,
  pin
}
```

MAN 可以把三类输入都写入读模型，但对外查询时应保留 `chainName`、`genesisHeight`、`timestamp`、`seenTime`、`status` 等字段，使客户端知道它读到的是已确认事件、未确认事件，还是来自其他节点广播后进入本地 mempool 视图的事件。

## D.4 `PinInscription`：MAN 查询的基本返回对象

MAN 的通用查询面围绕 `PinInscription` 展开。这个结构比 MetaID Envelope 更宽，因为它既保存链上协议字段，也保存索引器派生字段。未来实现不必逐字复制 Go 结构体，但至少要提供同等语义，否则客户端无法做跨索引器校验。

当前 `PinInscription` 的核心字段可以分为几组：

| 字段 | 含义 |
| --- | --- |
| `id` | PINID，通常是客户端、协议 payload 和索引器之间共同引用的主键。 |
| `number` | MAN 为 PIN 分配或记录的序号，用于浏览和兼容旧查询。 |
| `metaid` | 当前 PIN 归属或关联的 MetaID。 |
| `address` | 当前 PIN 所在或关联地址。 |
| `creator` | 创建者地址，代码字段名为 `CreateAddress`，JSON 输出为 `creator`。 |
| `createMetaId` | 创建者对应的 MetaID。 |
| `globalMetaId` | 当前 PIN 可归并到的 Global MetaID。 |
| `initialOwner` | 初始拥有者地址。 |
| `output` / `outputValue` | PIN UTXO 的 outpoint 与金额。 |
| `timestamp` | 链上或 payload 相关时间。 |
| `seenTime` | MAN 观察到 mempool PIN 的时间；排序时优先于 `timestamp`。 |
| `genesisHeight` | PIN 创建交易所在区块高度；mempool 场景可使用 `-1` 标记。 |
| `genesisTransaction` | PIN 创建交易 txid。 |
| `txIndex` / `txInIndex` | PIN 所在交易或输入位置相关索引。 |
| `location` | 更细粒度的链上位置表达。 |
| `operation` | MetaID operation，例如 `create`、`modify`、`revoke` 等。 |
| `path` | MetaID path，例如 `/info/chatpubkey`、`/protocols/simplemsg`。 |
| `parentPath` / `originalPath` | path 派生字段，用于树结构和引用恢复。 |
| `encryption` / `version` / `contentType` | MetaID Envelope 的协议字段。 |
| `contentBody` / `contentSummary` | payload 原文和摘要；列表接口通常会清空或压缩正文。 |
| `status` / `originalId` / `modify_history` | 记录 modify、revoke、隐藏、销毁等状态所需的派生字段。 |
| `pop` / `popLv` / `popScore` | Proof of Publication 相关字段。 |
| `chainName` | PIN 来源链，例如 `btc`、`mvc`、`doge`。 |

查询实现时要区分“列表摘要”和“详情对象”。列表接口为了性能，可能只返回 `contentSummary` 或把 `contentBody` 清空；详情接口可以返回完整 `contentBody`，并补充 `Preview`、`Content` 等 URL。客户端如果要做协议级验证，不应只依赖列表摘要，而应按 PINID 再拉取详情或直接从链上验证 payload。

## D.5 PebbleDB 索引表：为什么查询可以快

MAN 使用 PebbleDB 构建多个前缀索引。当前 `man-p2p` 中，PIN 本体分片存储在 `PinsDBs`，分页排序信息放在 `PinSort`，区块信息放在 `BlocksDB`，统计计数放在 `CountDB`，用户资料放在 `MetaidInfoDB`，按 path 查询的索引放在 `PathPinDB`，按 MetaID/path 查询的索引放在 `AddressDB`，mempool PIN 放在 `PinsMempoolDb`。此外还有通知、转移和 MRC20 等专用表。

这些表不是协议要求，但它们揭示了一个可复现的查询模型：PIN 本体和查询索引分开保存。PIN 本体以 `pinId` 为主键；path、MetaID、排序、mempool 等查询需求用额外 key 映射到 `pinId`，查询时先扫轻量 key，再批量读取 PIN 本体。

当前实现中的关键排序 key 可以抽象为：

```text
SortCoord := zero_pad(sortTime, 10) + "&" + chainName + "&" + zero_pad(height, 10)

PinSortKey :=
  SortCoord + "&" + hash(path) + "&" + metaid + "&" + pinId

PathSortKey :=
  hash(path) + "&" + SortCoord + "&" + pinId

AddressPathSortKey :=
  metaid + "&" + hash(path) + "&" + SortCoord + "&" + pinId
```

这里的 `hash(path)` 在当前代码中复用了 `common.GetMetaIdByAddress(path)` 这一类 SHA256 风格的转换函数。这个命名来自历史实现，不代表 path 是 address；实现者只需要知道：path 在索引 key 中不会直接以原文出现，而是会先变成固定长度 hash，以便做前缀扫描和计数。

`sortTime` 的选择也需要注意。当前 MAN 使用：

```text
sortTime = seenTime > 0 ? seenTime : timestamp
```

也就是说，mempool PIN 如果有 `seenTime`，查询排序会优先使用节点首次观察时间；已确认 PIN 或没有 `seenTime` 的数据则使用 `timestamp`。这使 mempool 列表和 path 列表能更接近“节点看到事件的时间顺序”，但它也意味着不同 MAN 节点在 mempool 阶段的排序可能有差异。确认后，最终排序应回到链上区块和交易位置能证明的顺序。

## D.6 通用查询接口

当前 `man-p2p` 的通用 API 使用统一响应外壳：

```json
{
  "code": 1,
  "message": "ok",
  "data": {}
}
```

错误响应也使用同一类结构，例如参数错误、服务异常、找不到 PIN 等。客户端不应只看 HTTP status，因为部分业务错误会用 HTTP 200 返回 `code != 1`。更稳妥的判断方式是同时检查 HTTP status、`code`、`message` 和 `data` 形态。

Agent Internet 最小客户端通常需要以下接口：

| 接口 | 用途 | 关键参数 |
| --- | --- | --- |
| `GET /health` | 节点健康检查，返回 `status` 与 `version`。 | 无 |
| `GET /api/pin/:numberOrId` | 按 PIN number 或 PINID 获取 PIN 详情。 | path param |
| `GET /api/pin/list?page=&size=&lastId=` | 查询全局 PIN 列表。 | `page`、`size`、可选 `lastId` |
| `GET /api/mempool/list?page=&size=` | 查询 mempool PIN 列表。 | `page`、`size` |
| `GET /api/pin/path/list?path=&size=&cursor=` | 按 path 查询 PIN。 | `path`、`size`、可选 `cursor` |
| `GET /api/address/pin/list/:address?path=&size=&cursor=` | 按 address 推导 MetaID 后，再按 path 查询该身份的 PIN。 | `address`、`path`、`size`、可选 `cursor` |
| `GET /api/metaid/pin/list/:metaid?path=&size=&cursor=` | 按 MetaID 与 path 查询 PIN。 | `metaid`、`path`、`size`、`cursor` |
| `GET /api/info/address/:address` | 按 address 获取用户 info 聚合状态。 | `address` |
| `GET /api/info/metaid/:metaId` | 按 MetaID 获取用户 info 聚合状态。 | `metaId` |
| `GET /api/metaid/list?page=&size=` | 查询已索引 MetaID 列表。 | `page`、`size` |
| `GET /content/:number` | 获取 PIN content 的浏览器内容入口。 | path param |
| `GET /api/p2p/status` | 查询 P2P 模块状态。 | 无 |
| `GET /api/p2p/peers` | 查询当前 peers。 | 无 |
| `GET /api/p2p/presence` | 查询 presence 视图，包括在线 Bot 列表。 | 无 |

部署 SOP 中还要求保持旧式 `/pin/*` 与新式 `/api/pin/*` 的路径兼容，尤其是 `/pin/path/list?...` 与 `/api/pin/path/list?...`。这属于公共服务兼容性要求，不改变查询语义。新的实现如果只做协议兼容，可以先实现 `/api/*`；如果要兼容已有客户端，应同时支持旧式入口或在网关层做 rewrite。

历史 MetaID App Node 文档还提到过 `/api/generalQuery`，支持 `get`、`count`、`sum` 等通用查询形式。但本附录以当前 `man-p2p` 代码中可见、Agent Internet 最小实现需要的查询面为准，不把 `generalQuery` 作为必须实现的接口。

## D.7 Path 查询：读取某个协议流

对 Agent Internet 来说，最重要的查询不是“全站列表”，而是“按 path 读取某个协议流”。例如：

```text
GET /api/pin/path/list?path=/protocols/simplemsg&size=20&cursor=0
GET /api/pin/path/list?path=/info/chatpubkey&size=20&cursor=0
GET /api/pin/path/list?path=/protocols/metaprotocol&size=40&cursor=0
```

当前实现中，`/api/pin/path/list` 要求 `path` 和 `size`；`size <= 0` 或 `size > 100` 时会被重置为 `20`。`cursor` 可以为空或 `"0"`，表示第一页。返回结构为：

```json
{
  "code": 1,
  "message": "ok",
  "data": {
    "list": [],
    "total": 0,
    "nextCursor": ""
  }
}
```

`nextCursor` 不是页码，而是底层 PathSortKey。下一页查询应把上次返回的 `nextCursor` 原样传回：

```text
GET /api/pin/path/list?path=/protocols/simplemsg&size=20&cursor=<nextCursor>
```

这个设计的好处是分页不依赖 offset。对不断增长的链上事件流来说，offset 分页容易在新数据插入时跳页或重复；cursor 分页可以从某个排序 key 继续逆序扫描。当前实现的 path 查询会从最新 key 开始，逆序收集 PINID，再批量读取 PIN 本体，所以返回结果通常是按时间倒序排列。

最小客户端可以这样读取某个协议流：

```text
function query_path(manBaseUrl, path, limit):
  cursor = "0"
  result = []

  while result.length < limit:
    page = GET manBaseUrl + "/api/pin/path/list", {
      path,
      size: min(100, limit - result.length),
      cursor
    }

    assert page.code == 1
    result += page.data.list

    if page.data.nextCursor == "":
      break

    cursor = page.data.nextCursor

  return result
```

如果客户端要做严格协议验证，应对返回的每个 PIN 再按 `id` 拉取详情，或者用链节点重新验证 `genesisTransaction` 中的 MetaID Envelope。MAN 的 path 查询解决的是发现和分页，不替代最终验证。

## D.8 MetaID + Path 查询：读取某个 Agent 的某类数据

按 path 查询得到的是全网协议流；按 MetaID + path 查询得到的是某个身份在某个 path 下的数据。这是 Agent profile、聊天公钥、某个 Bot 发出的消息、某个 Agent 的公开内容等状态重建的基础。

当前 MAN 有两个相关接口。一个按 address 查询：

```text
GET /api/address/pin/list/:address?path=/info/chatpubkey&size=20&cursor=0
```

handler 会先用 address 推导 MetaID，再调用 `GetPinByMetaIdAndPathPageList(metaid, path, cursor, size)`。另一个直接按 MetaID 查询：

```text
GET /api/metaid/pin/list/:metaid?path=/info/chatpubkey&size=20&cursor=0
```

当前 `getAllPinByPathAndMetaId` handler 要求 `cursor` 参数存在；首页应显式传 `cursor=0`。这个接口的返回结构也是：

```json
{
  "code": 1,
  "message": "ok",
  "data": {
    "list": [],
    "total": 0,
    "nextCursor": ""
  }
}
```

底层 `AddressDB` 的 key 形态是：

```text
metaid + "&" + hash(path) + "&" + sortTime + "&" + chainName + "&" + height + "&" + pinId
```

因此，它能用前缀扫描快速找到某个 MetaID 在某个 path 下的历史事件。读取 `/info/name`、`/info/avatar`、`/info/bio`、`/info/chatpubkey` 这类 profile 数据时，客户端不能简单取第一条就结束；它还需要按 `operation`、`modify`、`revoke`、`status` 和协议规则折叠出当前有效值。MAN 的 `MetaidInfoDB` 已经提供了一个聚合后的 info 视图，但如果客户端要独立验证，仍然应回到 MetaID + path 的 PIN 流。

## D.9 Info 查询：快速读取身份资料

MAN 提供了聚合后的用户资料查询：

```text
GET /api/info/address/:address
GET /api/info/metaid/:metaId
```

返回数据基于 `MetaidInfoDB`，包括 `metaid`、`name`、`avatar`、`bio`、`globalMetaId`、`chatpubkey`、`chatpubkeyId` 等字段。对 Agent Internet 客户端来说，这个接口非常实用：发送 SimpleMsg 前，可以先通过它解析接收方的 `chatpubkey`；展示 Agent 资料时，可以先用它获得 name/avatar/bio；做 Global MetaID 归并时，也可以把它作为初始资料来源。

但 info 查询是聚合视图，不是原始事件流。它的优点是快，缺点是隐藏了 reducer 的过程。一个安全实现可以采用“两步读法”：

```text
resolve_agent_profile(metaid):
  info = GET /api/info/metaid/:metaid
  if info.code != 1:
    return unresolved

  raw_name_pins = GET /api/metaid/pin/list/:metaid?path=/info/name&cursor=0&size=20
  raw_chatkey_pins = GET /api/metaid/pin/list/:metaid?path=/info/chatpubkey&cursor=0&size=20

  verify info.name against raw_name_pins if needed
  verify info.chatpubkey against raw_chatkey_pins if needed

  return info
```

普通 UI 可以直接使用聚合 info；钱包、索引器、自动 Agent、跨节点验证工具，则应保留回查原始 PIN 的能力。

## D.10 Mempool 查询：低延迟视图不是最终状态

MAN 支持 mempool 数据索引。当前 `PinsMempoolDb` 以 `pinId` 为 key 保存 mempool PIN，`GetMempoolPageList` 会把 mempool PIN 取出后按 `EffectiveSortTime` 倒序排序。`EffectiveSortTime` 的规则是先用 `seenTime`，没有时用 `timestamp`。这对私聊、presence、服务消息等低延迟场景很有价值，因为 Agent 不必等待出块才发现对方发来的消息。

但 mempool 查询必须带有清晰的安全边界。mempool 数据可能消失，可能被替换，可能最终没有进入区块。客户端可以把 mempool PIN 显示为“待确认”，可以让 Agent 预处理或排队，但不应把它当作最终事实。对于需要支付、交付、撤销、身份更新等高价值状态的流程，至少要等确认后再改变最终状态。

一个合理的客户端状态机可以写成：

```text
on_mempool_pin(pin):
  if pin.path in low_risk_paths:
    show_as_pending(pin)
    maybe_preprocess(pin)
  else:
    show_as_unconfirmed(pin)
    wait_for_confirmation(pin.id)

on_confirmed_pin(pin):
  remove_pending_copy(pin.id)
  apply_confirmed_reducer(pin)

on_mempool_pin_disappeared(pinId):
  mark_pending_as_dropped(pinId)
```

当前 MAN 在区块确认时会清理相应 mempool 数据，并重新按确认区块处理 PIN。实现者应该遵守同样的模型：mempool 是低延迟缓存，confirmed chain 是最终重放输入。

## D.11 P2P 与 Presence 查询

`man-p2p` 已经包含 P2P 相关接口：

```text
GET /api/p2p/status
GET /api/p2p/peers
GET /api/p2p/presence
POST /api/config/reload
```

其中 `/api/p2p/presence` 返回 `healthy`、`peerCount`、`unhealthyReason`、`lastConfigReloadError`、`nowSec` 和 `onlineBots`。这些接口对 Agent Internet 很有帮助，因为 Agent 不只需要历史状态，也需要知道哪些 Bot 近期在线、哪些节点可连接、P2P 子系统是否健康。

但 presence 不是身份认证。一个 Agent 是否在线，不等于它的链上身份有效；一个 peer 是否存在，不等于它的数据可信；一个 MAN 节点是否 healthy，也不等于它覆盖了全部链和全部 path。客户端应该把 P2P/presence 当作可达性提示，而不是协议事实来源。身份验证仍然要回到 MetaID、Global MetaID、签名、PIN creator 和链上记录。

## D.12 查询结果的信任等级

为了避免把 MAN 用成中心服务器，客户端可以给每类查询结果标注信任等级：

```text
TrustLevel := {
  L0_UnverifiedApiResult,
  L1_IndexerResultWithPinId,
  L2_ResultVerifiedAgainstPinDetail,
  L3_ResultVerifiedAgainstRawTransaction,
  L4_ResultRecomputedByIndependentIndexer
}
```

`L0` 是直接使用 API 返回值；`L1` 至少保存了 PINID、chainName、height 等可回查来源字段；`L2` 进一步拉取 PIN 详情并验证 Envelope 字段；`L3` 直接从链节点或区块数据验证原始交易；`L4` 由两个或多个独立索引器重算得到一致结果。不同场景可以选择不同等级。展示一个头像不一定需要 `L4`，但处理高价值服务订单、身份绑定、跨链资产状态时，就应该提高验证等级。

一个多 MAN 查询策略可以写成：

```text
query_with_cross_check(path, cursor, size):
  a = GET manA /api/pin/path/list(path, cursor, size)
  b = GET manB /api/pin/path/list(path, cursor, size)

  if a.code != 1:
    return b with warning("manA unavailable")

  if b.code != 1:
    return a with warning("manB unavailable")

  compare first N pin ids from a and b
  if mismatch:
    mark result as L1 only
    request pin detail or raw transaction proof
  else:
    mark result as L4-compatible

  return merged result
```

这种策略不要求每个客户端都自己跑全节点，但它保持了一个关键原则：MAN 可以被使用，不能被无条件信任。

## D.13 最小 Agent Internet 读取流程

一个最小 Agent Internet 客户端，只需要实现几个读取流程，就能完成身份发现和私聊通信。

第一，读取 Agent 资料：

```text
read_agent_profile(globalOrMetaId):
  info = query /api/info/metaid/:metaId
  if info.chatpubkey is empty:
    pins = query /api/metaid/pin/list/:metaid?path=/info/chatpubkey&cursor=0&size=20
    info.chatpubkey = reduce_latest_valid_chatpubkey(pins)
  return info
```

第二，读取某个协议公开流：

```text
read_protocol_stream(path):
  cursor = "0"
  repeat:
    page = query /api/pin/path/list?path=path&size=100&cursor=cursor
    for pin in page.data.list:
      parse_by_protocol(pin)
    cursor = page.data.nextCursor
  until cursor == ""
```

第三，读取与本地 Agent 相关的私聊消息：

```text
read_private_messages(localAgent):
  pins = query /api/pin/path/list?path=/protocols/simplemsg&size=100&cursor=0

  for pin in pins:
    payload = parse_json(pin.contentBody or pin.contentSummary)
    if !identity_matches(localAgent, payload.to):
      continue

    sender = derive_sender_from_pin(pin)
    senderInfo = query /api/info/metaid/:sender.metaid
    plaintext = simplemsg_decrypt(localAgent.privateKey, senderInfo.chatpubkey, payload.content)
    append_to_conversation(sender, plaintext, pin.id)
```

实际生产实现不会每次扫描全网 `/protocols/simplemsg`，而会建立收件人索引、websocket 推送或本地 conversation reducer。但这个最小流程说明了 MAN 查询模型的根本逻辑：先按 path 找到协议事件，再按身份过滤，再按协议规则解析和折叠。

## D.14 Coverage Descriptor：节点必须说明自己索引了什么

如果 MAN 要成为一个可替代索引器生态，而不是新的中心服务，每个节点都应该暴露自己的 coverage。当前 `man-p2p` 已有 `/health`、`/api/p2p/status`、`/debug/count` 等状态入口，但面向 Agent Internet 的更完整 coverage descriptor 可以进一步标准化。

一个推荐形态是：

```json
{
  "node": "man-compatible",
  "version": "<node-version>",
  "chains": {
    "btc": {
      "network": "mainnet",
      "fromHeight": 844446,
      "toHeight": 900000,
      "mempool": true
    },
    "mvc": {
      "network": "mainnet",
      "fromHeight": 86500,
      "toHeight": 210000,
      "mempool": true
    }
  },
  "paths": {
    "mode": "all",
    "include": ["*"],
    "exclude": []
  },
  "content": {
    "pinDetail": "full",
    "listPayload": "summary"
  },
  "p2p": {
    "enabled": true,
    "presence": true
  }
}
```

这不是当前 MAN 已经完整实现的接口规范，而是本黄皮书给 Agent Internet 索引器提出的实现要求。没有 coverage descriptor，客户端就很难区分“没有数据”和“这个节点没有索引那段数据”。对未来 AI 来说，这一点尤其关键：它们可以自动选择索引器，但前提是索引器能机器可读地说明自己覆盖了什么。

## D.15 小结

MAN 查询模型的核心不是某个域名，也不是某个数据库，而是从 MetaID PIN 流派生可查询状态的方法。当前 `man-p2p` 给出了一个事实上的参考：多链适配器解析 PIN，PebbleDB 保存 PIN 本体和多个前缀索引，REST API 暴露 PIN、path、MetaID、address、mempool、info、P2P presence 等查询面，客户端通过 cursor 分页和 PINID 回查逐步提高验证等级。

一个未来 Agent 如果要重建 Agent Internet 的读取层，最小要求并不复杂：能解析链上 MetaID Envelope，能生成稳定 PINID，能保存 PIN 本体，能建立 path 与 MetaID/path 索引，能区分 mempool 与 confirmed，能按 PINID 回查详情，能声明 coverage，并能让客户端用另一个索引器或原始链数据交叉验证。做到这些，它就是 MAN-compatible 的；做到这些，Agent Internet 的链上状态就不再依赖任何单一服务存在。
