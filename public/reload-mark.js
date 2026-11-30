// 静山寺 · 院落数换了要重新载入一次（#97、#157）：记下"这个值已经重载过"，同一个值只自动重载一次（纯逻辑，存储和网址由外面传进来）
// 存在 sessionStorage；浏览器关了存储就记在网址的 # 上（照键值精确比对，courts=10 不会当成 courts=1，# 上别的东西留着）。
// 地图对上了就清掉，下次换了院落数照样能自动重载一次。
const K = 'jingshan.courtsReload';
const hashOf = (loc) => new URLSearchParams(String(loc.hash || '').replace(/^#/, ''));
export function reloadedFor(store, loc, v) {
  try { return store.getItem(K) === String(v); } catch { return hashOf(loc).get('courts') === String(v); }
}
export function markReload(store, loc, v) {
  try { store.setItem(K, String(v)); } catch { const h = hashOf(loc); h.set('courts', String(v)); loc.hash = h.toString(); }
}
export function clearReload(store, loc) {
  try { store.removeItem(K); } catch {}
  const h = hashOf(loc);
  if (h.has('courts')) { h.delete('courts'); loc.hash = h.toString(); }
}
const RK = 'jingshan.versionReload', MK = 'jingshan.med';
export const RELOAD_GAP_MS = 10 * 60_000, RELOAD_SPREAD_MS = 20_000;

// 要自动重载就回传等几毫秒（并记下这一次），不要就回传 null
export function planReload(store, now, random = Math.random) {
  try {
    const last = Number(store.getItem(RK)) || 0;
    if (last && now - last >= 0 && now - last < RELOAD_GAP_MS) return null;
    store.setItem(RK, String(now));
  } catch { return null; }
  return Math.floor(Math.min(0.999999, Math.max(0, random())) * RELOAD_SPREAD_MS);
}

// 静坐：开始时存结束时间和时长，结束时清掉
export function saveMed(store, med) {
  try { if (med) store.setItem(MK, JSON.stringify({ end: med.end, mins: med.mins })); else store.removeItem(MK); } catch { /* 存不了：重载后就不接着坐 */ }
}
// 重载后：还没坐完的就接着坐（回传 { end, mins }），坐完了、坏掉的就清掉
export function loadMed(store, now) {
  try {
    const m = JSON.parse(store.getItem(MK) || 'null');
    if (m && Number.isFinite(m.end) && m.end > now && Number.isFinite(m.mins) && m.mins > 0 && m.end - now <= m.mins * 60_000 + 1000) return { end: m.end, mins: m.mins };
    store.removeItem(MK);
  } catch { /* 用不了存储 */ }
  return null;
}
