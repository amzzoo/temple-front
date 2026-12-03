// 静山寺 · 实体蒲团（#344，V1 布局来自 temple-front#16 的 public/scene3d/temple.js）：纯几何，服务器、画面、测试共用一份。
// - 蒲团是大殿、讲堂和开放禅修场（竹林精舍北边，#511）固定的静坐位置，不是入寺的座位（Room.seat 的容量和它无关），蒲团数也不绑定 SEATS。
// - 坐标取整到公分：服务器的位置是公分精度（r2），走到蒲团就正好落在这个坐标上，用 cushionAt 直接查得到（O(1)）。
// - yaw：坐在上面的人面向哪里（atan2(dx, dz)，0 = 朝 +z）：背对门、面向殿里的佛座或讲堂的讲坛；同一个房间的人朝向一样。
// 不依赖浏览器、不依赖 three.js。
export const CUSHION_RADIUS = 0.44;

const extent = (poly) => { const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]); return { w: Math.max(...xs) - Math.min(...xs), d: Math.max(...zs) - Math.min(...zs) }; };
const center = (poly) => ({ x: poly.reduce((s, p) => s + p[0], 0) / poly.length, z: poly.reduce((s, p) => s + p[1], 0) / poly.length });
const cm = (v) => Math.round(v * 100);
export const cushionKey = (x, z) => `${cm(x)},${cm(z)}`;

const layouts = new WeakMap();
// 每个有蒲团的房间或开放场地一项：{ id, c, w, d, points: [{ key, x, z, yaw, row, col, side, room }], open? }（同一份 world 只算一次）
// 房间：world.regions 里的 hall、lectureN（门口往里排）；开放场地：world.cushionFields（open: true，room 是场地名，不是 AOI 区域）
export function cushionLayout(world) {
  let out = layouts.get(world);
  if (out) return out;
  out = [];
  const obstacles = Object.values(world.blocks).map((poly) => ({ ...center(poly), ...extent(poly) }));
  for (const [id, r] of Object.entries(world.regions ?? {})) {
    if (id !== 'hall' && !/^lecture\d+$/.test(id)) continue;
    const { w, d } = extent(r.poly), c = center(r.poly), { x, z, nx, nz } = r.door;
    const tx = -nz, tz = nx, depth = Math.abs(nx) * w + Math.abs(nz) * d;
    const half = (Math.abs(tx) * w + Math.abs(tz) * d) / 2;
    const hall = id === 'hall', points = [], maxDepth = hall ? depth - 7.5 : depth - 3.1;
    for (let row = 0, dist = hall ? 3.2 : 1.6; dist <= maxDepth; row++, dist += hall ? 2.4 : 2) {
      for (const side of [-1, 1]) for (let col = 0, t = hall ? 3 : 2.7; t <= half - 1.5; col++, t += 2) {
        const px = cm(x - nx * dist + tx * side * t) / 100, pz = cm(z - nz * dist + tz * side * t) / 100;
        const margin = CUSHION_RADIUS + 0.30;
        if (obstacles.some((b) => Math.abs(px - b.x) < b.w / 2 + margin && Math.abs(pz - b.z) < b.d / 2 + margin)) continue;
        points.push({ key: cushionKey(px, pz), x: px, z: pz, yaw: Math.atan2(-nx, -nz), row, col, side, room: id });
      }
    }
    if (points.length) out.push({ id, c, w, d, points });
  }
  // 开放场地上的蒲团（#511 竹林精舍的禅修场，维护者 2026-12-03）：没有墙、不是 AOI 房间（regions），由地图明写 world.cushionFields。
  // 每一项：{ x, z：第一排中间（最靠近佛像那排），fx, fz：坐的人面向哪里（单位向量），rows, rowGap：往后几排、排距，
  //          aisle：中轴走道半宽（第一列离中线多远），perSide, colGap：每边几列、列距 }。排法和大殿一样：两边对称、留中轴、避开障碍。
  for (const [id, f] of Object.entries(world.cushionFields ?? {})) {
    const tx = -f.fz, tz = f.fx, points = [];
    for (let row = 0; row < f.rows; row++) {
      const dist = row * f.rowGap;
      for (const side of [-1, 1]) for (let col = 0; col < f.perSide; col++) {
        const t = f.aisle + col * f.colGap;
        const px = cm(f.x - f.fx * dist + tx * side * t) / 100, pz = cm(f.z - f.fz * dist + tz * side * t) / 100;
        const margin = CUSHION_RADIUS + 0.30;
        if (obstacles.some((b) => Math.abs(px - b.x) < b.w / 2 + margin && Math.abs(pz - b.z) < b.d / 2 + margin)) continue;
        points.push({ key: cushionKey(px, pz), x: px, z: pz, yaw: Math.atan2(f.fx, f.fz), row, col, side, room: id });
      }
    }
    if (!points.length) continue;
    const xs = points.map((p) => p.x), zs = points.map((p) => p.z);
    const w = Math.max(...xs) - Math.min(...xs), d = Math.max(...zs) - Math.min(...zs);
    out.push({ id, c: { x: (Math.max(...xs) + Math.min(...xs)) / 2, z: (Math.max(...zs) + Math.min(...zs)) / 2 }, w, d, points, open: true });
  }
  Object.freeze(out);
  layouts.set(world, out);
  return out;
}

const indexes = new WeakMap();
// 正好站在某个蒲团上（公分一样）就回那个蒲团，不然 null
export function cushionAt(world, x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  let idx = indexes.get(world);
  if (!idx) { idx = new Map(); for (const r of cushionLayout(world)) for (const p of r.points) idx.set(p.key, p); indexes.set(world, idx); }
  return idx.get(cushionKey(x, z)) ?? null;
}

// 佛前礼拜垫（#359 维护者 2026-12-01：首版 3 个；佛像不能点，垫子可以点）：大殿中间走道的尽头、佛座正前方并排，面向佛像。
// 离佛座正面 MAT_GAP 米，留给三拜往前伏下；两边离最近的蒲团（x ±3）还有空隙。站在垫子上礼拜就占着它，礼拜做完自然放掉（Room.act）
export const MAT_SPACING = 1.9, MAT_GAP = 2.6, MAT_SIZE = Object.freeze({ w: 0.8, d: 1.5 });
const mats = new WeakMap();
export function matLayout(world) {
  let out = mats.get(world);
  if (out) return out;
  const a = world.blocks?.altar;
  out = [];
  if (a) {
    const xs = a.map((p) => p[0]), zs = a.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, z = cm(Math.max(...zs) + MAT_GAP) / 100;
    for (const i of [-1, 0, 1]) { const x = cm(cx + i * MAT_SPACING) / 100; out.push({ key: 'mat:' + cushionKey(x, z), x, z, yaw: Math.atan2(0, -1), room: 'hall', n: i + 2 }); }
  }
  Object.freeze(out);
  mats.set(world, out);
  return out;
}
// 正好站在某个礼拜垫上（公分一样）就回那个垫子，不然 null
export function matAt(world, x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  const k = 'mat:' + cushionKey(x, z);
  return matLayout(world).find((m) => m.key === k) ?? null;
}
