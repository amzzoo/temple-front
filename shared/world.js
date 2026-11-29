// 静山寺 · 寺院地图（#73：参考那烂陀寺放大）。纯函数，服务器、浏览器、测试共用；rules.js 用它产生 WORLD。
// 单位：米；x 向东，z 向南（山门那边），大殿在 z 负方向（北）。布局草图在 #73。
//
// 由北到南：
//   大殿（区域）：42 × 28，门朝南，殿里坐几百人（蒲团数是后台设定 seats）
//   香炉、灯台：大殿门前
//   中轴大道：宽 16；两旁是院落（courts 座，后台设定），西、东、西、东……往南排
//     每座院落 24 × 26：朝大道的门、露天中庭，最里面是讲堂（区域，8 × 14，门朝中庭）
//   钟楼、佛塔：院落南边
//   石栏：中间留 16 米的开口
//   露天说法场：56 × 40，北边是讲座和菩提树（院子，照"最近 k 人"，不是区域）
//   山门（塔门）：最南边；入寺的位置在门内
//
// blocks：走不进去的地方（已经含人物半径的余量），画面在每个障碍的占地上画东西（scene3d/temple.js）。
// regions：殿和讲堂的范围和门（#75 区域化用）：{ poly, door: { x, z, w, nx, nz } }，(nx, nz) 是门朝外的方向。
export const box = (x, z, hx, hz) => [[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]];
export const ring = (x, z, rx, rz, n) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [+(x + Math.cos(a) * rx).toFixed(2), +(z + Math.sin(a) * rz).toFixed(2)]; });
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export const COURTS = 4;      // 院落数的默认值（后台设定 courts）
const WALL = 0.4;             // 墙的半宽（含人物半径的余量）
export const HALL = { x0: -21, x1: 21, z0: -74, z1: -46, door: 12 };
export const AVENUE = 8;      // 大道的半宽
export const COURT = { w: 24, d: 26, gap: 6, door: 6, lecture: 8, lectureDoor: 5, x0: 10 }; // x0：院落离中轴最近的那面墙
const ASSEMBLY = { hw: 28, d: 40 };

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
  const C = COURT, rows = Math.ceil(courts / 2), zTop = H.z1 + 12;
  for (let i = 0; i < courts; i++) {
    const side = i % 2 === 0 ? -1 : 1, row = Math.floor(i / 2);
    const z0 = zTop + row * (C.d + C.gap), z1 = z0 + C.d, zc = (z0 + z1) / 2;
    const xin = side * C.x0, xout = side * (C.x0 + C.w);       // 靠大道的墙、最外面的墙
    const xl = side * (C.x0 + C.w - C.lecture);                // 讲堂的内墙
    const [xa, xb] = side < 0 ? [xout, xin] : [xin, xout];
    const n = i + 1;
    add(`court${n}N`, wallZ(z0, xa, xb));
    add(`court${n}S`, wallZ(z1, xa, xb));
    add(`court${n}Out`, wallX(xout, z0, z1));
    add(`court${n}Gate`, wallX(xin, z0, z1, [[zc - C.door / 2, zc + C.door / 2]]));            // 朝大道的门
    add(`lecture${n}Wall`, wallX(xl, z0, z1, [[zc - C.lectureDoor / 2, zc + C.lectureDoor / 2]])); // 讲堂朝中庭的门
    add(`lecture${n}Seat`, box(side * (C.x0 + C.w - WALL - 1.2), zc, 1.2, 1.2));                // 讲坛（#76 讲经师坐在这里），贴着墙，不留走不出来的缝
    const [lx0, lx1] = side < 0 ? [xout, xl] : [xl, xout];
    // lecture：讲坛的中心（y 是讲坛的高度）；yaw 是讲经师面向的方向 atan2(dx, dz)（0 = 朝南 +z），面向讲堂的门（#76）
    const sx = side * (C.x0 + C.w - WALL - 1.2);
    regions[`lecture${n}`] = { poly: rect(lx0, z0, lx1, z1), door: { x: xl, z: zc, w: C.lectureDoor, nx: -side, nz: 0 }, lecture: { x: sx, y: 0.7, z: zc, yaw: Math.atan2(-side, 0) } };
  }

  // 院落南边：钟楼（西）、佛塔（东）；再往南是石栏
  const zCourtEnd = rows ? zTop + rows * (C.d + C.gap) - C.gap : zTop;
  const zBell = zCourtEnd + 6;
  objects.bell = { x: -16, z: zBell, reach: 3.6 };
  blocks.bell = box(-16, zBell, 2.2, 2.2);
  blocks.stupa = ring(16, zBell, 2.6, 2.6, 12);
  const zRail = zBell + 6, xSite = C.x0 + C.w + 6;          // 寺的东西边界
  add('railW', wallZ(zRail, -xSite, -AVENUE));
  add('railE', wallZ(zRail, AVENUE, xSite));

  // 露天说法场：北边是讲座和菩提树
  const A = ASSEMBLY, zA = zRail + 2;
  blocks.dais = box(0, zA + 2.5, 4, 1.8);
  blocks.bodhi = ring(-8, zA + 2.5, 1.0, 1.0, 8);           // 菩提树的树干和树下的小石栏
  const zS = zA + A.d + 6;                                   // 寺的南边界（山门）
  blocks.gateL = box(-3, zS - 0.6, 0.45, 0.45);
  blocks.gateR = box(3, zS - 0.6, 0.45, 0.45);
  // 大道两旁的石灯笼（每 16 米一对）
  for (let z = H.z1 + 14, k = 1; z < zRail - 2; z += 16, k++) { blocks[`lanternL${k}`] = box(-AVENUE + 0.6, z, 0.35, 0.35); blocks[`lanternR${k}`] = box(AVENUE - 0.6, z, 0.35, 0.35); }

  return {
    walk: rect(-xSite, H.z0, xSite, zS),
    spawn: { x: 0, z: zS - 4, r: 1.5 },
    objects, blocks, regions,
    // 给画面和压测用的几个位置
    zones: { hall: { x0: H.x0 + 1, x1: H.x1 - 1, z0: H.z0 + 8, z1: H.z1 - 1 }, assembly: { x0: -A.hw, x1: A.hw, z0: zA + 5, z1: zA + A.d }, avenue: { x0: -AVENUE, x1: AVENUE, z0: H.z1 + 2, z1: zRail - 1 } },
    courts,
  };
}
