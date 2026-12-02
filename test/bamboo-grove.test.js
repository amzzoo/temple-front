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
