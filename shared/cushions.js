// 静山寺 · 实体蒲团（#344，V1 布局来自 temple-front#16 的 public/scene3d/temple.js）：纯几何，服务器、画面、测试共用一份。
// - 蒲团是大殿、讲堂里固定的静坐位置，不是入寺的座位（Room.seat 的容量和它无关），蒲团数也不绑定 SEATS。
// - 坐标取整到公分：服务器的位置是公分精度（r2），走到蒲团就正好落在这个坐标上，用 cushionAt 直接查得到（O(1)）。
// - yaw：坐在上面的人面向哪里（atan2(dx, dz)，0 = 朝 +z）：背对门、面向殿里的佛座或讲堂的讲坛；同一个房间的人朝向一样。
// 不依赖浏览器、不依赖 three.js。
export const CUSHION_RADIUS = 0.44;

const extent = (poly) => { const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]); return { w: Math.max(...xs) - Math.min(...xs), d: Math.max(...zs) - Math.min(...zs) }; };
const center = (poly) => ({ x: poly.reduce((s, p) => s + p[0], 0) / poly.length, z: poly.reduce((s, p) => s + p[1], 0) / poly.length });
const cm = (v) => Math.round(v * 100);
export const cushionKey = (x, z) => `${cm(x)},${cm(z)}`;

const layouts = new WeakMap();
// 每个有蒲团的房间一项：{ id, c, w, d, points: [{ key, x, z, yaw, row, col, side }] }（同一份 world 只算一次）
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
