// 静山寺 · 挑水的扁担和两桶水（amzzoo/temple#369 丛林劳动④）
// - 只画服务器说挑着水的人（快照、ev:join、ev:state 的 w），画在他此刻的位置上；看不到大家时不画（和人一样）。
// - 扁担顺着身子前后放，前后各一桶；人停下来时照最后走的方向。
// - 成本：一个 InstancedMesh（几个面），每帧只看挑着水的人；没人挑水时 count = 0。
import * as THREE from '../vendor/three.module.min.js';
import { posAt } from '../shared/room.js';
import { part, merge, flatMaterial } from './build.js';
import { facing } from './geom.js';

const MAX = 512;            // 同时画几副（多了的不画，人照样画）
const SHOULDER = 0.92;      // 扁担的高度（站着的人头的中心约 1.08 米）
const C = { pole: 0x7a5a36, bucket: 0x6a4a2e, hoop: 0x2c2420, water: 0x5f86a0, rope: 0xb8a27a };

export function carryGeometry() {
  const ps = [part(new THREE.BoxGeometry(0.05, 0.05, 1.5), C.pole, { y: SHOULDER })];
  for (const z of [-0.68, 0.68]) {
    ps.push(part(new THREE.CylinderGeometry(0.17, 0.14, 0.3, 8), C.bucket, { z, y: 0.38 }));
    ps.push(part(new THREE.CylinderGeometry(0.175, 0.175, 0.03, 8), C.hoop, { z, y: 0.5 }));
    ps.push(part(new THREE.CircleGeometry(0.15, 8), C.water, { z, y: 0.52, rx: -Math.PI / 2 }));
    ps.push(part(new THREE.BoxGeometry(0.015, SHOULDER - 0.53, 0.015), C.rope, { z, y: (SHOULDER + 0.53) / 2 }));
  }
  return merge(ps);
}

export function createCarry(scene, S, heightAt = () => 0) {
  const mesh = new THREE.InstancedMesh(carryGeometry(), flatMaterial(), MAX);
  mesh.count = 0; mesh.frustumCulled = false; scene.add(mesh);
  const yaw = new Map(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);

  // 每帧叫（now = 本地 Date.now，和 people.js 一样用 posAt 算此刻的位置）。回画了几副（测试用）
  function update(now) {
    const visible = S.status === 'live' || S.status === 'demo' || S.status === 'watch';
    let n = 0;
    if (visible) for (const [id, p] of S.people) {
      if (!(p.w > 0) || p.leaving || p.sitting || n >= MAX) { if (!(p.w > 0)) yaw.delete(id); continue; }
      const c = posAt(p, now), ex = p.dx - c.x, ez = p.dz - c.z;
      if (Math.hypot(ex, ez) > 0.02) yaw.set(id, facing(ex, ez));
      q.setFromAxisAngle(up, yaw.get(id) ?? 0);
      m4.compose(v.set(c.x, heightAt(c.x, c.z), c.z), q, one);
      mesh.setMatrixAt(n++, m4);
    }
    if (n !== mesh.count || n) { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; }
    if (yaw.size > S.people.size * 2) for (const id of yaw.keys()) if (!S.people.has(id)) yaw.delete(id);
    return n;
  }
  return { update };
}
