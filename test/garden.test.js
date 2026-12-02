// 公共菜园的画面（amzzoo/temple#366）：土畦、水缸有样子；菜照服务器时间长；只画服务器给的状态，看不到大家时不画
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import { box, ring } from '../shared/world.js';

const { stageAt, createGarden } = await import('../public/scene3d/garden.js');
const T = await import('../public/scene3d/temple.js');
const { poseAt } = await import('../public/scene3d/anim.js');

// 私有仓库 shared/world.js 的菜园（这里的 shared/ 同步过来之前先照它的样子造一份）
const world = { blocks: { plot0: box(31.8, 50, 1.25, 2.1), plot1: box(36.2, 50, 1.25, 2.1), tank: ring(34, 73, 0.8, 0.8, 10) }, objects: { plot0: { x: 31.8, z: 50, reach: 2.6 }, plot1: { x: 36.2, z: 50, reach: 2.6 }, tank: { x: 34, z: 73, reach: 2.2 } } };

test('土畦、水缸照占地画：有顶点颜色、没有贴图座标（和其他障碍一样）', () => {
  T.fitModels(world);
  for (const k of ['plot0', 'plot1', 'tank']) {
    assert.ok(T.MODELS[k], `${k} 有样子`);
    const g = T.MODELS[k]();
    assert.ok(g.attributes.color); assert.equal(g.attributes.uv, undefined);
  }
});

test('菜照服务器时间长：浇过水后 grow 毫秒成熟，不用服务器再发', () => {
  assert.deepEqual(stageAt([0, 0, 0], 99, 100), { s: 0, k: 0 });
  assert.deepEqual(stageAt([1, 10, 2], 99, 100), { s: 1, k: 0 });
  assert.deepEqual(stageAt([2, 0, 1], 50, 100), { s: 2, k: 0.5 });
  assert.deepEqual(stageAt([2, 0, 1], 100, 100), { s: 3, k: 1 });
});

test('画面：只画服务器给的状态；看不到大家时（null）一株都不画、水面收起来', () => {
  const scene = new THREE.Scene(), g = createGarden(scene, world);
  assert.equal(g.plots(), 2);
  const inst = () => scene.children.filter((c) => c.isInstancedMesh).reduce((n, m) => n + m.count, 0);
  const water = scene.children.find((c) => c.isMesh && !c.isInstancedMesh);
  g.update({ plots: [[3, 0, 1], [1, 0, 0]], tank: 4, cap: 8, grow: 1000 }, 5000, 0);
  assert.equal(inst(), 16, '一块成熟的、一块播了种：各 8 株');
  assert.ok(water.visible);
  g.update(null, 5000, 10);
  assert.equal(inst(), 0); assert.equal(water.visible, false);
  g.update({ plots: [[0, 0, 0], [0, 0, 0]], tank: 0, cap: 8, grow: 1000 }, 5000, 20);
  assert.equal(inst(), 0, '空地不画菜'); assert.equal(water.visible, false, '没水不画水面');
});

test('挑水（#369）：只给服务器说挑着水的人画扁担；看不到大家时不画；坐着、正在离开的不画；水井有样子', async () => {
  const { createCarry, carryGeometry } = await import('../public/scene3d/carry.js');
  assert.ok(carryGeometry().attributes.color);
  T.fitModels({ ...world, blocks: { ...world.blocks, well: ring(34, 51.5, 0.9, 0.9, 10) } });
  assert.ok(T.MODELS.well().attributes.color, '水井有样子');
  const at = { x: 34, z: 60, dx: 34, dz: 60, mt: 0, sitting: false };
  const S = { status: 'live', people: new Map([['a', { ...at, w: 2 }], ['b', { ...at }], ['c', { ...at, w: 2, sitting: true }], ['d', { ...at, w: 1, leaving: 1 }]]) };
  const c = createCarry(new THREE.Scene(), S);
  assert.equal(c.update(1000), 1, '只有 a');
  S.status = 'connecting';
  assert.equal(c.update(1000), 0, '看不到大家时不画');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /p\.w = w;/, 'ev:state 的 w 决定挑没挑着');
  assert.match(app, /send\(\{ t: 'do', a: 'water' \}\)/);
});

test('落叶（#368）：照服务器时间落回来；只画服务器给的堆数；看不到大家时不画；点得到的那一堆对得到第几处', async () => {
  const { createSweep, countAt } = await import('../public/scene3d/sweep.js');
  assert.equal(countAt([3, 0], 1e9, 3, 100), 3);
  assert.equal(countAt([0, 1000], 1150, 3, 100), 1);
  assert.equal(countAt([1, 1000], 1e9, 3, 100), 3, '最多到上限');
  const w = { blocks: {}, objects: { leaf0: { x: 0, z: 0, reach: 2.2 }, leaf1: { x: 5, z: 0, reach: 2.2 } } };
  const L = createSweep(new THREE.Scene(), w);
  L.update({ spots: [[3, 0], [0, 900]], cap: 3, regrow: 100 }, 1000, 0);
  assert.equal(L.count(), 4, '第一处 3 堆、第二处落回 1 堆');
  assert.deepEqual(L.mesh.userData.spots, [0, 0, 0, 1]);
  L.update(null, 1000, 10);
  assert.equal(L.count(), 0);
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /send\(\{ t: 'do', a: 'sweep', n, s \}\)/);
  assert.match(app, /case 'sweep':/);
  assert.ok(poseAt({ type: 'sweep', t0: 0, dur: 2500 }, 1000).tilt > 0.2);
});

test('弯腰劳动的姿势；app.js 照 ev:garden 更新、自己做的才说结果，点土畦带上看到的状态', () => {
  const p = poseAt({ type: 'garden', t0: 0, dur: 2500 }, 1250);
  assert.ok(p.tilt > 0.8 && p.drop > 0.1);
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /case 'garden':/);
  assert.match(app, /send\(\{ t: 'do', a: 'garden', n, s: now \}\)/);
  assert.match(app, /if \(m\.by === me\) toast\(t\('garden_' \+ m\.step\)\)/);
});
