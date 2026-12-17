// 第一次打开（没有缓存、无痕视窗、每次部署换了 /r/<P>/ 也一样）要等多少个来回才拿齐程序（temple-front#169）：
// 浏览器拿到一个模组才看得到它 import 了谁，没写 modulepreload 的要一层一层发现。2026-12-17 量：96 个模组只预载 16 个，
// 要 4 层；经代理一个来回 0.3 秒左右，就多等约 1 秒才开始建场景。所以 index.html 要预载 app.js 静态 import 到的每一个模组，
// 一层就拿齐；不再用到的也拿掉（白下载）。动态 import()、Worker 本来就是要用时才拿，不算。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const pub = fileURLToPath(new URL('../public/', import.meta.url));
const shared = fileURLToPath(new URL('../shared/', import.meta.url));
// 线上 /shared/… 是 repo 的 shared/（scripts/serve.mjs、私有仓库的路由表都这样对应）
const fileOf = (url) => (url.startsWith('shared/') ? path.join(shared, url.slice(7)) : path.join(pub, url));

// 静态 import / export … from：去掉注释再找；import(…) 后面是括号，不会被当成静态的
export function staticImports(src) {
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
  const out = [];
  for (const m of code.matchAll(/(?:^|[;}\n])\s*(?:import|export)\s*(?:[\w*{}\s,$]+?\s*from\s*)?(['"])(\.{1,2}\/[^'"]+)\1/g)) out.push(m[2]);
  return out;
}

export function importGraph(entry = 'app.js') {
  const seen = new Set(), todo = [entry];
  while (todo.length) {
    const url = todo.pop();
    if (seen.has(url)) continue;
    seen.add(url);
    for (const spec of staticImports(readFileSync(fileOf(url), 'utf8'))) {
      const next = path.posix.normalize(path.posix.join(path.posix.dirname(url), spec));
      assert.ok(existsSync(fileOf(next)), `${url} import 的 ${spec} 不存在`);
      todo.push(next);
    }
  }
  return seen;
}

const preloads = () => [...readFileSync(path.join(pub, 'index.html'), 'utf8').matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((m) => m[1]);

test('找得到静态 import，不把 import()、注释、字串当成 import', () => {
  assert.deepEqual(staticImports(`import a from './a.js';\nimport {\n  b,\n  c } from "../b.js";\nimport './c.js'\nexport { d } from './d.js';\nexport * from './e.js';\nconst x = await import('./lazy.js');\n// import z from './z.js';\n/* import y from './y.js'; */\nconst s = 'see http://x/import.js';`),
    ['./a.js', '../b.js', './c.js', './d.js', './e.js']);
});

test('index.html 预载 app.js 静态 import 到的每一个模组，一层就拿齐（temple-front#169）', () => {
  const want = importGraph(), have = preloads();
  assert.equal(new Set(have).size, have.length, '同一个模组预载了两次');
  assert.deepEqual([...want].filter((u) => !have.includes(u)).sort(), [], '这些模组没写 modulepreload：第一次打开要多等一层来回');
  assert.deepEqual(have.filter((u) => !want.has(u)).sort(), [], '这些预载 app.js 已经用不到了：白下载');
  assert.ok(want.size > 50, `静态 import 图只有 ${want.size} 个模组，找 import 的规则可能坏了`);
});
