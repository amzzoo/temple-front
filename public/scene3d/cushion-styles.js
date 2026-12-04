// 静山寺 · 坐垫 V5.1 的四款外观（amzzoo/temple#344，维护者 2026-12-04 14:01「就用bcdf吧 上线」，规格 7413746601）
// - 只是画法：布局、占用、朝向照旧是 shared/cushions.js（服务器同一份），这里只决定每个区域的垫子长什么样。
// - 照 ChatGPT 的 V5.1 独立原型移植形状与织纹，**不移植它的 Canvas 2D 逐三角绘制**（原型卡就是因为那个）：
//   每款一份静态 BufferGeometry（顶面 8×8 格 128 个三角形 + 两圈侧面 128 个，不画底面）和一张 512² 程序贴图，
//   由 temple.js 的 InstancedMesh 一个区域一次画完；没有逐帧生成、逐帧更新贴图。
// - 贴图用 DataTexture（Node 测试里也能建），颜色已经在贴图里，材质用白色，不再乘原来圆蒲团的四种颜色。
import * as THREE from '../vendor/three.module.min.js';

// 尺寸（米）、颜色（sRGB）、织法。B 讲堂方形草席、C 大殿方形棉麻、D 竹林精舍圆形草编、F 佛前礼拜长方棉麻（A/E/G 不采用）
export const CUSHION_STYLES = Object.freeze({
  B: Object.freeze({ shape: 'square', w: 0.88, l: 0.88, h: 0.024, rgb: [182, 166, 119], weave: 'rush', hem: 13 }),
  C: Object.freeze({ shape: 'square', w: 0.88, l: 0.88, h: 0.065, rgb: [139, 119, 89], weave: 'linen', hem: 9 }),
  D: Object.freeze({ shape: 'round', w: 0.88, l: 0.88, h: 0.065, rgb: [190, 160, 102], weave: 'braid', hem: 0 }),
  F: Object.freeze({ shape: 'square', w: 0.8, l: 1.5, h: 0.05, rgb: [136, 78, 57], weave: 'linen', hem: 9 }),
});
// 哪个区域用哪款：开放场地（world.cushionFields，竹林禅修场）D，大殿 C，讲堂 B；佛前礼拜垫是 F（temple.js 自己指定）
export const styleForRegion = (region) => (region.open ? 'D' : region.id === 'hall' ? 'C' : 'B');

// V5.1 的默认验收参数（7413746601）。长度单位 mm，百分比是 0..100，twist 是度
export const V51 = Object.freeze({ density: 50, contrast: 60, irregular: 20, blur: 0.75, edge: 6, thickness: 13, dent: 7, bevel: 4, twist: 6, spacingVar: 8, macro: 5, gridX: 8, gridZ: 8, corner: 35, sink: 2 });
export const TEXTURE_SIZE = 512, TEXTURE_SEED = 19;

// 一款垫子的几何。support：承托面（石板、地面）实际的顶面高度（世界 y）；底面平，埋进承托面 sink（2 mm），不按固定顶高放
export function cushionGeometry(key, support) {
  const s = CUSHION_STYLES[key];
  if (!s || !Number.isFinite(support)) throw new Error('cushionGeometry: style / support');
  const { w, l, h } = s, nx = V51.gridX, nz = V51.gridZ, R = V51.corner / 1000;
  const base = support - V51.sink / 1000, top = base + h, b = Math.min(0.004, h * 0.46);
  const shrinkX = 1 - 2 * b / w, shrinkZ = 1 - 2 * b / l;
  const pos = [], uv = [], index = [];
  // 平面上的位置：圆形用方变圆的映射；方形照 35 mm 圆角裁掉四角（超出内矩形、离内角超过 r 的拉回到 r）
  function plan(u, v) {
    let bx, bz;
    if (s.shape === 'round') { bx = u * Math.sqrt(1 - v * v / 2) * w / 2; bz = v * Math.sqrt(1 - u * u / 2) * l / 2; }
    else {
      bx = u * w / 2; bz = v * l / 2;
      const ix = w / 2 - R, iz = l / 2 - R, dx = Math.abs(bx) - ix, dz = Math.abs(bz) - iz;
      if (dx > 0 && dz > 0) { const len = Math.hypot(dx, dz); if (len > R) { bx = Math.sign(bx) * (ix + dx * R / len); bz = Math.sign(bz) * (iz + dz * R / len); } }
    }
    const r = Math.max(Math.abs(u), Math.abs(v)), a = Math.atan2(v, u);
    const off = 0.006 * r * r * (0.52 * Math.sin(3 * a + 0.7) + 0.31 * Math.cos(5 * a - 1.2) + 0.17 * Math.sin(7 * a + 2)); // 手工缝的外缘，不是完美的圆、方
    return { x: bx + Math.cos(a) * off, z: bz + Math.sin(a) * off, bx, bz, r };
  }
  function topY(u, v) {
    const wave = 0.5 * Math.sin(3.4 * u + 2 * v + 0.6) + 0.3 * Math.cos(4.6 * v - 1.2 * u) + 0.2 * Math.sin(6 * u - 3 * v);
    const thick = 0.55 * Math.cos(2.5 * u + 3.2 * v) + 0.45 * Math.sin(3.1 * u - 1.4 * v);
    return Math.max(base + 0.006, top + 0.005 * wave + h * 0.13 * thick - 0.007 * Math.exp(-4.5 * (u * u + v * v))); // 中间坐出来的凹
  }
  function texUV(p, u, v) {
    let U = p.bx / (w / 2), V = p.bz / (l / 2);
    const t = V51.twist * Math.PI / 180 * (0.55 * Math.sin(2.1 * u + 1.7 * v) + 0.45 * Math.cos(3.2 * v - 0.8 * u)) * (1 - 0.7 * p.r * p.r); // 织纹轻轻扭，不像印上去的
    const c = Math.cos(t), sn = Math.sin(t);
    [U, V] = [U * c - V * sn, U * sn + V * c];
    return [Math.min(1, Math.max(0, (U + 1) / 2)), Math.min(1, Math.max(0, (V + 1) / 2))];
  }
  // 顶面：(nx+1)×(nz+1) 个点，每格两个三角形，对角线棋盘交替（没有中心扇形）
  const grid = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const u = -1 + 2 * i / nx, v = -1 + 2 * j / nz, p = plan(u, v);
    grid.push({ u, v, p, y: topY(u, v) });
    pos.push(p.x * shrinkX, grid.at(-1).y, p.z * shrinkZ); uv.push(...texUV(p, u, v));
  }
  const at = (i, j) => j * (nx + 1) + i;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = at(i, j), bb = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    if ((i + j) % 2) index.push(a, c, bb, a, d, c); else index.push(a, d, bb, bb, d, c);
  }
  // 外围一圈（逆着顶面三角形的方向走）：平底的外缘 base → 外缘 max(base+2mm, 顶点 − 倒角) → 顶面的边
  const rim = [];
  for (let i = 0; i < nx; i++) rim.push([i, 0]);
  for (let j = 0; j < nz; j++) rim.push([nx, j]);
  for (let i = nx; i > 0; i--) rim.push([i, nz]);
  for (let j = nz; j > 0; j--) rim.push([0, j]);
  const ring0 = pos.length / 3;
  for (const [i, j] of rim) {
    const g = grid[at(i, j)], t = uv.slice(at(i, j) * 2, at(i, j) * 2 + 2);
    pos.push(g.p.x, base, g.p.z); uv.push(...t);
    pos.push(g.p.x, Math.max(base + 0.002, g.y - b), g.p.z); uv.push(...t);
  }
  const n = rim.length;
  for (let k = 0; k < n; k++) {
    const k1 = (k + 1) % n, b0 = ring0 + 2 * k, b1 = ring0 + 2 * k1, m0 = b0 + 1, m1 = b1 + 1;
    const t0 = at(...rim[k]), t1 = at(...rim[k1]);
    index.push(b0, m1, b1, b0, m0, m1, m0, t1, m1, m0, t0, t1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals(); // 平滑法线：顶面和侧面共用边上的点
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  geo.userData = { style: key, base, top, support };
  return geo;
}

// ---- 贴图：每款一张 512² 程序色贴图，固定种子 19；像素算一次就留着（换地图不重算），GPU 贴图每个场景建一次、拆场景时放掉 ----
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// 一串间距：平均 pitch，每段 ±spacingVar% 扰动
function steps(total, pitch, rand) { const out = [0]; while (out.at(-1) < total) out.push(out.at(-1) + pitch * (1 + (rand() * 2 - 1) * V51.spacingVar / 100)); return out; }
function blur(src, n, sigma) {
  if (!(sigma > 0)) return src;
  const r = Math.ceil(sigma * 2.5), k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma))), sum = k.reduce((a, c) => a + c, 0);
  for (let i = 0; i < k.length; i++) k[i] /= sum;
  const tmp = new Float32Array(src.length), out = new Float32Array(src.length), clamp = (v) => (v < 0 ? 0 : v > n - 1 ? n - 1 : v);
  for (let y = 0; y < n; y++) {
    const row = y * n;
    for (let x = 0; x < n; x++) {
      let s = 0;
      if (x >= r && x < n - r) for (let i = -r; i <= r; i++) s += src[row + x + i] * k[i + r];
      else for (let i = -r; i <= r; i++) s += src[row + clamp(x + i)] * k[i + r];
      tmp[row + x] = s;
    }
  }
  for (let y = 0; y < n; y++) for (let i = -r; i <= r; i++) {
    const w = k[i + r], from = clamp(y + i) * n, to = y * n;
    for (let x = 0; x < n; x++) out[to + x] += tmp[from + x] * w;
  }
  return out;
}
// 柔和的大尺度色差（value noise，约 1/5 贴图一格）
function macroNoise(n, rand) {
  const g = 5, cells = Array.from({ length: (g + 1) * (g + 1) }, () => rand() * 2 - 1), out = new Float32Array(n * n), row = new Float32Array(g + 1);
  const ease = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < n; y++) {
    const fy = y / n * g, iy = Math.floor(fy), sy = ease(fy - iy);
    for (let i = 0; i <= g; i++) row[i] = cells[iy * (g + 1) + i] * (1 - sy) + cells[Math.min(g, iy + 1) * (g + 1) + i] * sy;
    for (let x = 0; x < n; x++) { const fx = x / n * g, ix = Math.floor(fx), sx = ease(fx - ix); out[y * n + x] = row[ix] * (1 - sx) + row[ix + 1] * sx; }
  }
  return out;
}
// 亮度图：1 是基色，织纹在上下起伏（对比度在最后统一乘）
function weaveField(s, n, rand) {
  const L = new Float32Array(n * n).fill(1), irr = V51.irregular / 100, dens = 50 / V51.density;
  if (s.weave === 'rush') {
    // 纵向约 8 px 宽的细草带，步距 10 px，草带之间窄深缝；每条草带分段上下交错（短横编织），稀疏的横线
    const xs = steps(n, 10 * dens, rand), seg = 22 * dens, col = new Float32Array(n), seamAt = new Uint8Array(n), toneAt = new Float32Array(n), phaseAt = new Float32Array(n);
    for (let c = 0; c + 1 < xs.length; c++) {
      const x0 = xs[c], x1 = xs[c + 1], tone = (rand() * 2 - 1) * 0.06 * (1 + irr), phase = (c % 2) * seg / 2 + rand() * seg * irr;
      for (let x = Math.floor(x0); x < Math.min(n, Math.ceil(x1)); x++) {
        const t = (x + 0.5 - x0) / (x1 - x0);
        seamAt[x] = t > 0.8 ? 1 : 0; col[x] = t > 0.8 ? 0.62 : 1 - 0.22 * (2 * t / 0.8 - 1) ** 2; toneAt[x] = 1 + tone; phaseAt[x] = phase;
      }
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { // 一行一行写（快）
      const q = y + phaseAt[x], sy = q % seg, end = sy < 1.6 ? 0.8 : 1, over = Math.floor(q / seg) % 2 ? 1.035 : 0.965;
      L[y * n + x] = (seamAt[x] ? col[x] : col[x] * end * over) * toneAt[x];
    }
    for (const y0 of steps(n, 48 * dens, rand)) { const y = Math.floor(y0 + rand() * 6); if (y < n) for (let x = 0; x < n; x++) L[y * n + x] *= 0.86; }
  } else if (s.weave === 'linen') {
    // 纵横布纹，步距 6 px、线宽约 2 px，平纹上下交替；约 4500 个低透明度的细小纤维色点
    const xs = steps(n, 6 * dens, rand), ys = steps(n, 6 * dens, rand), xi = new Int16Array(n), yi = new Int16Array(n), xt = new Float32Array(n), yt = new Float32Array(n);
    for (let c = 0; c + 1 < xs.length; c++) for (let x = Math.floor(xs[c]); x < Math.min(n, Math.ceil(xs[c + 1])); x++) { xi[x] = c; xt[x] = (x + 0.5 - xs[c]) / (xs[c + 1] - xs[c]); }
    for (let c = 0; c + 1 < ys.length; c++) for (let y = Math.floor(ys[c]); y < Math.min(n, Math.ceil(ys[c + 1])); y++) { yi[y] = c; yt[y] = (y + 0.5 - ys[c]) / (ys[c + 1] - ys[c]); }
    const wx = 2 / 6 * (1 + (rand() * 2 - 1) * irr);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const lineX = xt[x] < wx, lineY = yt[y] < wx, up = (xi[x] + yi[y]) % 2;
      let v = 1 + (up ? 0.05 : -0.05) * Math.sin(Math.PI * (up ? xt[x] : yt[y]));
      if (lineX || lineY) v *= lineX && lineY ? 0.8 : 0.88;
      L[y * n + x] = v;
    }
    for (let i = 0; i < 4500; i++) {
      const x = rand() * n, y = rand() * n, a = rand() * Math.PI, len = 1 + rand() * 3, d = (rand() < 0.5 ? -1 : 1) * (0.06 + rand() * 0.08);
      for (let t = 0; t <= len; t += 0.7) { const px = Math.floor(x + Math.cos(a) * t), py = Math.floor(y + Math.sin(a) * t); if (px >= 0 && py >= 0 && px < n && py < n) L[py * n + px] *= 1 + d; }
    }
  } else {
    // 同心草编环，步距 10 px，环间细缝；环上一段一段交错的短纤维（编起来的样子）
    const c = (n - 1) / 2, rs = steps(n, 10 * dens, rand), seg = 12 * dens;
    const ringOf = new Float32Array(rs.length).map(() => (rand() * 2 - 1) * 0.05 * (1 + irr));
    const lut = new Uint16Array(Math.ceil(n * 0.75 * 4) + 1); // r（1/4 px 一格）→ 第几环
    for (let i = 0, k = 0; i < lut.length; i++) { while (k + 1 < rs.length && rs[k + 1] <= i / 4) k++; lut[i] = k; }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = x - c, dy = y - c, r = Math.sqrt(dx * dx + dy * dy), a = Math.atan2(dy, dx);
      let k = lut[Math.floor(r * 4)]; if (k + 1 < rs.length && rs[k + 1] <= r) k++;
      const t = (r - rs[k]) / ((rs[k + 1] ?? rs[k] + 10) - rs[k]), seam = t > 0.82 ? 0.66 : 1, round = 1 - 0.2 * (2 * t / 0.82 - 1) ** 2;
      const along = a * Math.max(r, 1) / seg + k * 0.5, fiber = (Math.floor(along) % 2 ? 0.04 : -0.04) * (1 - Math.abs(2 * (along % 1) - 1) * 0.5);
      L[y * n + x] = (t > 0.82 ? seam : round * (1 + fiber)) * (1 + (ringOf[k] ?? 0));
    }
  }
  // 方形款：低对比的窄滚边 + 很细的缝线（侧面也用边上的像素，所以滚边会包到侧面）
  if (s.hem) {
    const band = s.hem + 1, hemPx = (x, y) => {
      const e = Math.min(x, y, n - 1 - x, n - 1 - y);
      if (e < s.hem) L[y * n + x] = L[y * n + x] * 0.5 + 0.5 * 0.9 * (1 + 0.03 * Math.sin((x + y) * 1.3));
      if (Math.abs(e - s.hem) < 0.6 && (x + y) % 5 < 3) L[y * n + x] *= 0.82;
    };
    for (let y = 0; y < n; y++) {
      if (y < band || y >= n - band) for (let x = 0; x < n; x++) hemPx(x, y);
      else { for (let x = 0; x < band; x++) hemPx(x, y); for (let x = n - band; x < n; x++) hemPx(x, y); }
    }
  }
  return L;
}
const pixelCache = new Map(), fieldCache = new Map();
// 一款的像素（sRGB RGBA，n×n）。同一款只算一次
export function cushionPixels(key, n = TEXTURE_SIZE) {
  const id = key + n;
  if (pixelCache.has(id)) return pixelCache.get(id);
  const s = CUSHION_STYLES[key], fieldId = s.weave + s.hem + ':' + n;
  if (!fieldCache.has(fieldId)) { const rand = rng(TEXTURE_SEED * 131 + fieldId.length * 7 + s.weave.charCodeAt(0)); fieldCache.set(fieldId, { L: blur(weaveField(s, n, rand), n, V51.blur), macro: macroNoise(n, rand) }); }
  const { L, macro } = fieldCache.get(fieldId), k = V51.contrast / 100, m = V51.macro / 100; // C、F 同是棉麻、同样的滚边：织纹算一次，只是颜色不同
  const px = new Uint8ClampedArray(n * n * 4), [r, g, b] = s.rgb; // Clamped：自己会四舍五入、限在 0..255
  for (let i = 0, o = 0; i < n * n; i++, o += 4) { const v = (1 + (L[i] - 1) * k) * (1 + macro[i] * m); px[o] = r * v; px[o + 1] = g * v; px[o + 2] = b * v; px[o + 3] = 255; }
  const out = new Uint8Array(px.buffer);
  pixelCache.set(id, out);
  return out;
}
// 一款的 GPU 贴图：三线性 mipmap；anisotropy 照现有的画质设定（effects 的 anisotropy）
export function cushionTexture(key, { anisotropy = 1, size = TEXTURE_SIZE } = {}) {
  const t = new THREE.DataTexture(cushionPixels(key, size), size, size, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = Math.max(1, anisotropy); t.name = 'cushion-' + key; t.needsUpdate = true;
  return t;
}
