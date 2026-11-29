# 来源与同步

本次从私有 Temple main `dd4c943680aeb9d09a571f923d5f3177cdf762b9` 对齐完整 `public/` 和 `shared/`（#301、#306）。不再维护独立演示版入口。

- `public/`：公开仓库为开发源头，私有侧使用 Git Subtree 导入审核后的 main。
- `shared/`：私有仓库为源头，公开侧只读副本。浏览器 URL 仍为 `/shared/`；本地预览和测试复用生产映射。
- `server/`、`deploy/`、凭据不公开。公开仓库自己的测试、文档、脚本和 CI 不同步回私有仓库。

同步自动化由私有侧实施；本次仅对齐公开仓库。原 `PUBLIC-FILES.tsv` 是首次导出的历史清单，不再作为同步清单。
