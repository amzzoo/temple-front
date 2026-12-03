// 静山寺 · 竹林精舍的地图（#414 多地图 V1，#511 照 V6 原型移植）：和那烂陀寺（shared/world.js）是两张独立的地图，同一台服务器、同一个 Room（每张图一份 MapState）。
// 格式和 buildWorld() 一样：walk（可走范围）、blocks（障碍，已含人物半径的余量）、objects（可以点的物件）、regions、zones、spawn（到达点）。
// 布局照 V6 原型 bambooScene()（experiment/78-hybrid-rendering 的 experiments/temple-prototype/v6.html）：南边是 +z。
//   地面约 108×118 米；南山门（z=44）进来，中轴小径往北；左右两口池（各 16×22）、池北各一座亭；
//   池间一座小桥；北边开阔的禅修场（44×35，zones.assembly），最北一座佛像亭；两侧和南北是密竹林。
// 外围的密竹林、两侧微微抬起的地势只画在画面上：可走范围的边界就是竹林边，不一丛一丛算碰撞（#511）。
// 可走范围里另有几丛竹（CLUMPS，沿用首版的竹丛样子和碰撞），放在山门内两旁和佛像亭两旁，竹林前后有层次（维护者 2026-12-02 13:47：保留现有风格）。
// - spawn：从那烂陀寺传送过来的到达点（南山门内）。
// - objects.toNalanda：回那烂陀寺的入口（站在旁边点「前往」，送 go{map: 'nalanda'}；物件的 to 是目的地）。
// 没有菜园、落叶、工地：这张图的 MapState 不建那些状态，快照也不带（#414 审计第 6 点）。
import { box, ring } from './world.js';

export const BAMBOO_ID = 'bamboo';
export const GROUND = { hw: 54, hd: 59 };                 // 画面上地面的半宽、半深（米），竹林种到这里
const HW = 22, Z0 = -53, Z1 = 50;                          // 可走范围：两侧到竹林边，北到佛像亭后面，南到山门外
export const GATE_Z = 44;                                  // 南山门
export const PONDS = { W: { x: -13, z: 13, w: 16, d: 22 }, E: { x: 13, z: 13, w: 16, d: 22 } };
export const PAVILIONS = { W: { x: -13, z: -1 }, E: { x: 13, z: -1 }, N: { x: 0, z: -48 } }; // 亭：平台 10×7，四根柱子在 (±4, ±2.6)
export const POST = [4, 2.6];
export const STATUE = { x: 0, z: -48 };                    // 佛像亭里的佛像
// 可走范围里的竹丛 [x, z, 半径]：不挡中轴、池边、亭和禅修场
export const CLUMPS = [
  [-15, 30, 1.8], [15, 30, 1.8], [-10, 36, 1.4], [10, 35, 1.4], [-19, 41, 1.5], [19, 40, 1.5],
  [-17, -50, 1.6], [17, -50, 1.6], [-11, -51, 1.3], [11, -51, 1.3],
];

// 北边禅修场的蒲团（#511，维护者 2026-12-03「竹林精舍也要加上铺垫」：禅修的蒲团，不是铺石板）：
// 面向佛像亭（朝北，-z）；第一排离佛像约 7 米（亭前留拜佛的空地），往南 8 排、排距 2.2 米；
// 中轴留 6 米宽的走道（第一列离中线 3 米），每边 6 列、列距 2 米（|x| ≤ 13）：两侧到竹林边、南边到池亭（z > -25）都留空，不铺满。
export const MEDITATION = Object.freeze({ x: 0, z: -41, fx: 0, fz: -1, rows: 8, rowGap: 2.2, aisle: 3, perSide: 6, colGap: 2 });

export function buildBamboo() {
  const blocks = {}, objects = {};
  // 两口池：水不能走；池边、踏石、中轴小径都能走
  for (const [k, p] of Object.entries(PONDS)) blocks[`pond${k}`] = box(p.x, p.z, p.w / 2, p.d / 2);
  // 三座亭：四根柱子各是一个小障碍，亭里可以走进去
  for (const [k, p] of Object.entries(PAVILIONS)) {
    for (const [sx, sz, n] of [[-1, -1, 'WN'], [1, -1, 'EN'], [1, 1, 'ES'], [-1, 1, 'WS']]) blocks[`pavilion${k}${n}`] = box(p.x + sx * POST[0], p.z + sz * POST[1], 0.35, 0.35);
  }
  CLUMPS.forEach(([x, z, r], i) => { blocks[`bamboo${i}`] = ring(x, z, r, r, 10); });
  // 佛像和佛座
  blocks.statue = ring(STATUE.x, STATUE.z, 1.4, 1.4, 12);
  // 南山门的两根门柱，从门洞（宽约 4 米）进出
  for (const s of [-1, 1]) blocks[`gate${s < 0 ? 'W' : 'E'}`] = box(s * 2.7, GATE_Z, 0.95, 1.0);
  // 回那烂陀寺的入口：山门内东侧的一块石碑（障碍很小，站在旁边点）
  objects.toNalanda = { x: 5, z: 41, reach: 2.4, to: 'nalanda' }; // to：传送到哪一张地图（服务器照它判断，#414）
  blocks.toNalanda = box(5, 41, 0.5, 0.3);
  return {
    map: BAMBOO_ID,
    walk: [[-HW, Z0], [HW, Z0], [HW, Z1], [-HW, Z1]],
    spawn: { x: 0, z: 39, r: 1.5 },
    objects, blocks, regions: {},
    cushionFields: { meditation: MEDITATION },   // 开放场地的蒲团：不是 AOI 房间，大家都看得到（shared/cushions.js）
    zones: {
      assembly: { x0: -HW, x1: HW, z0: -45.5, z1: -10.5 },  // 北边的禅修场：人多时站这里（demo、压测、地面压平都用 assembly）
      pondW: { x0: -22, x1: -4, z0: 1, z1: 25 }, pondE: { x0: 4, x1: 22, z0: 1, z1: 25 },
      pavilionW: { x0: -18, x1: -8, z0: -4.5, z1: 2.5 }, pavilionE: { x0: 8, x1: 18, z0: -4.5, z1: 2.5 },
      shrine: { x0: -5, x1: 5, z0: -51.5, z1: -44.5 },
    },
    courts: 0,
  };
}
