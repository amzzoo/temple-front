# Temple Front · 静山寺前端

与私有 Temple 项目共用完整浏览器客户端和真实共享规则。前端在本仓库独立开发，不需要服务器凭据。

## 本地运行

Node.js 22 或更新版本：

```sh
npm start
```

打开 http://127.0.0.1:4173/?demo ，点击入寺。`?render-test&enter` 用于人物渲染测试（加 `&crowd=3000` 在本浏览器模拟殿外的远处聚合人群，`&crowdAct=0`–`100` 是礼拜的百分比，默认 25）；`?demo&hour=12.5&weather=clear` 用于光照天气预览。没有 `?demo` 时不模拟真实连接。本地预览只绑定 loopback，按生产 URL 映射 `public/` 和 `shared/`。

`npm test` 运行前端测试；`npm run audit` 校验公开路径、文件类型、模块引用和建筑资源哈希。GitHub PR/main CI 运行两者。私有侧对同一批 `public/` 档案还有自己的测试；改了 `public/` 里的纯函数，合并前把 `public/` 复制到私有仓库的工作树跑一次全套，不然同步 PR 才会发现（#158）。

## 同步

`public/` 由本仓库开发，审核后的 main 由私有侧导入；`shared/` 是私有仓库的只读副本，不在这里改。要跟着私有侧的分支更新时，只拿这里已经有的那几个档，不整个文件夹复制（私有侧的 `shared/` 还有只给服务器用的档）；推分支之前先跑 `npm run audit`，多出来的档会报错。后端集成、安全测试与部署由私有侧完成。GitHub Pages 不启用，正式测试站仍是 jingshan.org。

详见 [来源](docs/SOURCE.md) 和 [公开审核](docs/AUDIT.md)。
