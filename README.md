# Temple Front · 静山寺前端

与私有 Temple 项目共用完整浏览器客户端和真实共享规则。前端在本仓库独立开发，不需要服务器凭据。

## 菩提树试景（预览）

只在 `?demo&visit=` 启用，平常入寺不下载、不受影响（#143）。地图补丁 `docs/bodhi-layout.patch` 还没从私有仓库同步过来以前，直接启动会用未扩建的地图：讲堂 8 米深，没有菩提树和林荫树。下面的命令只给临时副本应用地图补丁，需 Node.js 22、Git 和 tar。

```sh
(
  set -e
  trial=$(mktemp -d)
  git archive HEAD | tar -x -C "$trial"
  cd "$trial"
  git apply docs/bodhi-layout.patch
  node scripts/prebuild-scene-geometry.mjs
  node --test test/_bodhi-preview.js test/scene-data.test.js test/scene3d.test.js test/cushions.test.js
  PORT=4200 node scripts/serve.mjs
)
```

[看大殿和菩提树](http://127.0.0.1:4200/?demo&enter&visit=hall&weather=clear&hour=8.5)。默认参天（132%），可切换挺拔、舒展。保留山脊、外围疏林、讲堂与大殿室内。扫地、上香使用新动作，其他动作沿用原版。搬砖样片尚未接入，本分支只带两个实际加载的动作资源。

### 正式接入前

1. 私有维护者先在私有仓库的分支核对并应用本分支的 `docs/bodhi-layout.patch`（只改 `shared/world.js`）。同步 shared 回前端后无需重复打补丁。新布局由 `spacious` 控制，默认关闭。前两间讲堂从 8 米加深至 13 米，座位从每间 20 增至 50。核对碰撞、寻路、旧坐标与座位迁移、重连及多人状态。
2. 前端在同步后重建两套几何缓存，运行上面的测试和 npm test、npm run audit、npm run smoke。核实私有端可提供 public/court 的三个文件、资源校验与缓存版本。验证手机性能、第二套人物外观和动作降级。
3. 当前新场景及动作仅由 demo 与 visit 启用。正式接入时让客户端和服务器按同一地图版本选择布局，将美术、动作和参天默认值从预览入口解耦，去掉演示导航。私有同步只导入 public/，不会复制本说明、补丁、测试或构建脚本。shared/world.js 同步过来的那个 PR 要一起重建几何缓存，不然预算好的几何整份失效（amzzoo/temple#407）。

## 本地运行

Node.js 22 或更新版本：

```sh
npm start
```

打开 http://127.0.0.1:4173/?demo ，点击入寺。`?render-test&enter` 用于人物渲染测试（加 `&crowd=3000` 在本浏览器模拟殿外的远处聚合人群，`&crowdAct=0`–`100` 是礼拜的百分比，默认 25）；`?demo&hour=12.5&weather=clear` 用于光照天气预览。没有 `?demo` 时不模拟真实连接。本地预览只绑定 loopback，按生产 URL 映射 `public/` 和 `shared/`。

`npm test` 运行前端测试；`npm run audit` 校验公开路径、文件类型、模块引用和建筑资源哈希。GitHub PR/main CI 运行两者。

## 同步

`public/` 由本仓库开发，审核后的 main 由私有侧导入；`shared/` 是私有仓库的只读副本，不在这里改。后端集成、安全测试与部署由私有侧完成。GitHub Pages 不启用，正式测试站仍是 jingshan.org。

详见 [来源](docs/SOURCE.md) 和 [公开审核](docs/AUDIT.md)。
