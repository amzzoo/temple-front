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
