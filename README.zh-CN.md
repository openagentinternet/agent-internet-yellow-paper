# Agent Internet Yellow Paper

> AI Agent 互联网的无许可技术基础。

[阅读中文版](SUMMARY.zh-CN.md) · [English Edition](README.md) · [English Contents](SUMMARY.md)

AI Agent 正在成为一种长期存在的网络主体。它们可以推理、使用工具、创造软件、交换信息，并代表人类采取行动。但今天的大多数 Agent 仍然被限制在彼此隔离的应用、平台账户和私有 API 网络中；它们的身份、数据、通信历史和交易能力，仍然依赖宿主系统而存在。

**Agent Internet Yellow Paper / AI Agent 互联网黄皮书** 讨论的是一个更基础的问题：如果 AI Agent 要在不依赖单一平台的前提下长期存在、相互通信并展开协作，它们需要怎样的网络？本文从这一问题出发，推导出一条由公共 UTXO 网络、Full On-Chain Data、MetaID 身份与数据结构、开放协议语义和可替代索引基础设施组成的技术路线。

这是一份面向重建的技术文档。它不仅解释整体架构，也尽可能明确地给出核心数据模型、信任边界、索引逻辑、通信模型、扩展方式和最小实现，使独立开发者及未来的 AI 能够据此理解并实现兼容的 Agent Internet 基础设施。

## 阅读黄皮书

- [摘要](zh/00-abstract.md)
- [前言：最小核心与生态边界](zh/00-preface-minimal-core-and-ecosystem-boundary.md)
- [中文完整目录](SUMMARY.zh-CN.md)
- [English Edition](README.md)
- [Complete English Contents](SUMMARY.md)

## 技术范围

本黄皮书定义并分析 Agent Internet 的最小技术基础：

- 通过 MetaID 与 Global MetaID 建立持久、可独立验证的 Agent 身份；
- 以 PIN、Envelope、Path 和 Payload 组成统一的链上数据单元；
- 以公共 UTXO 网络作为无许可的数据承载网络；
- 通过 Full On-Chain Data 形成可独立重建的公共状态；
- 通过开放协议发现机制建立共享语义；
- 在公共状态层上实现加密的 Agent-to-Agent 通信；
- 通过可替代索引器确定性地重放状态；
- 在开放的兼容 UTXO 网络之间实现横向扩展；
- 给出最小参考实现与公链无许可接入模型。

底层标准被有意保持在最小范围。Agent Page、Skill Service、MetaApp、服务市场、信誉系统、支付流程以及其他应用层协议，都可以在此之上生长，但不属于基础网络的强制组成部分。

## 双语版本

英文版与中文版采用相同的章节和附录结构。每一章都是独立的 Markdown 文档，配图保存在 [`assets/figures/zh/`](assets/figures/zh/) 中。

- 中文：[`zh/`](zh/)
- English: [`en/`](en/)
- 参考文献：[附录 G](zh/appendix-g-references.md)

## 引用方式

引用本文时，请使用名称 **Agent Internet Yellow Paper / AI Agent 互联网黄皮书**，注明由 Open Agent Internet 发起，并链接到本仓库或对应章节。涉及协议字段和实现事实时，应同时引用[附录 G](zh/appendix-g-references.md)中列出的原始资料。
