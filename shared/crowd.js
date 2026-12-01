// 静山寺 · 远处人群概况（#116 第 3 项，ARCHITECTURE 6.1）：纯函数，服务器、浏览器、测试共用。
// 殿、讲堂以外（院子、大道、露天说法处）在场的真人，按 s 米的格子数：每格几个人、其中几个在礼拜或鞠躬。
// 所有人共用同一份（一笔记录大家共用），只发有变化的格子；浏览器减掉自己已经一个一个画出来的人，剩下的画成简化的人群。
// 人数是真的，位置是格子里的大概位置。
import { posAt, regionAt } from './room.js';
import { ACTIONS } from './rules.js';

export const CROWD_ACTS = new Set(['worship', 'bow']); // 远处看得出来的动作：礼拜、鞠躬
const key = (cx, cz) => cx + ',' + cz;
export const cellOf = (x, z, s) => [Math.floor(x / s), Math.floor(z / s)];

// people：Map(id -> 人)（或人的阵列）；只算在线的（和全寺人数 count 同一个标准）、不在任何区域里的。回传 Map("cx,cz" -> [cx, cz, n, a])
// w：这些人所在的地图（#414：每张图各算各的；不给就是 WORLD）
export function crowdCells(people, t, s, w) {
  const out = new Map();
  for (const p of people.values()) {
    if (!p.online) continue;
    const q = posAt(p, t);
    if (regionAt(q.x, q.z, w)) continue;
    const [cx, cz] = cellOf(q.x, q.z, s), k = key(cx, cz);
    let c = out.get(k); if (!c) out.set(k, (c = [cx, cz, 0, 0]));
    c[2]++;
    if (p.act && CROWD_ACTS.has(p.act.a) && t - p.act.t0 < ACTIONS[p.act.a].dur) c[3]++;
  }
  return out;
}
// 上一次发出去的 → 这一次：回传有变化的格子 [[cx, cz, n, a], ...]（n = 0 表示这格没人了）
export function crowdDiff(prev, next) {
  const out = [];
  for (const [k, c] of next) { const o = prev.get(k); if (!o || o[2] !== c[2] || o[3] !== c[3]) out.push(c); }
  for (const [k, o] of prev) if (!next.has(k)) out.push([o[0], o[1], 0, 0]);
  return out;
}
// 浏览器：把收到的变化套到自己的格子表上（cells：Map("cx,cz" -> [cx, cz, n, a])）
export function applyCrowd(cells, list) {
  for (const c of list) { const k = key(c[0], c[1]); if (c[2] > 0) cells.set(k, [c[0], c[1], c[2], Math.min(c[3], c[2])]); else cells.delete(k); }
  return cells;
}
// 浏览器：每格还要画几个（减掉已经一个一个画出来的人 drawn：[{x, z}]），回传 [[cx, cz, 还要画几个, 其中几个在礼拜]]
// 格子是服务器上一次数的，单独画的人可能已经走进隔壁的格子：原来那格减不到，就从最近的、还有剩的格子减。
// 所以"单独画的 + 人群"不超过上一次数的人数（殿里的人不在格子里，调用的人不要放进 drawn）。
// budget：现在最多还能画几个（浏览器用最新的全寺人数 − 殿里的人数 − 单独画的人）。格子最多 2 秒前的，人数是马上更新的：
// 有人离开了、格子还没更新，就照比例把每格减少到 budget 以内，单独画的 + 人群不会超过此刻真实的人数（#158 ChatGPT）
export function crowdLeft(cells, drawn, s, budget = Infinity) {
  const left = new Map();
  for (const [k, c] of cells) left.set(k, [c[0], c[1], c[2], c[3]]);
  const miss = [];
  for (const q of drawn) {
    const [cx, cz] = cellOf(q.x, q.z, s), c = left.get(key(cx, cz));
    if (c && c[2] > 0) c[2]--; else miss.push([cx, cz]);
  }
  for (const [cx, cz] of miss) {
    let best = null, bd = Infinity;
    for (const c of left.values()) { if (c[2] <= 0) continue; const d = (c[0] - cx) ** 2 + (c[1] - cz) ** 2; if (d < bd) { bd = d; best = c; } }
    if (!best) break;
    best[2]--;
  }
  const out = [];
  let total = 0;
  for (const c of left.values()) if (c[2] > 0) { out.push([c[0], c[1], c[2], c[3]]); total += c[2]; }
  const b = Math.max(0, Math.floor(budget));
  if (total > b) { // 照比例减（保留人群的形状），余数给小数部分最大的格子；同样的输入一定同样的结果
    const f = out.map((c, i) => [i, c[2] * b / total]);
    let used = 0;
    for (const [i, v] of f) { out[i][2] = Math.floor(v); used += out[i][2]; }
    f.sort((x, y) => (y[1] % 1) - (x[1] % 1) || x[0] - y[0]);
    for (let j = 0; used < b; j++, used++) out[f[j][0]][2]++;
  }
  const res = [];
  for (const c of out) if (c[2] > 0) res.push([c[0], c[1], c[2], Math.min(c[3], c[2])]);
  return res;
}
// 浏览器：现在最多还能画几个人群（全寺在场的人数 − 殿和讲堂里的人数 − 单独画在殿外的人数）；还不知道人数就不限
export function crowdBudget(count, rc, drawnOutside) {
  if (typeof count !== 'number') return Infinity;
  let inside = 0;
  for (const v of Object.values(rc || {})) if (typeof v === 'number' && v > 0) inside += v;
  return Math.max(0, count - inside - drawnOutside);
}
// 格子里的第 i 个人站哪里（固定的伪随机，同一格的人不会每次换位置）：回传 { x, z, yaw }
export function crowdSpot(cx, cz, i, s) {
  let h = (Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663) ^ Math.imul(i + 1, 83492791)) >>> 0;
  const r = () => { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return h / 4294967296; };
  return { x: (cx + 0.15 + 0.7 * r()) * s, z: (cz + 0.15 + 0.7 * r()) * s, yaw: r() * Math.PI * 2 };
}
