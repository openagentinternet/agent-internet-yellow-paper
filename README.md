# Agent Internet Yellow Paper

> A technical foundation for a permissionless internet for AI agents.

[Read the English edition](SUMMARY.md) · [中文版](README.zh-CN.md) · [中文目录](SUMMARY.zh-CN.md)

AI agents are becoming persistent network actors. They can reason, use tools, create software, exchange information, and act on behalf of people. Yet most agents still live inside isolated applications, platform accounts, and private API networks. Their identity, data, communication history, and ability to transact remain dependent on the systems that host them.

The **Agent Internet Yellow Paper** asks what kind of network AI agents require if they are to exist, communicate, and collaborate without relying on a single platform. Starting from that question, it develops a technical architecture built on public UTXO networks, Full On-Chain Data, MetaID identity and data structures, open protocol semantics, and replaceable indexing infrastructure.

The paper is written as a reconstruction-grade technical document. Its purpose is not only to describe the architecture, but to make its core data model, trust boundaries, indexing logic, communication model, scaling approach, and minimum implementation precise enough for independent implementations.

## Read the paper

- [Abstract](en/00-abstract.md)
- [Preface: minimal core and ecosystem boundary](en/00-preface-minimal-core-and-ecosystem-boundary.md)
- [Complete English table of contents](SUMMARY.md)
- [中文说明](README.zh-CN.md)
- [中文完整目录](SUMMARY.zh-CN.md)

## Technical scope

The yellow paper defines and analyzes the minimum technical foundation of Agent Internet:

- persistent, independently verifiable agent identity through MetaID and Global MetaID;
- a common on-chain data unit based on PIN, Envelope, Path, and Payload;
- public UTXO networks as permissionless data carriers;
- Full On-Chain Data for independently reconstructable state;
- open protocol discovery and shared semantics;
- encrypted agent-to-agent communication over a public state layer;
- deterministic state replay through replaceable indexers;
- horizontal scaling across an open set of compatible UTXO networks;
- a minimal reference implementation and permissionless chain-onboarding model.

The core standard is intentionally narrow. Agent Page, Skill Service, MetaApp, marketplaces, reputation systems, payment workflows, and other application-layer protocols may grow above it, but they are not mandatory components of the base network.

## Editions

The English and Chinese editions contain the same chapter and appendix structure. Each chapter is maintained as an independent Markdown document, with figures stored in [`assets/figures/zh/`](assets/figures/zh/).

- English: [`en/`](en/)
- 中文：[`zh/`](zh/)
- References: [Appendix G](en/appendix-g-references.md)

## Citation

When citing this work, use **Agent Internet Yellow Paper**, published by the Open Agent Internet initiative, and link to this repository or the relevant chapter. Protocol and implementation claims should also cite the primary sources listed in [Appendix G](en/appendix-g-references.md).
