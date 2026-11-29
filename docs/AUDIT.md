# Temple Front 公开审核

## 本次目录对齐（#1）

`public/` 和根目录 `shared/` 对齐私有 main `dd4c943680aeb9d09a571f923d5f3177cdf762b9`。完整联网客户端保留，`?demo` 运行真实 Room。原导出审核与 TSV 为历史记录，不代表当前文件布局。CBETA 非商业文字与原表头一同保留，继续遵守素材原许可，不视为项目通用授权；节目单仍为空。Pages 不启用。公开侧审计改为检查 tracked 文件类型、路径和资源完整性。以下是首次导出的历史审核。

## 导出范围

| 内容 | 路径 |
| --- | --- |
| 页面、交互、语言、音效和本地模拟 | `public/` 顶层 |
| WebGL2 场景、建筑、天气、人物、动画和渲染测试 | `public/scene3d/` |
| 人物模型、动画数据、远景图集 | `public/models/` |
| 建筑几何和材质贴图 | `public/scene-data/`、`public/textures/` |
| 浏览器使用的共享模块 | `public/shared/` |
| Three.js 固定版本和许可证 | `public/vendor/` |
| 本地预览、审计、前端测试、Pages 工作流 | `scripts/`、`test/`、`.github/workflows/pages.yml` |

[PUBLIC-FILES.tsv](PUBLIC-FILES.tsv) 逐项列出 Pages 发布文件的长度和 SHA-256。导出排除了后端、后台管理、原部署配置、凭据、日志、运维和压测资料。源站 WebSocket、观礼、租约及后台配置请求已从演示入口移除。

## 素材与代码许可

| 内容 | 状态 |
| --- | --- |
| Three.js 0.185.1 | MIT。保留两份官方构建文件及 [完整许可证](../public/vendor/three.LICENSE)。测试核对构建文件哈希。 |
| Poly Haven 五组贴图 | [CC0 1.0](https://polyhaven.com/license)。保留[来源、作者和通道](../public/textures/README.md)。 |
| Tripo 人物及派生 VAT、图集 | 来源记录为付费生成，官方 [Paid Content 条款](https://www.tripo3d.ai/terms)允许发布及分发。维护者确认原始输入权利和付费凭据后可公开。 |
| 项目建筑、脚本、语言文本和标识 | 源仓库未声明项目许可证。维护者确认项目权属、适用许可证及素材适用范围。 |
| CBETA 经文、讲经录音及原始制作资料 | 未导出。来源经文带有非商业使用和保留原表头条件。播放器保留空节目单。 |

## 检查方法

- `npm run audit` 校验发布目录白名单、相对模块引用、静态资源清单、文件类型和建筑几何哈希。
- `npm test` 回归模拟规则、移动、人物资源、3D 和讲堂前端。
- 公开前复查代码许可、Tripo 生成和输入授权，维护者确认后再改可见性和启用 Pages。

## 本地验收

- 发布目录 95 个普通文件，无符号链接。31 项建筑、人物、贴图及第三方构建文件与来源逐字节一致。
- 根路径和 `/temple-front/` 子路径共核对 190 个静态资源响应。九个越出子路径或指向 Git、后端、部署和排除媒体的请求均返回 404。
- Node.js 前端测试 75 项通过。Chrome WebGL2 在根路径中运行模拟入寺与礼拜，子路径渲染 100 个模拟人物，覆盖近景 VAT 和远景图集。另在子路径直接验证建筑 Worker 从预生成档案读取几何、浏览器解码 WebP。浏览器验收未产生 WebSocket 或站外请求。
- Gitleaks 扫描未发现凭据。19 张图片未发现 EXIF、XMP 或注释载荷。
- Pages 工作流已准备，待维护者确认公开后启用，尚无线上部署。
