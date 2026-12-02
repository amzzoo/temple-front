import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { geometryVersion } from '../scripts/geometry-version.mjs';

// 预生成几何不能悄悄失效（amzzoo/temple#407）：manifest 的 version 要等于照配方档算出来的。
// 对不上，服务器就整份不用，每个访客都在浏览器里现做全部几何，而且没有人会发现（2026-12-01 发生过两次）。
// 改了 temple.js、build.js、bevel.js……，或者私有同步过来的 shared/world.js 变了，在同一个 PR 里重做：
//   node scripts/prebuild-scene-geometry.mjs
test('预生成几何的版本和配方档一致（public/scene-data/manifest.json）', () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const manifest = JSON.parse(fs.readFileSync(new URL('../public/scene-data/manifest.json', import.meta.url), 'utf8'));
  assert.equal(manifest.version, geometryVersion(root),
    '配方档改了，预生成几何已经失效：请跑 node scripts/prebuild-scene-geometry.mjs，把 public/scene-data 的变动一起提交（amzzoo/temple#407）');
  assert.ok(Object.keys(manifest.worlds).length > 0, 'manifest 里至少有一个布局');
});
