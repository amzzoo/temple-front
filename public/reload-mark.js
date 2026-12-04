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
  try { if (med) store.setItem(MK, JSON.stringify(med.id ? { end: med.end, mins: med.mins, id: med.id } : { end: med.end, mins: med.mins })); else store.removeItem(MK); } catch { /* 存不了：重载后就不接着坐 */ }
}
// 重载后：还没坐完的就接着坐（回传 { end, mins }，存了是哪个人物坐的就加 id，#330 接续失败要结束），坐完了、坏掉的就清掉
export function loadMed(store, now) {
  try {
    const m = JSON.parse(store.getItem(MK) || 'null');
    if (m && Number.isFinite(m.end) && m.end > now && Number.isFinite(m.mins) && m.mins > 0 && m.end - now <= m.mins * 60_000 + 1000) return typeof m.id === 'string' && m.id ? { end: m.end, mins: m.mins, id: m.id } : { end: m.end, mins: m.mins };
    store.removeItem(MK);
  } catch { /* 用不了存储 */ }
  return null;
}

// ---------- 只改前端的新版本（amzzoo/temple#330 维护者 2026-12-04 10:56）----------
// 版本就是对外静态档的前缀 P（/r/<P>/，scripts/build-static.mjs 的 prefixOf：对外的档变了才换，纯文档、只改服务器不换）。
// 对外正在给的 P 写在首页里（/ 是 no-cache + ETag，部署切换、退回都跟着换），所以拿首页比对这一页自己的 P。
// 只改前端的部署不重启服务、旧页面不会断线（#328），要靠"重连成功、页面回到前景、30–60 分钟随机一次"去查；两次至少隔 5 分钟、同时只发一个。
// 查到不一样只回报（app.js 出可以点的刷新提示），不自动刷新；访客关掉以后同一个 P 不再提示（sessionStorage）。查不到（离线、出错）就当没事，下次再查。
const PK = 'jingshan.newVersionSeen';
const P_RE = /\/r\/([0-9a-f]{16})\//;
export const VERSION_GAP_MS = 5 * 60_000, VERSION_EVERY_MS = [30 * 60_000, 60 * 60_000];
// 这一页自己的 P（拿 app.js 的 import.meta.url）；不是从 /r/<P>/ 载入的（本机 npm start、serve.mjs）是 null，整个不开
export function ownPrefix(url) {
  try { return new URL(url).pathname.match(/^\/r\/([0-9a-f]{16})\//)?.[1] ?? null; } catch { return null; }
}
// 首页里第一个 /r/<P>/
export const prefixIn = (html) => P_RE.exec(String(html || ''))?.[1] ?? null;

// fetchIndex() 回首页的文字（Promise）；onNew(P) 在对外的 P 和自己的不一样、访客还没关掉过时叫；时间、随机数、计时器都由外面传进来（测试用）
export function createVersionWatch({ own, fetchIndex, onNew, store = null, now = Date.now, random = Math.random, setTimer = setTimeout, clearTimer = clearTimeout }) {
  let last = now(), busy = false, timer = null, stopped = !own, dismissed = null; // 刚载入的那 5 分钟不查：载入的就是最新的
  const seen = () => { try { return store?.getItem(PK) ?? dismissed; } catch { return dismissed; } };
  function check() {
    if (stopped || busy) return false;
    const t = now(); if (t - last < VERSION_GAP_MS) return false;
    last = t; busy = true;
    Promise.resolve().then(fetchIndex).then((html) => {
      const p = prefixIn(html);
      if (!stopped && p && p !== own && p !== seen()) onNew(p);
    }, () => { last = t - VERSION_GAP_MS + 60_000; }) // 查不到（离线）：一分钟后的下一次触发就能再查
      .finally(() => { busy = false; });
    return true;
  }
  function schedule() {
    if (stopped) return;
    const [a, b] = VERSION_EVERY_MS;
    timer = setTimer(() => { check(); schedule(); }, a + Math.floor(Math.min(0.999999, Math.max(0, random())) * (b - a)));
  }
  schedule();
  return {
    check,
    dismiss(p) { dismissed = String(p); try { store?.setItem(PK, dismissed); } catch { /* 存不了：至少这一页里不再提示 */ } },
    stop() { stopped = true; if (timer !== null) clearTimer(timer); timer = null; },
    get on() { return !stopped; },
  };
}
