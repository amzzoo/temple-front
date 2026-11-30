// 静山寺 · 时辰（#30：时辰）。纯函数：给一个钟点（0–24，访客当地时间），回传天色、光线、灯笼亮度、星星。
// 不碰 three.js、不碰 DOM：测试可以直接用。只做时辰，不做季节（DECISIONS #30）。
// 座标和 rules.WORLD 一样：x 向东，z 向山门（南），y 朝上。

// 一天里的几个关键时刻；中间照比例渐变，过了午夜接回开头
// sky 天空 / fog 远处的雾 / hemiSky、hemiGround 天光和地面反光的颜色 / hemi 天光强度
// weatherDay 独立的天气昼夜混合系数（保留旧版天色曲线；不随环境补光改变）。
// sun 太阳（晚上是月亮）的颜色 / sunI 强度 / glow 灯笼亮度（0–1）/ stars 星星（0–1）
export const KEYS = [
  [0,    { sky: 0x0d1424, fog: 0x0d1424, hemiSky: 0x5a6a8c, hemiGround: 0x1c1a20, hemi: 0.85, weatherDay: 0, sun: 0x9fb2d6, sunI: 0.40, glow: 1, stars: 1 }],
  [4.5,  { sky: 0x141c30, fog: 0x141c30, hemiSky: 0x5d6c8f, hemiGround: 0x1e1c22, hemi: 0.9, weatherDay: 0.041666666666666664, sun: 0x9fb2d6, sunI: 0.40, glow: 1, stars: 0.9 }],
  [5.75, { sky: 0x5e5f7d, fog: 0x6a6478, hemiSky: 0x9a90a8, hemiGround: 0x3a302c, hemi: 0.9, weatherDay: 0.2916666666666667, sun: 0xf0a878, sunI: 0.5, glow: 0.7, stars: 0.2 }],
  [6.75, { sky: 0xd99a78, fog: 0xd9a888, hemiSky: 0xf3c9a8, hemiGround: 0x5a4636, hemi: 1.2, weatherDay: 0.5416666666666666, sun: 0xffb27a, sunI: 1.0, glow: 0.2, stars: 0 }],
  [9,    { sky: 0xa9c2d8, fog: 0xb4c6d4, hemiSky: 0xeef2f6, hemiGround: 0x5b5346, hemi: 1.6, weatherDay: 0.875, sun: 0xfff1dc, sunI: 1.4, glow: 0, stars: 0 }],
  [12.5, { sky: 0x9fbcd6, fog: 0xadc2d2, hemiSky: 0xf4f7fa, hemiGround: 0x5e5648, hemi: 1.75, weatherDay: 1, sun: 0xfffaf0, sunI: 1.6, glow: 0, stars: 0 }],
  [16,   { sky: 0xa8b8c6, fog: 0xb6c0c6, hemiSky: 0xf2ece2, hemiGround: 0x5b5244, hemi: 1.55, weatherDay: 0.8333333333333334, sun: 0xffe6c4, sunI: 1.35, glow: 0, stars: 0 }],
  [17.75,{ sky: 0xd89068, fog: 0xd4987a, hemiSky: 0xf0bfa0, hemiGround: 0x584232, hemi: 1.15, weatherDay: 0.5, sun: 0xff9c60, sunI: 1.0, glow: 0.3, stars: 0 }],
  [18.75,{ sky: 0x4e4a6a, fog: 0x5a5068, hemiSky: 0x8a80a0, hemiGround: 0x30282a, hemi: 0.8, weatherDay: 0.20833333333333334, sun: 0xd88c70, sunI: 0.45, glow: 0.8, stars: 0.3 }],
  [20,   { sky: 0x18203a, fog: 0x1a2038, hemiSky: 0x5f6e92, hemiGround: 0x1e1c22, hemi: 0.9, weatherDay: 0.041666666666666664, sun: 0x9fb2d6, sunI: 0.40, glow: 1, stars: 0.9 }],
];

const lerp = (a, b, k) => a + (b - a) * k;
// 两个颜色（0xRRGGBB）之间渐变
export function mix(c1, c2, k) {
  const r = Math.round(lerp((c1 >> 16) & 255, (c2 >> 16) & 255, k));
  const g = Math.round(lerp((c1 >> 8) & 255, (c2 >> 8) & 255, k));
  const b = Math.round(lerp(c1 & 255, c2 & 255, k));
  return (r << 16) | (g << 8) | b;
}

// 钟点 → 这一刻的天色和光线
export function skyAt(hour) {
  const h = ((hour % 24) + 24) % 24;
  let i = KEYS.length - 1;
  while (i > 0 && KEYS[i][0] > h) i--;
  const [h0, a] = KEYS[i], [h1raw, b] = KEYS[(i + 1) % KEYS.length];
  const h1 = h1raw <= h0 ? h1raw + 24 : h1raw;          // 最后一个接回午夜后的第一个
  const k = (((h < h0 ? h + 24 : h) - h0) / (h1 - h0)) || 0;
  const out = {};
  for (const key of Object.keys(a)) out[key] = /^(sky|fog|hemiSky|hemiGround|sun)$/.test(key) ? mix(a[key], b[key], k) : lerp(a[key], b[key], k);
  return out;
}

// 太阳（白天）或月亮（晚上）从哪个方向照过来：单位向量，指向光源
// 白天 6 点从东边升起、12 点最高（偏南）、18 点在西边落下；晚上用固定的月光方向
export function sunDir(hour) {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5.5 && h <= 18.5) {
    const t = (h - 6) / 12 * Math.PI;                   // 0 = 东，π = 西
    const x = Math.cos(t), y = Math.max(0.08, Math.sin(t) * 0.85), z = 0.35; // 稍微偏南（山门那一侧）
    const n = Math.hypot(x, y, z);
    return { x: x / n, y: y / n, z: z / n };
  }
  const n = Math.hypot(-0.4, 0.8, 0.45);
  return { x: -0.4 / n, y: 0.8 / n, z: 0.45 / n };
}
