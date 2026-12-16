// 仅作本地画面预览，不改变 Date、Room、冷却或网络消息。
import { skyAt, mix } from './sky.js';

export const WEATHER_TYPES = Object.freeze(['clear', 'overcast', 'rain', 'fog']);
export const DISTANT_MIST = Object.freeze([65, 260]);
const validWeather = (value) => WEATHER_TYPES.includes(value) ? value : 'clear';
const parseHour = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.min(24, n)) % 24 : null;
};

// 夜晚很快过完（temple-front#146，维护者 2026-12-16）：DAWN–DUSK 照访客当地的时间走；当地的长夜换成
// 「minutes 分钟的夜 → 一个白天 → minutes 分钟的夜」，两头都和当地的傍晚、清晨接得上，画面不会跳。0 = 照当地时间、不缩短。
// 纯函数：同一个当地时刻永远是同一个画面，重新载入不会从头来。
export const DAWN = 5.75, DUSK = 18.75;
export function sceneHour(local, minutes) {
  if (!(minutes > 0) || (local >= DAWN && local <= DUSK)) return local;
  const night = 24 - (DUSK - DAWN), n = minutes / 60, u = (local - DUSK + 24) % 24;
  if (2 * n >= night) return local; // 当地的长夜（11 小时）放不下两个这么长的夜：不缩短
  if (u >= n && u <= night - n) return DAWN + (u - n) / (night - 2 * n) * (DUSK - DAWN);
  return (DUSK + (u < n ? u : u - (night - n)) / n * night) % 24;
}

// nightMinutes()：夜晚几分钟过完（后台设定 night.minutes）
export function createEnvironment({ initialHour = null, initialWeather = 'clear', now = () => new Date(), nightMinutes = () => 0 } = {}) {
  let preview = parseHour(initialHour), weather = validWeather(initialWeather);
  return {
    hour() {
      if (preview !== null) return preview;
      const d = now();
      return sceneHour(d.getHours() + d.getMinutes() / 60 + (d.getSeconds() + d.getMilliseconds() / 1000) / 3600, nightMinutes());
    },
    setHour(value) { const h = parseHour(value); if (h !== null) preview = h; },
    setWeather(value) { weather = validWeather(value); },
    reset() { preview = null; weather = 'clear'; },
    get weather() { return weather; },
    get manualTime() { return preview !== null; },
    get previewing() { return preview !== null || weather !== 'clear'; },
  };
}

export function formatHour(hour) {
  const minutes = ((Math.round(hour * 60) % 1440) + 1440) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

// 远处淡雾的档位（#74，前台设定 mist）：晴天、阴天的淡雾距离乘上倍数；关掉就推到很远（几乎没有雾）。
// 雨、雾是访客自己选的天气预览，照原来的，不受影响。
export const MIST_OFF = Object.freeze([600, 2400]);
// amount：后台设定 scene.mist（temple-front#146，维护者 2026-12-16「fog 可以大一点点，或者我在后台调」），大家一起的浓淡：
// 1 = 原来的 65–260 米，2 = 近一半（浓），0 = 没有雾；再乘上访客自己在「画面设定」选的远近。
export const MIST_AMOUNT = 1.1; // 后台没有送 scene.mist 时用这个；再浓，晴天从山门看大殿就过半是雾了（amzzoo/temple#638）
export function mistAt(k, weather, o, amount = 1) {
  const w = validWeather(weather);
  if (w === 'rain' || w === 'fog' || !o) return [k.fogNear, k.fogFar];
  if (!o.on || !(amount > 0)) return [...MIST_OFF];
  const s = Math.min(o.range / amount, MIST_OFF[1] / k.fogFar); // 最淡就是关掉那样
  return [k.fogNear * s, k.fogFar * s];
}

// 天气在既有日夜配色上调整，避免夜间被固定的明亮灰色替代。
export function environmentAt(hour, weather = 'clear') {
  const k = skyAt(hour);
  const [fogNear, fogFar] = DISTANT_MIST;
  if (validWeather(weather) === 'clear') return { ...k, fogNear, fogFar, rainOpacity: 0 };
  const day = k.weatherDay; // 天气的昼夜色调与环境补光独立
  const foggy = weather === 'fog', rainy = weather === 'rain';
  const gray = mix(0x111926, foggy ? 0xb4bec4 : 0x83929e, day);
  return {
    ...k,
    sky: mix(k.sky, gray, 0.8), fog: mix(k.fog, gray, 0.9),
    hemiSky: mix(k.hemiSky, gray, 0.5), hemi: k.hemi * (rainy ? 0.75 : 0.9),
    sun: mix(k.sun, gray, 0.35), sunI: k.sunI * (rainy ? 0.12 : foggy ? 0.3 : 0.22),
    stars: 0,
    fogNear: foggy ? 5 : rainy ? 18 : fogNear,
    fogFar: foggy ? 34 : rainy ? 65 : fogFar,
    rainOpacity: rainy ? 0.15 + day * 0.3 : 0,
  };
}
