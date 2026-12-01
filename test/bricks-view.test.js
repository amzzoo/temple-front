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
