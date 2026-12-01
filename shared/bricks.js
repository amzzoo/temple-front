// 静山寺 · 共同建寺：搬砖（#367 丛林劳动②，维护者 2026-12-01：建寺先简单搬砖），纯逻辑（不碰网络、文件、真实时钟）
//
// 说法场西边一个砖堆、一个工地。在砖堆旁抱一块砖，走到工地放下，工地上的砖就多一块，所有人看到同一个数。
// - 砖堆是取不完的（不计数）；工地的砖数有上限（BRICKS.cap），满了如实说、不再收。
// - 抱着的砖跟着人（Room 的 p.brick），不存档：断线、离寺、重启都放回砖堆，工地只会因为真的放下而多。
// - 工地的砖数存档（共同劳动的结果，重启后照旧）。不记是谁搬的：没有个人仓库、积分、排名。
export const BRICKS = {
  cap: 300,         // 工地最多几块（之后照建筑方案再定；先给有界的数）
  cooldown: 2_000,  // 同一个人两次搬砖之间至少隔多久
  dur: 1_200,       // 弯腰拿、放的动画长度（画面用）
};

export class Bricks {
  constructor({ cap = BRICKS.cap } = {}) { this.cap = cap; this.count = 0; }
  // 放下一块：满了回 false、什么都不改
  put() { if (this.count >= this.cap) return false; this.count++; return true; }
  pub() { return { count: this.count, cap: this.cap }; }
  toJSON() { return { count: this.count }; }
  // 坏资料当 0；超过上限（后台改小）就夹在上限
  restore(d) { const n = d && Number.isInteger(d.count) ? d.count : 0; this.count = Math.max(0, Math.min(this.cap, n)); }
}
