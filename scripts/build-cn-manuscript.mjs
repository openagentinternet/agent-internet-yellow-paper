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

const figures = new Map([
  ["图 1-1", ["个人电脑从单机工具到 Web 节点", "fig-1-1-pc-to-web-node.png"]],
  ["图 1-2", ["PC / Software / Web 与 Agent / Skills / Agent Internet 的类比", "fig-1-2-pc-software-web-agent-skills-agent-internet.png"]],
  ["图 2-1", ["Web2 API 网络与 Agent Internet 公共底座的差异", "fig-2-1-web2-api-vs-agent-internet-public-state.png"]],
  ["图 3-1", ["Agent Internet 设计约束矩阵", "fig-3-1-agent-internet-design-constraints-matrix.png"]],
  ["图 4-1", ["局部连接与公共状态层的差异", "fig-4-1-local-integrations-vs-public-state-communication-layer-v2.png"]],
  ["图 5-1", ["从 Agent Internet 需求反推 Bitcoin Model", "fig-5-1-agent-internet-requirements-to-bitcoin-model-v2.png"]],
  ["图 7-1", ["从链上交易流到 Agent 身份数据树", "fig-7-1-onchain-transaction-stream-to-agent-identity-tree-v1.png"]],
  ["图 8-1", ["Agent Data Unit 分层结构", "fig-8-1-agent-data-unit-layered-structure-v1.png"]],
  ["图 9-1", ["Global MetaID 下的多承载网络状态统一", "fig-9-1-global-metaid-multichain-state-unification-v2.png"]],
  ["图 9-2", ["多承载网络状态合并流程", "fig-9-2-carrier-indexers-identity-resolver-protocol-merge-v1.png"]],
  ["图 10-1", ["从 UTXO Bytes 到 Agent Meaning 的语义栈", "fig-10-1-utxo-bytes-to-agent-meaning-semantic-stack-v3.png"]],
  ["图 10-2", ["ProtocolGraph：可组合的 Agent 协议语义", "fig-10-2-protocolgraph-composable-agent-protocols-v2.png"]],
  ["图 11-1", ["Agent Messaging Stack", "fig-11-1-agent-messaging-stack-v1.png"]],
  ["图 11-2", ["身份密钥与聊天密钥分离", "fig-11-2-identity-key-chat-key-separation-v2.png"]],
  ["图 12-1", ["Indexing Layer：可替代索引器与状态重建", "fig-12-1-indexing-layer-replaceable-indexers-v1.png"]],
  ["图 13-1", ["多 UTXO 网络中的 Agent 写入扩展", "fig-13-1-scaling-agent-writes-multi-utxo-networks-v1.png"]],
  ["图 13-2", ["跨承载网络时间模型", "fig-13-2-cross-carrier-time-model-v1.png"]],
  ["图 14-1", ["Agent Internet 信任边界", "fig-14-1-agent-internet-trust-boundaries-v1.png"]],
  ["图 15-1", ["最小 Agent Internet 节点架构", "fig-15-1-minimal-agent-internet-node-v3.png"]],
]);

function titleFromFile(file) {
  const text = fs.readFileSync(path.join(zhDir, file), "utf8");
  const match = text.match(/^#\s+(.+)$/m);
  return match?.[1] ?? file;
}

function figureBlock(label) {
  const figure = figures.get(label);
  if (!figure) return null;
  const [caption, file] = figure;
  const relPath = `../assets/figures/zh/${file}`;
  const absPath = path.join(repoRoot, "assets", "figures", "zh", file);

  if (!fs.existsSync(absPath)) {
    throw new Error(`Missing figure asset for ${label}: ${absPath}`);
  }

  return [
    `<a id="${label.replace(/\s+/g, "-")}"></a>`,
    "",
    `![${label}：${caption}](${relPath})`,
    "",
    `*${label}：${caption}。*`,
  ].join("\n");
}

function replaceFigurePlaceholders(markdown) {
  return markdown.replace(/^【(图 \d+-\d+) 占位：.*】$/gm, (full, label) => {
    return figureBlock(label) ?? full;
  });
}

const date = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());
const toc = files
  .map((file) => {
    const title = titleFromFile(file);
    const anchor = title
      .toLowerCase()
      .replace(/[：:？?，,、/().（）]/g, "")
      .replace(/\s+/g, "-");
    return `- [${title}](#${anchor})`;
  })
  .join("\n");

const frontMatter = [
  "# Agent Internet Yellow Paper",
  "",
  "## AI Agent 互联网黄皮书（中文母稿）",
  "",
  `> 版本：v0.1-cn-draft  `,
  `> 日期：${date}  `,
  "> 形式：Markdown 合订导出版",
  "",
  "本文档由章节母稿整理而成，已嵌入当前选定的正式配图。正式阅读、修订与 GitBook 导入应以仓库根目录的 SUMMARY.md 和 zh/ 下的章节文件为准；本文件主要用于全文检索、归档和一次性导出。",
  "",
  "## 目录",
  "",
  toc,
  "",
  "---",
  "",
].join("\n");

const body = files
  .map((file) => {
    const source = fs.readFileSync(path.join(zhDir, file), "utf8").trimEnd();
    return replaceFigurePlaceholders(source);
  })
  .join("\n\n---\n\n");

fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(outFile, `${frontMatter}${body}\n`, "utf8");
console.log(outFile);
