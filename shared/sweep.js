// 静山寺 · 打扫落叶（#368 丛林劳动③）：几处固定的落叶，纯逻辑（不碰网络、文件、真实时钟）
//
// 每处落叶有几堆（0..cap）。落叶照服务器时间慢慢落回来：每 regrowMs 多一堆，到 cap 为止。**不计时**：读的时候算。
// 存的是 [n0, t0]：t0 那一刻有 n0 堆，之后每 regrowMs 多一堆。扫一下少一堆，落回来的进度照旧接着算（满了才从扫的那一刻重新算）。
// - 请求带访客看到的堆数 seen：和服务器现在的不一样（别人刚扫了、或刚落了一堆）就回 changed、什么都不改：同一处两个人同时扫只算一次。
// - 扫干净了回 clean。扫的次数有上限：最多是"落回来的 + 一开始的"，不会因为很多人来扫而变多。
// - 只有固定的几处（WORLD.objects 的 leaf0…），不是一片一片叶子；不按访客存东西，不为每处开计时器，不改能不能走。

export const SWEEP = {
  spots: 6,                // 几处（shared/world.js 照这个数放）
  cap: 3,                  // 每处最多几堆
  regrowMs: 8 * 60_000,    // 多久落回一堆（原型值）
  cooldown: 2_000,         // 同一个人两次扫之间至少隔多久
  dur: 2_500,              // 扫地动画的长度（画面用）
};

export class Leaves {
  constructor({ spots = SWEEP.spots, cap = SWEEP.cap, regrowMs = SWEEP.regrowMs } = {}) {
    this.cap = cap; this.regrowMs = regrowMs;
    this.spots = Array.from({ length: spots }, () => [cap, 0]); // 一开始每处都有落叶
  }

  count(i, t) {
    const [n0, t0] = this.spots[i];
    return n0 >= this.cap ? this.cap : Math.min(this.cap, n0 + Math.floor(Math.max(0, t - t0) / this.regrowMs));
  }

  // 扫一下：i 第几处，seen 访客看到的堆数，t 服务器时间。成功回 { n: 剩几堆, spot }，不行回 { reason }
  sweep(i, seen, t) {
    if (!Number.isInteger(i) || i < 0 || i >= this.spots.length) return { reason: 'target' };
    const c = this.count(i, t);
    if (seen !== c) return { reason: 'changed' };
    if (c <= 0) return { reason: 'clean' };
    const [n0, t0] = this.spots[i];
    // 还没满：落回来的进度接着算（t0 推到"落到第 c 堆"的那一刻）；满了：从现在重新算
    this.spots[i] = c >= this.cap ? [c - 1, t] : [c - 1, t0 + (c - n0) * this.regrowMs];
    return { n: c - 1, spot: this.spots[i].slice() };
  }

  pub() { return { spots: this.spots.map((s) => s.slice()), cap: this.cap, regrow: this.regrowMs }; }
  toJSON() { return this.spots.map((s) => s.slice()); }
  // 读存档：格式不对、未来的时间、超过上限的当作满的（落叶本来就会落回来，不会因为坏资料变干净）
  restore(d, t) {
    if (!Array.isArray(d)) return;
    this.spots.forEach((_, i) => {
      const q = d[i];
      const ok = Array.isArray(q) && Number.isInteger(q[0]) && q[0] >= 0 && q[0] <= this.cap && Number.isFinite(q[1]) && q[1] >= 0 && q[1] <= t;
      this.spots[i] = ok ? [q[0], q[1]] : [this.cap, 0];
    });
  }
}
