# Temple Front · 静山寺前端

静山寺的独立前端研发和演示。直接复用人物、动画、那烂陀建筑、贴图和渲染器。访客、动作和场景交互都在浏览器内模拟。

## 本地运行

安装 Node.js 22 或更新版本，在本仓库运行：

```sh
npm start
```

打开 [本地演示](http://127.0.0.1:4173/)，待场景加载后点击「入寺」。无需安装 npm 依赖。所有静态资源随仓库提供。使用 WebGL2 浏览器。

- `?render-test&enter` 打开现有的人物渲染测试面板。
- `?hour=12.5&weather=clear` 用于预览光照和天气。
- `npm test` 运行前端与模拟规则测试，`npm run audit` 核对发布文件和清单。
- `TEMPLE_FRONT_BASE=/temple-front/ npm start` 可以按项目站点子路径预览。

## GitHub Pages

维护者确认公开后，在新仓库 **Settings → Pages → Source** 选择 **GitHub Actions**，再在 `main` 手动运行 **Temple Front Pages**。工作流只在公开后的 `amzzoo/temple-front` 生效，验证后仅发布 `public/`。页面入口为 `https://amzzoo.github.io/temple-front/`。

## 来源与公开审核

- [来源提交与后续同步](docs/SOURCE.md)
- [导出清单、素材授权和验收记录](docs/AUDIT.md)
- [静态文件明细与 SHA-256](docs/PUBLIC-FILES.tsv)

当前版本供维护者私下审阅。发布前请确认代码许可及素材授权事项。


### 开发验证

PR 和 main push 自动运行 `npm run audit` 与 `npm test`（Frontend checks）。审核后合并，正式网站由私有项目既有测试、部署流程负责；本项目不要求单独的 Pages 演示站。现有手动 Pages workflow 保留，不自动运行。
