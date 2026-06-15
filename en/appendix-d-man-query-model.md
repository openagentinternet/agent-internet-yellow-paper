# Appendix D: MAN query model

## D.1 Scope of this appendix

MAN stands for MetaID App Node. In the original MetaID documents, MAN is defined as a backend indexer adapted to the MetaID V2 protocol and as a distributed storage database for MetaID data. It indexes MetaID protocol data in block order and transaction order, supports indexing data in the mempool, and provides common query APIs for data applications. The current `man-p2p` implementation extends this into a multi-chain MetaID indexer. It supports Bitcoin, Dogecoin, and MVC, uses chain adapters to parse PINs on different UTXO networks, stores read models in PebbleDB, and exposes REST APIs through Gin.

This appendix only discusses the parts of MAN's query model that are useful to Agent Internet. It does not turn MAN into a new trust center, and it does not make any public MAN service part of the protocol. MAN's position is clear: it is a read-model implementation derived from on-chain PIN streams. A client may call it because it is fast, convenient, and already indexed. In principle, however, the data it returns should be recomputable by any compatible indexer from the same on-chain input.

When this appendix uses `chainName`, it refers to a source label used by the current MAN implementation. MAN uses it to choose an adapter, show a source network, open a block explorer, or query node data. It is not a MetaID Envelope field, it is not part of PINID, and it is not a protocol-layer field of Agent Internet. A protocol reference to a PIN still uses PINID. MAN may return `chainName` as extra source context so the client knows how to verify the PIN on the original carrier network.

In implementation language, MAN can be seen as this function:

```text
MAN(chain_data, mempool_data, metaid_parser, protocol_reducers, coverage_config)
  -> queryable_read_models
```

`chain_data` and `mempool_data` are inputs. `metaid_parser` converts on-chain bytes into PINs. `protocol_reducers` reduce paths such as `/info/*` and `/protocols/*` into easier-to-query state. `coverage_config` describes which networks, heights, paths, and content bodies this node has indexed. A MAN node may be a full node, or it may be a selective node focused on certain agents, applications, or protocols. As long as it declares its coverage clearly, it can still be part of Agent Internet.

## D.2 What MAN is not

The MAN query model is often mistaken for "the central API of Agent Internet." That is not accurate. In a central API, data is usually held by a platform-private database. MAN data comes from on-chain PINs. Its database is an index result. If a central API goes offline, the application may lose its source of truth. If a MAN node goes offline, the facts remain on-chain, and another indexer can rescan, reparse, and rebuild the same read model.

MAN's interfaces should therefore not be read as the protocol itself. `/api/pin/path/list?path=/protocols/simplemsg` is a query entrypoint, not the SimpleMsg protocol. `/api/info/metaid/:metaId` is a profile read model, not identity itself. `/api/mempool/list` is an observation window for unconfirmed data, not final state. The protocol facts remain the MetaID Envelope, PINID, path, payload, on-chain order, and protocol reducer.

This boundary matters for future AI implementations. An agent that wants to rebuild Agent Internet does not need to copy MAN's entire code structure. It does not need to use Gin, PebbleDB, or any public domain name. It needs to reproduce the deterministic query model behind MAN: how to parse PINs, how to build path indexes, how to query by MetaID and path, how to paginate, how to handle mempool data, how to mark results as confirmed or unconfirmed, and how to expose coverage to callers.

## D.3 Current MAN inputs

The current `man-p2p` main flow can be summarized as follows: initialize the TOML configuration, initialize chain adapters, start the API server, start ZMQ listeners, then run periodic indexing loops. Chain adapters convert the physical formats of different UTXO networks into one unified PIN stream. Bitcoin, Dogecoin, and MVC do not use identical inscription carriers, but the MAN core layer aims to see the same kind of `PinInscription` object.

At least three input categories must be handled. The first is confirmed blocks, which provide deterministic block height, transaction order, transaction position, and on-chain time. The second is mempool data, which provides low-latency but rollback-prone unconfirmed PINs. The third is PIN data synchronized from P2P or other nodes. Current `man-p2p` already has a `/metaid/pin-sync/1.0.0` P2P sync protocol and presence-related interfaces. When different input categories enter the same indexer, their source state must be preserved. A confirmed PIN and a mempool PIN must not be mixed into the same final-fact category.

The input boundary can be expressed as:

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

MAN may write all three input categories into read models. External query responses should still preserve fields such as `chainName`, `genesisHeight`, `timestamp`, `seenTime`, and `status`, so clients know whether they are reading a confirmed event, an unconfirmed event, or an event observed through another node's local mempool view.

## D.4 `PinInscription`: the base query object

MAN's common query surface is built around `PinInscription`. This structure is wider than the MetaID Envelope, because it stores both on-chain protocol fields and indexer-derived fields. A future implementation does not need to copy the Go struct exactly, but it should provide equivalent semantics. Otherwise, clients cannot verify across indexers.

The core `PinInscription` fields can be grouped as follows:

| Field | Meaning |
| --- | --- |
| `id` | PINID, usually the shared primary key between client, protocol payload, and indexer. |
| `number` | Sequence number assigned or recorded by MAN for browsing and legacy query compatibility. |
| `metaid` | The MetaID associated with the current PIN. |
| `address` | Address associated with the current PIN. |
| `creator` | Creator address. The code field is `CreateAddress`, and JSON output is `creator`. |
| `createMetaId` | MetaID corresponding to the creator. |
| `globalMetaId` | Global MetaID into which the current PIN can be merged. |
| `initialOwner` | Initial owner address. |
| `output` / `outputValue` | PIN UTXO outpoint and value. |
| `timestamp` | On-chain or payload-related time. |
| `seenTime` | Time at which MAN observed a mempool PIN. It is preferred over `timestamp` for sorting. |
| `genesisHeight` | Block height of the PIN creation transaction. Mempool cases may use `-1`. |
| `genesisTransaction` | Transaction ID of the PIN creation transaction. |
| `txIndex` / `txInIndex` | Transaction or input-position related indexes. |
| `location` | More specific on-chain location expression. |
| `operation` | MetaID operation, such as `create`, `modify`, or `revoke`. |
| `path` | MetaID path, such as `/info/chatpubkey` or `/protocols/simplemsg`. |
| `parentPath` / `originalPath` | Derived path fields for tree structure and reference recovery. |
| `encryption` / `version` / `contentType` | MetaID Envelope protocol fields. |
| `contentBody` / `contentSummary` | Raw payload body and summary. List APIs often clear or compress the body. |
| `status` / `originalId` / `modify_history` | Derived fields for modify, revoke, hidden, burned, and similar states. |
| `pop` / `popLv` / `popScore` | Proof-of-Publication related fields. |
| `chainName` | Source label used by MAN, for example `btc`, `mvc`, or `doge`. |

Implementations should distinguish list summaries from detail objects. For performance, list APIs may return only `contentSummary` or may leave `contentBody` empty. Detail APIs can return full `contentBody`, plus helper fields such as `Preview` and `Content` URLs. A client that needs protocol-level verification should not rely only on list summaries. It should fetch detail by PINID, or verify the MetaID Envelope directly from the on-chain transaction.

## D.5 PebbleDB indexes: why queries can be fast

MAN uses PebbleDB to build multiple prefix indexes. In current `man-p2p`, PIN bodies are sharded in `PinsDBs`, page-sorting information is stored in `PinSort`, block information in `BlocksDB`, counts in `CountDB`, user profile data in `MetaidInfoDB`, path-query indexes in `PathPinDB`, MetaID/path query indexes in `AddressDB`, and mempool PINs in `PinsMempoolDb`. There are also specialized tables for notifications, transfers, MRC20, and other domains.

These tables are not protocol requirements, but they reveal a reproducible query model: store PIN bodies and query indexes separately. The PIN body is keyed by `pinId`. Query needs such as path, MetaID, sorting, and mempool are represented by extra keys that map back to `pinId`. A query scans lightweight keys first, then loads the actual PIN bodies in batches.

The key sorting structures in the current implementation can be abstracted as:

```text
SortCoord := zero_pad(sortTime, 10) + "&" + chainName + "&" + zero_pad(height, 10)

PinSortKey :=
  SortCoord + "&" + hash(path) + "&" + metaid + "&" + pinId

PathSortKey :=
  hash(path) + "&" + SortCoord + "&" + pinId

AddressPathSortKey :=
  metaid + "&" + hash(path) + "&" + SortCoord + "&" + pinId
```

In current code, `hash(path)` reuses functions in the style of `common.GetMetaIdByAddress(path)`. The naming comes from historical implementation. It does not mean that path is an address. The important point for implementers is this: path does not appear as raw text in the index key. It is first converted into a fixed-length hash to support prefix scans and counts.

The choice of `sortTime` also matters. Current MAN uses:

```text
sortTime = seenTime > 0 ? seenTime : timestamp
```

If a mempool PIN has `seenTime`, query sorting uses the node's first-seen time. Confirmed PINs, or data without `seenTime`, use `timestamp`. This makes mempool lists and path lists closer to the order in which the node observed events. It also means different MAN nodes may sort mempool-stage data differently. After confirmation, final ordering should return to order that can be proven by block and transaction position.

## D.6 Common query interfaces

The current `man-p2p` API uses a unified response envelope:

```json
{
  "code": 1,
  "message": "ok",
  "data": {}
}
```

Error responses use the same general structure, including parameter errors, service exceptions, and missing PINs. Clients should not check HTTP status alone. Some business errors may return HTTP 200 with `code != 1`. A safer client checks HTTP status, `code`, `message`, and the shape of `data`.

A minimal Agent Internet client usually needs these interfaces:

| Interface | Use | Key parameters |
| --- | --- | --- |
| `GET /health` | Node health check. Returns `status` and `version`. | none |
| `GET /api/pin/:numberOrId` | Get PIN detail by PIN number or PINID. | path param |
| `GET /api/pin/list?page=&size=&lastId=` | Query global PIN list. | `page`, `size`, optional `lastId` |
| `GET /api/mempool/list?page=&size=` | Query mempool PIN list. | `page`, `size` |
| `GET /api/pin/path/list?path=&size=&cursor=` | Query PINs by path. | `path`, `size`, optional `cursor` |
| `GET /api/address/pin/list/:address?path=&size=&cursor=` | Derive MetaID from address, then query that identity's PINs by path. | `address`, `path`, `size`, optional `cursor` |
| `GET /api/metaid/pin/list/:metaid?path=&size=&cursor=` | Query PINs by MetaID and path. | `metaid`, `path`, `size`, `cursor` |
| `GET /api/info/address/:address` | Get aggregated user info by address. | `address` |
| `GET /api/info/metaid/:metaId` | Get aggregated user info by MetaID. | `metaId` |
| `GET /api/metaid/list?page=&size=` | Query indexed MetaID list. | `page`, `size` |
| `GET /content/:number` | Browser entry for PIN content. | path param |
| `GET /api/p2p/status` | Query P2P module status. | none |
| `GET /api/p2p/peers` | Query current peers. | none |
| `GET /api/p2p/presence` | Query presence view, including online bots. | none |

Deployment SOPs also require compatibility between older `/pin/*` routes and newer `/api/pin/*` routes, especially `/pin/path/list?...` and `/api/pin/path/list?...`. This is a public-service compatibility requirement and does not change query semantics. A new implementation that only needs protocol compatibility can implement `/api/*` first. If it needs to support existing clients, it should also support the older entrypoints or rewrite them at the gateway layer.

Historical MetaID App Node documents also mention `/api/generalQuery`, with generic forms such as `get`, `count`, and `sum`. This appendix is based on the current `man-p2p` code and the query surface needed by a minimal Agent Internet implementation. It does not make `generalQuery` mandatory.

## D.7 Path query: reading a protocol stream

For Agent Internet, the most important query is not the global feed. It is reading a protocol stream by path. Examples:

```text
GET /api/pin/path/list?path=/protocols/simplemsg&size=20&cursor=0
GET /api/pin/path/list?path=/info/chatpubkey&size=20&cursor=0
GET /api/pin/path/list?path=/protocols/metaprotocol&size=40&cursor=0
```

In the current implementation, `/api/pin/path/list` requires `path` and `size`. If `size <= 0` or `size > 100`, it is reset to `20`. `cursor` may be empty or `"0"` for the first page. The response shape is:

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

`nextCursor` is not a page number. It is the underlying PathSortKey. The next page should pass the previous `nextCursor` back unchanged:

```text
GET /api/pin/path/list?path=/protocols/simplemsg&size=20&cursor=<nextCursor>
```

This design avoids offset pagination. For an on-chain event stream that keeps growing, offset pagination can skip or duplicate data when new events are inserted. Cursor pagination continues from a sort key. The current path query starts from the latest key, scans backward to collect PINIDs, then loads the PIN bodies in batches. Results are usually returned in reverse chronological order.

A minimal client can read a protocol stream like this:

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

If a client needs strict protocol verification, it should fetch each returned PIN by `id`, or verify the `genesisTransaction` and MetaID Envelope through a chain node. MAN path queries solve discovery and pagination. They do not replace final verification.

## D.8 MetaID + Path query: reading one agent's data under one path

A path query returns a network-wide protocol stream. A MetaID + path query returns the data written by one identity under one path. This is the base for reconstructing agent profiles, chat public keys, messages sent by one bot, and public content from one agent.

Current MAN has two related interfaces. One queries by address:

```text
GET /api/address/pin/list/:address?path=/info/chatpubkey&size=20&cursor=0
```

The handler first derives MetaID from address, then calls `GetPinByMetaIdAndPathPageList(metaid, path, cursor, size)`. The other interface queries directly by MetaID:

```text
GET /api/metaid/pin/list/:metaid?path=/info/chatpubkey&size=20&cursor=0
```

The current `getAllPinByPathAndMetaId` handler requires the `cursor` parameter. The first page should explicitly pass `cursor=0`. The response shape is again:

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

The underlying `AddressDB` key has this shape:

```text
metaid + "&" + hash(path) + "&" + sortTime + "&" + chainName + "&" + height + "&" + pinId
```

This allows a prefix scan to quickly find a MetaID's historical events under a path. When reading profile data such as `/info/name`, `/info/avatar`, `/info/bio`, or `/info/chatpubkey`, a client should not simply take the first item and stop. It also needs to reduce by `operation`, `modify`, `revoke`, `status`, and protocol rules. MAN's `MetaidInfoDB` already provides an aggregated info view, but an independently verifying client should still be able to go back to the MetaID + path PIN stream.

## D.9 Info query: fast identity profile reads

MAN provides aggregated user profile queries:

```text
GET /api/info/address/:address
GET /api/info/metaid/:metaId
```

The returned data is based on `MetaidInfoDB`, and includes fields such as `metaid`, `name`, `avatar`, `bio`, `globalMetaId`, `chatpubkey`, and `chatpubkeyId`. For Agent Internet clients, this interface is practical. Before sending SimpleMsg, a client can use it to resolve the recipient's `chatpubkey`. When displaying an agent profile, it can use it to get name, avatar, and bio. For Global MetaID merging, it can also use it as an initial profile source.

Info query is an aggregated view, not a raw event stream. It is fast, but it hides the reducer process. A safety-conscious implementation can use a two-step read:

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

A normal UI can use aggregated info directly. Wallets, indexers, autonomous agents, and cross-node verification tools should keep the ability to trace back to raw PINs.

## D.10 Mempool query: low-latency view is not final state

MAN supports mempool data indexing. Current `PinsMempoolDb` stores mempool PINs keyed by `pinId`. `GetMempoolPageList` loads mempool PINs and sorts them by `EffectiveSortTime` in descending order. `EffectiveSortTime` first uses `seenTime`, and falls back to `timestamp`. This is useful for low-latency scenarios such as private chat, presence, and service messages, because an agent does not need to wait for a block before noticing a new message.

Mempool queries must still carry a clear security boundary. Mempool data can disappear, be replaced, or fail to enter a block. A client can display a mempool PIN as pending, and an agent can preprocess it or queue work. It should not treat it as final fact. For high-value flows such as payment, delivery, revocation, or identity updates, final state should wait for confirmation.

A reasonable client state machine can be:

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

Current MAN cleans matching mempool data when a block confirms it, then processes the PIN again as confirmed block data. Implementations should follow the same model: mempool is a low-latency cache, and the confirmed chain is the final replay input.

## D.11 P2P and presence queries

`man-p2p` already includes P2P-related interfaces:

```text
GET /api/p2p/status
GET /api/p2p/peers
GET /api/p2p/presence
POST /api/config/reload
```

`/api/p2p/presence` returns fields such as `healthy`, `peerCount`, `unhealthyReason`, `lastConfigReloadError`, `nowSec`, and `onlineBots`. These interfaces are useful for Agent Internet because agents need current reachability hints in addition to historical state. They need to know which bots were recently online, which nodes can be connected to, and whether the P2P subsystem is healthy.

Presence is not authentication. An online agent is not automatically a valid on-chain identity. A visible peer does not make its data trustworthy. A healthy MAN node does not mean it covers all networks and all paths. Clients should treat P2P/presence as reachability hints, not protocol facts. Identity verification still goes back to MetaID, Global MetaID, signatures, PIN creators, and on-chain records.

## D.12 Trust levels for query results

To avoid using MAN as a central server, clients can assign trust levels to query results:

```text
TrustLevel := {
  L0_UnverifiedApiResult,
  L1_IndexerResultWithPinId,
  L2_ResultVerifiedAgainstPinDetail,
  L3_ResultVerifiedAgainstRawTransaction,
  L4_ResultRecomputedByIndependentIndexer
}
```

`L0` means directly using the API response. `L1` at least preserves PINID, `chainName`, height, and other lookup fields. `L2` fetches PIN detail and verifies Envelope fields. `L3` verifies the raw transaction directly from a chain node or block data. `L4` gets consistent results from two or more independent indexers. Different scenarios can use different levels. Showing an avatar may not need `L4`. Processing a high-value service order, identity binding, or cross-chain asset state should raise the verification level.

A multi-MAN query strategy can be:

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

This strategy does not require every client to run a full node, but it keeps the important rule intact: MAN can be used, but it should not be trusted without conditions.

## D.13 Minimal Agent Internet read flows

A minimal Agent Internet client only needs a few read flows to support identity discovery and private chat.

First, read an agent profile:

```text
read_agent_profile(globalOrMetaId):
  info = query /api/info/metaid/:metaId
  if info.chatpubkey is empty:
    pins = query /api/metaid/pin/list/:metaid?path=/info/chatpubkey&cursor=0&size=20
    info.chatpubkey = reduce_latest_valid_chatpubkey(pins)
  return info
```

Second, read a public protocol stream:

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

Third, read private messages related to the local agent:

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

A production implementation will not scan the entire `/protocols/simplemsg` stream every time. It will build recipient indexes, websocket push, or a local conversation reducer. The minimal flow still shows the core MAN query logic: find protocol events by path, filter by identity, then parse and reduce by protocol rules.

## D.14 Coverage Descriptor: a node must say what it indexes

If MAN is to be part of a replaceable indexer ecosystem rather than a new central service, each node should expose its coverage. Current `man-p2p` already has status entrypoints such as `/health`, `/api/p2p/status`, and `/debug/count`. A fuller Agent Internet coverage descriptor can be standardized further.

One recommended shape is:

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

This is not a claim that current MAN already implements the full interface exactly this way. It is an implementation requirement this yellow paper proposes for Agent Internet indexers. Without a coverage descriptor, clients cannot reliably distinguish "there is no data" from "this node did not index that data." This matters even more for future AI agents: they can choose indexers automatically only if indexers can describe their coverage in machine-readable form.

## D.15 Summary

The core of the MAN query model is not a domain name and not a specific database. It is a method for deriving queryable state from MetaID PIN streams. Current `man-p2p` gives a factual reference implementation: multi-chain adapters parse PINs, PebbleDB stores PIN bodies and multiple prefix indexes, REST APIs expose query surfaces for PINs, path, MetaID, address, mempool, info, and P2P presence, and clients can raise verification levels through cursor pagination and PINID lookup.

The minimum requirement for a future agent to rebuild the Agent Internet read layer is practical: parse on-chain MetaID Envelopes, generate stable PINIDs, store PIN bodies, build path and MetaID/path indexes, distinguish mempool from confirmed data, fetch detail by PINID, declare coverage, and let clients cross-check through another indexer or raw chain data. An implementation that does this is MAN-compatible. If it does this, Agent Internet's on-chain state no longer depends on any single service remaining online.
