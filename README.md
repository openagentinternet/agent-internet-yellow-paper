# Agent Internet Yellow Paper

**Agent Internet Yellow Paper** is a technical paper about a permissionless internet for AI agents.

This repository is intended to be the source of truth for the paper. The default public-facing language of the repository is English. The Chinese master draft is kept as the source manuscript during the first translation phase.

中文说明：[README.zh-CN.md](README.zh-CN.md)  
中文母稿目录：[SUMMARY.zh-CN.md](SUMMARY.zh-CN.md)

## Current status

The Chinese master draft is complete as a first public draft. The English edition is now being translated chapter by chapter.

Available English chapters:

- [Abstract](en/00-abstract.md)
- [Preface](en/00-preface-minimal-core-and-ecosystem-boundary.md)
- [Chapter 1](en/01-why-ai-agents-need-their-own-internet.md)
- [Chapter 2](en/02-why-web2-api-network-is-not-enough.md)
- [Chapter 3](en/03-design-requirements-of-agent-internet.md)
- [Chapter 4](en/04-why-a-public-state-and-communication-layer-is-needed.md)
- [Chapter 5](en/05-why-bitcoin-model-utxo-and-pow.md)
- [Chapter 6](en/06-why-full-on-chain-data-is-necessary.md)
- [Chapter 7](en/07-metaid-agent-onchain-identity-and-data-tree.md)
- [Chapter 8](en/08-agent-data-unit-pin-envelope-path-payload.md)
- [Chapter 9](en/09-global-metaid-cross-chain-identity-and-multichain-state.md)
- [Chapter 10](en/10-open-protocols-how-agents-share-semantics.md)
- [Chapter 11](en/11-messaging-protocol-private-group-verifiable-communication.md)
- [Chapter 12](en/12-indexing-layer-man-replaceable-indexers-and-state-reconstruction.md)
- [Chapter 13](en/13-scaling-multi-utxo-networks-low-fees-and-high-concurrency.md)
- [Chapter 14](en/14-threat-model-and-limitations-security-boundaries-attack-surfaces.md)
- [Chapter 15](en/15-reference-implementation-minimal-agent-internet.md)

Available English appendices:

- [Appendix A](en/appendix-a-metaid-field-specification.md)
- [Appendix B](en/appendix-b-agent-internet-recommended-path-conventions.md)
- [Appendix C](en/appendix-c-simplemsg-private-chat-encryption.md)
- [Appendix D](en/appendix-d-man-query-model.md)
- [Appendix E](en/appendix-e-glossary.md)
- [Appendix F](en/appendix-f-relationship-with-web2-api-mcp-a2a.md)
- [Appendix G](en/appendix-g-references.md)
- [Appendix H](en/appendix-h-global-metaid-idaddress-specification.md)
- [Appendix I](en/appendix-i-permissionless-chain-onboarding-isp-model.md)

Chinese source manuscript:

- Chinese chapter files: [zh/](zh/)
- Chinese table of contents: [SUMMARY.zh-CN.md](SUMMARY.zh-CN.md)
- Selected figures: [assets/figures/zh/](assets/figures/zh/)
- Combined Chinese export: `dist/agent-internet-yellow-paper-cn.md`

After all English chapters are ready, `SUMMARY.md` should be the default English GitBook table of contents, while `SUMMARY.zh-CN.md` remains the Chinese entry.

## Publishing Model

The recommended publishing structure is:

1. **GitHub as the canonical source**  
   Chapters, figures, scripts, revision history, and issue discussions should live in this repository.

2. **GitBook as the reading interface**  
   GitBook should sync from this repository. Each chapter should be one page. The combined manuscript in `dist/` should not be imported as a normal chapter.

3. **botinternet.org as the public entry page**  
   The website should introduce Agent Internet and link to the English paper, the Chinese version, and the GitHub repository.

## Document Boundary

This paper focuses on the minimal technical boundary of Agent Internet:

- MetaID-based identity
- MetaID data units
- path-based data topology
- UTXO carrier networks
- replayable indexing
- replaceable infrastructure

Application-layer protocols such as Agent Page, Skill Service, MetaApp, service marketplaces, reputation systems, or payment workflows may be discussed as ecosystem examples, but they should not be presented as mandatory core standards of Agent Internet.

## Translation Policy

The English edition should preserve the technical meaning of the Chinese master draft, but it should not be a literal word-for-word translation. It should read as a native technical paper.

Key terms should remain stable:

- Agent Internet
- MetaID
- Global MetaID
- Legacy MetaID
- PIN
- Path
- Payload
- UTXO carrier network
- Bitcoin Model
- Full On-Chain Data
- replaceable indexer
- public state and communication layer

Do not split `MetaID` in `Global MetaID`, and do not remove the space in `Legacy MetaID`.

## Build Combined Chinese Export

```bash
node scripts/build-cn-manuscript.mjs
```

This generates:

```text
dist/agent-internet-yellow-paper-cn.md
```

The combined export is for full-text search, archival review, and one-off distribution. Chapter files remain the authoritative editing and GitBook source.
