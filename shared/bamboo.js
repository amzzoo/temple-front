// 静山寺 · 竹林精舍的地图（#414 多地图 V1）：和那烂陀寺（shared/world.js）是两张独立的地图，同一台服务器、同一个 Room（每张图一份 MapState）。
// 格式和 buildWorld() 一样：walk（可走范围）、blocks（障碍，已含人物半径的余量）、objects（可以点的物件）、regions、zones、spawn（到达点）。
// 首版简朴：一片竹林围起来的空地，南边进来；西边一口小池、东边一座小亭，竹丛散在四周，留出几条清幽的小径。具体布局等实景验收再调。
// - spawn：从那烂陀寺传送过来的到达点（南门内）。
// - objects.toNalanda：回那烂陀寺的入口（站在旁边点「前往」，送 go{map: 'nalanda'}；物件的 to 是目的地）。
// 没有菜园、落叶、工地：这张图的 MapState 不建那些状态，快照也不带（#414 审计第 6 点）。
import { box, ring } from './world.js';

export const BAMBOO_ID = 'bamboo';
const HW = 30, HD = 30;                                   // 可走范围的半宽、半深（米）

// 竹丛的位置和大小（米）：围着空地，留出南门、通往池边和亭子的小径
const CLUMPS = [
  [-24, -24, 2.2], [-12, -26, 2.0], [0, -27, 2.4], [13, -25, 2.0], [24, -23, 2.2],
  [-26, -10, 2.0], [26, -9, 2.1], [-26, 6, 2.2], [26, 7, 2.0],
  [-22, 20, 2.0], [-11, 24, 1.8], [11, 24, 1.8], [22, 20, 2.0],
  [-6, -12, 1.4], [8, -14, 1.5], [-2, 10, 1.3],
];

export function buildBamboo() {
  const blocks = {}, objects = {};
  CLUMPS.forEach(([x, z, r], i) => { blocks[`bamboo${i}`] = ring(x, z, r, r, 10); });
  // 小池（西边）：水不能走；池边是静坐看水的地方
  blocks.pond = ring(-14, -2, 5, 3.6, 16);
  // 小亭（东边）：四根柱子各是一个小障碍，亭子中间可以走进去
  for (const [dx, dz] of [[-2.2, -2.2], [2.2, -2.2], [2.2, 2.2], [-2.2, 2.2]]) blocks[`pavilion${dx > 0 ? 'E' : 'W'}${dz > 0 ? 'S' : 'N'}`] = box(15 + dx, -2 + dz, 0.35, 0.35);
  // 回那烂陀寺的入口：南门旁边的一块石碑（障碍很小，站在旁边点）
  objects.toNalanda = { x: 4, z: 26, reach: 2.4, to: 'nalanda' }; // to：传送到哪一张地图（服务器照它判断，#414）
  blocks.toNalanda = box(4, 26, 0.5, 0.3);
  return {
    map: BAMBOO_ID,
    walk: [[-HW, -HD], [HW, -HD], [HW, HD], [-HW, HD]],
    spawn: { x: 0, z: 24, r: 1.5 },
    objects, blocks, regions: {},
    zones: { grove: { x0: -20, x1: 20, z0: -20, z1: 18 }, pond: { x0: -20, x1: -8, z0: -7, z1: 3 }, pavilion: { x0: 13, x1: 17, z0: -4, z1: 0 } },
    courts: 0,
  };
}
