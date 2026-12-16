// 静山寺 · 要打扫的落叶堆（amzzoo/temple#368 丛林劳动③）。和 leaves.js（#73 地上装饰的落叶效果）不是同一回事：这里的每一堆都是服务器说了算的。
// - 只画服务器给的状态（快照、ev:sweep）：每处 [n0, t0]，此刻有 min(cap, n0 + ⌊(now − t0) / regrow⌋) 堆；落回来不用服务器再发。
// - 几处固定的落叶（WORLD.objects 的 leaf0…，不是障碍）；每堆是一小撮扁平的叶子，一个 InstancedMesh。
// - 看不到大家时不画落叶（和菜园一样）。状态变了、或有地方在落时每 10 秒才重排，不是每帧。
// - 点得到：mesh 的 userData.spots[instanceId] 是第几处（index.js 照这个交给 app.js）。
// 维护者 2026-12-03 10:43 UTC 实景反馈（#368 7386461737）：远处找不到落叶和扫把。所以每一处都有一块"扫地的地方"：
// - 一圈压实的黄土、一圈石头、一根木桩，桩上靠一把竹扫把（和落叶一样只是画面，不是障碍，不改能不能走）；整座寺的这些合成一个几何、一次绘制。
// - 扫把、木桩、石头点得到（黄土那块不算，免得挡住"点地上走过去"）；点了和点落叶一样：走过去扫，扫干净了就说扫干净了。
// - 自己走近一处（NEAR 米内）那把扫把闪两下（FLASH_MS），只闪这一次；走远到 AWAY 米外才会再闪。只在本机算，不发任何东西给服务器。
import * as THREE from '../vendor/three.module.min.js';
import { part, merge, flatMaterial } from './build.js';
import { walkable as walkableIn } from '../shared/room.js';

const walkable = (x, z, w) => !w.walk || walkableIn(x, z, w); // 没有可走范围的（测试用的小地图）都算走得到

const C = [0xb5852f, 0x9a6a2a, 0xc79a45, 0x7d5a2a];
export const pileOffset=i=>OFF[i]??OFF[0];
const OFF = [[0, 0], [0.7, 0.45], [-0.65, 0.5]]; // 第几堆放在哪里（离那处的中心）
const PILE = 2.2;          // 一堆的缩放：远处也看得出来
export const PATCH = 1.7;  // 黄土那块的半径（米）
export const NEAR = 4.5, AWAY = 8, FLASH_MS = 1200; // 站在落叶旁边扫（reach 2.2）时离扫把最多约 3.8 米，都在 NEAR 以内

export function pileGeometry() {
  const ps = [];
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, r = 0.05 + (i % 4) * 0.075;
    ps.push(part(new THREE.CircleGeometry(0.09, 5), C[i % 4], { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.02 + (3 - (i % 4)) * 0.014, rx: -Math.PI / 2 + (i % 3 - 1) * 0.25, rz: a }));
  }
  return merge(ps);
}

export function countAt(spot, now, cap, regrow) {
  const [n0, t0] = spot;
  if (n0 >= cap) return cap;
  return Math.min(cap, n0 + Math.floor(Math.max(0, now - t0) / (regrow > 0 ? regrow : Infinity)));
}

// 闪两下：0 → 1 → 0 → 1 → 0，FLASH_MS 以外是 0
export function flashLevel(dt) { return dt >= 0 && dt < FLASH_MS ? Math.sin((2 * Math.PI * dt) / FLASH_MS) ** 2 : 0; }
// 走近一次只闪一次：armed 的时候进到 NEAR 以内就闪（回 true），之后走到 AWAY 以外才重新 armed
export function approach(st, d) {
  if (st.armed && d <= NEAR) { st.armed = false; return true; }
  if (!st.armed && d > AWAY) st.armed = true;
  return false;
}

// 竹扫把（直立，扫把头的底在原点）：扫把头、绑绳、竹柄
export function broomGeometry() {
  return merge([
    part(new THREE.CylinderGeometry(0.07, 0.24, 0.48, 9), 0xd8b768, { y: 0.24 }),
    part(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 9), 0x6b4524, { y: 0.47 }),
    part(new THREE.CylinderGeometry(0.03, 0.034, 1.12, 6), 0xb79a55, { y: 1.02 }),
  ]);
}

// 每一处的扫把放在哪个方向：从东南开始转，找第一个三步都走得到的方向（避开墙、树、建筑）
export function broomSite(x, z, world) {
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 4 + (i * Math.PI) / 4, ok = [1.25, 1.55, 1.85].every((r) => walkable(x + Math.cos(a) * r, z + Math.sin(a) * r, world));
    if (ok) return a;
  }
  return -Math.PI / 4;
}

const LEAN = 0.28;
// 点得到的范围（不画、只给光线算）比看到的粗一点（amzzoo/temple#368 维护者 2026-12-04 实景反馈：扫把、木桩看得到却没有手指）：
// 竹柄只有 6 公分粗、木桩 11 公分，离几米远就只剩两三个像素，滑鼠几乎指不到；石头扁扁的 5 公分高。所以扫把 + 木桩一个 0.5 米宽、1.65 米高的框，每颗石头一个 0.34 米的小框
export const PICK = { wide: 0.5, high: 1.65, stone: 0.34, stoneH: 0.3 };
function facility(s, a, heightAt) {
  const { x, z } = s.o, ps = [];
  // 压实的黄土：顶点贴着地势
  const patch = part(new THREE.CircleGeometry(PATCH, 28), 0x7a6440, { rx: -Math.PI / 2 });
  const p = patch.attributes.position;
  for (let i = 0; i < p.count; i++) { const px = p.getX(i) + x, pz = p.getZ(i) + z; p.setXYZ(i, px, heightAt(px, pz) + 0.015, pz); }
  ps.push(patch);
  const solid = [], pick = [];
  // 一圈石头（墙里、树里的不放）
  for (let i = 0; i < 14; i++) {
    const b = (i / 14) * Math.PI * 2 + s.n, sx = x + Math.cos(b) * (PATCH + 0.08), sz = z + Math.sin(b) * (PATCH + 0.08);
    if (!walkable(sx, sz, s.world)) continue;
    solid.push(part(new THREE.DodecahedronGeometry(0.12), i % 3 ? 0xa39d8f : 0x8f897b, { x: sx, z: sz, y: heightAt(sx, sz) + 0.03, sy: 0.45, ry: b }));
    pick.push(part(new THREE.BoxGeometry(PICK.stone, PICK.stoneH, PICK.stone), 0, { x: sx, z: sz, y: heightAt(sx, sz) + PICK.stoneH / 2 - 0.04, ry: b }));
  }
  // 木桩 + 靠在上面的扫把
  const kx = x + Math.cos(a) * 1.55, kz = z + Math.sin(a) * 1.55, ky = heightAt(kx, kz);
  solid.push(part(new THREE.BoxGeometry(0.11, 1.3, 0.11), 0x5f452c, { x: kx, z: kz, y: ky + 0.65, ry: -a }));
  const broom = broomGeometry(), bx = kx + Math.cos(a + Math.PI / 2) * 0.42, bz = kz + Math.sin(a + Math.PI / 2) * 0.42;
  // 扫把底在桩旁边 0.42 米、往桩那边斜靠（先斜、再转到这个方向、再放过去）
  broom.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(bx, heightAt(bx, bz), bz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a - Math.PI / 2, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), LEAN)), new THREE.Vector3(1, 1, 1)));
  solid.push(broom);
  // 扫把和木桩一个框：桩到扫把那个方向长、往外一样宽，高过扫把柄顶（扫把斜靠，柄顶在桩旁边）
  pick.push(part(new THREE.BoxGeometry(PICK.wide, PICK.high, 0.42 + PICK.wide), 0, { x: (kx + bx) / 2, z: (kz + bz) / 2, y: Math.min(ky, heightAt(bx, bz)) + PICK.high / 2 - 0.05, ry: -a }));
  return { patch: ps, solid, pick, stake: { x: kx, z: kz }, broom: { x: bx, z: bz, y: heightAt(bx, bz), yaw: -a - Math.PI / 2 } };
}

export function createSweep(scene, world, heightAt = () => 0) {
  const spots = Object.keys(world.objects).filter((k) => /^leaf\d+$/.test(k)).map((k) => ({ n: Number(k.slice(4)), o: world.objects[k], world }));
  const mesh = new THREE.InstancedMesh(pileGeometry(), flatMaterial(), Math.max(1, spots.length * OFF.length));
  mesh.count = 0; mesh.frustumCulled = false; mesh.userData.spots = []; scene.add(mesh);
  // 所有地方的黄土、石头、木桩、扫把：一个几何、一次绘制；黄土点不到（点得到的是 pickMesh 的框）
  const parts = spots.map((s) => ({ s, ...facility(s, broomSite(s.o.x, s.o.z, world), heightAt) }));
  const pickMesh = new THREE.Mesh(merge(parts.flatMap((f) => f.pick)), new THREE.MeshBasicMaterial()); pickMesh.name = 'sweep-pick'; // 不加进场景、不画，只给 siteHit 的光线算
  const siteMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const sites = new THREE.Mesh(merge([...parts.flatMap((f) => f.patch), ...parts.flatMap((f) => f.solid)]), siteMaterial);
  sites.name = 'sweep-sites'; sites.castShadow = true; sites.receiveShadow = true; sites.visible = spots.length > 0; scene.add(sites);
  // 闪光：同一把扫把的形状，暖色、相加，只在闪的那 1.2 秒画
  // 闪光：同一把扫把的形状放大一点 + 扫把脚下一圈暖光，相加，只在闪的那 1.2 秒画（白天也看得出来）
  const glowMaterial = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const glow = new THREE.Mesh(broomGeometry(), glowMaterial); glow.scale.set(1.5, 1.04, 1.5); glow.visible = false; glow.name = 'sweep-broom-glow'; scene.add(glow);
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.9, 28).rotateX(-Math.PI / 2), glowMaterial); halo.visible = false; halo.name = 'sweep-broom-halo'; scene.add(halo);
  const near = spots.map(() => ({ armed: true })); let flashAt = -Infinity, flashes = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), LEAN);
  let key = '', last = 0;
  function layout(L, now) {
    let k = 0; const owner = mesh.userData.spots; owner.length = 0;
    for (const s of spots) {
      const st = L.spots?.[s.n]; if (!st) continue;
      const c = countAt(st, now, L.cap, L.regrow);
      for (let i = 0; i < Math.min(c, OFF.length); i++) {
        const x = s.o.x + OFF[i][0], z = s.o.z + OFF[i][1];
        q.setFromAxisAngle(up, s.n * 1.7 + i);
        m4.compose(v.set(x, heightAt(x, z), z), q, sc.set(PILE, 1.3, PILE)); mesh.setMatrixAt(k, m4); owner[k++] = s.n;
      }
    }
    mesh.count = k; mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
  }
  function flash(self, tms) {
    let best = null, bd = Infinity; // 同一刻走近两处（菩提树旁的两处只隔 5 米）：只闪最近的那一把
    if (self) for (let i = 0; i < parts.length; i++) {
      const b = parts[i].broom, d = Math.hypot(self.x - b.x, self.z - b.z);
      if (approach(near[i], d) && d < bd) { bd = d; best = b; }
    }
    if (best) { flashAt = tms; flashes++; glow.position.set(best.x, best.y, best.z); glow.quaternion.setFromAxisAngle(up, best.yaw).multiply(lean); halo.position.set(best.x, best.y + 0.03, best.z); }
    const level = flashLevel(tms - flashAt);
    glow.visible = halo.visible = level > 0.01; glowMaterial.opacity = level;
  }
  // L 是 S.leaves（看不到大家时传 null），now 是服务器时间；self 是自己此刻的位置（看不到大家时、还没进寺时是 null）
  function update(L, now, tms, self = null) {
    if (!L) { if (key) { mesh.count = 0; mesh.userData.spots.length = 0; key = ''; } flash(null, tms); return; }
    flash(self, tms);
    const k = JSON.stringify(L.spots);
    const regrowing = L.spots?.some((s) => s[0] < L.cap);
    if (k === key && !(regrowing && tms - last > 10_000)) return;
    key = k; last = tms; layout(L, now);
  }
  // 点到的是哪一处：扫把、木桩、石头（黄土不算）；ray 是 index.js 已经对准的 Raycaster。siteHit 连光线碰到的距离一起回（index.js 看有没有隔墙）
  // 用点得到的框（pickMesh，比看到的粗一点），不是画出来的细竹柄（#368 2026-12-04）
  function siteHit(ray) {
    const h = ray.intersectObject(pickMesh, false)[0];
    if (!h) return null;
    let best = null, d = 2.6;
    for (const s of spots) { const e = Math.hypot(h.point.x - s.o.x, h.point.z - s.o.z); if (e < d) { d = e; best = s.n; } }
    return best === null ? null : { n: best, d: h.distance };
  }
  const siteAt = (ray) => siteHit(ray)?.n ?? null;
  return { update, mesh, sites, pick: pickMesh, siteAt, siteHit, count: () => mesh.count, debug: () => ({ spots: spots.length, piles: mesh.count, flashes, glowing: glow.visible, level: +glowMaterial.opacity.toFixed(2), brooms: parts.map((f) => ({ n: f.s.n, x: +f.broom.x.toFixed(2), z: +f.broom.z.toFixed(2), stake: { x: +f.stake.x.toFixed(2), z: +f.stake.z.toFixed(2) } })) }) };
}
