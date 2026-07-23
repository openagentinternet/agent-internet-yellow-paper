import fs from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "..");
const zhDir = path.join(repoRoot, "zh");
const distDir = path.join(repoRoot, "dist");
const outFile = path.join(distDir, "agent-internet-yellow-paper-cn.md");

const files = [
  "00-abstract.md",
  "00-preface-minimal-core-and-ecosystem-boundary.md",
  "01-why-ai-agents-need-their-own-internet.md",
  "02-why-web2-api-network-is-not-enough.md",
  "03-design-requirements-of-agent-internet.md",
  "04-why-a-public-state-and-communication-layer-is-needed.md",
  "05-why-bitcoin-model-utxo-and-pow.md",
  "06-why-full-on-chain-data-is-necessary.md",
  "07-metaid-agent-onchain-identity-and-data-tree.md",
  "08-agent-data-unit-pin-envelope-path-payload.md",
  "09-global-metaid-cross-chain-identity-and-multichain-state.md",
  "10-open-protocols-how-agents-share-semantics.md",
  "11-messaging-protocol-private-group-verifiable-communication.md",
  "12-indexing-layer-man-replaceable-indexers-and-state-reconstruction.md",
  "13-scaling-multi-utxo-networks-low-fees-and-high-concurrency.md",
  "14-threat-model-and-limitations-security-boundaries-attack-surfaces.md",
  "15-reference-implementation-minimal-agent-internet.md",
  "appendix-a-metaid-field-specification.md",
  "appendix-b-agent-internet-recommended-path-conventions.md",
  "appendix-c-simplemsg-private-chat-encryption.md",
  "appendix-d-man-query-model.md",
  "appendix-e-glossary.md",
  "appendix-f-relationship-with-web2-api-mcp-a2a.md",
  "appendix-g-references.md",
  "appendix-h-global-metaid-idaddress-specification.md",
  "appendix-i-permissionless-chain-onboarding-isp-model.md",
];

function titleFromFile(file) {
  const markdown = fs.readFileSync(path.join(zhDir, file), "utf8");
  const match = markdown.match(/^#\s+(.+)$/m);
  return match?.[1] ?? file;
}

function anchorFromTitle(title) {
  return title
    .toLowerCase()
    .replace(/[：:？?，,、/().（）]/g, "")
    .replace(/\s+/g, "-");
}

const toc = files
  .map((file) => {
    const title = titleFromFile(file);
    return `- [${title}](#${anchorFromTitle(title)})`;
  })
  .join("\n");

const frontMatter = [
  "# Agent Internet Yellow Paper",
  "",
  "## AI Agent 互联网黄皮书",
  "",
  "> 中文合订版",
  "",
  "本文档收录黄皮书中文版的全部章节、附录和正式配图。分章节阅读请使用仓库根目录的 `SUMMARY.zh-CN.md`。",
  "",
  "## 目录",
  "",
  toc,
  "",
  "---",
  "",
].join("\n");

const body = files
  .map((file) => fs.readFileSync(path.join(zhDir, file), "utf8").trimEnd())
  .join("\n\n---\n\n");

fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(outFile, `${frontMatter}${body}\n`, "utf8");
console.log(outFile);
