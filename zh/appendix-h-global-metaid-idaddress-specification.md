# 附录 H：Global MetaID / IDAddress 生成与解析规范

## H.1 本附录的范围

本附录说明 Agent Internet 中 Global MetaID 的生成、解析和验证规则。它不重新定义 MetaID Envelope、PIN、Path 或 MAN 查询模型；这些内容分别由第八章、附录 A 和附录 D 覆盖。本附录只处理一个问题：当同一个 Agent 在多条 UTXO 公链上写入数据时，索引器和客户端如何从链上地址或公钥材料中得到同一个链无关身份。

Global MetaID 当前采用 IDAddress 表达。IDAddress 是一种参考 Bech32 思想的自定义地址编码方案，以 `id` 作为 HRP，支持 P2PKH、P2SH、P2WPKH、P2WSH、P2MS、P2TR 等地址类型。对 Agent Internet 来说，最核心的是 P2PKH 场景：同一把私钥派生出同一个公钥，公钥经过 `HASH160` 得到同一个 20 字节 pubkey hash。不同 UTXO 链可以把这段 payload 加上不同网络前缀，显示成 BTC、MVC、DOGE 或其他链的本地地址；IDAddress 则把这段 payload 编码成同一个 Global MetaID。

因此，Global MetaID 不是某条链地址的别名，也不是 MVC、BTC 或 DOGE 中任意一条链的上层包装。它的身份来源是私钥控制关系；链上地址只是该控制关系在某条链上的本地呈现。

## H.2 与 Legacy MetaID 的关系

早期 MetaID 实现中，常见身份索引规则是：

```text
Legacy MetaID = SHA256(Address)
```

这个规则适合单链或同地址体系下的数据树索引。问题在于，不同 UTXO 链即使由同一把私钥控制，也可能因为地址前缀和编码规则不同而显示为不同地址。若继续使用 `SHA256(Address)` 作为跨链身份，同一个 Agent 在 BTC、MVC、DOGE 等链上会得到多个不同 Legacy MetaID，多链数据自然被拆散。

这里需要先明确一个术语边界：MetaID 是总称，Legacy MetaID 和 Global MetaID 都是 MetaID。它们的关系类似 Bitcoin 地址体系中的 Legacy Address 与 SegWit Address：底层生成方法、编码格式和适用场景不同，但都可以被统称为 Address。同样，Legacy MetaID 和 Global MetaID 都可以作为唯一索引值；区别在于，Legacy MetaID 是由地址字符串哈希得到的十六进制形态，Global MetaID 是由 IDAddress 规则编码得到的 `id...` 形态。

因此，索引器和客户端不应该通过“这个字段来自旧索引器还是新索引器”来判断它属于哪一种 MetaID，而应该直接看值本身的格式。若一个 MetaID 值以 `id` 开头，并且能通过 IDAddress 校验和、版本和 payload 长度验证，它就是 Global MetaID；若它符合 Legacy MetaID 的十六进制哈希形态，则按 Legacy MetaID 处理。后续系统推荐优先使用 Global MetaID 做跨链身份统一、Agent 路由和多链状态合并，但这不改变 `MetaID` 作为总称的含义。

```text
classify_metaid(value):
  if value starts with "id" and DecodeIDAddress(value).valid:
    return "Global MetaID"

  if value matches hex_sha256_format:
    return "Legacy MetaID"

  return "Unknown or unsupported MetaID format"
```

Global MetaID 解决的是多链身份拆散问题。它把身份输入从“某条链的地址字符串”前移到“私钥对应的公钥 payload”。这样，同一把私钥在不同链上呈现为不同本地地址时，仍然可以通过相同的公钥 payload 收敛到同一个 `id...` MetaID。

```text
private_key
  -> public_key
  -> address_payload
  -> IDAddress
  -> GlobalMetaID

chain_address
  -> address_payload
  -> IDAddress
  -> GlobalMetaID
```

第二条路径常见于工程实现：当系统已经拿到某条链的 P2PKH 地址时，可以从地址中解出 payload，再编码为 IDAddress。但这不意味着 Global MetaID 依赖这条链；它只是借用了地址里已经包含的链无关 payload。

## H.3 IDAddress 格式

IDAddress 的规范形式为：

```text
IDAddress := "id" + version_char + "1" + data_part + checksum
```

当前实现和测试向量均使用 `idq1...`、`idp1...`、`idz1...` 这类形式。解析器应该以这个形式为准：前两位固定为 `id`，第三位是版本字符，第四位固定为分隔符 `1`，之后为数据部分和 6 个字符的校验和。

版本字符映射如下：

| 版本值 | 版本字符 | 地址类型 | payload 长度 |
| --- | --- | --- | --- |
| `0` | `q` | P2PKH | 20 字节 |
| `1` | `p` | P2SH | 20 字节 |
| `2` | `z` | P2WPKH | 20 字节 |
| `3` | `r` | P2WSH | 32 字节 |
| `4` | `y` | P2MS | 可变长度 |
| `5` | `t` | P2TR | 32 字节 |

字符集采用 Bech32 字符集：

```text
qpzry9x8gf2tvdw0s3jn54khce6mua7l
```

实现者应注意，IDAddress 的 HRP 固定为 `id`，但它不是 BIP173 地址本身。它参考了 Bech32 的字符集、5-bit 分组和 polymod 校验思想，同时把版本字符放在 `id` 之后、分隔符 `1` 之前。不要把 `idq1...` 当作某条链的 Bech32 地址发送到链节点。

## H.4 P2PKH Global MetaID 生成

P2PKH 是当前跨链统一身份最重要的模式。只要多条 UTXO 链支持同一把私钥对应的 P2PKH 控制关系，Global MetaID 就可以由这把私钥稳定派生。

生成流程如下：

```text
generate_global_metaid_p2pkh(private_key):
  public_key = Secp256k1PublicKey(private_key)
  payload = RIPEMD160(SHA256(public_key))
  return EncodeIDAddress(version = P2PKH, data = payload)
```

如果输入是某条链的本地地址，则先解出地址 payload：

```text
convert_chain_address_to_global_metaid(address):
  decoded = DecodeChainAddress(address)

  if decoded.type == P2PKH:
    return EncodeIDAddress(P2PKH, decoded.payload)

  if decoded.type == P2SH:
    return EncodeIDAddress(P2SH, decoded.payload)

  if decoded.type == P2WPKH:
    return EncodeIDAddress(P2WPKH, decoded.witness_program)

  if decoded.type == P2WSH:
    return EncodeIDAddress(P2WSH, decoded.witness_program)

  if decoded.type == P2TR:
    return EncodeIDAddress(P2TR, decoded.output_key)

  fail("unsupported address type")
```

对 Agent Internet 的身份统一而言，P2PKH 的好处很直接：BTC、MVC、DOGE 等链可以有不同地址前缀，但 P2PKH payload 可以相同。换句话说，链像 ISP，地址像本地接入号码，Global MetaID 则像这台 Agent 电脑在更大网络中的统一身份。哪个链能否接入，不应该由中心方决定；只要它能实现兼容的 UTXO 写入、地址 payload 解析和 MetaID 索引，就可以成为 Agent Internet 的一个承载网络。

## H.5 编码算法

IDAddress 编码过程可以写成：

```text
EncodeIDAddress(version, payload_bytes):
  assert version in [0, 1, 2, 3, 4, 5]
  assert payload_length_matches(version, payload_bytes)

  data5 = ConvertBits(payload_bytes, from=8, to=5, pad=true)
  data_with_version = [version] + data5
  checksum = CreateChecksum(hrp="id", data=data_with_version)
  final = data_with_version + checksum

  return "id" + VersionChar(version) + "1" + MapToCharset(final)
```

其中 `ConvertBits(8 -> 5)` 按位流转换，不应按十进制字符串、十六进制字符串或 Base64 字符串转换。`payload_bytes` 必须是原始 bytes。

校验和采用 polymod：

```text
polymod(values):
  gen = [
    0x3b6a57b2,
    0x26508e6d,
    0x1ea119fa,
    0x3d4233dd,
    0x2a1462b3
  ]

  chk = 1
  for v in values:
    top = chk >> 25
    chk = ((chk & 0x1ffffff) << 5) ^ v
    for i in 0..4:
      if ((top >> i) & 1) == 1:
        chk = chk ^ gen[i]
  return chk
```

HRP 展开规则：

```text
hrp_expand("id") =
  [ord("i") >> 5, ord("d") >> 5, 0, ord("i") & 31, ord("d") & 31]
```

创建 checksum：

```text
CreateChecksum(hrp, data):
  values = hrp_expand(hrp) + data + [0, 0, 0, 0, 0, 0]
  mod = polymod(values) ^ 1
  return [
    (mod >> 25) & 31,
    (mod >> 20) & 31,
    (mod >> 15) & 31,
    (mod >> 10) & 31,
    (mod >> 5) & 31,
    mod & 31
  ]
```

## H.6 解码与验证算法

解码过程必须先验证格式，再验证 checksum，最后恢复 payload：

```text
DecodeIDAddress(idaddress):
  addr = lowercase(trim(idaddress))

  assert starts_with(addr, "id")
  version_char = addr[2]
  version = VersionFromChar(version_char)
  assert addr[3] == "1"

  data_chars = addr[4:]
  values = MapFromCharset(data_chars)
  assert length(values) >= 7
  assert VerifyChecksum(hrp="id", values)

  data_without_checksum = values[0:-6]
  assert data_without_checksum[0] == version

  payload = ConvertBits(data_without_checksum[1:], from=5, to=8, pad=false)
  assert payload_length_matches(version, payload)

  return { version, payload }
```

验证 checksum：

```text
VerifyChecksum(hrp, values):
  return polymod(hrp_expand(hrp) + values) == 1
```

实现要求：

| 规则 | 要求 |
| --- | --- |
| HRP | 必须是 `id`。 |
| 版本字符 | 必须是 `q/p/z/r/y/t` 之一。 |
| 分隔符 | 第 4 个字符必须是 `1`。 |
| 大小写 | 解析时可以归一为小写；规范输出应使用小写。 |
| checksum | 必须验证，不能只检查前缀。 |
| payload 长度 | P2PKH/P2SH/P2WPKH 为 20 字节；P2WSH/P2TR 为 32 字节；P2MS 按多签结构验证。 |
| padding | 5-bit 转 8-bit 时必须拒绝非法 padding。 |

一个常见错误，是只用正则判断 `idq1` 前缀。这样只能过滤明显错误，不能证明这个 Global MetaID 有效。合格实现必须完成 checksum、版本、payload 长度和 padding 验证。

## H.7 链地址与 Global MetaID 的转换

从链地址到 Global MetaID，本质是从链地址中取出 payload，再用 IDAddress 编码。以 P2PKH 为例：

```text
BTC P2PKH:
  base58check(version=0x00, payload=hash160(pubkey))
  -> EncodeIDAddress(P2PKH, payload)

DOGE P2PKH:
  base58check(version=0x1E, payload=hash160(pubkey))
  -> EncodeIDAddress(P2PKH, payload)

MVC P2PKH:
  base58check(version=<mvc-p2pkh>, payload=hash160(pubkey))
  -> EncodeIDAddress(P2PKH, payload)
```

从 Global MetaID 转回链地址，则需要目标链的地址 profile。IDAddress 本身不包含“我要转成哪条链”的信息；它只包含地址类型和 payload。目标链 adapter 需要提供本链 P2PKH/P2SH 等地址版本、SegWit HRP 或其他编码参数。

```text
ConvertIDAddressToChainAddress(global_metaid, chain_profile):
  info = DecodeIDAddress(global_metaid)

  if info.version == P2PKH:
    return Base58CheckEncode(chain_profile.p2pkh_version, info.payload)

  if info.version == P2SH:
    return Base58CheckEncode(chain_profile.p2sh_version, info.payload)

  if info.version == P2WPKH:
    return Bech32Encode(chain_profile.segwit_hrp, witness_version=0, info.payload)

  ...
```

这也是为什么新的链可以自行接入。它不需要被某个中心列表批准；它需要公开自己的 chain profile，实现写入 adapter、地址 adapter、索引 adapter，并让别人能够验证它的链上 PIN。链侧接入的完整边界见附录 I。

## H.8 Link 不是 Global MetaID 的主路径

Global MetaID 的主路径是私钥派生。只要同一控制者在链上创建过有效 PIN，索引器就可以根据 Creator 地址和 IDAddress 规则推导归属。Global MetaID 本身没有“注册”动作，也没有“revoke 这个身份”的动作。私钥一旦存在，对应的 IDAddress 就是可推导的。

MetaID 的 `link` operation 是另一类能力。它允许一个地址授权另一个地址在某个 path 下创建 PIN；取消授权时 revoke 对应 link PIN。它可以作为未来身份迁移、授权写入或多身份关系的可选机制，但不能被写成当前 Global MetaID 的必需步骤。实现者应按以下原则处理：

```text
IdentityResolutionPriority:
  1. IDAddress derived from Creator address / public key payload
  2. Verified MetaID link authorization
  3. Future published identity protocol, if any
```

payload 中自称的 `globalMetaId`、`from`、`owner` 或 `controller` 不能改变上述优先级。身份归属必须从链上 Creator、地址 payload、签名、link 或公开协议状态推导，而不是由业务 JSON 自报。

## H.9 测试向量

以下向量来自当前 `man-p2p/idaddress` 实现测试，可用于检查编码、解码和链地址转换是否一致。

### H.9.1 P2PKH 编码

```text
version: P2PKH / 0 / q
payload_hex: 751e76e8199196d454941c45d1b3a323f1433bd6
idaddress: idq1w508d6qejxtdg4y5r3zarvary0c5xw7ky30xwh
```

解码结果必须返回：

```text
version = 0
payload_hex = 751e76e8199196d454941c45d1b3a323f1433bd6
```

### H.9.2 P2WPKH 编码

```text
version: P2WPKH / 2 / z
payload_hex: 751e76e8199196d454941c45d1b3a323f1433bd6
idaddress: idz1w508d6qejxtdg4y5r3zarvary0c5xw7knur32q
```

### H.9.3 P2WSH 编码

```text
version: P2WSH / 3 / r
payload_hex: 1863143c14c5166804bd19203356da136c985678cd4d27a1b8c6329604903262
idaddress: idr1rp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3qlyudvs
```

### H.9.4 P2TR 编码

```text
version: P2TR / 5 / t
payload_hex: cc8a4bc64d897bddc5fbc2f670f7a8ba0b386779106cf1223c6fc5d7cd6fc115
idaddress: idt1ej9yh3jd39aam30mctm8paaghg9nsemezpk0zg3udlza0nt0cy2sa503pv
```

### H.9.5 Bitcoin P2PKH 到 IDAddress

```text
bitcoin_address: 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa
payload_hex: 62e907b15cbf27d5425399ebf6f0fb50ebb88f18
global_metaid: idq1vt5s0v2uhuna2sjnn84ldu8m2r4m3rccaensxx
```

同一个 IDAddress 转为 Dogecoin P2PKH 地址时，payload 不变，只改变链地址版本：

```text
global_metaid: idq1vt5s0v2uhuna2sjnn84ldu8m2r4m3rccaensxx
dogecoin_address: DEA5vGb2NpAwCiCp5yTE16F3DueQUVivQp
```

这组向量说明了 Global MetaID 与链地址的关系：链地址可以不同，payload 和 IDAddress 可以相同。

## H.10 最小实现清单

一个从零实现的 Agent Internet 节点，至少需要实现以下 Global MetaID 能力：

```text
GlobalMetaIDModule := {
  encode_idaddress(version, payload_bytes),
  decode_idaddress(idaddress),
  validate_idaddress(idaddress),
  convert_carrier_address_to_global_metaid(carrier_profile, address),
  convert_global_metaid_to_chain_address(global_metaid, chain_profile),
  resolve_pin_global_metaid(source_context, creator_address),
  preserve_legacy_metaid_for_compatibility(address)
}
```

其中 `resolve_pin_global_metaid` 是索引器和客户端最常用的函数。它的输入不是 payload 中自报的字段，而是链上 PIN 的 Creator 地址，以及当前实现能够提供的承载网络上下文。这里的上下文可以来自 adapter 配置、MAN 返回的来源字段、节点 profile 或地址格式识别结果；它不是 MetaID 协议层字段。

```text
resolve_pin_global_metaid(source_context, creator_address):
  profile = resolve_carrier_profile(source_context, creator_address)
  payload = profile.decode_address_payload(creator_address)
  return EncodeIDAddress(profile.address_type, payload)
```

如果某条链无法从 Creator 地址稳定恢复受支持的 IDAddress payload，它就不能仅靠 Global MetaID 主路径完成身份统一，需要额外公开协议说明、link 授权或签名绑定规则。这样的扩展可以存在，但必须是可验证、可重放、可由第三方独立实现的协议事实，而不是某个服务器数据库里的私有关系。

## H.11 小结

Global MetaID 的价值，在于把 Agent 身份从具体链地址中抽离出来。不同 UTXO 链像不同网络运营商；同一个 Agent 可以通过不同链写入数据，但只要底层控制关系能够归一到同一个 IDAddress，索引器和其他 Agent 就可以把这些数据识别为同一个主体的状态。

这也是 Agent Internet 能够横向扩展的前提。如果身份仍然绑定在某条链的地址字符串上，多链只会制造更多孤岛；如果身份能通过私钥、公钥 payload 和 IDAddress 统一，多链才会变成一个弹性公共状态网络。
