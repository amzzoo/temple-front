// 静山寺 · 普通观礼（#200 第 4 部分第 2 步，纯函数，测试直接用）
// 实时观礼（WebSocket）满了（bye:watchfull），改看大家同一份、每 every 毫秒更新一次的共享画面 /watch.json。
// 照 every 加减 20% 错峰去拿；拿不到就加倍退避（最长 60 秒），不会自己改回去连 WebSocket（#116 维护者决定 B：不自动回退成十万条连线）。
// 画面太旧（超过 3 个周期没有新的）就如实说"更新暂停"、不画别人（诚实原则 2）。
export const HTTP_BACKOFF_MAX = 60_000;
const every_ = (every) => (Number.isFinite(every) && every >= 100 ? every : 5000);

export function nextDelay(every, fails = 0, rnd = Math.random) {
  const base = every_(every);
  const d = fails > 0 ? Math.min(HTTP_BACKOFF_MAX, base * 2 ** Math.min(fails, 10)) : base;
  return Math.round(d * (0.8 + 0.4 * rnd()));
}

// sinceFresh：本地多久没拿到新的一份（毫秒）
export const isStale = (sinceFresh, every) => sinceFresh > 3 * every_(every);

// 一次拿（连回应内容）最多等多久：卡住的请求也要结束、照退避再试（Codex 在 #237 指出）
export const fetchTimeout = (every) => Math.max(10_000, 2 * every_(every));

// 拿到的这份生成了多久：照回应的 Date（服务器送出时的钟，只到秒）减生成时间 t，再加上从送出请求到现在过了多久（elapsed）。
// 晚到的（路上卡住、分页暂停后才处理）可能一到就已经太旧，不能当成新的（Codex 在 #237、#239 指出）。
// elapsed 含请求那一趟，会多算一点：宁可早一点说"更新暂停"，不把旧的当新的。拿不到 Date 就只算 elapsed
export const snapshotAge = (t, date, elapsed = 0) => (Number.isFinite(date) && Number.isFinite(t) ? Math.max(0, date - t) : 0) + Math.max(0, elapsed || 0);

// 入寺候补的租约（#200 第 4 部分第 3 步）多久续一次：照服务器说的 next（排在前面 2 秒、其他 30 秒）加减 10%
export const leaseDelay = (next, rnd = Math.random) => Math.round((Number.isFinite(next) && next >= 1000 ? next : 30_000) * (0.9 + 0.2 * rnd()));

// 共享快照 → 和 WebSocket 观礼一样的快照消息（同一段程序画）。
// now：照回应的 Date 估的服务器此刻时间（比生成时间早就用生成时间 t）。格式不对回 null。
export function toSnapshot(j, now) {
  if (!j || typeof j !== 'object' || !Array.isArray(j.people) || typeof j.t !== 'number') return null;
  return {
    t: 'snapshot', watch: true, http: true, you: null, now: typeof now === 'number' && now >= j.t ? now : j.t,
    count: j.count, free: j.free, people: j.people, rc: j.rc, crowd: j.crowd, offerings: j.offerings, cfg: j.cfg,
  };
}
