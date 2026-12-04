// 竹林精舍的画面（amzzoo/temple#511）：照 V6 原型 bambooScene()（experiment/78-hybrid-rendering 的 v6.html）移植。
// 可走范围、池、亭柱、佛座、门柱是 WORLD 的障碍（shared/bamboo.js，和服务器同一份）；这里只画不挡路的部分：
//   两侧和南北的密竹林（在可走范围外）、中轴小径、池边踏石、池间小桥、禅修场的地面、三座亭的平台和屋顶、山门横梁、禅修场两旁的树干。
//   竹叶和树冠不在这里合并：见 groveFoliage()（#74：都要有贴图）。
// 回传一组 { geometry, c }：c 是那一块的中心，temple.js 照 20 米一格分开合并，镜头看不到的格子整块不画。
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './build.js';
import { GATE_Z, PAVILIONS, POST, GROUND } from '../shared/bamboo.js';

export const GROVE_SEED = 302;           // 原型的 seeded(302)
export const CULMS = 5;                  // 每一丛几根竹竿

const C = {
  // 竹竿、叶子的三种绿和首版的竹丛（temple.js bambooClump）一样：保留现有风格（维护者 2026-12-02 13:47）
  culm: [0x4f7a3a, 0x3b5f2c, 0x6f8f45], leaf: [0x4f7a3a, 0x3b5f2c, 0x6f8f45],
  path: 0xb59c74, sand: 0xc4a57a, sand2: 0xd2b98e, wood: 0x6a4a2e, roof: 0x5b3a2a, red: 0x8a3a2a,
  field: [0x8a8c5e], trunk: 0x5a4632, edge: 0x526e3d, // edge：两侧抬起的林地（原型的 bambooGround）
};

// 两侧微微抬起的地势（照原型 bambooScene() 的 height()）：|x| 33 米以外才抬，到地面边上约 2–2.4 米，沿 z 有缓缓的起伏。
// 可走范围只到 |x| 22，所以服务器、寻路、点地面、地势起伏（height.js）都不用跟着改；只是画面。
export const EDGE_X = 33;
export const edgeHeight = (x, z) => Math.max(0, (Math.abs(x) - EDGE_X) * 0.09) * (1 + 0.27 * Math.sin(z * 0.12));
const EDGE_BAND = 20; // 照 20 米一段分开（temple.js 照 20 米一格合并）

// 一侧一段抬起的林地：PlaneGeometry 每 2 米一格，顶点照 edgeHeight 抬起；比平地高 1 厘米，接缝处不闪
function edgeStrip(side, z0, z1) {
  const x0 = EDGE_X - 1, x1 = GROUND.hw, w = x1 - x0, d = z1 - z0, cx = side * (x0 + w / 2), cz = (z0 + z1) / 2;
  const g = new THREE.PlaneGeometry(w, d, Math.ceil(w / 2), Math.ceil(d / 2)); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, edgeHeight(cx + p.getX(i), cz + p.getZ(i)) + 0.01);
  g.computeVertexNormals();
  return { geometry: part(g, C.edge), c: { x: cx, z: cz } };
}

// 禅修场平地：.02 厚、中心 y .018 的一块（flat()），顶面 .028；竹林精舍的蒲团 D 款贴着顶面放（#344，测试照真的几何查）
export const MEDITATION_FIELD_Y = 0.018, MEDITATION_FIELD_TOP = 0.028;
export function seeded(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// 竹丛的位置：照原型——两侧 |x| 24–49 每 4.0 × 3.8 米一丛（带乱数偏移），南北各一排（山门那一段留空）。
// density：0–1，照原型的 cfg.bambooDensity 隔几丛取一丛；0（前台关掉）一丛都不画
export function grovePlan(density = 1) {
  if (!(density > 0)) return [];
  const rand = seeded(GROVE_SEED), all = [];
  for (const side of [-1, 1]) for (let z = -49; z <= 49; z += 3.8) for (let x = 24; x <= 49; x += 4.0) {
    all.push({ x: side * (x + (rand() - 0.5) * 2), z: z + (rand() - 0.5) * 2, s: 0.72 + rand() * 0.49 });
  }
  for (let x = -45; x <= 45; x += 4.1) for (const z of [-55, 53]) if (Math.abs(x) > 6) all.push({ x, z, s: 0.8 + rand() * 0.4 });
  if (density >= 1) return all;
  const every = Math.max(1, Math.round(1 / Math.max(0.05, density)));
  return all.filter((_, i) => i % every === 0);
}

// 一丛竹的样子（只算数字）：几根往外微斜的竹竿，顶上一团、中段一团叶子；y：脚下地面的高度（两侧抬起的地势）。
// 竹竿合进 20 米一格的几何（grove()）；叶团不合进去（维护者 2026-12-03，#74：竹叶也要有贴图）：
// temple.js 照 groveFoliage() 画成竹叶贴图的卡片，没有贴图（关掉树木贴图、图集做不出来）才画成原来的纯色叶团
function clumpPlan({ s, y = 0 }, rand) {
  const culms = [], puffs = [];
  for (let i = 0; i < CULMS; i++) {
    const a = rand() * Math.PI * 2, d = rand() * 0.9 * s, h = (6.5 + rand() * 4) * s, cx = Math.cos(a) * d, cz = Math.sin(a) * d;
    const lean = 0.08 + rand() * 0.06;
    culms.push({ h, color: C.culm[i % 3], at: { x: cx, z: cz, y: y + h / 2, rx: Math.sin(a) * lean, rz: -Math.cos(a) * lean } });
    puffs.push({ r: (0.7 + rand() * 0.4) * s, color: C.leaf[i % 3], x: cx * 1.6, z: cz * 1.6, y: y + h - 0.4, sy: 1.6 });
    if (i % 2 === 0) puffs.push({ r: (0.5 + rand() * 0.3) * s, color: C.leaf[(i + 1) % 3], x: cx * 1.4, z: cz * 1.4, y: y + h * 0.62, sy: 1.4 });
  }
  return { culms, puffs };
}
const clump = (p, rand) => merge(clumpPlan(p, rand).culms.map((c) => part(new THREE.CylinderGeometry(0.05 * p.s, 0.075 * p.s, c.h, 5), c.color, c.at)));

// 禅修场两旁的树（x=±24，z −40 到 −20）：树干是几何，树冠在 groveFoliage().trees
const GROVE_TREES = [];
for (let z = -40; z <= -20; z += 5) for (const x of [-24, 24]) GROVE_TREES.push({ x, z, color: C.leaf[(z + x) & 1 ? 1 : 2] });

// 竹林精舍的叶子（#74）：bamboo 是每一团竹叶 {x, y, z, r, sy, color}（世界座标），trees 是禅修场两旁的树冠。
// 和 grove() 同一个种子、同样的顺序，所以叶团正好在竹竿顶上；density 和 grove() 一样
export function groveFoliage(world, { density = 1 } = {}) {
  if (!world?.blocks?.pondW) return { bamboo: [], trees: [] };
  const rand = seeded(GROVE_SEED + 1), bamboo = [];
  for (const p of grovePlan(density)) for (const f of clumpPlan({ ...p, y: edgeHeight(p.x, p.z) }, rand).puffs) bamboo.push({ ...f, x: f.x + p.x, z: f.z + p.z });
  return { bamboo, trees: GROVE_TREES.map((t) => ({ ...t, y: 4.6, r: 2.3, sy: 0.85 })) };
}

const flat = (w, d, color, y = 0.02) => part(new THREE.BoxGeometry(w, 0.02, d), color, { y });
const boxAt = (w, h, d, color, at) => part(new THREE.BoxGeometry(w, h, d), color, at);

// 亭：平台、柱头上的横梁和四坡屋顶（柱子本身是 WORLD 的障碍，temple.js 照占地画）
function pavilionTop() {
  const [ax, az] = POST, w = ax * 2 + 2, d = az * 2 + 1.8;
  return merge([
    boxAt(10, 0.36, 7, C.sand2, { y: 0.18 }),
    boxAt(w - 0.6, 0.22, d - 0.6, C.wood, { y: 3.2 }),
    part(new THREE.ConeGeometry(1, 1.7, 4), C.roof, { y: 4.15, ry: Math.PI / 4, sx: w * 0.72, sz: d * 0.72 }),
    part(new THREE.CylinderGeometry(0.05, 0.1, 0.5, 6), 0x6f5a3a, { y: 5.2 }),
  ]);
}

export function grove(world, { density = 1 } = {}) {
  if (!world?.blocks?.pondW) return [];   // 只有照原型的竹林精舍才画（#511）
  const out = [], rand = seeded(GROVE_SEED + 1);
  for (const p of grovePlan(density)) out.push({ geometry: clump({ ...p, y: edgeHeight(p.x, p.z) }, rand), c: { x: p.x, z: p.z } });
  for (const side of [-1, 1]) for (let z = -GROUND.hd; z < GROUND.hd; z += EDGE_BAND) out.push(edgeStrip(side, z, Math.min(GROUND.hd, z + EDGE_BAND)));
  // 地面：中轴小径（5.5 × 72，中心 z=10）、山门前那一段、禅修场的地面、亭前的横路
  out.push({ geometry: flat(5.5, 72, C.path, 0.025), c: { x: 0, z: 10 } });
  out.push({ geometry: flat(44, 35, C.field[0], MEDITATION_FIELD_Y), c: { x: 0, z: -28 } });
  out.push({ geometry: flat(22, 5, C.path, 0.03), c: { x: 0, z: -7 } });
  // 池边的踏石：x=±4.5，z 3–24 每 3.6 米一块
  for (const side of [-1, 1]) {
    const ps = [];
    for (let z = 3; z <= 24; z += 3.6) ps.push(boxAt(0.75, 0.24, 2.5, C.sand, { y: 0.12, z: z - 13 }));
    out.push({ geometry: merge(ps), c: { x: side * 4.5, z: 13 } });
  }
  // 池间的小桥：木板桥面 + 五道石条
  const bridge = [boxAt(6, 0.48, 5, C.wood, { y: 0.24 })];
  for (let k = -2; k <= 2; k++) bridge.push(boxAt(5.8, 0.08, 0.66, C.sand2, { y: 0.51, z: k * 0.85 }));
  out.push({ geometry: merge(bridge), c: { x: 0, z: 13 } });
  for (const p of Object.values(PAVILIONS)) out.push({ geometry: pavilionTop(), c: p });
  // 南山门：两根门柱（WORLD 的障碍）上面的横梁、檐
  // 高度跟 temple.js 的门柱（柱头 6.5 米）：横梁要高过到达点的镜头
  out.push({ geometry: merge([boxAt(7, 0.48, 1.0, C.red, { y: 6.7 }), boxAt(7.6, 0.42, 1.5, C.sand, { y: 7.15 }), boxAt(6.4, 0.2, 1.2, C.red, { y: 7.45 })]), c: { x: 0, z: GATE_Z } });
  // 禅修场两旁的树（x=±24，z −40 到 −20）：这里只有树干，树冠见 groveFoliage()
  for (const { x, z } of GROVE_TREES) out.push({ geometry: part(new THREE.CylinderGeometry(0.22, 0.32, 3.2, 6), C.trunk, { y: 1.6 }), c: { x, z } });
  return out;
}

