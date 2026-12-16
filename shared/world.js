// 静山寺 · 寺院地图（#73：参考那烂陀寺放大）。纯函数，服务器、浏览器、测试共用；rules.js 用它产生 WORLD。
// 单位：米；x 向东，z 向南（山门那边），大殿在 z 负方向（北）。布局草图在 #73。
//
// 由北到南：
//   大殿（区域）：42 × 28，门朝南，殿里坐几百人（蒲团数是后台设定 seats）
//   香炉、灯台：大殿门前
//   中轴大道：宽 16；两旁是院落（courts 座，后台设定），西、东、西、东……往南排
//     每座院落 24 × 26：朝大道的门、露天中庭，最里面是讲堂（区域，最北一排的两间 13 × 26，其余 8 × 26，门朝中庭）
//   钟楼、佛塔：院落南边
//   石栏：中间留 16 米的开口
//   露天说法场：56 × 40，北边是讲座和菩提树（院子，照"最近 k 人"，不是区域）
//   山门（塔门）：最南边；入寺的位置在门内
//
// blocks：走不进去的地方（已经含人物半径的余量），画面在每个障碍的占地上画东西（scene3d/temple.js）。
// regions：殿和讲堂的范围和门（#75 区域化用）：{ poly, door: { x, z, w, nx, nz } }，(nx, nz) 是门朝外的方向。
import { GARDEN } from './garden.js';
import { SWEEP } from './sweep.js';

export const box = (x, z, hx, hz) => [[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]];
export const ring = (x, z, rx, rz, n) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [+(x + Math.cos(a) * rx).toFixed(2), +(z + Math.sin(a) * rz).toFixed(2)]; });
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export const COURTS = 4;      // 院落数的默认值（后台设定 courts）
const WALL = 0.4;             // 墙的半宽（含人物半径的余量）
export const HALL = { x0: -21, x1: 21, z0: -74, z1: -46, door: 12 };
export const AVENUE = 8;      // 大道的半宽
export const STUPA_BAND = 6;  // 西南主塔外侧的地面比寺的西边界多扩几米（#360）
export const COURT = { w: 24, d: 26, gap: 5, door: 6, lecture: 8, deep: 5, lectureDoor: 5, x0: 28 }; // x0：院落离中轴最近的那面墙；deep：最北一排的两间讲堂往外多深几米（8 → 13，各 50 个座位；temple-front#143）
const ASSEMBLY = { hw: 28, d: 40 };
const GROVE = [[9.4, -36.3], [17.6, -40.3], [24.1, -28.7], [11.5, -25], [18.7, -20.5], [8.8, -13.8], [23.4, -9.7], [10.6, -2.6], [19.1, 5.5], [9.3, 10.6]];

// 一面直墙（x 或 z 固定），中间可以留一个门：gaps = [[from, to], ...]
function wallX(x, z0, z1, gaps = []) { return splitWall(z0, z1, gaps).map(([a, b]) => box(x, (a + b) / 2, WALL, (b - a) / 2)); }
function wallZ(z, x0, x1, gaps = []) { return splitWall(x0, x1, gaps).map(([a, b]) => box((a + b) / 2, z, (b - a) / 2, WALL)); }
function splitWall(a, b, gaps) {
  const out = []; let at = a;
  for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0])) { if (g0 > at) out.push([at, g0]); at = Math.max(at, g1); }
  if (b > at) out.push([at, b]);
  return out.filter(([p, q]) => q - p > 0.05);
}

export function buildWorld({ courts = COURTS } = {}) {
  courts = Math.max(0, Math.floor(courts));
  const blocks = {}, regions = {}, objects = {};
  const add = (name, polys) => { (Array.isArray(polys[0][0]) ? polys : [polys]).forEach((p, i) => { blocks[i ? `${name}_${i}` : name] = p; }); };

  // 大殿：北墙就是寺的北边界，东西两面墙，南墙中间是门
  const H = HALL;
  add('hallW', wallX(H.x0, H.z0, H.z1));
  add('hallE', wallX(H.x1, H.z0, H.z1));
  add('hallS', wallZ(H.z1, H.x0, H.x1, [[-H.door / 2, H.door / 2]]));
  add('altar', box(0, H.z0 + 4, 4, 2.2));             // 佛座（佛像在 #74）
  regions.hall = { poly: rect(H.x0, H.z0, H.x1, H.z1), door: { x: 0, z: H.z1, w: H.door, nx: 0, nz: 1 } };

  // 大殿门前：香炉、灯台
  objects.burner = { x: 0, z: H.z1 + 7, reach: 2.6 };
  blocks.burner = box(0, H.z1 + 7, 0.9, 0.9);
  objects.lampstand = { x: -7, z: H.z1 + 6, reach: 2.8 };
  blocks.lampstand = box(-7, H.z1 + 6, 1.7, 0.7);

  // 院落：西、东、西、东……；第 r 排的北墙在 zTop + r × (d + gap)
  const C = COURT, rows = Math.ceil(courts / 2), zTop = H.z1 - 2; // 第一排北墙（#73 第 1 步：三排中心 z −35 / −4 / 27，照那烂陀原型）
  for (let i = 0; i < courts; i++) {
    const side = i % 2 === 0 ? -1 : 1, row = Math.floor(i / 2);
    const z0 = zTop + row * (C.d + C.gap), z1 = z0 + C.d, zc = (z0 + z1) / 2;
    const extra = i < 2 ? C.deep : 0;
    const xin = side * C.x0, xout = side * (C.x0 + C.w + extra);       // 靠大道的墙、最外面的墙
    const xl = side * (C.x0 + C.w - C.lecture);                // 讲堂的内墙
    const [xa, xb] = side < 0 ? [xout, xin] : [xin, xout];
    const n = i + 1;
    add(`court${n}N`, wallZ(z0, xa, xb));
    add(`court${n}S`, wallZ(z1, xa, xb));
    add(`court${n}Out`, wallX(xout, z0, z1));
    add(`court${n}Gate`, wallX(xin, z0, z1, [[zc - C.door / 2, zc + C.door / 2]]));            // 朝大道的门
    add(`lecture${n}Wall`, wallX(xl, z0, z1, [[zc - C.lectureDoor / 2, zc + C.lectureDoor / 2]])); // 讲堂朝中庭的门
    add(`lecture${n}Seat`, box(side * (C.x0 + C.w + extra - WALL - 1.2), zc, 1.2, 1.2));                // 讲坛（#76 讲经师坐在这里），贴着墙，不留走不出来的缝
    const [lx0, lx1] = side < 0 ? [xout, xl] : [xl, xout];
    // lecture：讲坛的中心（y 是讲坛的高度）；yaw 是讲经师面向的方向 atan2(dx, dz)（0 = 朝南 +z），面向讲堂的门（#76）
    const sx = side * (C.x0 + C.w + extra - WALL - 1.2);
    regions[`lecture${n}`] = { poly: rect(lx0, z0, lx1, z1), door: { x: xl, z: zc, w: C.lectureDoor, nx: -side, nz: 0 }, lecture: { x: sx, y: 0.7, z: zc, yaw: Math.atan2(-side, 0) } };
  }

  // 院落南边：钟楼（西）、佛塔（东）；再往南是石栏
  // 没有院落时照 #415 以前的位置（H.z1 + 12）：第一排北墙往北移了以后，0 个院落的钟和佛塔会贴着大殿南墙，绕塔的圈撞墙（temple-front#45 审计）
  const zCourtEnd = rows ? zTop + rows * (C.d + C.gap) - C.gap : H.z1 + 12;
  const zBell = zCourtEnd + 6;
  // 钟楼搬到东边（原来佛塔的位置）；佛塔搬到西南（#73 第 2 步，见下面）
  objects.bell = { x: 16, z: zBell, reach: 3.6 };
  blocks.bell = box(16, zBell, 2.2, 2.2);
  const zRail = zBell + 6, xSite = C.x0 + C.w + C.deep + 6;   // 寺的东西边界
  // 西南主塔外侧（#360 维护者 12-03 实景反馈）：石栏以南的地面往西多扩 STUPA_BAND 米，佛塔西边能走的地方从 4 米宽成 10 米宽；
  // 西边的石栏跟着延长到新的边上，挡住扩出来的那一块和北边院落之间的角
  const xWest = xSite + STUPA_BAND;
  add('railW', wallZ(zRail, -xWest, -AVENUE));
  add('railE', wallZ(zRail, AVENUE, xSite));

  // 露天说法场：北边是讲座和菩提树
  const A = ASSEMBLY, zA = zRail + 2;
  blocks.dais = box(0, zA + 2.5, 4, 1.8);
  blocks.bodhi = ring(-8, zA + 2.5, 1.0, 1.0, 8);           // 菩提树的树干和树下的小石栏
  // 公共菜园（#366）：说法场东边的空地（x 28..40，不进说法场），两排菜畦、中间走道，北头一口水缸。
  // 布局是 ChatGPT 在 #366 用这几个函数实际跑过的（courts 0..12 都从山门走得到、点对点都有路）
  const zG = zA + 5;
  // 西南主塔（#73 第 2 步，参考那烂陀 Temple No. 3）：说法场西边、砖堆以西，12 m 见方（画面是约 18 m 高的阶梯砖塔，temple-front#55）。
  // 绕塔的圈半径照占地推（约 9.7 m），院落数 0–12 都整圈可走、从山门走得到（#73 量过）
  blocks.stupa = box(-48, zA + 14, 6, 6);
  // 绕塔的柱子（#360 实景反馈）：立在佛塔东边、台阶前面（朝说法场，远处看得到），点它选绕几圈。
  // 离绕塔的圈（半径 6√2 + 1.2 ≈ 9.69 米，前端 circuit.js 照佛塔占地推）再往外 1.5 米：绕完站在圈上的起点，和柱子分开；前端照柱子的方向定起点
  blocks.circuitpost = box(-48 + 6 * Math.SQRT2 + 1.2 + 1.5, zA + 14, 0.4, 0.4);
  for (let i = 0; i < GARDEN.plots; i++) {
    const x = i % 2 ? 36.2 : 31.8, z = zG + 7 + 6 * (i >> 1);
    objects[`plot${i}`] = { x, z, reach: 2.6 };
    blocks[`plot${i}`] = box(x, z, 1.25, 2.1);
  }
  objects.well = { x: 34, z: zG + 1.5, reach: 2.2 };          // 水井（#369）：菜园南头，到水缸约 28 米
  blocks.well = ring(34, zG + 1.5, 0.9, 0.9, 10);
  objects.tank = { x: 34, z: zG + 30, reach: 2.2 };
  blocks.tank = ring(34, zG + 30, 0.8, 0.8, 10);
  // 打扫落叶（#368）：几处固定的落叶，都在本来就走得到的地上（不是障碍，不改能不能走）：
  // 菩提树西边、南边，大殿门前两边，钟楼和佛塔的南边。院落数不管多少都是这 6 处
  [[-11.5, zA + 2.5], [-8, zA + 6], [-4.5, H.z1 + 5], [4.5, H.z1 + 5], [-12, zBell + 4.5], [12, zBell + 4.5]].slice(0, SWEEP.spots)
    .forEach(([x, z], i) => { objects[`leaf${i}`] = { x, z, reach: 2.2 }; });
  // 搬砖（#367）：说法场西边、和东边的菜园分开（ChatGPT 在 #367 01:26 实测的位置，courts 0..12 都走得到）。砖堆和工地都是矮的障碍
  objects.brickpile = { x: -34, z: zG + 4.5, reach: 2.2 };
  blocks.brickpile = box(-34, zG + 4.5, 1.0, 0.7);
  objects.bricksite = { x: -34, z: zG + 20, reach: 2.4 };
  blocks.bricksite = box(-34, zG + 20, 1.6, 1.2);
  const zS = zA + A.d + 6;                                   // 寺的南边界（山门）
  blocks.gateL = box(-4.8, zS - 0.6, 0.45, 0.45); // 塔门 9.6 m 宽（#73 第 2 步，原型）
  blocks.gateR = box(4.8, zS - 0.6, 0.45, 0.45);
  // 往竹林精舍的入口（#414 多地图）：山门内东边的一块石碑，站在旁边送 go{map: 'bamboo'}。to：传送到哪一张地图（服务器照它判断）
  objects.toBamboo = { x: 9, z: zS - 3, reach: 2.4, to: 'bamboo' };
  blocks.toBamboo = box(9, zS - 3, 0.5, 0.3);
  // 大道两旁的石灯笼（每 16 米一对）
  for (let z = H.z1 + 14, k = 1; z < zRail - 2; z += 16, k++) { blocks[`lanternL${k}`] = box(-AVENUE + 0.6, z, 0.35, 0.35); blocks[`lanternR${k}`] = box(AVENUE - 0.6, z, 0.35, 0.35); }

  // 大道和院落之间的林荫树（temple-front#143）：避开石灯笼、落叶堆、院落的门；东边那一排错开一点，不和西边对称。院落少、寺院短的时候只种到钟楼以北，不压到石栏和说法场
  GROVE.forEach(([x, z], i) => {
    if (z > zBell - 4) return;
    blocks[`shadeTreeW${i}`] = box(-x, z, 0.79, 0.79);
    blocks[`shadeTreeE${i}`] = box(x + 0.72, z + 1.06, 0.79, 0.79);
  });
  return {
    walk: [[-xSite, H.z0], [xSite, H.z0], [xSite, zS], [-xWest, zS], [-xWest, zRail], [-xSite, zRail]], // 石栏以南往西多一块（#360）
    spawn: { x: 0, z: zS - 4, r: 1.5 },
    objects, blocks, regions,
    // 给画面和压测用的几个位置
    zones: { hall: { x0: H.x0 + 1, x1: H.x1 - 1, z0: H.z0 + 8, z1: H.z1 - 1 }, assembly: { x0: -A.hw, x1: A.hw, z0: zA + 5, z1: zA + A.d }, avenue: { x0: -AVENUE, x1: AVENUE, z0: H.z1 + 2, z1: zRail - 1 } },
    courts,
  };
}
