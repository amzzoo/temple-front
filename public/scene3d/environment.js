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

export function createEnvironment({ initialHour = null, initialWeather = 'clear', now = () => new Date() } = {}) {
  let preview = parseHour(initialHour), weather = validWeather(initialWeather);
  return {
    hour() {
      if (preview !== null) return preview;
      const d = now();
      return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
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
export function mistAt(k, weather, o) {
  const w = validWeather(weather);
  if (w === 'rain' || w === 'fog' || !o) return [k.fogNear, k.fogFar];
  if (!o.on) return [...MIST_OFF];
  return [k.fogNear * o.range, k.fogFar * o.range];
}

// 天气在既有日夜配色上调整，避免夜间被固定的明亮灰色替代。
export function environmentAt(hour, weather = 'clear') {
  const k = skyAt(hour);
  const [fogNear, fogFar] = DISTANT_MIST;
  if (validWeather(weather) === 'clear') return { ...k, fogNear, fogFar, rainOpacity: 0 };
  const day = Math.max(0, Math.min(1, (k.hemi - 0.55) / 1.2));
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
