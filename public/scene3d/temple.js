// 静山寺 · 3D 里的寺院（#30：寺院）。佛陀时代（古印度）的样子：精舍、佛塔（窣堵坡）、塔门（陀兰那）、石栏（栏楯）、菩提树。
// - 程序生成的低多边形与顶点颜色，可在画面面板切换图片贴图。
// - 能不能走、物件在哪里，照样只看 rules.WORLD（和服务器检查的是同一份，地图由 shared/world.js 产生）：
//   每个障碍（WORLD.blocks）都在它的占地上画一个样子；其他的（塔门横梁、石板路）在半空中或平铺在地上，不挡路。
// - 香炉、钟、灯台（WORLD.objects）可以点：objects 回传每个物件的 mesh，index.js 用它判断点到什么。
import * as THREE from '../vendor/three.module.min.js';
import { WORLD } from '../shared/rules.js';
import { posAt } from '../shared/room.js';
import { facing } from './geom.js';
import { cushionLayout, matLayout } from '../shared/cushions.js';
import { isMonkCushion } from '../shared/monks.js';
import { part, merge, flatMaterial } from './build.js';
import { beveledBox } from './bevel.js';
import { worldUV } from './materials.js';
import { inPolygon } from './effects-config.js';
import { varyGeometry } from './variation.js';
// 在殿里剖开的屋顶换上这个材质：不写颜色、不写深度，镜头看不到；阴影 pass 照样画它，殿里照样有屋顶的影子（室内遮光，#74）。
// 不用图层：three 的阴影 pass 拿主镜头的图层来筛，放到别的图层就不投影了。
export const SHADOW_ONLY = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
import { BODHI_CROWNS, createBodhiCards, createPuffCards } from './foliage.js';
import { lampTops, lampFlames } from './lamps.js';
import { grove, groveFoliage, MEDITATION_FIELD_TOP } from './bamboo-grove.js';
import { cushionGeometry, cushionTexture, styleForRegion } from './cushion-styles.js';

export const STONE = {
  brick: 0x9c5038, brickDark: 0x763a29, sand: 0xc4a57a, sandDark: 0x9a7f5a, white: 0xe9e3d3,
  bronze: 0x6f5a3a, wood: 0x6a4a2e, roof: 0x5b3a2a, dark: 0x2c2420, leaf: 0x4f7a3a, leafDark: 0x3b5f2c,
  flag: 0xa59a86, water: 0x46606c, flame: 0xf3c36b, soil: 0x6b4a32, soilDark: 0x553a27,
};

let style = null;
const cyl = (rt, rb, h, n = 10) => new THREE.CylinderGeometry(rt, rb, h, style?.smooth.on ? Math.round(style.smooth.detail) : n);
const box = (w, h, d) => beveledBox(w,h,d,style?.bevel.on ? style.bevel.amount : 0);

// 灯台上的小陶灯（#74）：默认 60 个供灯位置（shared/rules.js lamp.slots）排成 15 × 4；台面在 top 米高，陶灯高 cup 米
export const LAMPSTAND = { cols: 15, rows: 4, dx: 0.2, dz: 0.28, top: 0.92, cup: 0.06 };
// 第 i 个陶灯在灯台上的位置（以灯台中心为原点）
export function lampstandCup(i) {
  const n = LAMPSTAND.cols * LAMPSTAND.rows, k = ((i % n) + n) % n, col = k % LAMPSTAND.cols, row = Math.floor(k / LAMPSTAND.cols);
  return { x: (col - (LAMPSTAND.cols - 1) / 2) * LAMPSTAND.dx, z: (row - (LAMPSTAND.rows - 1) / 2) * LAMPSTAND.dz };
}
// ---------- 每个障碍 / 物件的样子（以它的中心为原点，y = 0 在地面） ----------
export const MODELS = {
  // 香炉：石座 + 铜炉 + 三层小盖
  burner: () => merge([
    part(box(1.4, 0.3, 1.4), STONE.sand, { y: 0.15 }),
    part(cyl(0.45, 0.55, 0.5, 8), STONE.sandDark, { y: 0.55 }),
    part(cyl(0.7, 0.45, 0.35, 10), STONE.bronze, { y: 0.97 }),
    part(cyl(0.35, 0.5, 0.15, 10), STONE.bronze, { y: 1.22 }),
    part(cyl(0.12, 0.28, 0.3, 8), STONE.bronze, { y: 1.44 }),
  ]),
  // 钟楼：四根木柱、四角攒尖顶、吊着的铜钟
  bell: () => {
    const ps = [];
    for (const [x, z] of [[-1.7, -1.7], [1.7, -1.7], [1.7, 1.7], [-1.7, 1.7]]) ps.push(part(box(0.3, 3.4, 0.3), STONE.wood, { x, z, y: 1.7 }));
    ps.push(part(box(4.2, 0.3, 4.2), STONE.wood, { y: 3.5 }));
    ps.push(part(new THREE.ConeGeometry(3.3, 1.6, 4), STONE.roof, { y: 4.45, ry: Math.PI / 4 }));
    ps.push(part(box(0.12, 0.6, 0.12), STONE.dark, { y: 3.05 }));
    ps.push(part(cyl(0.55, 0.75, 1.3, 12), STONE.bronze, { y: 2.1 }));
    ps.push(part(box(2.6, 0.25, 2.6), STONE.sand, { y: 0.12 }));
    return merge(ps);
  },
  // 灯台：长石台，上面 LAMPSTAND.cols × rows 个小陶灯，一格一个供灯的位置（slot）；供上的那一格点上火焰（offerings.js，#74）
  lampstand: () => {
    const ps = [part(box(3.2, 0.8, 1.2), STONE.sand, { y: 0.4 }), part(box(3.4, 0.12, 1.4), STONE.sandDark, { y: 0.86 })];
    for (let i = 0; i < LAMPSTAND.cols * LAMPSTAND.rows; i++) { const c = lampstandCup(i); ps.push(part(cyl(0.065, 0.05, LAMPSTAND.cup, 6), STONE.brickDark, { x: c.x, z: c.z, y: LAMPSTAND.top + LAMPSTAND.cup / 2 })); }
    return merge(ps);
  },
  // 佛塔（窣堵坡）：圆基座、覆钵（半球）、平头（方箱）、伞盖
  pagoda: () => merge([
    part(cyl(1.75, 1.85, 0.6, 16), STONE.sand, { y: 0.3 }),
    part(cyl(1.5, 1.6, 0.25, 16), STONE.sandDark, { y: 0.72 }),
    part(new THREE.SphereGeometry(1.45, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), STONE.white, { y: 0.84 }),
    part(box(0.55, 0.4, 0.55), STONE.sand, { y: 2.45 }),
    part(cyl(0.05, 0.05, 1.2, 6), STONE.dark, { y: 3.1 }),
    part(cyl(0.5, 0.5, 0.06, 10), STONE.sandDark, { y: 3.0 }),
    part(cyl(0.38, 0.38, 0.06, 10), STONE.sandDark, { y: 3.3 }),
    part(cyl(0.26, 0.26, 0.06, 10), STONE.sandDark, { y: 3.6 }),
  ]),
  // 水池：石边（池水是平铺的，另外画）
  pool: () => merge([part(new THREE.TorusGeometry(1, 0.08, 6, 24), STONE.sand, { y: 0.08, rx: Math.PI / 2, sx: 2.6, sy: 1.8 })]),
  // 山门柱（塔门的两根柱子；横梁在 extras 里画，跨在两柱之间）。要够高：入寺时镜头在山门外，视线要从横梁下面过去
  gateL: () => merge([part(box(0.6, 8.2, 0.6), STONE.sand, { y: 4.1 }), part(box(0.8, 0.3, 0.8), STONE.sandDark, { y: 0.15 })]),
  gateR: () => merge([part(box(0.6, 8.2, 0.6), STONE.sand, { y: 4.1 }), part(box(0.8, 0.3, 0.8), STONE.sandDark, { y: 0.15 })]),
};
// 古印度石柱油灯（#73 第 3 步，scene3d/lamps.js）：两层方座、八角石柱、莲花柱头、浅油碗；火焰另外画（天黑才亮）。不是石灯笼、不是路灯
const lampHead = (y0) => [
  part(cyl(0.2, 0.11, 0.14, 8), STONE.sand, { y: y0 + 0.07 }),           // 莲花柱头（往上张开）
  part(cyl(0.23, 0.23, 0.04, 10), STONE.sandDark, { y: y0 + 0.16 }),     // 柱头上的盘
  part(cyl(0.17, 0.09, 0.09, 10), STONE.bronze, { y: y0 + 0.225 }),      // 油碗
];
const lantern = () => merge([
  part(box(0.52, 0.16, 0.52), STONE.sandDark, { y: 0.08 }),
  part(box(0.4, 0.12, 0.4), STONE.sand, { y: 0.22 }),
  part(cyl(0.1, 0.12, 1.06, 8), STONE.sand, { y: 0.81 }),
  part(cyl(0.13, 0.13, 0.05, 8), STONE.sandDark, { y: 0.55 }),           // 柱身的箍
  ...lampHead(1.34),
]);
// 入口石碑（#414 多地图）：底座、碑身、碑首，碑顶一朵小莲花；只是样子，点了走过去送 go（app.js 的 goTap）
const stele = () => merge([
  part(box(1.0, 0.25, 0.6), STONE.sandDark, { y: 0.125 }),
  part(box(0.8, 1.6, 0.22), STONE.sand, { y: 1.05 }),
  part(box(0.92, 0.18, 0.3), STONE.sandDark, { y: 1.94 }),
  part(cyl(0.16, 0.06, 0.16, 8), STONE.white, { y: 2.11 }),
]);
// 墙顶、栏柱上的油灯：只有柱头和油碗（站在墙或栏柱上，不占走得到的地方）
const lampTop = () => merge([part(box(0.3, 0.06, 0.3), STONE.sandDark, { y: 0.03 }), ...lampHead(0.06)]);
for (const k of Object.keys(WORLD.blocks)) if (k.startsWith('lantern')) MODELS[k] = lantern;

// 公共菜园（amzzoo/temple#366）：土畦照占地画（低低的土台、四边一圈压实的土埂），菜在 scene3d/garden.js 另外画；
// 水缸：砖砌的圆缸，水面也在 garden.js 照存水的多少升降
const soilBed = (poly) => () => { const { w, d } = extent(poly); return merge([
  part(box(w - 0.1, 0.18, d - 0.1), STONE.soilDark, { y: 0.09 }),
  part(box(w - 0.5, 0.06, d - 0.5), STONE.soil, { y: 0.21 }),
]); };
const waterTank = () => merge([
  part(cyl(0.72, 0.62, 0.85, 12), STONE.brick, { y: 0.43 }),
  part(new THREE.TorusGeometry(0.7, 0.06, 4, 14), STONE.brickDark, { y: 0.86, rx: Math.PI / 2 }),
  part(cyl(0.6, 0.6, 0.04, 12), STONE.dark, { y: 0.14 }),
]);

// 水井（amzzoo/temple#369）：砖砌井栏、两根木柱、横梁和辘轳上的绳桶
const well = () => merge([
  part(cyl(0.85, 0.9, 0.7, 12), STONE.brick, { y: 0.35 }),
  part(new THREE.TorusGeometry(0.82, 0.07, 4, 14), STONE.brickDark, { y: 0.71, rx: Math.PI / 2 }),
  part(cyl(0.7, 0.7, 0.04, 12), STONE.water, { y: 0.45 }),
  part(box(0.12, 1.5, 0.12), STONE.wood, { x: -0.8, y: 1.15 }),
  part(box(0.12, 1.5, 0.12), STONE.wood, { x: 0.8, y: 1.15 }),
  part(cyl(0.06, 0.06, 1.72, 6), STONE.wood, { y: 1.8, rz: Math.PI / 2 }),
  part(cyl(0.12, 0.1, 0.18, 8), STONE.wood, { y: 1.2 }),
]);

// 搬砖（amzzoo/temple#367）：砖堆是错缝叠起来的几层砖；工地是一块矮石台，四角木桩。砖都是同一种尺寸（BRICK），
// 工地上的砖照真实的块数一块一块叠（createBricks），抱着的砖在胸前（双手抱一块）
export const BRICK = Object.freeze({ l: 0.24, h: 0.06, w: 0.11 });
// 砖堆、工地（#367）。维护者 2026-12-03 10:43 UTC 实景反馈：远处找不到 → 照占地（WORLD.blocks）画满，堆高一点、立竹竿
// 砖堆取不完、不计数，堆多高只是样子（不代表任何数目）；工地上的砖才是服务器的真实块数（createBricks 一块一块砌）
const plainBrick = () => new THREE.BoxGeometry(BRICK.l, BRICK.h, BRICK.w); // 砖堆的砖多：不倒角（每块 12 个三角形）
export const brickPile = ({ w = 2, d = 1.4 } = {}) => () => {
  const ps = [], L = BRICK.l + 0.01, Wd = BRICK.w + 0.01, H = BRICK.h + 0.005;
  const nx = 3, nz = Math.max(3, Math.floor((d - 0.2) / Wd)), sx = nx * L;
  // 两个木托盘、上面码得方方正正的砖（11 层和 8 层）。看得到的外面一圈和最上面一层一块一块画，里面看不到的是一整块（省三角形）
  [[-(w / 2 - 0.1 - sx / 2), 11], [w / 2 - 0.1 - sx / 2, 8]].forEach(([cx, layers], s) => {
    ps.push(part(box(sx + 0.06, 0.08, nz * Wd + 0.06), STONE.wood, { x: cx, y: 0.04 }));
    ps.push(part(new THREE.BoxGeometry(sx - 2 * L + BRICK.l, (layers - 1) * H, (nz - 2) * Wd + BRICK.w), STONE.brickDark, { x: cx, y: 0.08 + ((layers - 1) * H) / 2, z: 0 }));
    for (let y = 0; y < layers; y++) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (y < layers - 1 && i > 0 && i < nx - 1 && j > 0 && j < nz - 1) continue;
      ps.push(part(plainBrick(), (i + j + y + s) % 4 ? STONE.brick : STONE.brickDark, { x: cx + (i - (nx - 1) / 2) * L, y: 0.08 + BRICK.h / 2 + y * H, z: (j - (nz - 1) / 2) * Wd }));
    }
  });
  // 竹竿和一块赭色的布：远处看得到"这里取砖"
  ps.push(part(cyl(0.03, 0.035, 2.6, 6), STONE.sand, { x: 0, y: 1.3, z: -(d / 2 - 0.12) }));
  ps.push(part(box(0.02, 0.55, 0.42), 0xb8863b, { x: 0, y: 2.2, z: -(d / 2 - 0.12) + 0.23 }));
  return merge(ps);
};
// 工地：地基照占地往里缩 0.3 米（放砖的人站在占地边上，身体不会穿进砖墙），外面一圈黄土比占地大，四角竹竿搭架子；砖照 brickSlot 沿地基四边一层一层砌
export const SITE_INSET = 0.3;
export const siteInner = ({ w, d }) => ({ w: w - 2 * SITE_INSET, d: d - 2 * SITE_INSET });
export const brickSite = ({ w = 3.2, d = 2.4 } = {}) => () => { const i = siteInner({ w, d }); return merge([
  part(box(w + 1.6, 0.02, d + 1.6), STONE.soil, { y: 0.01 }),
  part(box(i.w, 0.08, i.d), STONE.sandDark, { y: 0.04 }),
  ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => part(cyl(0.035, 0.04, 2.6, 6), STONE.sand, { x: sx * (i.w / 2 - 0.06), y: 1.3, z: sz * (i.d / 2 - 0.06) })),
  ...[-1, 1].map((sz) => part(cyl(0.03, 0.03, i.w - 0.05, 6), STONE.sand, { y: 2.45, z: sz * (i.d / 2 - 0.06), rz: Math.PI / 2 })),
  ...[-1, 1].map((sx) => part(cyl(0.03, 0.03, i.d - 0.05, 6), STONE.sand, { x: sx * (i.w / 2 - 0.06), y: 2.3, rx: Math.PI / 2 })),
]); };
// 工地上第 k 块砖（从 0 数）在哪里：离工地中心的 x、z，第几层，转不转 90°。每层沿南、东、北、西四边一圈，单双层错开半块（错缝）
// 绕塔的柱子（amzzoo/temple#360 维护者 12-03 实景反馈：操作盘要竖起来、醒目、能点，和绕完站的地方分开）：
// 石座上一根方石柱，柱顶竖着一面圆盘（金色的边、深色的盘面，刻一圈顺时针的箭头，两面都看得到），旁边一根木杆挂一面橘黄的幡，远处看得出来。
// 以柱子中心为原点、盘面朝 +x（fitModels 照佛塔到柱子的方向转过去，朝外）；都在占地 0.8 米见方里面（WORLD.blocks.circuitpost）
export const CIRCUIT_POST = { disc: 1.9, r: 0.42, top: 3.5 };
export function circuitPost() {
  const P = CIRCUIT_POST, gilt = 0xc89b3c, bright = 0xf0d27a, R = 0.26;
  const face = [];
  // 顺时针（站在盘面前看）：从顶上起，往右、往下转 1.6 圈的弧，最后一个箭头
  const a0 = Math.PI / 2, span = 1.6 * Math.PI, at = (a, r = R) => ({ z: -r * Math.cos(a), y: P.disc + r * Math.sin(a) });
  for (let i = 0; i < 7; i++) { const a = a0 - (i + 0.5) * span / 8, q = at(a); face.push(part(box(0.03, 0.04, 0.09), bright, { x: 0.075, y: q.y, z: q.z, rx: a - Math.PI / 2 })); }
  { const a = a0 - span, q = at(a); face.push(part(new THREE.ConeGeometry(0.06, 0.14, 3), bright, { x: 0.075, y: q.y, z: q.z, rx: a + Math.PI })); }
  face.push(part(cyl(0.07, 0.07, 0.03, 10), gilt, { x: 0.075, y: P.disc, rz: Math.PI / 2 }));
  const front = merge(face), back = front.clone().rotateY(Math.PI);
  return merge([
    part(box(0.7, 0.18, 0.7), STONE.sandDark, { y: 0.09 }),
    part(box(0.32, 1.32, 0.32), STONE.sand, { y: 0.84 }),
    part(box(0.42, 0.08, 0.42), STONE.sandDark, { y: 1.5 }),
    part(cyl(P.r, P.r, 0.1, 20), gilt, { y: P.disc, rz: Math.PI / 2 }),
    part(cyl(P.r - 0.08, P.r - 0.08, 0.13, 20), STONE.brickDark, { y: P.disc, rz: Math.PI / 2 }),
    front, back,
    part(cyl(0.03, 0.035, 3.4, 6), STONE.wood, { x: -0.22, y: 1.7, z: 0.26 }),
    part(new THREE.ConeGeometry(0.05, 0.14, 6), gilt, { x: -0.22, y: 3.47, z: 0.26 }),
    part(box(0.02, 1.0, 0.5), 0xd9822b, { x: -0.22, y: 2.88, z: -0.01 }),
  ]);
}
export function brickSlot(k, w = 3.2, d = 2.4) {
  const L = BRICK.l + 0.01, nx = Math.max(1, Math.floor((w - L / 2) / L)), nz = Math.max(0, Math.floor((d - 2 * BRICK.w - L / 2) / L)); // 留半块给错缝
  const per = 2 * nx + 2 * nz, course = Math.floor(k / per), r = k % per, shift = (course % 2 ? 1 : -1) * L / 4;
  const zEdge = d / 2 - BRICK.w / 2, xEdge = (nx * L) / 2 - BRICK.w / 2;
  if (r < nx) return { x: (r - (nx - 1) / 2) * L + shift, z: zEdge, course, turn: false };
  if (r < nx + nz) return { x: xEdge, z: ((r - nx) - (nz - 1) / 2) * L - shift, course, turn: true };
  if (r < 2 * nx + nz) return { x: ((2 * nx + nz - 1 - r) - (nx - 1) / 2) * L - shift, z: -zEdge, course, turn: false };
  return { x: -xEdge, z: ((per - 1 - r) - (nz - 1) / 2) * L + shift, course, turn: true };
}
export const brickPerCourse = (w = 3.2, d = 2.4) => { const L = BRICK.l + 0.01; return 2 * Math.max(1, Math.floor((w - L / 2) / L)) + 2 * Math.max(0, Math.floor((d - 2 * BRICK.w - L / 2) / L)); };

// ---------- 照占地画的（#73 新地图：墙、台、栏杆、佛塔、菩提树）：以占地的中心为原点 ----------
// 墙的长短、方向每一段都不一样，所以每个障碍各有一个照它的占地做的样子。先用简单的形状，#73 第 2 步换成真的建筑
const extent = (poly) => { const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]); return { w: Math.max(...xs) - Math.min(...xs), d: Math.max(...zs) - Math.min(...zs) }; };
const brickWall = (h) => (poly) => () => { const { w, d } = extent(poly); return merge([part(box(w - 0.2, h, d - 0.2), STONE.brick, { y: h / 2 }), part(box(w, 0.25, d), STONE.brickDark, { y: h + 0.12 })]); };
// Courtyard decoration stays inside the original collision envelope and top height.
// The simple low-poly stone trims join the existing brick mesh, with no extra materials.
const courtWall = (poly) => () => {
  const {w,d}=extent(poly),along=w>=d,len=along?w:d,thick=along?d:w,ps=[];
  const add=(width,height,depth,color,y,x=0,z=0,bevel=false)=>{
    const g=bevel?box(width,height,depth):new THREE.BoxGeometry(width,height,depth);
    ps.push(part(g,color,{x,y,z}));g.dispose();
  };
  // Brick core retains the old silhouette; masonry plinth and coping are within WORLD.
  add(w-.2,2.8,d-.2,STONE.brick,1.4,0,0,true);
  add(w,.26,d,STONE.sandDark,.13);
  add(w-.06,.14,d-.06,STONE.sand,2.87);
  add(w,.10,d,STONE.sandDark,2.99);
  // Sparse bonded stone pilasters, kept away from the segment ends and gate opening.
  const n=Math.max(0,Math.floor(len/5.5));
  const width=Math.min(.48,len/4);
  for(let i=1;i<=n;i++){
    const t=-len/2+len*i/(n+1);
    add(along?width:thick,2.54,along?thick:width,STONE.sand,1.53,along?t:0,along?0:t);
  }
  return join(ps);
};
const platform = (h, col = STONE.sand) => (poly) => () => { const { w, d } = extent(poly); return merge([part(box(w, h, d), col, { y: h / 2 }), part(box(w - 0.4, 0.08, d - 0.4), STONE.sandDark, { y: h + 0.04 })]); };
const railing = (poly) => () => {
  const { w, d } = extent(poly), along = w >= d, len = along ? w : d, n = Math.max(1, Math.round(len / 1.6)), ps = [];
  for (let i = 0; i <= n; i++) { const t = -len / 2 + (len * i) / n; ps.push(part(box(0.22, 1.1, 0.22), STONE.sand, { x: along ? t : 0, z: along ? 0 : t, y: 0.55 })); }
  for (const y of [0.35, 0.65, 0.95]) ps.push(part(box(along ? len : 0.08, 0.1, along ? 0.08 : len), STONE.sandDark, { y }));
  return merge(ps);
};
const bodhiBase = () => {
  const ps = [part(cyl(0.45, 0.7, 3.2, 8), STONE.wood, { y: 1.6 })];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; ps.push(part(box(0.16, 0.6, 0.16), STONE.sand, { x: Math.cos(a) * 1.0, z: Math.sin(a) * 1.0, y: 0.3 })); }
  return ps;
};
const bodhiLeaves = () => BODHI_CROWNS.map(([x,y,z,r]) =>
  part(new THREE.IcosahedronGeometry(r,0), y>4 ? STONE.leaf : STONE.leafDark, {x,y,z}));
const bodhi = () => merge([...bodhiBase(),...bodhiLeaves()]);
// 竹林精舍（#414 多地图 V1，简朴）：竹丛照占地（圆）的半径插一丛竹竿，顶上几团叶子；小池是石边 + 水面。
// 这几个在模组载入时就会被 fitModels 用到，中心和乱数在这里自己算（不靠后面才定义的 center，TDZ 同 temple-front#40）
const polyMid = (poly) => ({ x: poly.reduce((s, p) => s + p[0], 0) / poly.length, z: poly.reduce((s, p) => s + p[1], 0) / poly.length });
// 一丛的样子（只算数字）：竹竿合进几何（bambooClump），叶团（puffs，以竹丛中心为原点）由 buildTemple 画成竹叶贴图的卡片，
// 没有贴图才画成原来的纯色叶团（维护者 2026-12-03，#74：竹叶也要有贴图）
const bambooClumpPlan = (poly) => {
  // 密一点（每平方米约 9 根）、竿子粗一点，三种绿；每根竿子顶上一团、中段偶尔再一团叶子，看起来是一丛而不是几根棍子
  const c = polyMid(poly), r = Math.max(0.6, extent(poly).w / 2 - 0.25), n = Math.max(10, Math.round(r * r * 9)), culms = [], puffs = [];
  let seed = Math.abs(Math.round(c.x * 73 + c.z * 131)) + 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const greens = [STONE.leaf, STONE.leafDark, 0x6f8f45];
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 5.5 + rnd() * 4.5;
    culms.push({ h, color: greens[i % 3], at: { x, z, y: h / 2, rx: (rnd() - 0.5) * 0.14, rz: (rnd() - 0.5) * 0.14 } });
    puffs.push({ r: 0.5 + rnd() * 0.4, color: greens[(i + 1) % 3], x: x * 1.12, z: z * 1.12, y: h - 0.5, sy: 1.7 });
    if (i % 3 === 0) { const pr = 0.35 + rnd() * 0.3; puffs.push({ r: pr, color: greens[(i + 2) % 3], x: x * 1.18, z: z * 1.18, y: h * (0.55 + rnd() * 0.15), sy: 1.4 }); }
  }
  return { culms, puffs };
};
const bambooClump = (poly) => () => merge(bambooClumpPlan(poly).culms.map((k) => part(cyl(0.045, 0.065, k.h, 5), k.color, k.at)));
// 叶团的纯色样子：没有贴图时的代替（和原来的竹叶、树冠一样）
const puffShapes = (puffs, detail = 0) => puffs.map((f) => part(new THREE.IcosahedronGeometry(f.r, f.detail ?? detail), f.color, { x: f.x, y: f.y, z: f.z, sy: f.sy }));
const pondShape = (poly) => () => {
  const { w, d } = extent(poly), rx = w / 2, rz = d / 2;
  return merge([
    part(new THREE.TorusGeometry(1, 0.06, 6, 32), STONE.sand, { y: 0.08, rx: Math.PI / 2, sx: rx, sy: rz }),
    part(cyl(1, 1, 0.03, 32), STONE.water, { y: 0.02, sx: rx - 0.1, sz: rz - 0.1 }),
  ]);
};
// 照 V6 原型的方池（#511，pondW / pondE）：石砌的池边 + 低一点的水面；首版的小池（pond）是椭圆的
const squarePond = (poly) => () => {
  const { w, d } = extent(poly), rim = 0.35;
  return merge([
    part(box(w + rim * 2, 0.12, rim), STONE.sandDark, { y: 0.06, z: -d / 2 - rim / 2 }), part(box(w + rim * 2, 0.12, rim), STONE.sandDark, { y: 0.06, z: d / 2 + rim / 2 }),
    part(box(rim, 0.12, d), STONE.sandDark, { y: 0.06, x: -w / 2 - rim / 2 }), part(box(rim, 0.12, d), STONE.sandDark, { y: 0.06, x: w / 2 + rim / 2 }),
    part(new THREE.BoxGeometry(w, 0.03, d), STONE.water, { y: 0.02 }),
  ]);
};
// 佛像亭里的坐佛（#511，照原型 statue()：莲座、身、头，金色和袈裟色）
const seatedBuddha = () => merge([
  part(cyl(1.25, 1.35, 0.5, 18), STONE.sandDark, { y: 0.25 }),
  part(cyl(0.96, 0.96, 0.46, 18), 0xc98a33, { y: 0.73 }),
  part(cyl(0.72, 0.85, 0.5, 18), 0xa65c21, { y: 1.2 }),
  part(cyl(0.38, 0.55, 1.05, 18), 0xc98a33, { y: 1.97 }),
  part(new THREE.SphereGeometry(0.3, 14, 10), 0xc98a33, { y: 2.78 }),
]);
// 竹林精舍的山门柱（#511，照原型 gateModel()：石础、圆柱、红色柱头；横梁在 bamboo-grove.js）。
// 比原型高约 2 米（柱头 6.5 米）：到达点（z=39）的预设镜头离地约 5.5 米、正好在山门旁边，横梁要高过镜头才不会一进来就挡住整个画面（线上实测）
const groveGatePost = () => () => merge([
  part(box(1.4, 0.42, 1.5), STONE.sandDark, { y: 0.21 }),
  part(cyl(0.4, 0.4, 5.9, 12), 0xd2b98e, { y: 3.35 }),
  part(box(1, 0.34, 1), 0x8a3a2a, { y: 6.35 }),
]);
const SHAPES = [
  [/^hall[WES]/, brickWall(4.4)],             // 大殿的墙
  [/^court\d+/, courtWall],              // 院落的墙
  [/^lecture\d+Wall/, brickWall(3.2)],        // 讲堂的墙
  [/^lecture\d+Seat$/, platform(0.7)],        // 讲坛
  [/^altar$/, platform(1.0, STONE.sandDark)], // 佛座（佛像在 #74）
  [/^dais$/, platform(0.8)],                  // 说法场的讲座
  [/^rail[WE]/, railing],                     // 石栏
  [/^plot\d+$/, soilBed],                     // 菜园的土畦（#366）
  [/^bamboo\d+$/, bambooClump],               // 竹林精舍的竹丛（#414）
  [/^pond$/, pondShape],                      // 竹林精舍的小池（#414）
  [/^pond[WE]$/, squarePond],                 // 照原型的两口方池（#511）
  [/^statue$/, () => seatedBuddha],           // 佛像亭的坐佛（#511）
  [/^gate[WE]$/, groveGatePost],              // 竹林精舍的山门柱（#511）
  [/^pavilion[EW][NS]$/, () => () => merge([part(box(0.26, 2.7, 0.26), STONE.wood, { y: 1.35 }), part(box(0.4, 0.14, 0.4), STONE.sandDark, { y: 0.07 })])], // 亭子的柱子
  [/^pavilion[WEN][EW][NS]$/, () => () => merge([part(cyl(0.23, 0.23, 3.1, 8), STONE.wood, { y: 1.9 }), part(box(0.58, 0.24, 0.58), 0xd2b98e, { y: 3.4 })])], // 照原型三座亭的柱子（#511），站在 0.36 m 的平台上
];
// 西南主塔（#73 第 2 步，参考那烂陀 Temple No. 3）：五层往上收的砖台、顶上覆钵和刹；朝大道那面有一道台阶通到第一层，
// 第一层台上四角各一座小塔。全部在占地 w × w 里面（台阶是切进第一层的，不伸出占地，所以碰撞照旧看 WORLD）。face：台阶朝 +x（1）或 −x（−1）
const STUPA_H1 = 3.0, STUPA_TIERS = [[0.78, 3.4], [0.6, 3.2], [0.44, 3.0], [0.3, 2.6]];
// 镜头不钻进塔（#360 实景反馈）：阶梯砖塔一层一层的框（世界座标、离地的高度），和 steppedStupa 同一组尺寸；台阶那一边当成整块（保守）
export function stupaBoxes(world = WORLD) {
  const poly = world.blocks?.stupa; if (!poly?.length) return [];
  const { w, d } = extent(poly), size = Math.min(w, d); if (size < 8) return [];
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cz = poly.reduce((s, p) => s + p[1], 0) / poly.length, out = [];
  out.push({ x0: cx - size / 2, x1: cx + size / 2, z0: cz - size / 2, z1: cz + size / 2, y0: 0, y1: STUPA_H1 + 1.4 }); // 第一层 + 四角的小塔
  let y = STUPA_H1;
  for (const [f, h] of STUPA_TIERS) { const r = (size * f) / 2 + 0.15; out.push({ x0: cx - r, x1: cx + r, z0: cz - r, z1: cz + r, y0: y, y1: y + h }); y += h; }
  const r = size * 0.12; out.push({ x0: cx - r, x1: cx + r, z0: cz - r, z1: cz + r, y0: y, y1: y + 1.6 }); // 覆钵、平头（刹太细，不算）
  return out;
}
export function steppedStupa(w, face = 1) {
  const ps = [], H1 = STUPA_H1, stair = Math.min(3.6, w * 0.3), sw = Math.min(2.4, w * 0.2);
  // 第一层：台阶那一边让出 stair 宽，两旁是夹着台阶的砖墙
  ps.push(part(box(w - stair, H1, w), STONE.brick, { x: -face * stair / 2, y: H1 / 2 }));
  for (const s of [-1, 1]) ps.push(part(box(stair, H1, (w - sw) / 2), STONE.brickDark, { x: face * (w / 2 - stair / 2), y: H1 / 2, z: s * (w + sw) / 4 }));
  const steps = 10;
  for (let k = 0; k < steps; k++) { const d = stair / steps, h = (H1 * (k + 1)) / steps; ps.push(part(box(d, h, sw), STONE.sand, { x: face * (w / 2 - d * (k + 0.5)), y: h / 2 })); }
  // 上面四层，每层收进去一些
  let y = H1;
  for (const [f, h] of STUPA_TIERS) {
    ps.push(part(box(w * f, h, w * f), STONE.brick, { y: y + h / 2 }));
    ps.push(part(box(w * f + 0.3, 0.22, w * f + 0.3), STONE.brickDark, { y: y + 0.11 })); // 每层底下一道线脚
    y += h;
  }
  const r = w * 0.12;
  ps.push(part(cyl(r * 0.85, r, 1.2, 12), STONE.white, { y: y + 0.6 }));            // 覆钵
  ps.push(part(box(r * 0.9, 0.4, r * 0.9), STONE.sandDark, { y: y + 1.4 }));        // 平头
  ps.push(part(cyl(0.08, 0.16, 1.4, 6), STONE.bronze, { y: y + 2.3 }));             // 刹
  // 第一层台上四角的小塔
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (w / 2 - 0.7) - (sx === face ? face * stair : 0), z = sz * (w / 2 - 0.7);
    ps.push(part(box(0.9, 0.5, 0.9), STONE.brick, { x, z, y: H1 + 0.25 }), part(cyl(0.28, 0.36, 0.6, 8), STONE.white, { x, z, y: H1 + 0.8 }), part(cyl(0.03, 0.05, 0.4, 5), STONE.bronze, { x, z, y: H1 + 1.3 }));
  }
  return merge(ps);
}
// 照现在的 WORLD 做（院落数是后台设定，地图可能在载入之后才换，#73）：照占地做的样子会被换掉，手工做的（香炉、钟……）不动
export function fitModels(world = WORLD) {
  for (const [k, poly] of Object.entries(world.blocks)) {
    if (MODELS[k] && !MODELS[k].fit) continue;
    const hit = SHAPES.find(([re]) => re.test(k)); if (!hit) continue;
    const make = hit[1](poly); make.fit = true; MODELS[k] = make;
  }
  if (world.blocks.stupa) {
    // 佛塔：占地够大（#73 第 2 步西南主塔，8 m 以上）画阶梯砖塔，台阶朝大道；小的照旧是石塔放大
    // 中心在这里自己算：fitModels() 在模组载入时就跑，下面的 const center 那时还不能用（TDZ，同 temple-front#40）
    const poly = world.blocks.stupa, { w, d } = extent(poly), cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, size = Math.min(w, d);
    MODELS.stupa = size >= 8 ? () => steppedStupa(size, cx < 0 ? 1 : -1) : () => MODELS.pagoda().scale(1.45, 1.45, 1.45);
  }
  if (world.blocks.bodhi) MODELS.bodhi = bodhi;
  // 往别张地图的入口（#414，物件带 to）：一块石碑，碑顶一朵莲花（占地 1 × 0.6 m，和 WORLD 的 box 一样）
  for (const [k, o] of Object.entries(world.objects || {})) if (o.to && world.blocks[k]) MODELS[k] = stele;
  if (world.blocks.tank) MODELS.tank = waterTank; // 菜园的水缸（#366）
  if (world.blocks.well) MODELS.well = well;       // 水井（#369）
  if (world.blocks.brickpile) MODELS.brickpile = brickPile(extent(world.blocks.brickpile)); // 砖堆（#367）：照占地画满
  if (world.blocks.bricksite) MODELS.bricksite = brickSite(extent(world.blocks.bricksite)); // 工地（#367）：照占地画满
  if (world.blocks.circuitpost) { // 绕塔的柱子（#360）：盘面朝外（从佛塔中心看过去的方向）；没有佛塔的地图朝东
    const mid = (q) => ({ x: q.reduce((s, v) => s + v[0], 0) / q.length, z: q.reduce((s, v) => s + v[1], 0) / q.length });
    const c = world.blocks.stupa ? mid(world.blocks.stupa) : null, p = mid(world.blocks.circuitpost), a = c ? Math.atan2(-(p.z - c.z), p.x - c.x) : 0;
    MODELS.circuitpost = () => circuitPost().rotateY(a);
  }
  for (const k of Object.keys(world.blocks)) if (k.startsWith('lantern')) MODELS[k] = lantern;
}
fitModels();

// 多边形的中心（摆模型用）
const center = (poly) => ({ x: poly.reduce((s, p) => s + p[0], 0) / poly.length, z: poly.reduce((s, p) => s + p[1], 0) / poly.length });

// ---------- 可走范围以外的：塔门横梁、石板路 ----------
// 大殿、院落、石栏、菩提树都是障碍，照占地画（上面的 SHAPES）。#73 第 2 步换成真的建筑（回廊、屋顶、柱子……）
function extras(world) {
  const ps = [];
  // 竹林精舍的亭子（#414）：四根柱子上一个四角攒尖顶（在半空中，不挡路）
  const posts = ['pavilionWN', 'pavilionEN', 'pavilionES', 'pavilionWS'].map((k) => world.blocks[k]).filter(Boolean);
  if (posts.length === 4) {
    const cs = posts.map(polyMid), cx = cs.reduce((s, c) => s + c.x, 0) / 4, cz = cs.reduce((s, c) => s + c.z, 0) / 4, span = Math.abs(cs[1].x - cs[0].x) + 1.4;
    ps.push(part(box(span, 0.16, span), STONE.wood, { x: cx, z: cz, y: 2.78 }));
    ps.push(part(new THREE.ConeGeometry(span * 0.78, 1.6, 4), STONE.roof, { x: cx, z: cz, y: 3.66, ry: Math.PI / 4 }));
    ps.push(part(cyl(0.05, 0.1, 0.5, 6), STONE.bronze, { x: cx, z: cz, y: 4.7 }));
  }
  const gate =world.blocks.gateL && center(world.blocks.gateL), gateR = world.blocks.gateR && center(world.blocks.gateR);
  // 塔门的横梁：三道，跨在两根柱子之间，两头翘起
  if (gate && gateR) {
    const w = gateR.x - gate.x + 1.6, cx = (gate.x + gateR.x) / 2;
    for (const [i, y] of [7.0, 7.5, 8.0].entries()) {
      ps.push(part(box(w, 0.22, 0.4), STONE.sand, { x: cx, y, z: gate.z }));
      for (const s of [-1, 1]) ps.push(part(box(0.3, 0.32, 0.42), STONE.sandDark, { x: cx + s * (w / 2), y: y + 0.08, z: gate.z, rz: s * 0.4 }));
      if (i < 2) for (const dx of [-1, 0, 1]) ps.push(part(box(0.14, 0.3, 0.3), STONE.sandDark, { x: cx + dx * 0.9, y: y + 0.24, z: gate.z }));
    }
  }
  return merge(ps);
}

// 石板路：从山门沿着大道到大殿门口，平铺在地上（不挡路）
function path() {
  const ps = [], zs = WORLD.walk.map((p) => p[1]), z0 = WORLD.regions?.hall ? WORLD.regions.hall.door.z + 0.6 : Math.min(...zs) + 1, z1 = Math.max(...zs) - 0.6;
  for (let z = z0; z <= z1; z += 0.9) ps.push(part(box(2.0, 0.02, 0.8), STONE.flag, { z, y: 0.012 }));
  return merge(ps);
}

export function geometryJobs(world) {
  const jobs=new Map();
  function get(id) {
    if(!jobs.has(id))jobs.set(id,{id,blocks:[],regions:[]});
    return jobs.get(id);
  }
  get('entrance');
  for(const key of Object.keys(world.blocks)){
    if(key in world.objects||key==='bodhi')continue;
    const court=/^(?:court|lecture)(\d+)/.exec(key);
    const id=court ? 'court'+court[1] : /^(hall|altar)/.test(key) ? 'hall'
      : /^(stupa|lantern)/.test(key) ? 'outside' : 'entrance';
    get(id).blocks.push(key);
  }
  for(const key of Object.keys(world.regions)){
    get(key==='hall'?'hall':'court'+key.replace(/^lecture/,'')).regions.push(key);
  }
  return [...jobs.values()].map(job=>{
    const points=[
      ...job.blocks.flatMap(key=>world.blocks[key]),
      ...job.regions.flatMap(key=>world.regions[key].poly),
    ];
    return {...job,...(points.length?center(points):world.spawn)};
  });
}

function join(parts) {
  const geometry=merge(parts);
  for(const part of parts)part.dispose();
  return geometry;
}

// Both the synchronous renderer and the Worker use this geometry recipe.
export function buildGeometryJob(world,job,options) {
  style=options;
  fitModels(world);
  const bins=new Map(),records=[];
  function append(geometry,kind,c={x:0,z:0}){
    geometry.translate(c.x,0,c.z);
    const id=`${Math.floor(c.x/20)}:${Math.floor(c.z/20)}:${kind}`;
    if(!bins.has(id))bins.set(id,{kind,parts:[]});
    bins.get(id).parts.push(geometry);
  }
  for(const key of job.blocks){
    const make=MODELS[key];
    if(!make)continue;
    const kind=/^(hall[WES]|court\d+|lecture\d+Wall)/.test(key)?'brick':'stone';
    append(make(),kind,center(world.blocks[key]));
  }
  if(job.id==='entrance'){
    append(extras(world),'stone');
    for(const g of grove(world,{density:style?.bamboo?(style.bamboo.on?style.bamboo.density:0):1}))append(g.geometry,'stone',g.c); // 照 V6 原型的竹林精舍（#511）：竹林、小径、桥、亭顶，照 20 米一格分开
    if(!options)append(path(),'stone');
  }
  if(options)for(const id of job.regions){
    const r=world.regions[id],{w,d}=extent(r.poly),c=center(r.poly),z0=c.z-d/2;
    const h=id==='hall'?5.6:4.2,columns=[];
    append(part(new THREE.BoxGeometry(w,.02,d),STONE.flag,{y:.015}),'paving',c); // 顶面 = PAVING_TOP
    if(id==='hall')append(part(box(w,4.4,.2),STONE.brick,{y:2.2,z:-d/2-.11}),'brick',c);
    for(const x of [c.x-w/2,c.x+w/2])for(const z of [z0+.6,z0+d-.6]){
      if(id==='hall'){
        // 柱饰留在既有 .8m 柱头的水平包络内；不新增行走区障碍。
        columns.push(part(box(.78,.24,.78),STONE.sandDark,{x,y:.12,z}));
        columns.push(part(cyl(.31,.37,.24,12),STONE.sand,{x,y:.36,z}));
        columns.push(part(cyl(.26,.32,h-.74,12),STONE.sand,{x,y:(h-.74)/2+.48,z}));
        columns.push(part(cyl(.37,.27,.26,12),STONE.sand,{x,y:h-.13,z}));
        columns.push(part(box(.8,.22,.8),STONE.sandDark,{x,y:h,z}));
      }else{
        columns.push(part(cyl(.26,.32,h,12),STONE.sand,{x,y:h/2,z}));
        columns.push(part(box(.8,.22,.8),STONE.sandDark,{x,y:h,z}));
      }
    }
    if(id==='hall'){
      // 门侧和墙身的装饰柱完全落在既有墙占地内，不缩小 12m 门洞或新增碰撞。
      for(const side of [-1,1]){
        for(const x of [r.door.x+side*(r.door.w/2+.42),c.x+side*w*.34]){
          const z=r.door.z;
          columns.push(part(box(.78,.32,.78),STONE.sandDark,{x,y:.16,z}));
          columns.push(part(box(.56,3.88,.64),STONE.sand,{x,y:2.26,z}));
          columns.push(part(box(.78,.42,.78),STONE.sandDark,{x,y:4.41,z}));
        }
        for(const z of [c.z-d*.25,c.z,c.z+d*.25]){
          const x=c.x+side*w/2;
          columns.push(part(box(.78,.32,.78),STONE.sandDark,{x,y:.16,z}));
          columns.push(part(box(.64,3.88,.56),STONE.sand,{x,y:2.26,z}));
          columns.push(part(box(.78,.42,.78),STONE.sandDark,{x,y:4.41,z}));
        }
      }
    }
    append(join(columns),'stone');
    // 四周墙顶（旧墙帽最高 4.645m）与檐底之间以连续石梁相接。
    // 过门梁高于人物，不改变走路规则；所有高处结构随屋顶一同剖开。
    // 斜收分屋顶使用真实斜面，不是悬浮平板。所有零件仍合成一个静态 mesh。
    let roof;
    if(id==='hall'){
      const layers=[];
      const add=(g,color,y,x=c.x,z=c.z)=>{layers.push(part(g,color,{x,y,z}));g.dispose();};
      const cap=(bw,bd,tw,td,height,y,color)=>{
        const g=new THREE.BoxGeometry(bw,height,bd),p=g.attributes.position;
        for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setXYZ(i,p.getX(i)*tw/bw,p.getY(i),p.getZ(i)*td/bd);
        g.computeVertexNormals();add(g,color,y);
      };
      // 南北梁横跨整个墙顶；东西梁只填中段，避免重叠共面。
      for(const z of [c.z-d/2,c.z+d/2])add(box(w+.72,1.10,.72),STONE.brickDark,5.14,c.x,z);
      for(const x of [c.x-w/2,c.x+w/2])add(box(.72,1.10,d-.72),STONE.brickDark,5.14,x,c.z);
      add(box(w+1,.34,d+1),STONE.sandDark,h+.2);
      add(box(w+.84,.18,d+.84),STONE.sand,h+.46);
      cap(w+.64,d+.64,w-4.8,d-4.8,1.45,h+1.275,STONE.brick);
      add(box(w-4.5,.20,d-4.5),STONE.sandDark,h+2.10);
      cap(w-4.8,d-4.8,w-10,d-10,1.20,h+2.80,STONE.brickDark);
      add(box(w-9.7,.22,d-9.7),STONE.sand,h+3.51);
      roof=join(layers);
    }else{
      // 讲堂沿用大殿的石梁和斜收分屋顶；连续梁在既有墙占地内，
      // 门洞仅增加高处过梁，不加入地面障碍。整套高处结构仍随原屋顶剖开。
      const layers=[];
      const add=(g,color,y,x=c.x,z=c.z)=>{layers.push(part(g,color,{x,y,z}));g.dispose();};
      for(const z of [c.z-d/2,c.z+d/2])add(box(w+.72,1.46,.72),STONE.brickDark,3.73,c.x,z);
      for(const x of [c.x-w/2,c.x+w/2])add(box(.72,1.46,d-.72),STONE.brickDark,3.73,x,c.z);
      add(box(w+1,.34,d+1),STONE.sandDark,h+.2);
      add(box(w+.80,.18,d+.80),STONE.sand,h+.46);
      const g=new THREE.BoxGeometry(w+.60,.94,d+.60),p=g.attributes.position;
      for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setXYZ(i,p.getX(i)*(w-1.6)/(w+.6),p.getY(i),p.getZ(i)*(d-2.4)/(d+.6));
      g.computeVertexNormals();add(g,STONE.brick,h+1.02);
      add(box(w-1.35,.20,d-2.15),STONE.sandDark,h+1.59);
      roof=join(layers);
    }
    records.push({kind:'stone',roof:id,geometry:worldUV(roof)});
  }
  for(const {kind,parts}of bins.values()){
    records.push({kind,geometry:worldUV(join(parts),kind==='brick'?.56:1,kind==='brick'?.4:1)});
  }
  return records;
}

function makeProxy(world,job,material){
  const parts=[];
  for(const key of job.blocks){
    const poly=world.blocks[key],{w,d}=extent(poly),{x,z}=center(poly);
    const height=key.startsWith('hall')?4.4:key.startsWith('court')?2.8:key.includes('Wall')?3.2:1.2;
    const color=/^(altar|stupa|lantern)/.test(key)?STONE.sand:STONE.brick;
    parts.push(part(new THREE.BoxGeometry(w,height,d),color,{x,y:height/2,z}));
  }
  if(!parts.length)return null;
  const mesh=new THREE.Mesh(join(parts),material);
  mesh.name='Temple proxy '+job.id;
  return mesh;
}

// 蒲团（#344）：布局在 shared/cushions.js（服务器用同一份判断谁占了哪个蒲团）；这里只画。不是入寺的座位（Room.seat）
// V5.1 外观（#344 维护者 2026-12-04 14:01，cushion-styles.js）：大殿 C、讲堂 B、竹林禅修场 D、佛前礼拜垫 F。
// 每款一份几何、一张贴图、一个材质，一个区域一个 InstancedMesh（draw call 和原来一样多）；颜色在贴图里；只有大殿留给寺里僧人的那几个（shared/monks.js）用 instanceColor 染成绛红，别的房间没有 instanceColor。
// 垫子的底面贴着实际的承托面（石板顶 PAVING_TOP、竹林禅修场地面 MEDITATION_FIELD_TOP）往下埋 2 mm，不同厚度不按固定顶高放。
export { cushionLayout, CUSHION_RADIUS } from '../shared/cushions.js';
const MONK_CUSHION=new THREE.Color(.84,.19,.25); // 乘在大殿 C 款的棉麻色上 = 绛红，和僧人的袈裟同一色系（temple-front#146）
export const PAVING_TOP=.025; // 殿、讲堂地上石板的顶面（下面 paving 那一块 .02 厚、中心 y .015）
export function createCushions(scene,world,{anisotropy=1}={}){
  const layout=cushionLayout(world),meshes=[],kits=new Map();
  // 一款一份：几何、贴图、材质（同款的区域共用）
  const kit=(key,support)=>{
    if(!kits.has(key)){
      const geo=cushionGeometry(key,support),map=cushionTexture(key,{anisotropy});
      kits.set(key,{geo,map,material:new THREE.MeshLambertMaterial({color:0xffffff,map})});
    }
    return kits.get(key);
  };
  const matrix=new THREE.Matrix4();
  for(const region of layout){
    const key=styleForRegion(region),{geo,material}=kit(key,region.open?MEDITATION_FIELD_TOP:PAVING_TOP);
    const mesh=new THREE.InstancedMesh(geo,material,region.points.length);
    mesh.name='Meditation cushions '+region.id;mesh.userData.cushions=region.points;mesh.userData.room=region.id;mesh.userData.style=key; // 点到第几个（instanceId）就是 points 的第几个（#344）
    for(const [i,p] of region.points.entries()){matrix.makeRotationY(p.yaw).setPosition(p.x,0,p.z);mesh.setMatrixAt(i,matrix);if(isMonkCushion(world,p.key))mesh.setColorAt(i,MONK_CUSHION);} // 方形的边对着佛座 / 讲坛；高度在几何里
    mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.castShadow=false;
    scene.add(mesh);meshes.push(mesh);
  }
  // 佛前礼拜垫（amzzoo/temple#359）：3 个长方形的垫子（F 款，尺寸就是共享的 MAT_SIZE），点到第几个（instanceId）就是 matLayout 的第几个
  const matPoints=matLayout(world);
  const matMesh=matPoints.length?new THREE.InstancedMesh(kit('F',PAVING_TOP).geo,kit('F',PAVING_TOP).material,matPoints.length):null;
  if(matMesh){
    matMesh.name='Worship mats';matMesh.userData.mats=matPoints;matMesh.userData.room='hall';matMesh.userData.style='F';
    for(const [i,m] of matPoints.entries()){matrix.makeRotationY(m.yaw).setPosition(m.x,0,m.z);matMesh.setMatrixAt(i,matrix);}
    matMesh.instanceMatrix.needsUpdate=true;matMesh.computeBoundingSphere();matMesh.receiveShadow=true;matMesh.castShadow=false;
    scene.add(matMesh);
  }
  // 大殿外面看殿里的蒲团只画成扁盒子（新院落的屋顶不剖开，远看分不出来）：编号、占地、顶面高度都不变
  let farMat=null
  return {layout,meshes,mats:matMesh,styles:kits,
    distanceLOD(eye,on){
      for(const mesh of meshes){
        if(mesh.userData.style!=='C')continue
        const kit=kits.get('C')
        const distant=on&&eye.z>world.regions.hall.door.z+8
        if(distant&&!farMat)farMat=new THREE.BoxGeometry(.88,.065,.88).translate(0,PAVING_TOP+.065*.5-.002,0)
        mesh.geometry=distant?farMat:kit.geo
      }
    },
    setAnisotropy(n){for(const {map} of kits.values())if(map.anisotropy!==Math.max(1,n)){map.anisotropy=Math.max(1,n);map.needsUpdate=true;}},
    dispose(){
      farMat?.dispose();
      for(const mesh of meshes){scene.remove(mesh);mesh.dispose();}
      if(matMesh){scene.remove(matMesh);matMesh.dispose();}
      for(const {geo,map,material} of kits.values()){geo.dispose();map.dispose();material.dispose();} // 每款的共用资源只放一次
      kits.clear();
    }};
}

export function buildTemple(scene,options=null,surfaces=null,progressive=false) {
  style=options;
  fitModels(WORLD);
  let variation=options?.variation.on?options.variation.strength:0,viewer,indoor=options?.indoorShade?.on??true;
  // 在殿里剖开屋顶：镜头看不到屋顶；室内遮光（amzzoo/temple#74）开着的时候，屋顶照样挡太阳（换上 SHADOW_ONLY），殿里是暗的
  const cutaway=(mesh,poly)=>{
    if(viewer?.keepRoof&&mesh.userData.replacedRoof){
      const was=mesh.visible
      mesh.visible=false
      return was
    }
    const inside=!viewer?.keepRoof&&Boolean(viewer)&&inPolygon(viewer.x,viewer.z,poly);
    const shadowOnly=inside&&indoor,was=mesh.visible;
    mesh.visible=!inside||indoor;
    if(shadowOnly&&mesh.material!==SHADOW_ONLY){mesh.userData.material=mesh.material;mesh.material=SHADOW_ONLY;}
    else if(!shadowOnly&&mesh.material===SHADOW_ONLY)mesh.material=mesh.userData.material;
    return was!==mesh.visible;
  };
  const mat=surfaces?.material('stone')||flatMaterial();
  const objects={},meshes=[],roofs=[],proxies=new Map(),proxyMaterial=progressive?flatMaterial():null;
  const glow=new THREE.MeshBasicMaterial({color:STONE.flame});
  let leafFallback=null,leafCards=null,leafRange=options?.treeCards?.distance??36;
  // 菩提树的叶片卡片：镜头 leafRange 米内每团三张，更远每团两张（照样是贴图；维护者 2026-12-03，#74：远处不换成没有贴图的树冠）。
  // 张数变了就回传 true，静态投影跟着重画
  const leafNear=eye=>{
    if(!leafCards)return false;
    const near=!eye||Math.hypot(eye.x-leafFallback.position.x,eye.z-leafFallback.position.z)<=leafRange;
    const count=near?leafCards.userData.full:leafCards.userData.far;
    if(count===leafCards.count)return false;
    leafCards.count=count;return true;
  };
  // 竹林精舍的竹叶、禅修场两旁的树冠（#74：所有树都要有贴图）：有图集就画贴图卡片（竹叶图集、整棵树的图集），
  // 没有图集（关掉树木贴图、图集做不出来）才画原来的纯色叶团；要用的时候才建，换了就放掉旧的
  const grovePuffs=groveFoliage(WORLD,{density:options?.bamboo?(options.bamboo.on?options.bamboo.density:0):1});
  for(const [key,poly] of Object.entries(WORLD.blocks))if(/^bamboo\d+$/.test(key)){
    const c=center(poly);for(const f of bambooClumpPlan(poly).puffs)grovePuffs.bamboo.push({...f,x:f.x+c.x,z:f.z+c.z});
  }
  const hasGrove=grovePuffs.bamboo.length+grovePuffs.trees.length>0;
  let groveCards=[],groveFallback=null,groveKey;
  function setGrove(atlases){
    for(const m of groveCards){scene.remove(m);m.geometry.dispose();m.material.dispose();m.dispose();}
    groveCards=[];
    if(atlases){
      if(groveFallback){scene.remove(groveFallback);groveFallback.geometry.dispose();groveFallback.material.dispose();groveFallback=null;}
      if(grovePuffs.bamboo.length)groveCards.push(createPuffCards(atlases.bamboo,grovePuffs.bamboo,{seed:302}));
      // 整棵树的图集（树干在图下方三分之一）：卡片从地面立起，图上的树干正好接着几何的树干
      if(grovePuffs.trees.length)groveCards.push(createPuffCards(atlases.tree,grovePuffs.trees.map(t=>({x:t.x,y:3.9,z:t.z,w:7,h:7.8,color:0xe6ead8})),{faces:3,seed:24}));
      for(const m of groveCards){m.userData.groveLeaves=true;scene.add(m);}
    }else if(!groveFallback){
      groveFallback=new THREE.Mesh(join([...puffShapes(grovePuffs.bamboo),...puffShapes(grovePuffs.trees.map(t=>({...t,detail:1})))]),flatMaterial());
      groveFallback.castShadow=true;groveFallback.receiveShadow=true;groveFallback.userData.groveLeaves=true;scene.add(groveFallback);
    }
  }
  let lastEye=null;
  function add(mesh){meshes.push(mesh);scene.add(mesh);}
  // atlases：{leaf, tree, bamboo}（effects.js 的 createFoliageAtlases）或 null；只给一张贴图就是菩提树的叶片
  function setFoliage(atlases){
    const texture=atlases?.isTexture?atlases:atlases?.leaf??null;
    const key=atlases&&!atlases.isTexture&&atlases.bamboo&&atlases.tree?atlases:null;
    if(hasGrove&&key!==groveKey){groveKey=key;setGrove(key);}
    if(!leafFallback||(leafCards?.material.map??null)===texture)return;
    if(leafCards){
      scene.remove(leafCards);
      leafCards.geometry.dispose();leafCards.material.dispose();leafCards.dispose();
      leafCards=null;
    }
    leafFallback.visible=!texture;
    if(texture){
      leafCards=createBodhiCards(texture);
      leafCards.position.copy(leafFallback.position);
      scene.add(leafCards);
      leafNear(lastEye);
    }
  }
  for(const [key,poly] of Object.entries(WORLD.blocks)){
    const c=WORLD.objects[key]||center(poly);
    if(key==='bodhi'){
      if(options){
        const base=join(bodhiBase());
        base.translate(c.x,0,c.z);
        addStatic({kind:'wood',geometry:worldUV(base)});
        leafFallback=new THREE.Mesh(join(bodhiLeaves()),flatMaterial());
        leafFallback.position.set(c.x,0,c.z);
        leafFallback.castShadow=true;leafFallback.receiveShadow=true;
        scene.add(leafFallback);
      }else {
        const geometry=worldUV(bodhi());
        geometry.translate(c.x,0,c.z);
        addStatic({kind:'stone',geometry});
      }
    }else if(WORLD.objects[key]&&MODELS[key]){
      const mesh=new THREE.Mesh(worldUV(MODELS[key]()),mat);
      mesh.position.set(c.x,0,c.z);
      mesh.userData.object=key;mesh.castShadow=true;mesh.receiveShadow=true;
      add(mesh);objects[key]=mesh;
    }
  }
  // 石柱油灯（#73 第 3 步）：墙顶、栏柱上的那几盏和石头一起合批；所有火焰合成一个 mesh（一次 draw）
  for(const t of lampTops(WORLD)){const geometry=worldUV(lampTop());geometry.translate(t.x,t.y,t.z);addStatic({kind:'stone',geometry});}
  {
    const flames=lampFlames(WORLD);
    if(flames.length){
      const flame=new THREE.Mesh(merge(flames.map((f)=>part(new THREE.ConeGeometry(.055,.17,6),STONE.flame,{x:f.x,y:f.y,z:f.z}))),glow);
      flame.userData.lampFlames=flames.length;add(flame);
    }
  }
  function prepare(record){
    const geometry=record.geometry||new THREE.BufferGeometry();
    if(record.attributes){
      for(const [name,array] of Object.entries(record.attributes)){
        geometry.setAttribute(name,new THREE.BufferAttribute(array,name==='uv'?2:3));
      }
      geometry.computeBoundingSphere();
    }
    const mesh=new THREE.Mesh(geometry,surfaces?.material(record.kind)||mat);
    mesh.castShadow=record.kind!=='paving';mesh.receiveShadow=true;
    varyGeometry(geometry,variation);
    return {mesh,roof:record.roof,strength:variation};
  }
  function addStatic(record){commit([prepare(record)]);}
  function commit(staged,job){
    for(const {mesh,roof,strength} of staged){
      if(strength!==variation)varyGeometry(mesh.geometry,variation);
      if(roof){
        mesh.userData.replacedRoof=roof==='hall'||roof==='lecture2'
        const poly=WORLD.regions[roof].poly;
        cutaway(mesh,poly);
        roofs.push({mesh,poly});
      }
      add(mesh);
    }
    const proxy=job&&proxies.get(job.id);
    if(proxy){scene.remove(proxy);proxy.geometry.dispose();proxies.delete(job.id);}
  }
  const cushions=options?createCushions(scene,WORLD,{anisotropy:options.anisotropy?.on?Math.round(options.anisotropy.samples):1}):null;
  const jobs=geometryJobs(WORLD);
  for(const job of jobs){
    if(!progressive||job.id==='entrance'){
      for(const record of buildGeometryJob(WORLD,job,options))addStatic(record);
    }else{
      const proxy=makeProxy(WORLD,job,proxyMaterial);
      if(proxy){scene.add(proxy);proxies.set(job.id,proxy);}
    }
  }
  if(hasGrove&&!options){groveKey=null;setGrove(null);} // 没有画质设定（测试、简单画面）：照旧画纯色叶团
  return {
    objects,glow,setFoliage,prepare,commit,cushions,
    // 现在画面上挡视线的建筑（墙、柱、屋顶；照当下显示：在殿里剖开的屋顶不算）：点远处的蒲团时判断有没有被挡住（amzzoo/temple#344）
    occluders:()=>[...meshes.filter(m=>m.visible&&m.material!==SHADOW_ONLY&&!m.userData.lampFlames),...proxies.values()],
    jobs:progressive?jobs.filter(job=>job.id!=='entrance'):[],
    update(nextViewer,eye=nextViewer){
      viewer=nextViewer;lastEye=eye;
      cushions?.distanceLOD(eye,viewer?.keepRoof);
      let changed=leafNear(eye);
      for(const {mesh,poly} of roofs)changed=cutaway(mesh,poly)||changed;
      return changed; // 屋顶藏起来或露出来：投影跟着变
    },
    configure(next){
      cushions?.setAnisotropy(next.anisotropy?.on?Math.round(next.anisotropy.samples):1); // 坐垫贴图跟着画质的各向异性（three 会再限到显卡上限）
      leafRange=next.treeCards?.distance??leafRange;leafNear(lastEye);
      const nextIndoor=next.indoorShade?.on??true;
      if(nextIndoor!==indoor){indoor=nextIndoor;for(const {mesh,poly} of roofs)cutaway(mesh,poly);}
      const strength=next.variation.on?next.variation.strength:0;
      if(strength===variation)return;
      variation=strength;
      for(const mesh of meshes)if(!mesh.userData.lampFlames)varyGeometry(mesh.geometry,variation);
    },
    // 竹林的叶子现在是什么（测试、?debug 用）：cards = 贴图卡片的张数，fallback = 纯色叶团有没有画
    groveLeaves:()=>({puffs:grovePuffs.bamboo.length,trees:grovePuffs.trees.length,cards:groveCards.reduce((n,m)=>n+m.count,0),textured:groveCards.length>0,fallback:!!groveFallback}),
    dispose(){
      cushions?.dispose();
      setFoliage(null);
      for(const m of groveCards){scene.remove(m);m.geometry.dispose();m.material.dispose();m.dispose();}
      if(groveFallback){scene.remove(groveFallback);groveFallback.geometry.dispose();groveFallback.material.dispose();}
      if(leafFallback){scene.remove(leafFallback);leafFallback.geometry.dispose();leafFallback.material.dispose();}
      for(const mesh of proxies.values()){scene.remove(mesh);mesh.geometry.dispose();}
      proxyMaterial?.dispose();
      for(const mesh of meshes){
        scene.remove(mesh);
        mesh.geometry.dispose(); // 火焰（userData.lampFlames）也是自己合出来的一份，一起放掉
      }
      glow.dispose();
      if(!surfaces)mat.dispose();
    },
  };
}

// 搬砖（amzzoo/temple#367）：工地上的砖照服务器的真实块数（S.bricks.count）一块一块叠：每层 6 × 10，最多 S.bricks.cap 块；
// 抱着砖的人（p.b，服务器说了才算）胸前画一块。都是一个 InstancedMesh，只有数目变了、或有人抱着走动才更新
export function createBricks(scene, S, world, heightAt = () => 0) {
  const geo = box(BRICK.l, BRICK.h, BRICK.w), mat = new THREE.MeshLambertMaterial({ color: STONE.brick });
  const CAP = 300, CARRY = 256;
  const stack = new THREE.InstancedMesh(geo, mat, CAP), held = new THREE.InstancedMesh(geo, mat, CARRY);
  for (const m of [stack, held]) { m.count = 0; m.frustumCulled = false; m.castShadow = true; scene.add(m); }
  stack.name = 'Brick site stack'; held.name = 'Carried bricks';
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), yaw = new Map();
  let shown = -1;
  function layStack() {
    const site = world.objects?.bricksite, n = site ? Math.min(CAP, S.bricks?.count | 0) : 0;
    if (n === shown) return; shown = n;
    // 照工地的地基沿四边砌（#367 实景反馈：工地画满占地）；没有占地的（测试用的小地图）当 3.2 × 2.4
    const { w, d } = siteInner(world.blocks?.bricksite ? extent(world.blocks.bricksite) : { w: 3.2, d: 2.4 });
    const y0 = (site ? heightAt(site.x, site.z) : 0) + 0.08;
    for (let k = 0; k < n; k++) {
      const b = brickSlot(k, w, d);
      q.setFromAxisAngle(up, b.turn ? Math.PI / 2 : 0);
      m4.compose(v.set(site.x + b.x, y0 + BRICK.h / 2 + b.course * (BRICK.h + 0.004), site.z + b.z), q, one); stack.setMatrixAt(k, m4);
    }
    stack.count = n; stack.instanceMatrix.needsUpdate = true;
  }
  function update(now) {
    layStack();
    const visible = S.status === 'live' || S.status === 'demo' || S.status === 'watch';
    let n = 0;
    if (visible) for (const [id, p] of S.people) {
      if (!(p.b > 0) || p.leaving || p.sitting || n >= CARRY) { if (!(p.b > 0)) yaw.delete(id); continue; }
      const c = posAt(p, now), ex = p.dx - c.x, ez = p.dz - c.z;
      if (Math.hypot(ex, ez) > 0.02) yaw.set(id, facing(ex, ez));
      const a = yaw.get(id) ?? 0;
      q.setFromAxisAngle(up, a);
      m4.compose(v.set(c.x + Math.sin(a) * 0.3, heightAt(c.x, c.z) + 0.82, c.z + Math.cos(a) * 0.3), q, one); // 胸前、双手的高度
      held.setMatrixAt(n++, m4);
    }
    if (n !== held.count || n) { held.count = n; held.instanceMatrix.needsUpdate = true; }
    if (yaw.size > S.people.size * 2) for (const id of yaw.keys()) if (!S.people.has(id)) yaw.delete(id);
    return { stack: stack.count, held: n };
  }
  return { update, dispose() { for (const m of [stack, held]) { scene.remove(m); m.dispose(); } geo.dispose(); mat.dispose(); } };
}
