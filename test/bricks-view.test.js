// 搬砖的画面（amzzoo/temple#367）：工地上叠的砖就是服务器的真实块数；只有抱着砖（b，服务器说了才算）的人胸前有砖；砖堆、工地有样子
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';

const { createBricks, MODELS, fitModels } = await import('../public/scene3d/temple.js');
const world = { objects: { bricksite: { x: -34, z: 20, reach: 2.4 }, brickpile: { x: -34, z: 5, reach: 2.2 } }, blocks: { bricksite: [[-34.8, 19.4], [-33.2, 19.4], [-33.2, 20.6], [-34.8, 20.6]], brickpile: [[-34.5, 4.65], [-33.5, 4.65], [-33.5, 5.35], [-34.5, 5.35]] }, walk: [[-50, -80], [50, -80], [50, 80], [-50, 80]], regions: {} };

test('工地上叠的砖 = 服务器的真实块数；数目没变不重排；抱着砖的人才有一块在胸前', () => {
  const scene = new THREE.Scene();
  const S = { status: 'live', me: 'a', people: new Map(), bricks: { count: 0, cap: 300 } };
  const b = createBricks(scene, S, world);
  assert.deepEqual(b.update(Date.now()), { stack: 0, held: 0 });
  S.bricks.count = 73;
  assert.equal(b.update(Date.now()).stack, 73, '一块一块叠：73 块就是 73 块');
  S.bricks.count = 999;
  assert.equal(b.update(Date.now()).stack, 300, '最多画到上限');
  const at = { x: -30, z: 10, dx: -30, dz: 10, mt: 0 };
  S.people.set('a', { id: 'a', ...at, b: 1 });
  S.people.set('c', { id: 'c', ...at });
  S.people.set('d', { id: 'd', ...at, b: 1, sitting: true });
  assert.equal(b.update(Date.now()).held, 1, '只有抱着、站着的人胸前有砖');
  S.status = 'offline';
  assert.equal(b.update(Date.now()).held, 0, '看不到大家时不画');
  b.dispose(); assert.equal(scene.children.length, 0);
});

test('砖堆、工地有样子（地图有它们才画）', () => {
  fitModels(world);
  for (const k of ['brickpile', 'bricksite']) {
    assert.equal(typeof MODELS[k], 'function', k);
    const g = MODELS[k](); assert.ok(g.isBufferGeometry && g.attributes.position.count > 0, k);
  }
});

// 维护者 2026-12-03 10:43 UTC 实景反馈（#367 7386460867）：砖堆多一点、远处认得出；工地画满占地、一眼找得到
test('工地沿地基四边一层一层砌：300 块不重叠、都在地基里面（离占地边 0.3 米）；一层 28 块', async () => {
  const { brickSlot, brickPerCourse, BRICK, siteInner } = await import('../public/scene3d/temple.js');
  const { w, d } = siteInner({ w: 3.2, d: 2.4 }), per = brickPerCourse(w, d);
  assert.ok(Math.abs(w - 2.6) < 1e-9 && Math.abs(d - 1.8) < 1e-9);
  assert.equal(per, 28);
  const all = Array.from({ length: 300 }, (_, k) => brickSlot(k, w, d));
  assert.equal(Math.max(...all.map((b) => b.course)), 10, '300 块是 11 层（最后一层没满）、0.7 米高');
  for (const b of all) {
    const hx = (b.turn ? BRICK.w : BRICK.l) / 2, hz = (b.turn ? BRICK.l : BRICK.w) / 2;
    assert.ok(Math.abs(b.x) + hx <= w / 2 + 1e-9 && Math.abs(b.z) + hz <= d / 2 + 1e-9, '超出占地 ' + JSON.stringify(b));
  }
  for (let c = 0; c < 11; c++) {
    const row = all.filter((b) => b.course === c);
    for (let i = 0; i < row.length; i++) for (let j = i + 1; j < row.length; j++) {
      const a = row[i], b = row[j];
      const ox = (a.turn ? BRICK.w : BRICK.l) / 2 + (b.turn ? BRICK.w : BRICK.l) / 2 - Math.abs(a.x - b.x);
      const oz = (a.turn ? BRICK.l : BRICK.w) / 2 + (b.turn ? BRICK.l : BRICK.w) / 2 - Math.abs(a.z - b.z);
      assert.ok(ox <= 1e-9 || oz <= 1e-9, '第 ' + c + ' 层有两块叠在一起');
    }
  }
  assert.notEqual(brickSlot(0, w, d).x, brickSlot(per, w, d).x, '单双层错开（错缝）');
});

test('砖堆、工地照真的地图的占地画满；砖堆有 0.8 米高、竹竿 2.6 米，远处看得到', async () => {
  const { buildWorld } = await import('../shared/world.js');
  const w = buildWorld(); fitModels(w);
  const size = (k) => { const g = MODELS[k](); g.computeBoundingBox(); const b = g.boundingBox; return { w: b.max.x - b.min.x, h: b.max.y - b.min.y, d: b.max.z - b.min.z, top: b.max.y, tris: g.attributes.position.count / 3 }; };
  const ext = (k) => { const p = w.blocks[k], xs = p.map((q) => q[0]), zs = p.map((q) => q[1]); return { w: Math.max(...xs) - Math.min(...xs), d: Math.max(...zs) - Math.min(...zs) }; };
  const site = size('bricksite'), sb = ext('bricksite');
  assert.ok(Math.abs(site.w - (sb.w + 1.6)) < 0.01 && Math.abs(site.d - (sb.d + 1.6)) < 0.01, '工地外面一圈黄土 ' + JSON.stringify(site));
  assert.ok(site.top >= 2.4, '工地的架子');
  const pile = size('brickpile'), pb = ext('brickpile');
  assert.ok(pile.w <= pb.w + 1e-6 && pile.d <= pb.d + 1e-6, '砖堆不超出占地（不会穿过人）');
  assert.ok(pile.top >= 2.5, '竹竿');
  assert.ok(pile.tris < 6000, '砖堆的三角形 ' + pile.tris);
  fitModels(world);
});
