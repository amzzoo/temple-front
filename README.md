# Temple Front · 静山寺前端

与私有 Temple 项目共用完整浏览器客户端和真实共享规则。前端在本仓库独立开发，不需要服务器凭据。

## 本地运行

Node.js 22 或更新版本：

```sh
npm start
```

打开 http://127.0.0.1:4173/?demo ，点击入寺。`?render-test&enter` 用于人物渲染测试；`?demo&hour=12.5&weather=clear` 用于光照天气预览。没有 `?demo` 时不模拟真实连接。本地预览只绑定 loopback，按生产 URL 映射 `public/` 和 `shared/`。

`npm test` 运行前端测试；`npm run audit` 校验公开路径、文件类型、模块引用和建筑资源哈希。GitHub PR/main CI 运行两者。

## 同步

`public/` 由本仓库开发，审核后的 main 由私有侧导入；`shared/` 是私有仓库的只读副本，不在这里改。后端集成、安全测试与部署由私有侧完成。GitHub Pages 不启用，正式测试站仍是 jingshan.org。

详见 [来源](docs/SOURCE.md) 和 [公开审核](docs/AUDIT.md)。

### 可信内部美术自动合并
仅维护者账号在同仓库提出、基于当前 main 的明确低风险美术文件可自动合并；必须通过严格 PR/CI 分支保护。Codex 可选，已有未解决发现或 Changes requested 仍阻断。程序生成的大殿/讲堂资源只允许 `temple.js`、manifest 与新增且被引用的 SHA256 命名二进制一起变更，CI 从源码复现默认世界的实际几何。外部 PR、联网入口、服务器引用模块、核心架构、CI、安全规则及其他资源均须人工审核。默认只读；启用写入前必须确认 main ruleset 无绕过、私有测试/部署/同步凭据隔离、服务器不执行 public/、私有同步严格白名单（#301、#144）。资源一致性不是安全审计。
