// 静山寺 · 莲池的莲叶、莲花（amzzoo/temple#382：参考《佛说阿弥陀经》"池中莲华，大如车轮，青色青光、黄色黄光、赤色赤光、白色白光"的意象，只是参考，不声称是真的极乐世界）
// - 画在地图上的池子（WORLD.blocks 里名字是 pond 的，现在是竹林精舍的小池，#414）里：几片莲叶、几朵莲花，水面上轻轻晃。
// - 是**画面的装饰**：不是访客、不算人数、没有服务器状态、不广播；位置照池子推（确定的函数），大家看到的一样。
// - 前台开关和多少在环境面板（effects：lotus）。两个 InstancedMesh（叶、花），关掉就不画。
import * as THREE from '../vendor/three.module.min.js';
import { part, merge, flatMaterial } from './build.js';

const C = { pad: 0x4f7a3a, padDark: 0x3f6530, stem: 0x5d7f3c, seed: 0xd8b24a };
// 莲花的颜色：经里说的青、黄、赤、白四色，照画面的调子放淡一点
export const LOTUS_COLORS = [0x8fa8c8, 0xe6c86a, 0xd98a8f, 0xf2ece0];
const WATER_Y = 0.05; // 池子的水面（temple.js 的 pondShape：0.02 高、0.03 厚）再高一点

const hash = (n) => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };

export function padGeometry() {
  // 圆的叶子缺一角（莲叶不是完整的圆），中间稍微高一点
  const g = new THREE.CircleGeometry(1, 12, 0.35, Math.PI * 2 - 0.5); g.rotateX(-Math.PI / 2);
  return merge([part(g, C.pad), part(new THREE.CircleGeometry(0.18, 6).rotateX(-Math.PI / 2), C.padDark, { y: 0.005 })]);
}
export function flowerGeometry() {
  // 两圈花瓣（各 6 片，外圈张开、内圈收拢）+ 中间的莲蓬；花瓣用白色，颜色由 instanceColor 乘上去
  const ps = [];
  for (const [n, tilt, len, y, off] of [[6, 0.95, 0.2, 0.04, 0], [6, 0.45, 0.16, 0.06, Math.PI / 6]]) {
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * Math.PI * 2, petal = new THREE.SphereGeometry(1, 5, 3);
      petal.scale(0.055, 0.02, len / 2); petal.translate(0, 0, len / 2); petal.rotateX(-tilt); petal.rotateY(a);
      ps.push(part(petal, 0xffffff, { y }));
    }
  }
  ps.push(part(new THREE.CylinderGeometry(0.04, 0.03, 0.04, 6), C.seed, { y: 0.07 }));
  ps.push(part(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 4), C.stem, { y: -0.02 }));
  return merge(ps);
}

const ponds = (world) => Object.entries(world.blocks || {}).filter(([k]) => /^pond(\d*|[WE])$/.test(k)).map(([, poly]) => {
  const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, rx: (x1 - x0) / 2 - 0.25, rz: (z1 - z0) / 2 - 0.25 };
});

// 每个池子里的叶子和花（纯函数，测试直接用）：density 1 约每 1.6 平方米一片叶子，三片里有一朵花；都在水面的椭圆里、不碰到池边
export const PER_POND = 50;
export function lotusLayout(world, density = 1) {
  const pads = [], flowers = [];
  ponds(world).forEach((p, pi) => {
    if (p.rx <= 0.3 || p.rz <= 0.3) return;
    // 大池（#511 照原型的两口 16×22 方池）不铺满：一口池最多 PER_POND 片（乘密度），水面照样看得到
    const n = Math.max(0, Math.round(Math.min(Math.PI * p.rx * p.rz / 1.6, PER_POND) * density));
    for (let i = 0; i < n; i++) {
      const s = pi * 1000 + i, a = hash(s * 3 + 1) * Math.PI * 2, d = Math.sqrt(hash(s * 3 + 2));
      const r = 0.22 + hash(s * 3 + 3) * 0.28; // 叶子半径
      const k = Math.max(0, d * (1 - (r + 0.05) / Math.min(p.rx, p.rz)));
      const x = p.x + Math.cos(a) * p.rx * k, z = p.z + Math.sin(a) * p.rz * k;
      pads.push({ x, z, r, yaw: hash(s * 5 + 7) * Math.PI * 2, seed: s });
      if (i % 3 === 0) flowers.push({ x: x + r * 0.2, z: z - r * 0.15, s: 0.8 + hash(s * 5 + 9) * 0.6, color: LOTUS_COLORS[Math.floor(hash(s * 5 + 11) * 4)], yaw: hash(s * 5 + 13) * Math.PI * 2, seed: s });
    }
  });
  return { pads, flowers };
}

export function createLotus(scene, world, heightAt = () => 0) {
  const MAXP = 200, MAXF = 80, mat = flatMaterial();
  const padMesh = new THREE.InstancedMesh(padGeometry(), mat, MAXP), flowerMesh = new THREE.InstancedMesh(flowerGeometry(), mat, MAXF);
  for (const m of [padMesh, flowerMesh]) { m.count = 0; m.frustumCulled = false; scene.add(m); }
  const col = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  let built = null, layout = null, lastT = -1;
  // opt：{ on, density }（环境面板）。没有池子、关掉就不画；水面的轻晃每 1/15 秒更新一次
  function update(tms, opt) {
    const key = opt?.on ? Math.round((opt.density ?? 1) * 20) : 0;
    if (key !== built) {
      built = key; layout = key ? lotusLayout(world, key / 20) : { pads: [], flowers: [] };
      layout.pads.length = Math.min(layout.pads.length, MAXP); layout.flowers.length = Math.min(layout.flowers.length, MAXF);
      layout.flowers.forEach((f, i) => flowerMesh.setColorAt(i, col.setHex(f.color)));
      if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
      padMesh.count = layout.pads.length; flowerMesh.count = layout.flowers.length; lastT = -1;
    }
    if (!layout.pads.length || tms - lastT < 66) return;
    lastT = tms; const t = tms / 1000;
    layout.pads.forEach((p, i) => {
      const bob = Math.sin(t * 0.6 + p.seed) * 0.006, yaw = p.yaw + Math.sin(t * 0.15 + p.seed) * 0.08;
      q.setFromAxisAngle(up, yaw); m4.compose(v.set(p.x, heightAt(p.x, p.z) + WATER_Y + bob, p.z), q, sc.set(p.r, 1, p.r)); padMesh.setMatrixAt(i, m4);
    });
    layout.flowers.forEach((f, i) => {
      const bob = Math.sin(t * 0.6 + f.seed) * 0.006;
      q.setFromAxisAngle(up, f.yaw + Math.sin(t * 0.2 + f.seed) * 0.05); m4.compose(v.set(f.x, heightAt(f.x, f.z) + WATER_Y + 0.02 + bob, f.z), q, sc.setScalar(f.s)); flowerMesh.setMatrixAt(i, m4);
    });
    padMesh.instanceMatrix.needsUpdate = true; flowerMesh.instanceMatrix.needsUpdate = true;
  }
  return {
    update,
    counts: () => ({ pads: padMesh.count, flowers: flowerMesh.count }),
    dispose() { for (const m of [padMesh, flowerMesh]) { scene.remove(m); m.geometry.dispose(); m.dispose(); } mat.dispose(); },
  };
}
