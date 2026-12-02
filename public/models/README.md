# 人物低模（#168）

Q 版僧人，Tripo 1000 Mesh：1,189 个顶点、1,818 个三角形、单网格单材质。动作烘成 GPU 顶点动画（VAT）。
底版来自实验原型 V6（`experiment/78-hybrid-rendering`，`experiments/temple-prototype/monk-v6-archive`，commit `42efe354`，
拼回的 HTML SHA-256 `ec76a56d…f5b5`）。10,610 面的高模不放进来（维护者决定默认不用）。

| 文件 | 内容 | 大小 |
| --- | --- | --- |
| `monk-vat.bin` | 1024 × 549 的 RGBA 半精度浮点（小端）。第 f 帧、第 v 个顶点：位置在 `(2v % 1024, 3f + 2v / 1024)`，法线在 `2v + 1` 那一格。共 183 帧 | 4,497,408 字节（传输支持 gzip） |
| `monk-uv.bin` | 每个顶点的 uv，Float32 × 2（小端） | 9,512 字节 |
| `monk-index.bin` | 三角形的顶点编号，Uint16 × 3（小端） | 10,908 字节 |
| `monk-color.jpg` | 颜色图，1024 × 1024；uv 的 v = 0 是图的第一行（不翻转） | 156,622 字节 |

动作（帧的起点、帧数、一圈多长）：旧待机存档 0、16、6.04 秒；行走 16、24、2.375 秒；礼拜 40、34、5 秒；静坐 74、12、2.4 秒。V33 待机 86、1，上香 87、24、3 秒，敲钟 111、24、2 秒，点灯 135、24、2.5 秒，起身 159、24、3 秒。
模型面向 +z，高约 0.97（画的时候放大 1.3 倍，约 1.27 米）。

**授权**（docs/DECISIONS.md 2026-11-27）：维护者用 Tripo 付费套餐生成。Tripo 的 [Terms](https://www.tripo3d.ai/terms)（Paid Content）
和[价格说明](https://www.tripo3d.ai/product-doc/getting-started/pricing-credits)写明付费期间生成的内容可以公开展示、修改、发布、分发、商用，
取消订阅后保留。前提是原始输入素材没有第三方权利问题。原始 GLB 和生成 / 付费凭据由维护者有条件时归档。

远景使用 `monk-impostor-atlas.webp`（3072×2784，32×29 个 96 像素格，8 方位、2 俯角），SHA-256 `c0cb9d64617b6b5d4a9ad9433f028c14a8089e68776d74de5db94411ab7cb1c1`。它是原来的 `monk-impostor-atlas.png`（SHA-256 `7a85b5c3aebd3771df54a50f886f1170cbc7e6072c487ab363d84da13eff7f36`）转成的**无损** WebP（`exact`：透明像素的颜色也留着），像素逐一相同，2.5 MB → 2.1 MB；V4.1 的 `monk2-impostor-atlas.webp` 同样从 PNG（`ac6294aa…`）转来，2.2 MB → 1.4 MB（amzzoo/temple#354）。运行时在需要远景图集时才从同源加载，并在当前页面复用。LOD 默认 60 个其他访客加自己，29/23 像素迟滞，280 ms 渐变。

**半解析度的远景图集**（amzzoo/temple#481）：`monk-impostor-atlas-half.webp`、`monk2-impostor-atlas-half.webp` 是上面两张图集的一半解析度（1536×1392，32×29 个 48 像素格，排法不变），给前台画质选项"远景人物图集：一半（少下载）"用（手机、"省电"档默认一半，桌机默认完整；远处人群跟着同一个选项）。由 `scripts/half-atlas.py` 产生：每一格单独用 Pillow LANCZOS 缩小（照预乘透明度，格子之间不渗色），存成有损 WebP（quality 90、method 6，透明度无损），用 Pillow 12.3 产生，同样的版本重跑逐字节相同。

| 文件 | 大小 | SHA-256 |
| --- | --- | --- |
| `monk-impostor-atlas-half.webp` | 633,920 字节（完整的 2,089,618） | `fcf53192d347d8a8b984bfe72e0b31753dd39b97625d464b9a1674eadcd28c13` |
| `monk2-impostor-atlas-half.webp` | 655,834 字节（完整的 1,411,362） | `c7b4ef7b2fb9b5a1db72cb1b8cf721fa489801d613e48aa19d0a3faa0f18156f` |

授权和上面的图集一样：两张都是从同样的 Tripo 付费资源烘出来的图集缩小的，没有加入别的素材。

03 静坐按 [交接生成器](https://github.com/amzzoo/temple/blob/4bffca60d6cf2c469b821b0666fa5c9a60e76c82/experiments/temple-prototype/monk-handoff-v6.7.28/tools/publish_sit.py) 烘焙，修正脊柱、颈部和头部。VAT 的前 74 帧与原版逐字节一致，图集的前 28 列逐像素一致。

V33 的采样来自 [交接脚本](https://github.com/amzzoo/temple/blob/9a3ed64b070f1c724760906c59ed52809c524270/experiments/temple-prototype/actions_v33_handoff.py)。用 `scripts/bake-v33-actions.py` 将采样追加到 #229 的资源，保留已部署的 86 帧和图集前 16 行。起身首帧取自 03 静坐，尾帧等于 V33 待机，脚底最低点限制在 03 静坐基线以上。确认移动时优先播放行走。
