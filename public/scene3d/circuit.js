// 静山寺 · 绕塔（amzzoo/temple#360）：顺时针绕佛塔，佛塔在右手边。
// - 路线照 WORLD.blocks.stupa 的中心推出来（院落数变了佛塔会移动），不写死：半径 4.2 米、16 段（#360 ChatGPT 实测 0/1/2/4/7/12 院落都整圈可走）。
// - 起点在绕塔的柱子（WORLD.blocks.circuitpost，#360 维护者 12-03 实景反馈）那一边、圈上离柱子最近的一点：点柱子、走到起点、绕完回到起点，站的地方和柱子分开 1.5 米。
//   没有柱子的地图照旧从佛塔西边起步，起点放一块圆石板（点石板）。
// - 每一点都要能站、每一段（包括回到起点那段）都不能穿过障碍，不然就当这张地图不能绕（回 null，画面不放起点）。
// - 走路照旧是一段一段发 move、服务器确认（walk.js 的 route），速度、限流和平常走路一样；服务器不用改。
// - 俯视（北在上、x 往东、z 往南）时 θ 从 π 往上加：西 → 北 → 东 → 南，是顺时针；绕着中心顺时针走，中心就在右手边。
import * as THREE from '../vendor/three.module.min.js';
import { walkable, clearPath } from '../shared/room.js';
import { part, merge, flatMaterial } from './build.js';

export const CIRCUIT = { r: 4.2, seg: 16, laps: [1, 3, 7] };
const cm = (v) => Math.round(v * 100) / 100;

export function stupaCenter(world) {
  const poly = world.blocks?.stupa; if (!poly?.length) return null;
  return { x: poly.reduce((s, p) => s + p[0], 0) / poly.length, z: poly.reduce((s, p) => s + p[1], 0) / poly.length };
}

// 圈的半径照佛塔的占地推（#73 第 2 步的西南主塔有 12 m 见方）：离占地最远的角再留 1.2 m，至少 CIRCUIT.r。
// 原来的小佛塔（半径 2.6 m）算出来是 3.8，照旧用 4.2；段数照周长加，每段不超过约 2.5 m（至少 CIRCUIT.seg）
export function circuitRadius(world) {
  const c = stupaCenter(world); if (!c) return CIRCUIT.r;
  return cm(Math.max(CIRCUIT.r, Math.max(...world.blocks.stupa.map((p) => Math.hypot(p[0] - c.x, p[1] - c.z))) + 1.2));
}
const mid = (poly) => ({ x: poly.reduce((s, p) => s + p[0], 0) / poly.length, z: poly.reduce((s, p) => s + p[1], 0) / poly.length });
export const postCenter = (world) => (world.blocks?.circuitpost?.length ? mid(world.blocks.circuitpost) : null);
// 起点的方向：佛塔中心看柱子的方向；没有柱子就是西边（π）
export function circuitStart(world) {
  const c = stupaCenter(world), p = postCenter(world);
  return c && p ? Math.atan2(p.z - c.z, p.x - c.x) : Math.PI;
}
// 一圈的点（第 0 点是起点）；走不了就是 null
export function circuitPoints(world, { r = circuitRadius(world), seg = Math.max(CIRCUIT.seg, Math.ceil((2 * Math.PI * r) / 2.5)) } = {}) {
  const c = stupaCenter(world); if (!c) return null;
  const a0 = circuitStart(world);
  const pts = Array.from({ length: seg }, (_, i) => { const a = a0 + (2 * Math.PI * i) / seg; return { x: cm(c.x + r * Math.cos(a)), z: cm(c.z + r * Math.sin(a)) }; });
  for (let i = 0; i < seg; i++) if (!walkable(pts[i].x, pts[i].z, world) || !clearPath(pts[i], pts[(i + 1) % seg], world)) return null;
  return pts;
}

// 绕 laps 圈要走的点：从第 1 点开始，最后回到起点（第 0 点）。人先走到起点，再照这些点一段一段走
export function lapRoute(pts, laps) {
  const out = [];
  for (let l = 0; l < laps; l++) for (let i = 1; i <= pts.length; i++) out.push(pts[i % pts.length]);
  return out;
}

// 点哪里开始绕：hit(ray) 回点到的距离（没点到 null），index.js 再看前面有没有挡住。
// 有柱子：柱子本身是寺院的障碍、画在寺院里（temple.js 的 circuitPost），这里只管点得到：柱子周围 1.1 米见方、3.6 米高的框（圆盘、幡都在里面，不管朝哪边转）。
// 没有柱子：起点放一块朴素的圆石板，刻一圈顺时针的箭头，不是障碍（不挡路）
export function createCircuitMarker(scene, world, heightAt = () => 0) {
  const pts = circuitPoints(world); if (!pts) return null;
  const post = postCenter(world);
  if (post) {
    const y = heightAt(post.x, post.z), box = new THREE.Box3(new THREE.Vector3(post.x - 0.55, y, post.z - 0.55), new THREE.Vector3(post.x + 0.55, y + 3.6, post.z + 0.55)), at = new THREE.Vector3();
    return { post, start: pts[0], points: pts, hit: (ray) => (ray.ray.intersectBox(box, at) ? at.distanceTo(ray.ray.origin) : null), dispose() {} };
  }
  const s = pts[0], ps = [part(new THREE.CylinderGeometry(0.55, 0.6, 0.06, 16), 0xb9a07a, { y: 0.03 })];
  for (let i = 0; i < 6; i++) { const a = -(i / 6) * Math.PI * 1.6; ps.push(part(new THREE.BoxGeometry(0.12, 0.02, 0.06), 0x7a6448, { x: Math.cos(a) * 0.38, z: Math.sin(a) * 0.38, y: 0.07, ry: -a })); }
  ps.push(part(new THREE.ConeGeometry(0.09, 0.2, 3), 0x7a6448, { x: Math.cos(-Math.PI * 1.6) * 0.38, z: Math.sin(-Math.PI * 1.6) * 0.38, y: 0.07, rx: Math.PI / 2, rz: Math.PI * 1.6 - Math.PI / 2 }));
  const mesh = new THREE.Mesh(merge(ps), flatMaterial());
  mesh.position.set(s.x, heightAt(s.x, s.z), s.z); mesh.userData.circuit = true; scene.add(mesh);
  return { mesh, start: s, points: pts, hit: (ray) => ray.intersectObject(mesh, false)[0]?.distance ?? null, dispose() { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); } };
}
