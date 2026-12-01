// 静山寺 · 公共菜园（#366 丛林劳动①）：几块菜畦 + 一口公用水缸，纯逻辑（不碰网络、文件、真实时钟）
//
// 每块菜畦只有一个状态：0 空地 → 1 播了种、要浇水 → 2 浇过水、在长 → 3 成熟（长了 growMs 就是，**不计时**：读的时候照服务器时间算）→ 收了回到 0。
// - 谁都可以接着照料别人种的（不记是谁种的，没有个人收成、没有排名）。
// - 请求带着访客看到的状态 s：和服务器现在的不一样（别人刚做了），就回 changed、什么都不改。
//   同一块畦两个人同时点，只有先到的那一下算（重复点不会收两次、浇两次）。
// - 浇水用公用水缸的水，一次一份；缸里没水就如实说 dry。往缸里加水是挑水（#369）的事，这里不会凭空多出水来。
// - 状态是有界的：畦数固定，水缸有上限；不按访客存任何东西，不为每块畦或每个人开计时器。

export const GARDEN = {
  plots: 8,              // 菜畦数（#366 ChatGPT 的布局：说法场东边两排各 4 块；shared/world.js 照这个数放）
  growMs: 20 * 60_000,   // 浇过水后长多久成熟（原型值，之后照实际玩起来调）
  tankCap: 8,            // 水缸最多几份水（一份浇一块畦）
  tankStart: 8,          // 第一次开（没有存档）时缸里有几份
  cooldown: 2_000,       // 同一个人两次劳动之间至少隔多久
  crops: 3,              // 几种菜（画面照编号画；播种时服务器抽一种）
  dur: 2_500,            // 弯腰劳动的动画长度（画面用）
  carry: 2,              // 挑水（#369）：一趟挑两桶，倒进缸里是两份
};

export const STEP = ['sow', 'water', 'grow', 'harvest']; // 照"现在的状态"决定这一下做什么：空地播种、要浇水就浇、成熟就收；在长的不能动

export class Garden {
  constructor({ plots = GARDEN.plots, growMs = GARDEN.growMs, tankCap = GARDEN.tankCap, tankStart = GARDEN.tankStart, crops = GARDEN.crops } = {}) {
    this.growMs = growMs; this.tankCap = tankCap; this.crops = crops;
    this.plots = Array.from({ length: plots }, () => ({ s: 0, at: 0, c: 0 }));
    this.tank = Math.min(tankStart, tankCap);
  }

  stage(i, t) { const p = this.plots[i]; return p.s === 2 && t - p.at >= this.growMs ? 3 : p.s; }

  // 做一下：i 第几块，seen 访客以为的状态，t 服务器时间。成功回 { step, plot }，不行回 { reason }
  work(i, seen, t, rand = Math.random) {
    if (!Number.isInteger(i) || i < 0 || i >= this.plots.length) return { reason: 'target' };
    const s = this.stage(i, t), p = this.plots[i];
    if (seen !== s) return { reason: 'changed' };
    if (s === 2) return { reason: 'growing' };
    if (s === 0) { p.s = 1; p.at = t; p.c = (rand() * this.crops) | 0; return { step: 'sow', plot: this.pubPlot(i, t) }; }
    if (s === 1) {
      if (this.tank <= 0) return { reason: 'dry' };
      this.tank--; p.s = 2; p.at = t;
      return { step: 'water', plot: this.pubPlot(i, t) };
    }
    p.s = 0; p.at = t; p.c = 0; // 3：收了，回到空地，谁都可以再种
    return { step: 'harvest', plot: this.pubPlot(i, t) };
  }

  // 往缸里加水（挑水 #369 用）：最多加到满，回实际加进去几份（满了就是 0，如实拒绝由调用的人做）
  fill(n) { const k = Math.max(0, Math.min(n | 0, this.tankCap - this.tank)); this.tank += k; return k; }

  // 给画面：[状态, 开始的服务器时间, 菜的编号]；状态 2 的 at 加 grow 就是成熟的时间（画面自己算，不用服务器再发一次）
  pubPlot(i, t) { const p = this.plots[i]; return [this.stage(i, t), p.at, p.c]; }
  pub(t) { return { plots: this.plots.map((_, i) => this.pubPlot(i, t)), tank: this.tank, cap: this.tankCap, grow: this.growMs }; }

  toJSON() { return { plots: this.plots.map((p) => [p.s, p.at, p.c]), tank: this.tank }; }
  // 读存档：格式不对的那一块当空地，水量夹在 0..上限（重启不会多出水、也不会把长着的菜弄没）
  restore(d, t) {
    if (!d || typeof d !== 'object') return;
    if (Array.isArray(d.plots)) {
      this.plots.forEach((p, i) => {
        const q = d.plots[i];
        const ok = Array.isArray(q) && [1, 2].includes(q[0]) && Number.isFinite(q[1]) && q[1] >= 0 && q[1] <= t && Number.isInteger(q[2]) && q[2] >= 0 && q[2] < this.crops;
        if (ok) { p.s = q[0]; p.at = q[1]; p.c = q[2]; } else { p.s = 0; p.at = 0; p.c = 0; }
      });
    }
    if (Number.isInteger(d.tank)) this.tank = Math.max(0, Math.min(d.tank, this.tankCap));
  }
}
