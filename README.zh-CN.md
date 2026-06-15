# Agent Internet Yellow Paper

这是 **Agent Internet Yellow Paper / AI Agent 互联网黄皮书** 的源稿仓库。

本仓库的目标不是维护一个单篇长文，而是维护一套可以被 GitHub、GitBook、官网和未来 AI 实现者共同读取的章节化技术文档。

GitHub 默认入口应使用英文。中文母稿保留在 `zh/` 目录下，并通过 [SUMMARY.zh-CN.md](SUMMARY.zh-CN.md) 维护中文目录。

## 阅读入口

- 中文正式目录：[SUMMARY.zh-CN.md](SUMMARY.zh-CN.md)
- 中文章节源稿：[zh/](zh/)
- 正式配图：[assets/figures/zh/](assets/figures/zh/)
- 合订导出版：运行 `node scripts/build-cn-manuscript.mjs` 生成到 `dist/agent-internet-yellow-paper-cn.md`

`zh/` 下的每一个章节文件都是独立页面，适合导入 GitBook，也适合在 GitHub 上逐章审阅。`dist/` 下的合订稿只是为了全文检索、归档、媒体发送或一次性导出，不作为主阅读入口。

## 发布方式

推荐采用三层发布结构：

1. **GitHub 仓库作为源头**  
   所有章节、图片、脚本和修订历史都保留在这个仓库中。外部引用应优先指向仓库或 GitBook 页面。

2. **GitBook 作为阅读器**  
   GitBook 直接同步本仓库，以目录文件作为页面结构。每章一页，附录一页，避免把合订稿导入成一个超长页面。

3. **botinternet.org 作为入口页**  
   官网只需要解释 Agent Internet 是什么，并提供主要入口：阅读英文黄皮书、阅读中文版本、查看 GitHub。官网不承担长文档阅读和版本管理。

## 文档边界

黄皮书只定义 Agent Internet 的底层技术路线和最小协议边界：MetaID 身份、MetaID 数据单元、Path 命名、UTXO 承载网络、可重放索引和可替代基础设施。

应用层协议、Agent Page、Skill Service、MetaApp、服务市场、信誉系统等内容可以作为生态示例或后续扩展，但不应被写成 Agent Internet 的核心强制标准。

## 构建合订稿

```bash
node scripts/build-cn-manuscript.mjs
```

脚本会读取 `zh/` 下的章节源稿，把图占位替换为 `assets/figures/zh/` 下当前选定的正式图片，并输出：

```text
dist/agent-internet-yellow-paper-cn.md
```

## Draft Status

当前版本是中文母稿。英文版完成后，根目录 README 和默认 GitBook 目录应以英文为主，中文版本作为并列入口保留。
