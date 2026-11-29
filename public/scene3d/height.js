// 地势轻微起伏（#73，维护者 2026-11-27："寺院各地稍有高低，不要整个寺院是一张绝对平面"）。纯函数，不碰 three.js，测试直接用。
// 只有画面用：服务器、碰撞、寻路、区域、协议都照旧是平面，x / z 由服务器说了算；关掉（平地对照）只是画法不同，大家的位置关系一样。
// heightAt(x, z) = 压平的权重 × 幅度 × (大范围缓坡 + 局部起伏)：
//   大范围：两层低频噪声（约 56 m、27 m，第二层转了角度，看不出方格），石板路跟着它走；
//   局部：约 9 m 的小起伏，只在自然泥土上（石板路两边 1.6–4 m 渐变到没有），单块石板只有毫米级的变化；
//   压平：建筑、墙、物件（WORLD.blocks）、殿和讲堂（regions）、说法场和殿里（zones）、山门、物件周围和地图边缘是平的（高度 0），
//         离开 APRON 米以后在 RAMP 米内平顺接过去（smoothstep）。建筑、台基、门口都不用跟着改。
// 事先在 CELL 米的格子上算好，取值用双线性内插（每帧每人一次也便宜）；格子外是 0。
export const RELIEF_VERSION = 1; // 形状改了就加 1（#133 预生成几何的缓存键要带它）
export const APRON = 1.5, RAMP = 10, CELL = 1;
export const PATH_HALF = 1.6; // 中轴石板路的半宽（paving.js 的铺装宽约 3.15 m）

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// 值噪声：整数格点上的伪随机值，五次曲线内插；结果约在 -1..1
function hash(i, j, s) { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967295 * 2 - 1; }
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
export function valueNoise(x, z, s = 0) {
  const i = Math.floor(x), j = Math.floor(z), u = fade(x - i), v = fade(z - j);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const ROT = [Math.cos(0.9), Math.sin(0.9)];
export function rawRelief(x, z) {
  const rx = x * ROT[0] - z * ROT[1], rz = x * ROT[1] + z * ROT[0];
  const big = 0.65 * valueNoise(x / 56 + 3.1, z / 56 - 7.4, 1) + 0.35 * valueNoise(rx / 27, rz / 27, 2);
  const local = valueNoise(rx / 9 + 11, rz / 9, 3);
  return { big, local };
}

// 点到线段 / 多边形的距离（多边形里面是 0）
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const t = L ? Math.min(1, Math.max(0, ((px - ax) * dx + (pz - az) * dz) / L)) : 0;
  return Math.hypot(px - ax - t * dx, pz - az - t * dz);
}
function inside(x, z, poly) { let yes = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) yes = !yes; } return yes; }
function edgeDist(x, z, poly) { let m = Infinity; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) m = Math.min(m, segDist(x, z, poly[j][0], poly[j][1], poly[i][0], poly[i][1])); return m; }
const polyDist = (x, z, poly) => (inside(x, z, poly) ? 0 : edgeDist(x, z, poly));
const rectPoly = (r) => [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]];
const bbox = (poly) => ({ x0: Math.min(...poly.map((p) => p[0])), x1: Math.max(...poly.map((p) => p[0])), z0: Math.min(...poly.map((p) => p[1])), z1: Math.max(...poly.map((p) => p[1])) });

// 要压平的地方：多边形（建筑、殿、讲堂、说法场）和圆（山门、物件周围）
export function flatFeatures(world) {
  const polys = [...Object.values(world.blocks || {}), ...Object.values(world.regions || {}).map((r) => r.poly)];
  for (const k of ['hall', 'assembly']) if (world.zones?.[k]) polys.push(rectPoly(world.zones[k]));
  const circles = [];
  if (world.spawn) circles.push({ x: world.spawn.x, z: world.spawn.z, r: world.spawn.r + 2 });
  for (const o of Object.values(world.objects || {})) circles.push({ x: o.x, z: o.z, r: o.reach || 0 });
  return { polys: polys.map((p) => ({ p, b: bbox(p) })), circles };
}
// 离最近的压平处多远（只看 RAMP 米以内的，远的不用算）
export function flatDistance(x, z, world, f = flatFeatures(world)) {
  if (!inside(x, z, world.walk)) return 0;
  let d = Math.min(RAMP, edgeDist(x, z, world.walk)); // 地图边缘；RAMP 米以外都一样（完全起伏），远的多边形不用看
  for (const { p, b } of f.polys) {
    if (x < b.x0 - d || x > b.x1 + d || z < b.z0 - d || z > b.z1 + d) continue;
    d = Math.min(d, polyDist(x, z, p)); if (d === 0) return 0;
  }
  for (const c of f.circles) d = Math.min(d, Math.max(0, Math.hypot(x - c.x, z - c.z) - c.r));
  return d;
}
// 石板路上没有局部起伏（north：殿门的 z，石板从那里往南铺到地图边缘）
export const pathWeight = (x, z, north) => (z < north ? 1 : smooth(PATH_HALF, PATH_HALF + 2.4, Math.abs(x)));

// 起伏本身（不经过格子），测试拿来对照
export function exactHeight(x, z, world, height, f = flatFeatures(world), north = world.regions?.hall?.door.z ?? -Infinity) {
  if (!(height > 0)) return 0;
  const m = smooth(APRON, RAMP, flatDistance(x, z, world, f)); if (m === 0) return 0;
  const { big, local } = rawRelief(x, z);
  return m * height * (big + 0.25 * local * pathWeight(x, z, north));
}

// 画面用：on / height 是前台的设定（effects-config 的 relief）。关掉或幅度 0 就是平地（at 一律回传 0）
export function createRelief(world, { on = true, height = 0.6 } = {}) {
  const h = on ? Math.max(0, +height || 0) : 0;
  const key = `${RELIEF_VERSION}:${h}`;
  if (!h) return { on: false, height: 0, key, at: () => 0, max: 0 };
  const b = bbox(world.walk), f = flatFeatures(world), north = world.regions?.hall?.door.z ?? -Infinity;
  const nx = Math.ceil((b.x1 - b.x0) / CELL) + 1, nz = Math.ceil((b.z1 - b.z0) / CELL) + 1, g = new Float32Array(nx * nz);
  let max = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const v = exactHeight(b.x0 + i * CELL, b.z0 + j * CELL, world, h, f, north); g[j * nx + i] = v; max = Math.max(max, Math.abs(v)); }
  function at(x, z) {
    const u = (x - b.x0) / CELL, v = (z - b.z0) / CELL;
    if (!(u >= 0 && v >= 0 && u <= nx - 1 && v <= nz - 1)) return 0;
    const i = Math.min(nx - 2, Math.floor(u)), j = Math.min(nz - 2, Math.floor(v)), s = u - i, t = v - j, k = j * nx + i;
    return (g[k] * (1 - s) + g[k + 1] * s) * (1 - t) + (g[k + nx] * (1 - s) + g[k + nx + 1] * s) * t;
  }
  return { on: true, height: h, key, at, max, box: b }; // box：有起伏的范围，外面 at() 都是 0（点地面只在里面走，#259）
}

// 地面的三角形切细（最长边对半切，直到每条边都不超过 maxEdge）：同一条边两边的三角形切出来的点一样（只看边长），不会有裂缝。
// tri：不带索引的三角形顶点 [x, y, z, x, y, z, …]；回传同样格式。
export function subdivide(tri, maxEdge) {
  const out = [], m2 = maxEdge * maxEdge;
  const d2 = (ax, ay, az, bx, by, bz) => (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2;
  function cut(ax, ay, az, bx, by, bz, cx, cy, cz) {
    const ab = d2(ax, ay, az, bx, by, bz), bc = d2(bx, by, bz, cx, cy, cz), ca = d2(cx, cy, cz, ax, ay, az);
    if (ab <= m2 && bc <= m2 && ca <= m2) { out.push(ax, ay, az, bx, by, bz, cx, cy, cz); return; }
    // 切最长的那条边（一样长时照 ab、bc、ca 的顺序），新的两个三角形照原来的绕向
    if (ab >= bc && ab >= ca) { const mx = (ax + bx) / 2, my = (ay + by) / 2, mz = (az + bz) / 2; cut(ax, ay, az, mx, my, mz, cx, cy, cz); cut(mx, my, mz, bx, by, bz, cx, cy, cz); }
    else if (bc >= ca) { const mx = (bx + cx) / 2, my = (by + cy) / 2, mz = (bz + cz) / 2; cut(bx, by, bz, mx, my, mz, ax, ay, az); cut(mx, my, mz, cx, cy, cz, ax, ay, az); }
    else { const mx = (cx + ax) / 2, my = (cy + ay) / 2, mz = (cz + az) / 2; cut(cx, cy, cz, mx, my, mz, bx, by, bz); cut(mx, my, mz, ax, ay, az, bx, by, bz); }
  }
  for (let i = 0; i + 8 < tri.length; i += 9) cut(tri[i], tri[i + 1], tri[i + 2], tri[i + 3], tri[i + 4], tri[i + 5], tri[i + 6], tri[i + 7], tri[i + 8]);
  return new Float32Array(out);
}

// 点地面走路（geom.js 的 groundHit 用）：光线和起伏的地面第一次交在哪里。
// 原来先和 y = 0 交、再照那里的高度修正几次：低视角、起伏大时不收敛，会偏好几米（#219：俯角 0.12、起伏 2 米偏 8 米）。
// 现在照高度的范围（-max 到 max）只看光线在那一段的部分，每 step 米走一步，碰到第一个"光线在地面以下"的地方，再对半找交点。
// box：有起伏的范围（createRelief 的 box）；外面是平的 y = 0，直接算，只在 box 里面走（#259 Codex：几乎水平的光线原来要走几百万步）
export function reliefHit(o, d, at, max = 2, step = 0.25, box = null) {
  if (!(d.y < -1e-6)) return null;
  const f = (t) => o.y + d.y * t - at(o.x + d.x * t, o.z + d.z * t); // 光线比地面高多少
  const pt = (t) => ({ x: o.x + d.x * t, z: o.z + d.z * t });
  let a = Math.max(0, (max - o.y) / d.y); // 在这之前光线比最高的地面还高
  let end = (-max - o.y) / d.y; if (!(end > 0)) return null; // 光线到了最低的地面以下：一定交过了
  const tp = -o.y / d.y; // 和外面平的地面（y = 0）交在哪里
  if (box) {
    let tin = 0, tout = Infinity;
    for (const [p, v, lo, hi] of [[o.x, d.x, box.x0, box.x1], [o.z, d.z, box.z0, box.z1]]) {
      if (Math.abs(v) < 1e-12) { if (p < lo || p > hi) { tin = Infinity; break; } continue; }
      const t0 = (lo - p) / v, t1 = (hi - p) / v;
      tin = Math.max(tin, Math.min(t0, t1)); tout = Math.min(tout, Math.max(t0, t1));
    }
    if (tp > 0 && (tp < tin || tin > tout)) return pt(tp); // 进 box 之前（或根本不经过 box）就碰到外面平的地面
    a = Math.max(a, tin); end = Math.min(end, tout);
    if (a > end) return pt(tp); // box 里面那一段光线都比地面高：出了 box 才碰到平的地面
  }
  const dt = step / Math.hypot(d.x, d.y, d.z);
  let b = a;
  if (f(a) > 0) {
    for (;;) { b = Math.min(end, a + dt); if (f(b) <= 0 || b >= end) break; a = b; }
    if (box && f(b) > 0) return pt(Math.max(tp, b)); // 走出 box 还没碰到：外面是平的
    for (let i = 0; i < 30 && b - a > 1e-5; i++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; }
  }
  return pt(b);
}
