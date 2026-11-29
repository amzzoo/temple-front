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

前端 CI 在 PR 和 main push 时运行审计与测试。维护者审核后才可合并；启用 GitHub 原生自动合并时，必须将 **Frontend checks** 设为必需检查，并确保只有可信维护者能批准，不能用 CI 通过代替授权。

许可证及素材授权确认后，在 **Settings → Pages → Source** 选择 **GitHub Actions**，并设置仓库 Actions 变量 `PAGES_ENABLED=true`。随后每次 main push 自动验证并发布，也保留手动运行 **Temple Front Pages** 的入口。PR 不发布，只上传 `public/`。页面入口为 `https://amzzoo.github.io/temple-front/`。未启用变量时保持关闭。

## 来源与公开审核

- [来源提交与后续同步](docs/SOURCE.md)
- [导出清单、素材授权和验收记录](docs/AUDIT.md)
- [静态文件明细与 SHA-256](docs/PUBLIC-FILES.tsv)

当前版本供维护者私下审阅。发布前请确认代码许可及素材授权事项。
