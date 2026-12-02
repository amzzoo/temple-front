// 竹林精舍照 V6 原型的画面（amzzoo/temple#511）：竹林在可走范围外、不挡路；数量和原型差不多；只在照原型的竹林精舍画
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
const { grove, grovePlan } = await import('../public/scene3d/bamboo-grove.js'); // 动态载入：_browser-paths.js 先装好 public/shared 的路径
import { buildBamboo } from '../shared/bamboo.js';
import { buildWorld } from '../shared/world.js';
import { walkable } from '../shared/room.js';

test('竹林：约 400 丛（原型 bambooScene），全部在可走范围外；密度照比例减少，位置固定', () => {
  const w = buildBamboo(), all = grovePlan();
  assert.ok(all.length >= 350 && all.length <= 450, `${all.length} 丛`);
  for (const p of all) assert.ok(!walkable(p.x, p.z, w), `竹丛 (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) 在可走范围里`);
  assert.deepEqual(grovePlan(), all, '同一个种子，同样的位置');
  const half = grovePlan(0.5).length;
  assert.ok(half < all.length * 0.6 && half > all.length * 0.4, `${half}`);
});

test('grove()：竹林精舍才画；每块都有中心，分得开（20 米一格才剔除得了）', () => {
  assert.deepEqual(grove(buildWorld({ courts: 4 })), []);
  const g = grove(buildBamboo());
  assert.ok(g.length > 400);
  const cells = new Set(g.map(({ c }) => `${Math.floor(c.x / 20)}:${Math.floor(c.z / 20)}`));
  assert.ok(cells.size >= 20, `${cells.size} 格`);
  for (const { geometry } of g) assert.ok(geometry.attributes.position.count > 0 && geometry.attributes.color);
});

test('竹林密度是前台的一项设定（amzzoo/temple#511）：要重建静态几何；关掉一丛都不画，小径、桥照旧', async () => {
  const { EFFECTS, defaults, normalizeEffects } = await import('../public/scene3d/effects-config.js');
  const { geometryOptions } = await import('../public/scene3d/geometry-data.js');
  const { I18N } = await import('../public/i18n.js');
  assert.ok(EFFECTS.some(([id, label, param]) => id === 'bamboo' && label === 'fx_bamboo' && param === 'density'));
  assert.deepEqual(defaults().bamboo, { on: true, density: 1 });
  assert.equal(normalizeEffects({ bamboo: { density: 0 } }).bamboo.density, 0.2, '下限 0.2');
  assert.deepEqual(geometryOptions(normalizeEffects({ bamboo: { on: false } })).bamboo, { on: false, density: 1 }, '进几何的 key：改了就重建');
  for (const lang of Object.keys(I18N)) assert.ok(I18N[lang].fx_bamboo, lang);
  assert.equal(grovePlan(0).length, 0);
  const w = buildBamboo(), full = grove(w).length, none = grove(w, { density: 0 }).length;
  assert.equal(full - none, grovePlan().length, '关掉只少了外围的竹丛');
  assert.ok(grove(w, { density: 0.5 }).length < full);
});

test('两侧抬起的地势（amzzoo/temple#511，原型 height()）：可走范围里是平的，竹丛长在抬起的地上', async () => {
  const { edgeHeight, EDGE_X } = await import('../public/scene3d/bamboo-grove.js');
  const w = buildBamboo();
  for (let z = -60; z <= 60; z += 1) for (let x = -EDGE_X; x <= EDGE_X; x += 1) assert.equal(edgeHeight(x, z), 0);
  assert.ok(edgeHeight(54, 0) > 1.5 && edgeHeight(54, 0) < 2.7, '地面边上约 2 米');
  assert.equal(edgeHeight(-50, 7), edgeHeight(50, 7), '两侧对称');
  const strips = grove(w).filter((g) => Math.abs(g.c.x) > EDGE_X);
  assert.ok(strips.some((g) => { const y = g.geometry.attributes.position.array; let m = 0; for (let i = 1; i < y.length; i += 3) m = Math.max(m, y[i]); return m > 1.5; }));
});
