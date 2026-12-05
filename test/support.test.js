// 脚下光圈贴地（amzzoo/temple#74 7445207104）：support.js 的承托面查询、光圈顶点高度
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import './_browser-paths.js';
const THREE = await import('../public/vendor/three.module.min.js');
const {WORLD} = await import('../shared/rules.js');
const {createRelief} = await import('../public/scene3d/height.js');
const {reliefGround} = await import('../public/scene3d/relief.js');
const {createPaving, AXIS} = await import('../public/scene3d/paving.js');
const {seeded} = await import('../public/scene3d/effects-config.js');
const {createSupport, fitRing, ringFitter, SPREAD} = await import('../public/scene3d/support.js');

test('承托面：取 (x, z) 脚下最高的那一面；侧面不算；有索引的几何也行；范围外是 null', () => {
  const floor = new THREE.PlaneGeometry(10, 10); floor.rotateX(-Math.PI / 2); // 有索引，y = 0
  const slab = new THREE.BoxGeometry(1, 0.02, 1); slab.translate(2, 0.01, 0);   // 顶面 0.02，侧面直立
  const s = createSupport([floor, slab]);
  assert.ok(Math.abs(s.at(-3, 1)) < 1e-9);
  assert.ok(Math.abs(s.at(2.2, 0.3) - 0.02) < 1e-6, '石板上取石板的顶面');
  assert.ok(Math.abs(s.at(2.5, 0) - 0.02) < 1e-6, '石板边上也是顶面');
  assert.equal(s.at(40, 0), null);
  const wall = new THREE.PlaneGeometry(2, 3); wall.translate(0, 1.5, 0); // 直立的面（xy 平面）不收
  assert.equal(createSupport([wall]).triangles, 0);
  assert.equal(createSupport([]).at(0, 0), null);
});

// 光圈三角形上取样，跟真的承托面比（另外照三角形一个个算，不用 support.js）
function nearTriangles(geos, cx, cz, r) {
  const out = [];
  for (const g of geos) {
    const p = g.attributes.position, idx = g.index, n = idx ? idx.count : p.count;
    for (let t = 0; t < n; t += 3) {
      const v = [0, 1, 2].map((k) => { const i = idx ? idx.getX(t + k) : t + k; return [p.getX(i), p.getY(i), p.getZ(i)]; });
      if (v.some(([x, , z]) => Math.hypot(x - cx, z - cz) < r)) out.push(v);
    }
  }
  return out;
}
function surfaceAt(tris, x, z) {
  let best = null;
  for (const [a, b, c] of tris) {
    const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-12) continue;
    const l1 = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, l2 = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d, l3 = 1 - l1 - l2;
    if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
    const y = l1 * a[1] + l2 * b[1] + l3 * c[1]; if (best === null || y > best) best = y;
  }
  return best;
}
function ringVsSurface(mesh, tris) {
  mesh.updateMatrixWorld(true);
  const p = mesh.geometry.attributes.position, idx = mesh.geometry.index, v = [0, 1, 2].map(() => new THREE.Vector3());
  let buried = -Infinity, float = -Infinity;
  for (let t = 0; t < idx.count; t += 3) {
    for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, idx.getX(t + k)).applyMatrix4(mesh.matrixWorld);
    for (const [a, b] of [[1, 0], [0, 1], [0, 0], [.5, .5], [.5, 0], [0, .5], [1 / 3, 1 / 3], [.7, .15], [.15, .7]]) {
      const c = 1 - a - b, x = v[0].x * a + v[1].x * b + v[2].x * c, y = v[0].y * a + v[1].y * b + v[2].y * c, z = v[0].z * a + v[1].z * b + v[2].z * c;
      const s = surfaceAt(tris, x, z); if (s === null) continue;
      buried = Math.max(buried, s - y); float = Math.max(float, y - s);
    }
  }
  return {buried, float};
}

test('光圈贴地：起伏开到最大，石板路、夯土、普通地面上，自己（会转身）、选中、落点三个圈都不埋进去，也不飘太高', () => {
  const relief = createRelief(WORLD, {on: true, height: 2}), gy = (x, z) => relief.at(x, z);
  const flat = new THREE.ShapeGeometry(new THREE.Shape(WORLD.walk.map(([x, z]) => new THREE.Vector2(x, -z)))); flat.rotateX(-Math.PI / 2);
  const ground = reliefGround(flat, relief), scene = new THREE.Scene();
  const paving = createPaving(scene, WORLD, new THREE.MeshStandardMaterial(), {on: true, size: 1}, gy);
  const geos = [ground, ...paving.meshes().map((m) => m.geometry)];
  const support = createSupport(geos), at = (x, z) => support.at(x, z) ?? gy(x, z);
  const r = seeded(744), spots = [];
  for (let i = 0; i < 8; i++) spots.push([(r() - .5) * AXIS.road, -40 + r() * 90]);                                          // 石板路
  for (let i = 0; i < 6; i++) spots.push([(AXIS.road / 2 + 0.3 + r() * (AXIS.earth / 2 - AXIS.road / 2 - 1)) * (r() < .5 ? -1 : 1), -40 + r() * 90]); // 夯土
  for (let i = 0; i < 6; i++) spots.push([(r() < .5 ? -1 : 1) * (14 + r() * 30), -60 + r() * 110]);                        // 普通地面
  let oldBuried = 0;
  for (const [cx, cz] of spots) {
    const tris = nearTriangles(geos, cx, cz, 1.6), base = gy(cx, cz), yaw = r() * 6.28;
    for (const [r0, r1, seg, lift, child] of [[.5, .62, 32, .015, true], [.55, .7, 32, .02, false], [.25, .4, 24, .025, false]]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r0, r1, seg)); ring.rotation.x = -Math.PI / 2;
      let holder = ring;
      if (child) { holder = new THREE.Group(); holder.add(ring); holder.position.set(cx, base, cz); holder.rotation.y = yaw; ring.rotation.z = -yaw; }
      else ring.position.set(cx, base, cz);
      fitRing(ring.geometry, cx, cz, base, at, lift);
      const {buried, float} = ringVsSurface(ring, tris);
      assert.ok(buried <= 0, `(${cx.toFixed(2)}, ${cz.toFixed(2)}) r${r1} 埋进去 ${(buried * 100).toFixed(2)} cm`);
      assert.ok(float < 0.12, `(${cx.toFixed(2)}, ${cz.toFixed(2)}) r${r1} 飘高 ${(float * 100).toFixed(1)} cm`);
      const old = new THREE.Mesh(new THREE.RingGeometry(r0, r1, seg)); old.rotation.x = -Math.PI / 2; old.position.set(cx, base + 0.03, cz); // 原来：水平、中心高度 + 3 cm
      if (ringVsSurface(old, tris).buried > 0) oldBuried++;
    }
  }
  assert.ok(oldBuried >= 10, `原来的水平光圈在这些地方会埋进去（${oldBuried} 次），这条测试量得出差别`);
});

test('光圈：没动、承托面没变就不重算；动了、地势改了（版本变）才重算', () => {
  let calls = 0; const at = () => { calls++; return 0.1; };
  const geo = new THREE.RingGeometry(.5, .62, 32), fit = ringFitter(geo, .015);
  assert.equal(fit(1, 2, 0, at, 0), true); const once = calls; assert.ok(once > 0);
  assert.equal(fit(1, 2, 0, at, 0), false); assert.equal(calls, once);
  assert.equal(fit(1.05, 2, 0, at, 0), true);
  assert.equal(fit(1.05, 2, 0, at, 1), true, '地势、石板改了');
  assert.ok(Math.abs(geo.attributes.position.getZ(0) - 0.115) < 1e-6, '承托面 0.1 + 0.015');
  assert.ok(SPREAD > 0 && SPREAD < 0.1);
});

test('挂在人身上的光圈把人的转向抵掉：顶点 (x, y) 落在世界的 (cx + x, cz - y)', () => {
  const me = new THREE.Group(), ring = new THREE.Mesh(new THREE.RingGeometry(.5, .62, 8)); ring.rotation.x = -Math.PI / 2; me.add(ring);
  me.position.set(3, 0.4, -7); me.rotation.y = 1.1; ring.rotation.z = -me.rotation.y; me.updateMatrixWorld(true);
  const p = ring.geometry.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i), p.getY(i), 0.05).applyMatrix4(ring.matrixWorld);
    assert.ok(Math.abs(v.x - (3 + p.getX(i))) < 1e-9 && Math.abs(v.z - (-7 - p.getY(i))) < 1e-9 && Math.abs(v.y - 0.45) < 1e-9);
  }
});

test('index.js：三个光圈都照 effects.groundAt 贴地，自己的光圈抵掉转向；effects 地势、石板改了丢掉承托面', () => {
  const src = readFileSync(new URL('../public/scene3d/index.js', import.meta.url), 'utf8');
  assert.match(src, /meRing\.rotation\.z = -me\.rotation\.y; fitMeRing\(c\.x, c\.z, ground, effects\.groundAt, effects\.supportVersion\)/);
  assert.match(src, /fitSelRing\(c2\.x, c2\.z, b2, effects\.groundAt, effects\.supportVersion\)/);
  assert.match(src, /fitMarker\(g\.x, g\.z, b, effects\.groundAt, effects\.supportVersion\)/);
  assert.doesNotMatch(src, /\+ 0\.0(3|35|5)[,;)]/, '不再只照中心的高度往上抬');
  const fx = readFileSync(new URL('../public/scene3d/effects.js', import.meta.url), 'utf8');
  assert.match(fx, /paving\.configure\(next\.paving\);dropSupport\(\);/);
  assert.match(fx, /createSupport\(\[ground\.geometry,\.\.\.paving\.meshes\(\)/);
});
