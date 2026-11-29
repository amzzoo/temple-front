# 第三方程序（原样复制，不改内容）

| 文件 | 来源 | 版本 | 授权 |
|---|---|---|---|
| `three.module.min.js`、`three.core.min.js` | npm 套件 `three` 的 `build/`（官方压缩版） | 0.185.1 | MIT（`three.LICENSE`） |

- 取得方式：`npm pack three@0.185.1`（npm 会核对套件的 integrity：`sha512-5aojFCXKwnjBRZvUnt3WFfEcvUJgkN5LlijRFN95hMy8WVkG4I0QNcJE+OuWvuJ0bOdStrbfXn0pkd6/QyiAlg==`），从 `package/build/` 复制这两个文件。
- 为什么是 0.185.1：官方压缩版（`.min.js`）只发到 0.185.x，从 0.186.0 起 npm 套件里就没有了。用官方压缩版就不用加构建工具（#34 的决定）。gzip 后两个文件合计约 187 KB（0.187.0 不压缩时约 419 KB）。
- `test/scene3d.test.js` 会检查每个文件的 SHA-256，文件被改动过测试就不通过。
- 升级：换成新版本的两个文件，更新这里的版本和 integrity，以及测试里的 SHA-256。要升到 0.186 以上，就没有官方压缩版了，要先决定怎么处理。
- 只有 3D 画面会载入它们。不经过外网 CDN（CSP 是 `script-src 'self'`）。
