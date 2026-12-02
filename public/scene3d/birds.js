// 静山寺 · 鸟（amzzoo/temple#382：参考《佛说阿弥陀经》"白鹤、孔雀、鹦鹉……出和雅音"的意象，只是参考，不声称是真的极乐世界）
// - 几只简朴的低模小鸟停在菩提树、佛塔顶上，偶尔慢慢飞到另一处。是**画面的装饰**：不是访客、不算人数、没有服务器状态、不广播。
// - 动作照本机时间算（确定的函数，每只鸟一个种子）：不用计时器，大家看到的不必一样。
// - 声音：靠近才听得见。update 回离你最近的那只鸟有多近（0..1），audio.js 照它决定叫不叫、多大声；不在全寺一直放。
// - 前台开关和只数在环境面板（effects：birds）。
import * as THREE from '../vendor/three.module.min.js';
import { part, merge, flatMaterial } from './build.js';
import { BODHI_CROWNS } from './foliage.js';
import { grovePlan } from './bamboo-grove.js';

const HEAR_M = 22;     // 多远开始听得见（米）
const FLY_S = 9;       // 飞一趟几秒
const C = { body: 0x8a7a64, belly: 0xd8cdb8, wing: 0x6d5f4c, beak: 0xd9a441, eye: 0x1e1a16 };

export function birdGeometry() {
  return merge([
    part(new THREE.SphereGeometry(0.09, 6, 4), C.body, { sx: 0.8, sz: 1.3, y: 0.1 }),
    part(new THREE.SphereGeometry(0.07, 6, 4), C.belly, { sx: 0.7, sz: 1.0, y: 0.08, z: 0.02 }),
    part(new THREE.SphereGeometry(0.055, 6, 4), C.body, { y: 0.17, z: 0.08 }),
    part(new THREE.ConeGeometry(0.018, 0.05, 4), C.beak, { y: 0.165, z: 0.145, rx: Math.PI / 2 }),
    part(new THREE.BoxGeometry(0.16, 0.012, 0.09), C.wing, { x: 0.07, y: 0.12, rz: -0.25 }),
    part(new THREE.BoxGeometry(0.16, 0.012, 0.09), C.wing, { x: -0.07, y: 0.12, rz: 0.25 }),
    part(new THREE.BoxGeometry(0.05, 0.01, 0.12), C.wing, { y: 0.1, z: -0.13, rx: 0.3 }),
  ]);
}

// 停的地方：照 WORLD 推（菩提树的树冠边上、佛塔顶上的伞盖），院落数变了跟着变
export function perches(world) {
  const out = [], center = (poly) => ({ x: poly.reduce((s, p) => s + p[0], 0) / poly.length, z: poly.reduce((s, p) => s + p[1], 0) / poly.length });
  if (world.blocks?.bodhi) { const c = center(world.blocks.bodhi); for (const [x, y, z, r] of BODHI_CROWNS.slice(1)) out.push({ x: c.x + x * 1.2 + Math.sign(x || 1) * r * 0.6, y: y + r * 0.35, z: c.z + z * 1.2 + Math.sign(z || 1) * r * 0.5 }); }
  if (world.blocks?.stupa) { const c = center(world.blocks.stupa); out.push({ x: c.x, y: 3.6 * 1.45 + 0.05, z: c.z }, { x: c.x + 0.5, y: 3.0 * 1.45 + 0.02, z: c.z }); }
  // 池边（#382 "池边"）：池子外缘的沙边上三处；竹丛顶上（竹林精舍没有菩提树、佛塔，#414）：前几丛的梢头
  for (const [k, poly] of Object.entries(world.blocks || {})) {
    if (/^pond(\d*|[WE])$/.test(k)) { const c = center(poly), xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]), rx = (Math.max(...xs) - Math.min(...xs)) / 2, rz = (Math.max(...zs) - Math.min(...zs)) / 2;
      for (const a of [0.4, 2.3, 4.2]) out.push({ x: c.x + Math.cos(a) * rx, y: 0.12, z: c.z + Math.sin(a) * rz }); }
  }
  const clumps = Object.keys(world.blocks || {}).filter((k) => /^bamboo\d+$/.test(k)).slice(0, 6);
  for (const k of clumps) { const c = center(world.blocks[k]); out.push({ x: c.x, y: 6.2, z: c.z }); }
  // 照原型的竹林精舍（#511）：竹林在可走范围外，没有 bamboo 障碍；停在离中轴最近的几丛竹梢
  if (world.blocks?.pondW) for (const p of grovePlan().filter((q) => Math.abs(q.z) < 30).sort((a, b) => Math.abs(a.x) - Math.abs(b.x)).slice(0, 6)) out.push({ x: p.x, y: 6.4 * p.s, z: p.z });
  return out;
}

// 风铃（#382 "宝网发微妙音"的意象，只是参考）：佛塔伞盖、亭子檐下各挂一串，风吹偶尔响。照 WORLD 推，没有就没有
const BELL_HEAR_M = 16;
export function bellSpots(world) {
  const out = [], mid = (poly) => ({ x: poly.reduce((s, p) => s + p[0], 0) / poly.length, z: poly.reduce((s, p) => s + p[1], 0) / poly.length });
  for (const [k, poly] of Object.entries(world.blocks || {})) if (/^stupa\d*$/.test(k)) out.push(mid(poly));
  // 每座亭一串（#511：竹林精舍照原型有三座亭，柱子名字 pavilion{W,E,N}{WN,EN,ES,WS}；首版是一座 pavilion{WN,…}）
  const groups = {};
  for (const [k, p] of Object.entries(world.blocks || {})) { const m = /^pavilion([WEN]?)[EW][NS]$/.exec(k); if (m) (groups[m[1]] ||= []).push(mid(p)); }
  for (const posts of Object.values(groups)) out.push({ x: posts.reduce((s, p) => s + p.x, 0) / posts.length, z: posts.reduce((s, p) => s + p.z, 0) / posts.length });
  return out;
}
// 离最近的风铃多近：0 = 听不见，1 = 就在旁边（纯函数，测试直接用）
export const bellNear = (spots, ear) => !ear ? 0 : Math.max(0, ...spots.map((b) => 1 - Math.hypot(b.x - ear.x, b.z - ear.z) / BELL_HEAR_M));

const hash = (n) => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };

// 第 i 只鸟在本机时间 t（秒）的样子：{ x, y, z, yaw, fly }（纯函数，测试直接用）
export function birdAt(i, t, P) {
  if (!P.length) return null;
  const period = 70 + hash(i * 7 + 1) * 60, off = hash(i * 7 + 2) * period, k = Math.floor((t + off) / period), u = (t + off) - k * period;
  const A = P[Math.floor(hash(i * 131 + k) * P.length)], B = P[Math.floor(hash(i * 131 + k + 1) * P.length)];
  const stay = period - FLY_S;
  if (u < stay || A === B) {
    const look = Math.sin(t * 0.7 + i) * 0.9 + (Math.floor(t / 3 + i) % 2) * 0.5; // 偶尔转头、换个方向
    return { x: A.x, y: A.y, z: A.z, yaw: look + i, fly: false };
  }
  const f = (u - stay) / FLY_S, s = f * f * (3 - 2 * f); // 起飞、落下都慢
  return { x: A.x + (B.x - A.x) * s, y: A.y + (B.y - A.y) * s + Math.sin(Math.PI * f) * 2.5, z: A.z + (B.z - A.z) * s, yaw: Math.atan2(B.x - A.x, B.z - A.z), fly: true };
}

export function createBirds(scene, world) {
  const P = perches(world), MAX = 16;
  const mesh = new THREE.InstancedMesh(birdGeometry(), flatMaterial(), MAX);
  mesh.count = 0; mesh.frustumCulled = false; scene.add(mesh);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  // opt：{ on, count }（环境面板）；ear：听的人在哪里 {x, z}。回最近一只停着的鸟有多近（0 = 听不见，1 = 就在旁边）
  function update(tms, opt, ear) {
    const n = opt?.on ? Math.max(0, Math.min(MAX, Math.round(opt.count ?? 8))) : 0;
    let near = 0;
    for (let i = 0; i < n; i++) {
      const b = birdAt(i, tms / 1000, P); if (!b) break;
      const flap = b.fly ? 1 + 0.6 * Math.sin(tms / 70 + i) : 1;
      q.setFromAxisAngle(up, b.yaw); m4.compose(v.set(b.x, b.y, b.z), q, sc.set(flap, 1, 1)); mesh.setMatrixAt(i, m4);
      if (ear && !b.fly) near = Math.max(near, 1 - Math.hypot(b.x - ear.x, b.z - ear.z) / HEAR_M);
    }
    if (mesh.count !== n || n) { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; }
    return Math.max(0, near);
  }
  return { update, perches: () => P.length };
}

// 白天、夜里有多少（0..1）：给 audio.js 的鸟叫（白天）和虫鸣（夜里）；照访客当地的钟点（和天色同一个 hour）
export function dayNight(hour) {
  const h = ((hour % 24) + 24) % 24;
  const day = Math.max(0, Math.sin(((h - 5.5) / 13) * Math.PI));
  return { day, night: h < 5 || h > 19.5 ? 1 : h < 6 ? 6 - h : h > 18.5 ? h - 18.5 : 0 };
}
