// 扫落叶的地方（amzzoo/temple#368 维护者 2026-12-03 实景反馈）：每一处有黄土、石头、木桩和扫把；走近闪两下、只闪一次；点扫把对得到第几处
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import { buildWorld } from '../shared/world.js';
import { walkable } from '../shared/room.js';

const { createSweep, flashLevel, approach, NEAR, AWAY, FLASH_MS } = await import('../public/scene3d/sweep.js');
const L = { spots: [[3, 0], [3, 0], [3, 0], [3, 0], [3, 0], [3, 0]], cap: 3, regrow: 480000 };

test('闪两下：两个亮点，前后都是暗的', () => {
  assert.equal(flashLevel(-1), 0); assert.equal(flashLevel(0), 0); assert.equal(flashLevel(FLASH_MS), 0); assert.equal(flashLevel(FLASH_MS * 5), 0);
  let peaks = 0, prev = 0, up = false;
  for (let t = 0; t <= FLASH_MS; t += 10) { const v = flashLevel(t); if (v < prev && up) { peaks++; up = false; } else if (v > prev) up = true; prev = v; }
  assert.equal(peaks, 2);
  assert.ok(flashLevel(FLASH_MS / 4) > 0.99 && flashLevel(FLASH_MS / 2) < 0.01 && flashLevel(FLASH_MS * 3 / 4) > 0.99);
});

test('走近一次只闪一次：在附近转、走到 AWAY 以内再回来都不再闪，走远了再回来才闪', () => {
  const st = { armed: true };
  assert.equal(approach(st, NEAR + 1), false);
  assert.equal(approach(st, NEAR), true);
  for (const d of [1, 0.5, NEAR, (NEAR + AWAY) / 2, 1]) assert.equal(approach(st, d), false);
  assert.equal(approach(st, AWAY + 0.5), false);
  assert.equal(approach(st, NEAR - 1), true);
});

test('真的地图：6 处都有扫把、放在走得到的地方、离落叶不远；整座寺一次绘制', () => {
  const w = buildWorld(), scene = new THREE.Scene(), s = createSweep(scene, w);
  const d = s.debug();
  assert.equal(d.spots, 6); assert.equal(d.brooms.length, 6);
  for (const b of d.brooms) {
    const o = w.objects['leaf' + b.n];
    assert.ok(walkable(b.x, b.z, w), 'leaf' + b.n + ' 的扫把在墙里');
    const r = Math.hypot(b.x - o.x, b.z - o.z); assert.ok(r > 1 && r < 2.2, 'leaf' + b.n + ' 的扫把离落叶 ' + r.toFixed(2) + ' 米');
  }
  assert.equal(scene.children.filter((o) => o.name === 'sweep-sites').length, 1);
  assert.ok(s.sites.castShadow && s.sites.visible);
});

test('自己走近才闪，只闪一次，1.2 秒后就不亮；看不到大家时不闪', () => {
  const w = buildWorld(), s = createSweep(new THREE.Scene(), w), b = s.debug().brooms[0];
  s.update(L, 0, 0, { x: b.x + 20, z: b.z });
  assert.equal(s.debug().flashes, 0); assert.equal(s.debug().glowing, false);
  s.update(L, 0, 1000, { x: b.x + 1, z: b.z });
  s.update(L, 0, 1000 + FLASH_MS / 4, { x: b.x + 1, z: b.z });
  assert.equal(s.debug().flashes, 1); assert.equal(s.debug().glowing, true);
  s.update(L, 0, 1000 + FLASH_MS + 50, { x: b.x, z: b.z });
  assert.equal(s.debug().glowing, false); assert.equal(s.debug().flashes, 1, '站在旁边不一直闪');
  s.update(null, 0, 5000, null); s.update(null, 0, 5100, null);
  const t = createSweep(new THREE.Scene(), w);
  t.update(null, 0, 0, { x: b.x, z: b.z });
  assert.equal(t.debug().flashes, 0, '看不到大家时不闪');
  t.update(L, 0, 100, null);
  assert.equal(t.debug().flashes, 0, '还没有自己的位置时不闪');
});

test('点扫把、木桩、石头对得到第几处；黄土那块不算（点地上照样走过去）', () => {
  const w = buildWorld(), s = createSweep(new THREE.Scene(), w), ray = new THREE.Raycaster();
  s.sites.updateMatrixWorld(true);
  for (const b of s.debug().brooms) {
    ray.set(new THREE.Vector3(b.x, 5, b.z), new THREE.Vector3(0, -1, 0));
    assert.equal(s.siteAt(ray), b.n, 'leaf' + b.n + ' 的扫把点不到');
    const sh = s.siteHit(ray); assert.equal(sh.n, b.n); assert.ok(sh.d > 0 && sh.d < 5, '回光线碰到的距离（index.js 看有没有隔墙）');
    const o = w.objects['leaf' + b.n];
    ray.set(new THREE.Vector3(o.x, 5, o.z), new THREE.Vector3(0, -1, 0));
    assert.equal(s.siteAt(ray), null, 'leaf' + b.n + ' 的黄土不该挡住点地');
  }
});

test('index.js：点到扫把交给 app.js；把自己的位置交给落叶的画面', () => {
  const src = fs.readFileSync(new URL('../public/scene3d/index.js', import.meta.url), 'utf8');
  assert.match(src, /const site = pile === null \? sweepPiles\.siteHit\(ray\) : null;/);
  assert.match(src, /return occludedBefore\(pile !== null \? h\.distance : site\.d\) \? null : pile \?\? site\.n;/, '隔墙不算（#368 23:11）');
  assert.match(src, /const l = leafAt\(x, y\); if \(l !== null\) return \{ kind: 'leaf' \+ l \};/, '滑鼠指到扫把、木桩、石头、落叶变手指，和点一下用同一个 leafAt');
  assert.match(src, /sweepPiles\.update\(live \? S\.leaves : null, Date\.now\(\) \+ \(S\.offset \|\| 0\), tms, p \? posAt\(p, Date\.now\(\)\) : null\)/);
});
