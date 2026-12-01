// 3D 画面建立的顺序（amzzoo/temple#360 的回归）：用到地面高度 gy 的东西一定要建在 const gy 之后。
// 放在前面的话，建立时一量高度就在 gy 定义前读到它（ReferenceError），整个 3D 画面建不起来、线上打不开。单元测试不建整个场景，所以照原始码检查
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('scene3d/index.js：const gy 之前没有任何地方用 gy(', () => {
  const lines = readFileSync(new URL('../public/scene3d/index.js', import.meta.url), 'utf8').split(/\r?\n/);
  const at = lines.findIndex((l) => /^\s*const gy = /.test(l));
  assert.ok(at > 0, '找得到 const gy');
  const early = lines.slice(0, at).map((l, i) => [i + 1, l]).filter(([, l]) => /\bgy\(/.test(l.replace(/\/\/.*$/, '')));
  assert.deepEqual(early.map(([n, l]) => `${n}: ${l.trim().slice(0, 80)}`), []);
});
