// 绕塔（amzzoo/temple#360）：路线照佛塔推出来、顺时针、佛塔在右手边、整圈可走；walk.js 的 route 一段一段等服务器确认，别的走路会让它作废
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import { setWorld, WORLD } from '../shared/rules.js';
import { clearPath, findPath } from '../shared/room.js';

const { circuitPoints, lapRoute, stupaCenter, CIRCUIT } = await import('../public/scene3d/circuit.js');
const { createWalker } = await import('../public/walk.js');

test('每种院落数：16 点整圈可走、从山门走得到起点；顺时针（俯视，北在上）、佛塔在右手边', () => {
  const was = WORLD.courts;
  try {
    for (const courts of [0, 1, 2, 4, 7, 12]) {
      const w = setWorld({ courts }), pts = circuitPoints(w), c = stupaCenter(w);
      assert.equal(pts?.length, CIRCUIT.seg, `courts ${courts}`);
      assert.ok(pts[0].x < c.x, '从佛塔西边起步');
      assert.ok(findPath(w.spawn, pts[0]), '从山门走得到起点');
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        assert.ok(clearPath(a, b));
        // 走的方向 (dx, dz) 的右手边是 (−dz, dx)（x 往东、z 往南）：佛塔要在右手边
        const dx = b.x - a.x, dz = b.z - a.z, rx = -dz, rz = dx;
        assert.ok(rx * (c.x - a.x) + rz * (c.z - a.z) > 0, `courts ${courts} 第 ${i} 段佛塔在右手边`);
      }
      assert.ok(pts[4].z < c.z, '西 → 北：顺时针');
    }
  } finally { setWorld({ courts: was }); }
});

test('绕 n 圈：每圈 16 段，最后回到起点', () => {
  const pts = circuitPoints(WORLD);
  for (const n of CIRCUIT.laps) {
    const r = lapRoute(pts, n);
    assert.equal(r.length, n * CIRCUIT.seg);
    assert.deepEqual(r.at(-1), pts[0]);
  }
});

test('walk.js route：先走到起点，再一段一段等服务器确认；别的走路让它作废，then 不会被调用', async () => {
  const pts = circuitPoints(WORLD);
  const me = { ...pts[0], dx: pts[0].x, dz: pts[0].z, mt: Date.now() }, sent = [];
  const walker = createWalker({ send: (m) => { sent.push(m); return true; }, me: () => me });
  let done = 0;
  walker.route([pts[0], ...lapRoute(pts, 1)], () => done++, () => {}, 'circuit');
  assert.equal(walker.tag(), 'circuit');
  const confirm = (m) => { Object.assign(me, { x: me.dx, z: me.dz, dx: m.x, dz: m.z, mt: Date.now() - 60_000 }); walker.onMove(m); };
  confirm(sent.at(-1));
  await new Promise((r) => setTimeout(r, 60));
  assert.ok(sent.length >= 2, '确认了一段才发下一段');
  walker.to({ x: pts[0].x, z: pts[0].z + 1 }, () => {}, () => {});
  assert.equal(walker.tag(), null, '换成别的走路');
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(done, 0);
});
