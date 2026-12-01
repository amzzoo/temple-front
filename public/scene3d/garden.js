// 静山寺 · 公共菜园的菜和水缸里的水（amzzoo/temple#366 丛林劳动①）
// - 菜畦（土畦）和水缸本身是 WORLD.blocks 的 plot0…、tank，照一般的障碍画（temple.js 的 MODELS）；这里只画会变的：菜和水面。
// - 只画服务器确认过的状态（快照、ev:garden）：[状态, 开始的服务器时间, 菜的编号]；在长的照"服务器时间 − 浇水的时间"算长到哪里，不用服务器再发。
// - 看不到大家时（连线中、断线）不画菜和水面（和供灯一样），只剩空的土畦。
// - 成本：每种菜一个 InstancedMesh（8 块畦 × 8 株 = 最多 64 株），状态变了或在长的时候每 5 秒才重排一次，不是每帧。
import * as THREE from '../vendor/three.module.min.js';
import { part, merge, flatMaterial } from './build.js';

const PER = 8;                 // 每块畦几株（两行四株）
const SPOTS = Array.from({ length: PER }, (_, i) => [(i % 2 ? 0.45 : -0.45), -1.35 + (i >> 1) * 0.9]);
const C = { leaf: 0x5f8f3e, leafDark: 0x46702d, stem: 0x7a9a4a, root: 0xc8743a, gourd: 0x8fae4a, seed: 0x5a4632, water: 0x5f86a0 };
// 三种菜（菜的编号 0、1、2）：青菜、萝卜、瓜。都是几个面，顶点颜色
const CROPS = [
  () => merge([part(new THREE.ConeGeometry(0.2, 0.32, 5), C.leaf, { y: 0.16 }), part(new THREE.ConeGeometry(0.14, 0.26, 5), C.leafDark, { y: 0.2, ry: 0.6, rz: 0.35 })]),
  () => merge([part(new THREE.ConeGeometry(0.09, 0.16, 6), C.root, { y: 0.02, rx: Math.PI }), part(new THREE.ConeGeometry(0.15, 0.3, 4), C.leaf, { y: 0.24 })]),
  () => merge([part(new THREE.SphereGeometry(0.17, 7, 5), C.gourd, { y: 0.15, sx: 1.25 }), part(new THREE.ConeGeometry(0.16, 0.12, 5), C.leafDark, { y: 0.31 })]),
];
const SEED = () => merge([part(new THREE.SphereGeometry(0.07, 5, 3), C.seed, { y: 0.0, sy: 0.5 })]);

// stageAt：照服务器时间算这块畦此刻的样子（纯函数，测试直接用）。回 { s, k }：s 是状态（3 = 成熟），k 是长到几成（0..1）
export function stageAt(plot, now, grow) {
  const [s, at] = plot;
  if (s !== 2) return { s, k: s === 3 ? 1 : 0 };
  const k = grow > 0 ? (now - at) / grow : 1;
  return k >= 1 ? { s: 3, k: 1 } : { s: 2, k: Math.max(0, k) };
}

export function createGarden(scene, world, heightAt = () => 0) {
  const plots = Object.keys(world.blocks).filter((k) => /^plot\d+$/.test(k)).map((k) => ({ k, n: Number(k.slice(4)), o: world.objects[k] })).filter((p) => p.o);
  const mat = flatMaterial();
  const crops = CROPS.map((make) => { const m = new THREE.InstancedMesh(make(), mat, plots.length * PER); m.count = 0; m.frustumCulled = false; scene.add(m); return m; });
  const seeds = new THREE.InstancedMesh(SEED(), mat, plots.length * PER); seeds.count = 0; seeds.frustumCulled = false; scene.add(seeds);
  const tank = world.objects.tank;
  const water = tank ? new THREE.Mesh(new THREE.CircleGeometry(0.62, 14), new THREE.MeshLambertMaterial({ color: C.water, transparent: true, opacity: 0.85 })) : null;
  if (water) { water.rotation.x = -Math.PI / 2; water.visible = false; scene.add(water); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  let key = '', last = 0;

  function layout(g, now) {
    const counts = [0, 0, 0]; let ns = 0;
    for (const p of plots) {
      const st = g.plots?.[p.n]; if (!st) continue;
      const { s, k } = stageAt(st, now, g.grow);
      if (s === 0) continue;
      const y0 = heightAt(p.o.x, p.o.z) + 0.24; // 土畦面的高度（temple.js 的土畦高 0.24）
      for (let i = 0; i < PER; i++) {
        const [dx, dz] = SPOTS[i], x = p.o.x + dx, z = p.o.z + dz;
        q.setFromAxisAngle(up, ((p.n * 7 + i * 3) % 10) * 0.6);
        if (s === 1) { m4.compose(v.set(x, y0, z), q, sc.set(1, 1, 1)); seeds.setMatrixAt(ns++, m4); continue; }
        const c = Math.min(2, Math.max(0, st[2] | 0)), f = s === 3 ? 1 : 0.25 + 0.6 * k; // 在长的：从小苗慢慢长大；成熟的是全株
        m4.compose(v.set(x, y0, z), q, sc.set(f, f, f)); crops[c].setMatrixAt(counts[c]++, m4);
      }
    }
    crops.forEach((m, i) => { m.count = counts[i]; m.instanceMatrix.needsUpdate = true; });
    seeds.count = ns; seeds.instanceMatrix.needsUpdate = true;
    if (water) {
      const f = g.cap > 0 ? Math.max(0, Math.min(1, g.tank / g.cap)) : 0;
      water.visible = f > 0;
      water.position.set(tank.x, heightAt(tank.x, tank.z) + 0.15 + 0.6 * f, tank.z); // 缸高约 0.85 米：水面照存水的多少升降
    }
  }

  // 每帧叫：g 是 S.garden（没有、或看不到大家时传 null），now 是服务器时间。只有状态变了、或有菜在长且过了 5 秒才重排
  function update(g, now, tms) {
    if (!g) { if (key) { crops.forEach((m) => { m.count = 0; }); seeds.count = 0; if (water) water.visible = false; key = ''; } return; }
    const k = JSON.stringify(g.plots) + '|' + g.tank;
    const growing = g.plots?.some((p) => p[0] === 2);
    if (k === key && !(growing && tms - last > 5000)) return;
    key = k; last = tms; layout(g, now);
  }
  return { update, plots: () => plots.length };
}
