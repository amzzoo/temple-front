// 鸟（amzzoo/temple#382）：画面的装饰（不是访客）；停的地方照 WORLD 推；动作照本机时间、确定；靠近才听得见；前台开关和只数
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import { setWorld, WORLD } from '../shared/rules.js';

const { perches, birdAt, createBirds, birdGeometry, dayNight } = await import('../public/scene3d/birds.js');
const { defaults, normalizeEffects } = await import('../public/scene3d/effects-config.js');

test('停的地方照菩提树、佛塔推出来（院落数变了跟着变）；鸟的样子有顶点颜色', () => {
  const was = WORLD.courts;
  try {
    for (const courts of [0, 4, 12]) { const P = perches(setWorld({ courts })); assert.ok(P.length >= 5, `courts ${courts}`); assert.ok(P.every((p) => p.y > 2), '都在树上、塔上'); }
  } finally { setWorld({ courts: was }); }
  assert.ok(birdGeometry().attributes.color);
});

test('动作照本机时间、确定：同一个时间同一个样子；大部分时间停着，偶尔飞', () => {
  const P = perches(WORLD);
  assert.deepEqual(birdAt(3, 1234.5, P), birdAt(3, 1234.5, P));
  let fly = 0; for (let t = 0; t < 3600; t += 1) if (birdAt(1, t, P).fly) fly++;
  assert.ok(fly > 0 && fly < 600, `一小时里飞了 ${fly} 秒`);
});

test('靠近才听得见；关掉就不画、不叫；只数照前台设定', () => {
  const scene = new THREE.Scene(), b = createBirds(scene, WORLD), P = perches(WORLD);
  const mesh = scene.children.find((c) => c.isInstancedMesh);
  const near = b.update(0, { on: true, count: 8 }, { x: P[0].x, z: P[0].z });
  assert.ok(near > 0.5, `在树下 ${near}`);
  assert.equal(b.update(0, { on: true, count: 8 }, { x: P[0].x + 500, z: P[0].z }), 0, '远处听不见');
  assert.equal(mesh.count, 8);
  assert.equal(b.update(0, { on: false, count: 8 }, { x: P[0].x, z: P[0].z }), 0);
  assert.equal(mesh.count, 0, '关掉一只都不画');
  assert.deepEqual(defaults().birds, { on: true, count: 8 });
  assert.equal(normalizeEffects({ birds: { on: true, count: 99 } }).birds.count, 16);
});

test('白天鸟叫、夜里虫鸣：照访客当地的钟点', () => {
  assert.ok(dayNight(12).day > 0.9); assert.equal(dayNight(12).night, 0);
  assert.equal(dayNight(2).day, 0); assert.equal(dayNight(2).night, 1);
  const audio = fs.readFileSync(new URL('../public/audio.js', import.meta.url), 'utf8');
  assert.match(audio, /this\.near > 0 && Math\.random\(\) < 0\.14 \* this\.day \* this\.near\) this\.bird\(this\.near\)/, '靠近才叫、越近越大声');
});

test('竹林精舍（没有菩提树、佛塔）也有地方停：池边三处、竹丛梢头（amzzoo/temple#382、#414）', async () => {
  const R = await import('../shared/rules.js');
  R.setWorld({ map: 'bamboo' });
  const P = perches(R.WORLD);
  assert.ok(P.filter((p) => p.y < 0.5).length === 6, '两口池边各三处（#511 照原型两口池）');
  assert.ok(P.length >= 6, `${P.length}`);
  R.setWorld({ map: 'nalanda', courts: 4 });
});

test('风铃（amzzoo/temple#382）：佛塔、竹林的亭子旁边听得见，远了听不见', async () => {
  const R = await import('../shared/rules.js');
  const { bellSpots, bellNear } = await import('../public/scene3d/birds.js');
  for (const map of ['nalanda', 'bamboo']) {
    R.setWorld(map === 'bamboo' ? { map } : { map, courts: 4 });
    const S = bellSpots(R.WORLD);
    assert.equal(S.length, map === 'bamboo' ? 3 : 1, map + '：竹林精舍照原型三座亭，每座一串（#511）');
    assert.ok(bellNear(S, { x: S[0].x + 3, z: S[0].z }) > 0.7, map + ' 近');
    assert.equal(bellNear(S, { x: S[0].x, z: S[0].z + 30 }), 0, map + ' 远');
    assert.equal(bellNear(S, null), 0);
  }
  R.setWorld({ map: 'nalanda', courts: 4 });
});
