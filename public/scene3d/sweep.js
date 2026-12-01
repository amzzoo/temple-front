// 静山寺 · 要打扫的落叶堆（amzzoo/temple#368 丛林劳动③）。和 leaves.js（#73 地上装饰的落叶效果）不是同一回事：这里的每一堆都是服务器说了算的。
// - 只画服务器给的状态（快照、ev:sweep）：每处 [n0, t0]，此刻有 min(cap, n0 + ⌊(now − t0) / regrow⌋) 堆；落回来不用服务器再发。
// - 几处固定的落叶（WORLD.objects 的 leaf0…，不是障碍）；每堆是一小撮扁平的叶子，一个 InstancedMesh。
// - 看不到大家时不画（和菜园一样）。状态变了、或有地方在落时每 10 秒才重排，不是每帧。
// - 点得到：mesh 的 userData.spots[instanceId] 是第几处（index.js 照这个交给 app.js）。
import * as THREE from '../vendor/three.module.min.js';
import { part, merge, flatMaterial } from './build.js';

const C = [0xb5852f, 0x9a6a2a, 0xc79a45, 0x7d5a2a];
const OFF = [[0, 0], [0.55, 0.35], [-0.5, 0.4]]; // 第几堆放在哪里（离那处的中心）

export function pileGeometry() {
  const ps = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.08 + (i % 3) * 0.1;
    ps.push(part(new THREE.CircleGeometry(0.09, 5), C[i % 4], { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.02 + (i % 3) * 0.012, rx: -Math.PI / 2, rz: a }));
  }
  return merge(ps);
}

export function countAt(spot, now, cap, regrow) {
  const [n0, t0] = spot;
  if (n0 >= cap) return cap;
  return Math.min(cap, n0 + Math.floor(Math.max(0, now - t0) / (regrow > 0 ? regrow : Infinity)));
}

export function createSweep(scene, world, heightAt = () => 0) {
  const spots = Object.keys(world.objects).filter((k) => /^leaf\d+$/.test(k)).map((k) => ({ n: Number(k.slice(4)), o: world.objects[k] }));
  const mesh = new THREE.InstancedMesh(pileGeometry(), flatMaterial(), Math.max(1, spots.length * OFF.length));
  mesh.count = 0; mesh.frustumCulled = false; mesh.userData.spots = []; scene.add(mesh);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  let key = '', last = 0;
  function layout(L, now) {
    let k = 0; const owner = mesh.userData.spots; owner.length = 0;
    for (const s of spots) {
      const st = L.spots?.[s.n]; if (!st) continue;
      const c = countAt(st, now, L.cap, L.regrow);
      for (let i = 0; i < Math.min(c, OFF.length); i++) {
        const x = s.o.x + OFF[i][0], z = s.o.z + OFF[i][1];
        q.setFromAxisAngle(up, s.n * 1.7 + i);
        m4.compose(v.set(x, heightAt(x, z), z), q, sc.set(1.6, 1, 1.6)); mesh.setMatrixAt(k, m4); owner[k++] = s.n;
      }
    }
    mesh.count = k; mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
  }
  // L 是 S.leaves（看不到大家时传 null），now 是服务器时间
  function update(L, now, tms) {
    if (!L) { if (key) { mesh.count = 0; mesh.userData.spots.length = 0; key = ''; } return; }
    const k = JSON.stringify(L.spots);
    const regrowing = L.spots?.some((s) => s[0] < L.cap);
    if (k === key && !(regrowing && tms - last > 10_000)) return;
    key = k; last = tms; layout(L, now);
  }
  return { update, mesh, count: () => mesh.count };
}
