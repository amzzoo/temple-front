// 绕塔（amzzoo/temple#360 维护者 2026-12-03 实景反馈）：竖起来的柱子、起点和柱子分开、镜头跟着绕又不钻进塔、站着点到自己不误报「这是你的蒲团」
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import { buildWorld } from '../shared/world.js';
import { walkable } from '../shared/room.js';

const { circuitPoints, circuitStart, circuitRadius, createCircuitMarker, stupaCenter, postCenter } = await import('../public/scene3d/circuit.js');
const { armLength, circuitYaw, orbit, CAM } = await import('../public/scene3d/geom.js');
const T = await import('../public/scene3d/temple.js');

// 和私有仓库 shared/world.js 的 blocks.circuitpost 一样：佛塔东边、离绕塔的圈再往外 1.5 米，0.8 米见方（那边同步过来以前，测试自己加）
const withPost = (w = buildWorld()) => {
  if (w.blocks.circuitpost) return w;
  const c = stupaCenter(w), x = c.x + Math.hypot(6, 6) + 1.2 + 1.5;
  return { ...w, blocks: { ...w.blocks, circuitpost: [[x - 0.4, c.z - 0.4], [x + 0.4, c.z - 0.4], [x + 0.4, c.z + 0.4], [x - 0.4, c.z + 0.4]] } };
};

test('有柱子：起点在柱子那一边、圈上离柱子最近的一点，和柱子分开 1.5 米；顺时针（先往南走，佛塔在右手边）', () => {
  const w = withPost(), c = stupaCenter(w), p = postCenter(w), pts = circuitPoints(w);
  assert.ok(pts, '整圈走得通');
  assert.ok(Math.abs(circuitStart(w)) < 1e-9, '柱子在正东');
  assert.ok(Math.abs(Math.hypot(pts[0].x - p.x, pts[0].z - p.z) - 1.5) < 0.02, '站的地方离柱子 1.5 米');
  assert.ok(walkable(pts[0].x, pts[0].z, w));
  assert.ok(pts[1].z > pts[0].z, '从东边往南走');
  const tx = pts[1].x - pts[0].x, tz = pts[1].z - pts[0].z, rx = -tz, rz = tx; // 前进方向往右转 90°（俯视 x 向东、z 向南）
  assert.ok(rx * (c.x - pts[0].x) + rz * (c.z - pts[0].z) > 0, '佛塔在右手边');
  assert.ok(Math.abs(Math.hypot(pts[0].x - c.x, pts[0].z - c.z) - circuitRadius(w)) < 0.02);
});

test('没有柱子的地图照旧：从西边起步，起点一块石板，点得到', () => {
  const w = buildWorld(), b = { ...w.blocks }; delete b.circuitpost;
  const v = { ...w, blocks: b }, pts = circuitPoints(v);
  assert.ok(Math.abs(circuitStart(v) - Math.PI) < 1e-9);
  const scene = new THREE.Scene(), m = createCircuitMarker(scene, v);
  assert.ok(m.mesh && !m.post);
  const ray = new THREE.Raycaster(); m.mesh.updateMatrixWorld(true);
  ray.set(new THREE.Vector3(pts[0].x, 3, pts[0].z), new THREE.Vector3(0, -1, 0));
  assert.ok(m.hit(ray) > 0);
  m.dispose(); assert.equal(scene.children.length, 0);
});

test('点柱子（圆盘、幡、石柱）都算点到；点起点、点别处不算', () => {
  const w = withPost(), p = postCenter(w), m = createCircuitMarker(new THREE.Scene(), w), ray = new THREE.Raycaster();
  assert.deepEqual(m.post, p); assert.equal(m.mesh, undefined, '有柱子就不放石板');
  for (const y of [0.5, 1.9, 3.0]) { ray.set(new THREE.Vector3(p.x + 8, y, p.z), new THREE.Vector3(-1, 0, 0)); assert.ok(Math.abs(m.hit(ray) - (8 - 0.55)) < 1e-6, '高 ' + y + ' 米'); }
  ray.set(new THREE.Vector3(m.start.x, 3, m.start.z), new THREE.Vector3(0, -1, 0)); assert.equal(m.hit(ray), null, '站的地方不是柱子');
  ray.set(new THREE.Vector3(p.x + 8, 1.5, p.z + 2), new THREE.Vector3(-1, 0, 0)); assert.equal(m.hit(ray), null);
});

test('柱子的样子：竖起来、比人高（圆盘在 1.5–2.3 米、幡到 3.5 米），都在 0.8 米见方的占地里；盘面朝外', () => {
  const w = withPost(); T.fitModels(w);
  try {
    const g = T.MODELS.circuitpost(); g.computeBoundingBox();
    const b = g.boundingBox;
    assert.ok(g.attributes.color, '顶点颜色');
    assert.ok(b.max.y >= 3.4 && b.max.y <= 3.6 && b.min.y >= -1e-6, '高 ' + b.max.y.toFixed(2));
    for (const v of [b.min.x, b.max.x, b.min.z, b.max.z]) assert.ok(Math.abs(v) <= 0.42 + 1e-6, '占地外 ' + v.toFixed(3));
    assert.ok(g.attributes.position.count / 3 < 2000, '三角形 ' + g.attributes.position.count / 3);
    assert.ok(T.CIRCUIT_POST.disc - T.CIRCUIT_POST.r > 1.4 && T.CIRCUIT_POST.disc + T.CIRCUIT_POST.r < 2.4);
  } finally { T.fitModels(buildWorld()); }
});

test('镜头不钻进塔：拉到塔里面就停在塔外 0.4 米；朝外、贴着塔站都不会收成 0', () => {
  const w = withPost(), c = stupaCenter(w), boxes = T.stupaBoxes(w);
  assert.equal(boxes.length, 6);
  const west = { x: c.x - 6.6, y: 1.2, z: c.z }; // 贴着西墙站
  assert.equal(armLength(west, Math.PI / 2, 0.3, 9, boxes), 0.5, '朝塔那一边、离墙只有 0.6 米：收到最近（0.5 米）');
  const ring = { x: c.x - 9, y: 1.2, z: c.z }; // 在绕塔的圈上，离西墙 3 米：停在塔外 0.4 米
  assert.ok(Math.abs(armLength(ring, Math.PI / 2, 0.3, 9, boxes) - (9 - 6.4) / Math.cos(0.3)) < 1e-9);
  assert.equal(armLength(west, -Math.PI / 2, 0.3, 9, boxes), 9, '朝外：不收');
  const hug = { x: c.x - 6.2, y: 1.2, z: c.z }; // 在放大 0.4 米的框里：照塔原来的大小算
  assert.ok(armLength(hug, Math.PI / 2, 0.3, 9, boxes) >= 0.5);
  assert.equal(armLength({ x: c.x + 40, y: 1.2, z: c.z }, 0, 0.5, 9, boxes), 9, '离得远：不收');
  const top = armLength({ x: c.x - 9, y: 1.2, z: c.z }, Math.PI / 2, 1.2, 28, boxes); // 往塔上面拉高
  const at = orbit({ x: c.x - 9, y: 1.2, z: c.z }, Math.PI / 2, 1.2, top);
  assert.ok(!boxes.some((b) => at.x > b.x0 && at.x < b.x1 && at.y > b.y0 && at.y < b.y1 && at.z > b.z0 && at.z < b.z1), '停的地方不在塔里');
});

test('绕塔时镜头在人的外侧、稍微偏后：整圈 25 个点照默认的距离都不用收，镜头不在塔里', () => {
  const w = withPost(), c = stupaCenter(w), boxes = T.stupaBoxes(w), pts = circuitPoints(w);
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], yaw = circuitYaw(c, p), f = { x: p.x, y: CAM.height, z: p.z };
    const cam = orbit(f, yaw, CAM.pitch, CAM.dist);
    assert.ok(Math.hypot(cam.x - c.x, cam.z - c.z) > Math.hypot(p.x - c.x, p.z - c.z), `第 ${i} 点：镜头在外侧`);
    const n = pts[(i + 1) % pts.length], back = (cam.x - p.x) * (n.x - p.x) + (cam.z - p.z) * (n.z - p.z);
    assert.ok(back < 0, `第 ${i} 点：镜头在后面（不挡着前面的路）`);
    assert.equal(armLength(f, yaw, CAM.pitch, CAM.dist, boxes), CAM.dist, `第 ${i} 点：不用收`);
  }
});

test('index.js / app.js：绕塔时镜头跟着转、访客自己转过就先不跟；点柱子看有没有挡住；站着点到自己当没点到', () => {
  const src = fs.readFileSync(new URL('../public/scene3d/index.js', import.meta.url), 'utf8');
  assert.match(src, /if \(opts\.circling\?\.\(\) && !ptrs\.size && performance\.now\(\) - lastDrag > 3000\)/);
  assert.match(src, /lastDrag = performance\.now\(\);\n/);
  assert.match(src, /const d = circuitMark\.hit\(ray\); if \(d !== null && !occludedBefore\(d\)\) return \{ kind: 'object', key: 'circuit' \};/, '绕塔在 targetAt 里：点一下和滑鼠指到（手指）都有（#360 #368 2026-12-04）');
  assert.match(src, /me\.visible && S\.people\.get\(S\.me\)\?\.sitting \? \[meBody\] : \[\]/);
  assert.match(src, /armLength\(focus, cam\.yaw, pitch, cam\.dist, camBoxes\)/); assert.match(src, /const c = orbit\(focus, cam\.yaw, pitch, dist\);/);
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /circling: \(\) => walker\.tag\(\) === 'circuit'/);
  assert.match(app, /if \(p\.id === S\.me\) \{ hidePop\(\); if \(p\.sitting\) toast\(t\('my_cushion'\)\); return; \}/);
});
