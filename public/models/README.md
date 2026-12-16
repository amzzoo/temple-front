# 人物低模（#168）

Q 版僧人，Tripo 1000 Mesh：1,189 个顶点、1,818 个三角形、单网格单材质。动作烘成 GPU 顶点动画（VAT）。
底版来自实验原型 V6（`experiment/78-hybrid-rendering`，`experiments/temple-prototype/monk-v6-archive`，commit `42efe354`，
拼回的 HTML SHA-256 `ec76a56d…f5b5`）。10,610 面的高模不放进来（维护者决定默认不用）。

| 文件 | 内容 | 大小 |
| --- | --- | --- |
| `monk-vat.bin` | 1024 × 693 的 RGBA 半精度浮点（小端）。第 f 帧、第 v 个顶点：位置在 `(2v % 1024, 3f + 2v / 1024)`，法线在 `2v + 1` 那一格。共 231 帧。SHA-256 `c600a798283431c50641a7c3c49410fd7559858c51b9efca68e91b93c38aa541` | 5,677,056 字节（brotli 约 1.28 MB，gzip 约 1.86 MB） |
| `monk-uv.bin` | 每个顶点的 uv，Float32 × 2（小端） | 9,512 字节 |
| `monk-index.bin` | 三角形的顶点编号，Uint16 × 3（小端） | 10,908 字节 |
| `monk-color.jpg` | 颜色图，1024 × 1024；uv 的 v = 0 是图的第一行（不翻转） | 156,622 字节 |

动作（帧的起点、帧数、一圈多长）：旧待机存档 0、16、6.04 秒；行走 16、24、2.375 秒；礼拜 40、34、5 秒；静坐 74、12、2.4 秒。V33 待机 86、1，上香 87、24、3 秒，敲钟 111、24、2 秒，点灯 135、24、2.5 秒，起身 159、24、3 秒。V34 礼拜（`worshipV34`）183、48、6 秒（一拜）。
礼拜动作播 V34：从服务器的 t0 起按第几拜循环这一段，拜几次由规则表的 `dur` 决定（三拜 18 秒就是三遍）；旧的礼拜片段（40、34）留着给远处人群用。
模型面向 +z，高约 0.97（画的时候放大 1.3 倍，约 1.27 米）。

**授权**（docs/DECISIONS.md 2026-11-27）：维护者用 Tripo 付费套餐生成。Tripo 的 [Terms](https://www.tripo3d.ai/terms)（Paid Content）
和[价格说明](https://www.tripo3d.ai/product-doc/getting-started/pricing-credits)写明付费期间生成的内容可以公开展示、修改、发布、分发、商用，
取消订阅后保留。前提是原始输入素材没有第三方权利问题。原始 GLB 和生成 / 付费凭据由维护者有条件时归档。

远景使用 `monk-impostor-atlas.webp`（3072×3552，32×37 个 96 像素格，8 方位、2 俯角），2,235,754 字节，SHA-256 `b77576b2fd269caa8f74be42c9a228271c3e516153e340188abc2e4b8f213c0e`。它是 amzzoo/temple#246 的 `monk-impostor-atlas.png`（SHA-256 `6cf6370eb4bf619e241272b085123abef93cbc91ffe360b50dc2a4974391ce42`）转成的**无损** WebP（`exact`：透明像素的颜色也留着；quality 100、method 6），像素逐一相同；前 29 行就是原来的 `monk-impostor-atlas.png`（SHA-256 `7a85b5c3aebd3771df54a50f886f1170cbc7e6072c487ab363d84da13eff7f36`，当初 2.5 MB → 2.1 MB WebP）；V4.1 的 `monk2-impostor-atlas.webp` 同样从 PNG（`ac6294aa…`）转来，2.2 MB → 1.4 MB（amzzoo/temple#354）；#168 加了合掌鞠躬的 4 行，现在 3072×3168、32×33 格，1,690,278 字节（见下面「人际鞠躬」）。运行时在需要远景图集时才从同源加载，并在当前页面复用。LOD 默认 60 个其他访客加自己，29/23 像素迟滞，280 ms 渐变。

**半解析度的远景图集**（amzzoo/temple#481）：`monk-impostor-atlas-half.webp`、`monk2-impostor-atlas-half.webp` 是上面两张图集的一半解析度（原来的人物 1536×1776、32×37 格，V4.1 1536×1584、32×33 格；每格 48 像素，排法不变），给前台画质选项"远景人物图集：一半（少下载）"用（手机、"省电"档默认一半，桌机默认完整；远处人群跟着同一个选项）。由 `scripts/half-atlas.py` 产生：每一格单独用 Pillow LANCZOS 缩小（照预乘透明度，格子之间不渗色），存成有损 WebP（quality 90、method 6，透明度无损），用 Pillow 12.3 产生，同样的版本重跑逐字节相同。

| 文件 | 大小 | SHA-256 |
| --- | --- | --- |
| `monk-impostor-atlas-half.webp` | 795,202 字节（完整的 2,235,754） | `c0e300d974988dce72653033d8ca688814848a2720f8c0c4896900edf696a973` |
| `monk2-impostor-atlas-half.webp` | 768,186 字节（完整的 1,690,278） | `a583d8195e1698c1aa431ad269db124d52d9bae550ba04fd825d1f40eaeb5b71` |

授权和上面的图集一样：两张都是从同样的 Tripo 付费资源烘出来的图集缩小的，没有加入别的素材。

03 静坐按 [交接生成器](https://github.com/amzzoo/temple/blob/4bffca60d6cf2c469b821b0666fa5c9a60e76c82/experiments/temple-prototype/monk-handoff-v6.7.28/tools/publish_sit.py) 烘焙，修正脊柱、颈部和头部。VAT 的前 74 帧与原版逐字节一致，图集的前 28 列逐像素一致。

V33 的采样来自 [交接脚本](https://github.com/amzzoo/temple/blob/9a3ed64b070f1c724760906c59ed52809c524270/experiments/temple-prototype/actions_v33_handoff.py)。用 `scripts/bake-v33-actions.py` 将采样追加到 #229 的资源，保留已部署的 86 帧和图集前 16 行。起身首帧取自 03 静坐，尾帧等于 V33 待机，脚底最低点限制在 03 静坐基线以上。确认移动时优先播放行走。

V34 礼拜（amzzoo/temple#246、#168，维护者批准单拜 6 秒、连续三拜 18 秒）：采样来自 [交接生成器](https://github.com/amzzoo/temple/blob/5fa600964c0ce29495d722941181bb809621ee19/experiments/temple-prototype/worship_v34_handoff.py)（依赖上面 V33 的交接脚本、03 静坐的交接包和 GLB），48 帧位置（float16）SHA-256 `26c263e5afe752d89a9620448906562888d052c74f5870defc4ddd70c6a3bce9`，首末帧相同，最低 y 约 −3.9×10⁻⁹（float16 是 −0）。#246 分支（提交 `fa945d2`）的 `scripts/bake-v33-actions.py --worship-v34` 把它烘进 VAT 和图集；这里用 `scripts/v34-worship-assets.py` 检查（前 183 帧、图集前 29 行原样不动，48 帧的杂凑对得上）后转成 WebP，再用 `scripts/half-atlas.py` 产生一半的那张。图集新加 8 行（第 29–36 行，16 个采样帧 × 16 个角度）：俯身在 40° 俯角会投影到脚底下方，这几行的脚底锚点是格子第 80 像素（其余 84），远景着色器照同一个数（`monk-lod.js` 的 `MONK_ATLAS.lowOrigin`）。在 Windows 本机（numpy 2.2.6、scipy 1.18.1）重跑采样器，数值和原预览一样，只有 6 个 y = 0 的位置是 +0 而不是 −0（所以生成器自己的杂凑断言不过）；本机重画的 256 格和 #246 的图集逐像素相同。手掌和额头的接触没有精确量过。

V4.1（`monk2-*`）没有烘 V34：V34 的生成器只吃原来的 1000 Mesh GLB（检查 SHA-256、1,189 个顶点），用它的骨架和动作名字；V4.1 的骨架、GLB 和烘焙程序在 ChatGPT 的交接包里（amzzoo/temple#354），没有进 GitHub，没办法照实重定向。V4.1 照旧用自己的一拜（49 帧），按 V34 同样的"第几拜"进度播，三拜就是三遍。

人际鞠躬（amzzoo/temple#168，维护者 2026-12-03 20:54 UTC 选历史 11 号「合掌鞠躬 和尚那样的.001」，两款人物都用）：
- 原来的人物：VAT 第 40–73 帧、图集第 20–27 列就是 11 号（交接包 `monk-bake-config.json` 的 `bow`），没有重烘，只把前端的名字从 worship 改回 bow。核对方法：用交接包的 `bake_monk.py` 从 GLB 重新取样 11 号，和发布的 VAT 比，最大误差 0.00024（float16 的舍入；拿 01 `bow.001`、09 待机来比是 0.47、0.59）；图集这 8 列和交接包 `impostor-atlas.png` 逐像素相同。
- V4.1：它自己的 worship 是合掌、只低头约 20°，不是 11 号。由 `scripts/v41-bow-assets.py` 追加 49 帧（5 秒，VAT 第 331–379 帧，+196 行）和图集 128 格（第 29–32 行）：身体照 11 号（用原来人物的骨架转移权重、套旋转），手臂用 V4.1 自己 worship 里的合掌（相对胸口），做法和限制写在脚本开头。前 1,324 行 VAT、前 29 行图集逐字节 / 逐像素不变。头部最深下降 0.467 个身高（11 号是 0.460），脚底最大位移 0.011，没有超出格子的图集格。


在线上用真实浏览器验人物动作（amzzoo/temple#168 的做法，2026-12-04）：
- 每个访客是哪一款人物，由服务器给的 id 算哈希决定（`monkVariantOf`），不能指定。所以要一直开新访客（无头 Chrome，`?debug`），直到两款都凑到。实测连续 6 个都是同一款的情况也会遇到，上限至少放到 12 个，多开的访客要关掉。
- 低模（VAT）还没载好时，画的是程序人物（圆锥身体，鞠躬时整个人前倾）。同时开好几个页面，载入会慢。截图前先轮询 `window.__js.scene.debug.monkLod()`，等要看的那款的计数（`vat` / `variant2Vat` / `atlas` / `variant2Atlas`）到 1 再截。
- 远景图集在远处只有几个像素，看不清。可以在看的那个页面上执行 `window.__js.scene.effects.configure({ monkLod: { nearLimit: 0 } })`（访客自己也能调的「近景人数」），让每个人都画图集，就能在近处放大看。一半解析度用 `monkAtlas: { scale: 0.5 }`。
- 真的动作用 `window.__js.send({ t: 'do', a: 'bow', to: <对方 id> })` 发，和按按钮一样要过服务器的规则。同一对 60 秒内只能鞠躬一次，反方向不受限制。

## 广场坐佛（#102）

维护者上传并认可的 Tripo 2000 Mesh 四边形档，输入为 ChatGPT 原创简化金身坐佛图。原 GLB 不减面、不改贴图：5,424 三角面、3,134 顶点、单网格单材质、三张 PBR 贴图，无骨骼动画。

`plaza-buddha.glb`：1,813,064 字节，SHA-256 `8881b63855ee02519ed7a441f0bbbe693e930f55122789f3ec5f4880cbb4143e`。GitHub 回读逐字节 SHA-256 一致。Tripo 本次生成的付费/公开再分发资格仍须维护者确认，不能将既有人物的付费证明视为本件授权；合并发布前核实。


## #111 远山立佛（本地组合预览 V2）

99m本体，静态烘焙，无实时骨骼；2784顶点、4345三角面，1张颜色图。

`background-buddha.glb`：338500字节；SHA-256 `ca4ac28a17e7a59fa0c3e63f3f32d680bedff8292603ea9811a174402102a002`。与 #106 广场佛像共存。公开分发前确认本件Tripo许可。

**寺里的僧人**（temple-front#146）：`monk3-*`，一位成年僧人，1,223 个顶点、1,904 个三角形；站 1 帧、经行 32 帧、打坐 8 帧、起身 24 帧（坐下倒着播）、站姿再存一次、扫地 12 帧；扫帚、经卷、脖子每一帧的位置存在顶点后面空着的三格里。由 `scripts/monk3-assets.py` 从原来的 1000 Mesh 小和尚（同一个 Tripo 付费资源）改体型、换贴图、加长袍烘出来，没有新买或加入别的素材。共 2,061,670 字节，入寺以后才下载，关掉「寺里的僧人」就不下载。

| 文件 | 大小 | SHA-256 |
| --- | --- | --- |
| `monk3-color.jpg` | 123,534 字节 | `25ed0592ae4893e519668d5efd0bd2b769af489b5212bcfb3d979a6923ae73aa` |
| `monk3-index.bin` | 11,424 字节 | `e9f48360b717fcb1c639b61770ed2b5fae9c977a8c2cdeca813ed2fb964cb7c0` |
| `monk3-uv.bin` | 9,784 字节 | `1cdc30627af5e6bcbdfafcfa4dd462f5469597e80c201375853bebe51706754c` |
| `monk3-vat.bin` | 1,916,928 字节 | `d863eb5fa3942aebb6e1a87c7f66f32f83aeaaffcd2445b66c94f3275e51d881` |
