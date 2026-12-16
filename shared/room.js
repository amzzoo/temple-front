// 静山寺 · 房间逻辑（纯逻辑：不碰网络、不碰文件、不读真实时钟）
// 服务器用它做唯一的判断；浏览器的演示模式和测试也用同一份。
// 所有方法都返回要发出去的消息：{ events: [...广播], reply: [...只回给本人] }

import { SEATS, GRACE_MS, TOLERANCE_MS, BOW_BACK_MS, ACTIONS, WORLD, WALK_SPEED, MOVE_PER_SEC, REACH_SLACK, NAME_ADJ, NAME_NOUN, GO_MS } from './rules.js';
import { cushionAt, matAt } from './cushions.js';
import { isMonkCushion, monkIndex, monksAt } from './monks.js';
import { Garden, GARDEN } from './garden.js';
import { Leaves, SWEEP } from './sweep.js';
import { Bricks, BRICKS } from './bricks.js';

// ---------- 地图几何（纯函数：服务器检查、画面寻路、测试都用这一份） ----------
// 几何的回圈都用索引取值，不用解构（[a, b] = …）：服务器每次 move 都要检查，#72 第二十次的分配取样里 clearPath 占主线程 6%
const inPoly = (x, z, poly) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const pi = poly[i], pj = poly[j], xi = pi[0], zi = pi[1], xj = pj[0], zj = pj[1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
};
// 从一张地图算出来的东西（障碍、外框、边、寻路的拐点）：每张地图一份，记在 WeakMap 里（#414 多地图：几张地图同时在用）。
// 几何函数最后一个参数都是 world，不给就是现在的 WORLD（setWorld 换了地图，WORLD 跟着变，快取照新的那张算）
const GEO = new WeakMap();
let lastW = null, lastG = null; // 最近用的那一张：每次 move 都要检查（热路径），先比一次身分，不用每次查 WeakMap
function geo(w) {
  if (w === lastW) return lastG;
  let g = GEO.get(w);
  if (g) { lastW = w; lastG = g; return g; }
  const blocks = Object.values(w.blocks);
  g = { world: w, blocks, box: blocks.map((b) => [Math.min(...b.map((p) => p[0])), Math.max(...b.map((p) => p[0])), Math.min(...b.map((p) => p[1])), Math.max(...b.map((p) => p[1]))]), walkEdges: edgesOf(w.walk), blockEdges: blocks.map(edgesOf), nav: null };
  GEO.set(w, g); lastW = w; lastG = g;
  return g;
}
const edgesOf = (poly) => poly.map((a, i) => [a, poly[(i + 1) % poly.length]]);
const cross = (ax, az, bx, bz, cx, cz) => (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
const r2 = (v) => Math.round(v * 100) / 100;

export function walkable(x, z, w = WORLD) {
  if (!Number.isFinite(x) || !Number.isFinite(z) || !inPoly(x, z, w.walk)) return false;
  const { blocks: BLOCKS, box: BOX } = geo(w);
  for (let i = 0; i < BLOCKS.length; i++) { const bx = BOX[i]; if (x >= bx[0] && x <= bx[1] && z >= bx[2] && z <= bx[3] && inPoly(x, z, BLOCKS[i])) return false; }
  return true;
}

// 从 a 直线走到 b 是否不碰墙、不穿过建筑和水池
// 只检查外框和这段路的外框有重叠的障碍（#73：地图放大、墙变多以后，其他的障碍不可能碰到这段路），结果和全部检查一样
const crosses = (edges, a, b) => {
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i], c = e[0], d = e[1], cx = c[0], cz = c[1], dx = d[0], dz = d[1];
    const d1 = cross(cx, cz, dx, dz, a.x, a.z), d2 = cross(cx, cz, dx, dz, b.x, b.z);
    const d3 = cross(a.x, a.z, b.x, b.z, cx, cz), d4 = cross(a.x, a.z, b.x, b.z, dx, dz);
    if (d1 * d2 < 0 && d3 * d4 < 0) return true;
  }
  return false;
};
let nearBuf = new Int32Array(0); // clearPath 的暂存：这段路附近的障碍编号
export function clearPath(a, b, w = WORLD) {
  if (!walkable(a.x, a.z, w) || !walkable(b.x, b.z, w)) return false;
  const { blocks: BLOCKS, box: BOX, walkEdges: WALK_EDGES, blockEdges: BLOCK_EDGES } = geo(w);
  const sx0 = Math.min(a.x, b.x), sx1 = Math.max(a.x, b.x), sz0 = Math.min(a.z, b.z), sz1 = Math.max(a.z, b.z);
  if (nearBuf.length < BLOCKS.length) nearBuf = new Int32Array(BLOCKS.length);
  let nn = 0; const near = nearBuf; // 外框和这段路重叠的障碍（重复使用同一个暂存）
  for (let i = 0; i < BLOCKS.length; i++) { const bx = BOX[i]; if (bx[1] >= sx0 && bx[0] <= sx1 && bx[3] >= sz0 && bx[2] <= sz1) near[nn++] = i; }
  if (crosses(WALK_EDGES, a, b)) return false;
  for (let j = 0; j < nn; j++) if (crosses(BLOCK_EDGES[near[j]], a, b)) return false;
  // 上面的相交检查已经精确；再每隔 1 米抽查一次，挡住刚好贴着边、穿过顶点的情况
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z));
  for (let k = 1; k < n; k++) {
    const x = a.x + ((b.x - a.x) * k) / n, z = a.z + ((b.z - a.z) * k) / n;
    if (!inPoly(x, z, w.walk)) return false;
    for (let j = 0; j < nn; j++) { const i = near[j], bx = BOX[i]; if (x >= bx[0] && x <= bx[1] && z >= bx[2] && z <= bx[3] && inPoly(x, z, BLOCKS[i])) return false; }
  }
  return true;
}

// 区域（#75）：x, z 在哪个殿、讲堂里（WORLD.regions），不在就是 null
export function regionAt(x, z, w = WORLD) {
  for (const [id, r] of Object.entries(w.regions || {})) if (inPoly(x, z, r.poly)) return id;
  return null;
}
// 离 x, z 不超过 m 米的门（最近的一个）：{ id（区域）, door, d }，没有就是 null
export function doorNear(x, z, m, w = WORLD) {
  let best = null;
  for (const [id, r] of Object.entries(w.regions || {})) { if (!r.door) continue; const d = Math.hypot(x - r.door.x, z - r.door.z); if (d <= m && (!best || d < best.d)) best = { id, door: r.door, d }; }
  return best;
}

// 寻路用的拐点：每个多边形的顶点，沿角平分线往可走的一侧推出去一点
function nav(w) {
  const g = geo(w), { blocks: BLOCKS } = g;
  if (g.nav) return g.nav;
  const pts = [];
  for (const [poly, inward] of [[w.walk, true], ...BLOCKS.map((b) => [b, false])]) {
    let area = 0; for (let i = 0; i < poly.length; i++) { const [x1, z1] = poly[i], [x2, z2] = poly[(i + 1) % poly.length]; area += x1 * z2 - x2 * z1; }
    const s = (area > 0 ? 1 : -1) * (inward ? -1 : 1);
    for (let i = 0; i < poly.length; i++) {
      const [px, pz] = poly[(i + poly.length - 1) % poly.length], [vx, vz] = poly[i], [qx, qz] = poly[(i + 1) % poly.length];
      const n1 = [vz - pz, -(vx - px)], n2 = [qz - vz, -(qx - vx)];
      const l1 = Math.hypot(...n1) || 1, l2 = Math.hypot(...n2) || 1;
      let ox = n1[0] / l1 + n2[0] / l2, oz = n1[1] / l1 + n2[1] / l2;
      const lo = Math.hypot(ox, oz) || 1; ox = (ox / lo) * s * 0.45; oz = (oz / lo) * s * 0.45;
      const p = { x: r2(vx + ox), z: r2(vz + oz) };
      if (walkable(p.x, p.z, w)) pts.push(p);
    }
  }
  // 拐点之间看不看得到：用到才算，算过就记下（0 还没算、1 看得到、2 看不到）。地图放大以后一开始全部算完要一秒多（#73）
  g.nav = { pts, see: new Uint8Array(pts.length * pts.length) };
  return g.nav;
}
function sees(NAV, i, j, w) {
  const { pts, see } = NAV, N = pts.length, k = i * N + j;
  if (!see[k]) { const v = clearPath(pts[i], pts[j], w) ? 1 : 2; see[k] = v; see[j * N + i] = v; }
  return see[k] === 1;
}

// 最短的一串直线段（不含起点）；走不到就返回 null。每一段都满足 clearPath。
export function findPath(a, b, w = WORLD) {
  if (!walkable(a.x, a.z, w) || !walkable(b.x, b.z, w)) return null;
  if (clearPath(a, b, w)) return [{ x: b.x, z: b.z }];
  const NAV = nav(w), { pts } = NAV;
  const N = pts.length, S = N, T = N + 1;
  const P = [...pts, a, b];
  const link = (i, j) => (i < N && j < N ? sees(NAV, i, j, w) : clearPath(P[i], P[j], w));
  // A*：估计值是到终点的直线距离（不会高估），所以找到的照样是最短的；比 Dijkstra 少看很多拐点
  const h = (i) => Math.hypot(P[i].x - b.x, P[i].z - b.z);
  const dist = new Array(N + 2).fill(Infinity), prev = new Array(N + 2).fill(-1), done = new Array(N + 2).fill(false);
  dist[S] = 0;
  for (;;) {
    let u = -1, best = Infinity;
    for (let i = 0; i < N + 2; i++) if (!done[i] && dist[i] < Infinity) { const f = dist[i] + h(i); if (f < best) { best = f; u = i; } }
    if (u < 0) return null;
    if (u === T) break;
    done[u] = true;
    for (let v = 0; v < N + 2; v++) {
      if (done[v] || v === u) continue;
      const d = dist[u] + Math.hypot(P[v].x - P[u].x, P[v].z - P[u].z);
      if (d >= dist[v] || !link(u, v)) continue; // 先比距离，不会更短就不用算看不看得到
      dist[v] = d; prev[v] = u;
    }
  }
  const out = []; for (let v = T; v !== S; v = prev[v]) out.unshift({ x: P[v].x, z: P[v].z });
  return out;
}

// 走到物件旁边该站的位置：朝着来的方向，在 reach 以内找一个能站的点
export function approachPoint(key, from, w = WORLD) {
  const o = w.objects[key]; if (!o) return null;
  return standNear(o, from, [o.reach - 0.7, o.reach - 0.4, o.reach - 1], w);
}
// 走到某人旁边该站的位置（鞠躬前用）：离对方约 1.4 米，朝着来的方向。
// reach：后台可以改鞠躬距离，站的位置一定要在 reach 以内（留 0.2 米余量）
export const approachPerson = (target, from, reach = ACTIONS.bow.reach, w = WORLD) => {
  const ds = [1.4, 1, 2, 2.8].filter((d) => d <= reach - 0.2);
  return standNear(target, from, ds.length ? ds : [reach * 0.6], w);
};

function standNear(c, from, dists, w = WORLD) {
  const base = Math.atan2(from.z - c.z, from.x - c.x);
  for (const d of dists) {
    for (let k = 0; k <= 12; k++) for (const sgn of k ? [1, -1] : [1]) {
      const a = base + sgn * k * (Math.PI / 12);
      const p = { x: r2(c.x + Math.cos(a) * d), z: r2(c.z + Math.sin(a) * d) };
      if (walkable(p.x, p.z, w)) return p;
    }
  }
  return null;
}

export const nearObject = (key, pos, w = WORLD) => { const o = w.objects[key]; return !!o && Math.hypot(pos.x - o.x, pos.z - o.z) <= o.reach + REACH_SLACK; };

// 某一时刻的位置：从 (x, z) 在 mt 时出发，按 WALK_SPEED 直线走向 (dx, dz)
export function posAt(p, t) {
  const ex = p.dx - p.x, ez = p.dz - p.z, len = Math.hypot(ex, ez);
  const s = (WALK_SPEED * Math.max(0, t - p.mt)) / 1000;
  if (!len || s >= len) return { x: p.dx, z: p.dz };
  return { x: p.x + (ex * s) / len, z: p.z + (ez * s) / len };
}


const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;
export const validToken = (s) => typeof s === 'string' && TOKEN_RE.test(s);
// 人数分类（#579）：人物上的 tg。0 普通访客（不写）、1 测试、2 维护、3 NPC（预留，现在没有）。票只换得到 1、2（server/badges.js）
export const KINDS = Object.freeze(['visitors', 'test', 'maint', 'npc']);
const TAGS = new Set([1, 2, 3]);
export const TAG_TTL_MS = 24 * 3600_000; // 带标识的 token 表：最后一次上线或断线后留 24 小时
export const TAG_MAX = 200;              // 最多记几个 token（最旧的先丢）：线上开发、测试的人，不会多

function randomId(rand) {
  const c = 'abcdefghijkmnpqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < 8; i++) s += c[(rand() * c.length) | 0];
  return s;
}

// #414 多地图：一张地图上的东西（地图本身、蒲团、礼拜垫、供奉、钟的冷却、菜园、落叶、砖）收在一个 MapState 里。
// 照坐标当键的（蒲团、礼拜垫）分图存，两张图同一个坐标也不会互相占；"这张图有没有菜园"就是这个 MapState 的物件。
// 全寺一份的（人、token、座位、名字、鞠躬的配对）留在 Room 上。
export const DEFAULT_MAP = 'nalanda';
// 事件属于哪一张地图（只给没有"做的人"可查的事件：供奉物、供奉到期、离开寺，人已经不在 Room 里了）。
// 不可列举的 Symbol：线上格式（wire.js）、JSON、deepStrictEqual 都看不到它，旧的呼叫照旧。服务器照它只发给这张图的人
export const EV_MAP = Symbol('map');
const onMap = (ev, id) => Object.defineProperty(ev, EV_MAP, { value: id });

export class MapState {
  constructor(id, world = null, actions = ACTIONS) {
    this.id = id;
    this._world = world;       // 这张图（#414）：不给就是现在的 WORLD（setWorld 换了也跟着换，和原来一样）
    this.offerings = {};       // 'incense' | 'lamp' ... -> [{ id, slot, at, by, ttl }]（ttl：供上那一刻的寿命，后台之后再改也不影响已经供上的）
    for (const [a, r] of Object.entries(actions)) if (r.kind === 'offering') this.offerings[a] = [];
    this.roomLast = {};        // 这张图共享的冷却（例如只有一口钟）
    // 菜园、落叶、砖照这张图有没有那些物件（#414 审计第 6 点）：没有就是 null，不建，快照、存档都不带
    // （竹林精舍没有菜园：不会有一个没人碰得到、照样在长的菜园）。默认地图跟着 WORLD，院落数怎么改都有这些物件
    const o = this.world.objects || {};
    this.leaves = o.leaf0 ? new Leaves() : null;           // 落叶（#368）：几处固定的落叶，照服务器时间落回来，不计时
    this.garden = o.plot0 || o.tank ? new Garden() : null; // 公共菜园和水缸（#366）：这张图的人共用一份，状态照服务器时间算，不计时
    this.bricks = o.bricksite ? new Bricks() : null;       // 搬砖（#367）：工地上有几块砖（共用、存档）
    this.cushions = new Map(); // 蒲团（#344）：cushion key -> 坐在上面的人的 id（服务器说了算：一个蒲团同时只有一个人）
    this.mats = new Map();     // 佛前礼拜垫（#359）：mat key -> { id, t0 } 最近在上面礼拜的人（拜完自然失效）
  }
  get world() { return this._world || WORLD; }
  // 存档里这张图的部分（默认地图的照旧写在存档的最上层，旧版程序读得懂）
  toJSON() { return { offerings: this.offerings, ...(this.garden ? { garden: this.garden.toJSON() } : {}), ...(this.leaves ? { leaves: this.leaves.toJSON() } : {}), ...(this.bricks ? { bricks: this.bricks.toJSON() } : {}) }; }
  // 快照、共享画面里这张图共用的东西（这张图没有的不带）
  pub(t) { const o = { offerings: this.offerings }; if (this.garden) o.garden = this.garden.pub(t); if (this.leaves) o.leaves = this.leaves.pub(); if (this.bricks) o.bricks = this.bricks.pub(); return o; }
  // 菜、落叶照原来的时间接着算（停机的时间也算），水量、砖数照存档；已经供上的照原来的寿命、原来的位置留着
  restore(d, t) {
    this.garden?.restore(d?.garden, t);
    this.leaves?.restore(d?.leaves, t);
    this.bricks?.restore(d?.bricks);
    for (const a of Object.keys(this.offerings)) {
      // 承诺由规则保证，后台改了也一样；旧存档没有 ttl，那时的寿命就是规则表的值
      const life = (o) => (Number.isFinite(o.ttl) && o.ttl > 0 ? o.ttl : ACTIONS[a].ttl);
      this.offerings[a] = (d?.offerings?.[a] || [])
        .filter((o) => Number.isInteger(o.slot) && o.slot >= 0 && t - o.at < life(o))
        .map((o) => ({ ...o, ttl: life(o) }));
    }
  }
}

export class Room {
  // maps：{ 地图 id: world }（#414），第一张是默认地图（新来的人、观礼、旧存档）；不给就是只有一张 DEFAULT_MAP，地图是 world（不给就跟着 WORLD）
  constructor({ now = Date.now, rand = Math.random, seats = SEATS, actions = ACTIONS, world = null, maps = null } = {}) {
    this.now = now;
    this.seats = seats;      // 座位数 = 同时在寺最多人数（默认是规则的 SEATS；后台设定和本机压测可以改）
    this.actions = actions;  // 动作表（冷却、寿命、位置数、鞠躬距离）：默认是规则表 ACTIONS；后台设定（#20）可以改
    this.rand = rand;
    this.people = new Map();   // id -> person（含断线但还在宽限期内的人）；p.map 是他在哪一张地图
    this.present = 0;          // 在线的人数（p.online 为真的）：只在 join / disconnect / remove 改 online 时跟着改（#72），presentCount 不用每次扫一遍
    this.byToken = new Map();  // token -> id
    this.bows = new Map();     // 'from>to' -> { at, answered }
    this.maps = Object.create(null); // 地图 id -> MapState（没有原型：客户端送来的 constructor、__proto__ 这类名字查不到东西，#414 审计第 2 点）
    for (const [id, w] of Object.entries(maps || { [DEFAULT_MAP]: world })) this.maps[id] = new MapState(id, w, actions);
    this.defaultMap = Object.keys(this.maps)[0];
    this._mc = Object.create(null); for (const id of Object.keys(this.maps)) this._mc[id] = 0; this.mcVersion = 0; // 每张图在场的人数（#414 第 4 步）：跟着 present 一起加减
    // 人数分类（#579 7414595932 b）：在线的人照 p.tg 分成 KINDS 几种，跟着 present 在同几处加减（_tally），不扫全寺。
    // 公开的数字（访客看到的在线人数、各图人数、门口人数）只数普通访客；容量、候补、限流、兴趣范围照旧用实际的 present
    this.kinds = KINDS.map(() => 0);
    this._mcPub = Object.create(null); for (const id of Object.keys(this.maps)) this._mcPub[id] = 0; // 每张图在场的普通访客
    // 带标识的 token（#579 a）：兑换票时记下，宽限期过了、同一个 token 再回来，新建人物时照它给回标识。TAG_TTL_MS 到期，最多 TAG_MAX 个（最旧的先丢），也进存档
    this.tagged = new Map(); // token -> { tg, exp }
  }

  // 在线的人数跟着改（#72、#414、#579）：p 上线 d = 1、下线 d = -1。p.tg 只在这个人不在线时改（新建、读存档），所以加减永远对得上
  _tally(p, d) {
    const k = this.mcKey(p);
    this.present += d; this._mc[k] += d; this.kinds[p.tg || 0] += d;
    if (!p.tg) this._mcPub[k] += d;
    this.mcVersion++;
  }
  // 记下（或续期）这个 token 的标识：兑换时、带标识的人上线和断线时（宽限期从断线算，续期后一定比宽限期长）
  _remember(token, tg) {
    if (!tg) return;
    this.tagged.delete(token); this.tagged.set(token, { tg, exp: this.now() + TAG_TTL_MS }); // 删了再放：Map 的顺序就是最近一次记下的顺序
    while (this.tagged.size > TAG_MAX) this.tagged.delete(this.tagged.keys().next().value);
  }
  tagOf(token) {
    const e = this.tagged.get(token);
    if (!e) return 0;
    if (e.exp <= this.now()) { this.tagged.delete(token); return 0; }
    return e.tg;
  }

  // 这个人所在的地图（不认得的地图就是默认地图）。"在不在这张图"一律照它（服务器的 mapOfP 是同一个规则，#414 审计第 3 点）
  mapOf(p) { return this.maps[p.map] || this.maps[this.defaultMap]; }
  hasMap(id) { return typeof id === 'string' && Object.prototype.hasOwnProperty.call(this.maps, id); }
  // 旧的呼叫（只有一张地图时的 room.garden、room.offerings……、演示模式的 room.roomLast = {}）：照默认地图
  get map0() { return this.maps[this.defaultMap]; }
  get world() { return this.map0.world; }
  get offerings() { return this.map0.offerings; }
  get roomLast() { return this.map0.roomLast; }
  set roomLast(v) { this.map0.roomLast = v; }
  get garden() { return this.map0.garden; }
  get leaves() { return this.map0.leaves; }
  get bricks() { return this.map0.bricks; }
  get cushions() { return this.map0.cushions; }
  get mats() { return this.map0.mats; }

  // 蒲团（#344）：起身（出定、走动）、离寺、被踢、宽限期到了，放掉他占的蒲团
  unsit(p) {
    const C = this.mapOf(p).cushions;
    if (p.cushion && C.get(p.cushion) === p.id) C.delete(p.cushion);
    p.cushion = null;
  }

  // ---------- 对外公开的人 ----------
  // x, z 是此刻的位置，dx, dz 是目的地：画面从 (x, z) 按 WALK_SPEED 走向 (dx, dz)
  // withAct = false：不带进行中的动作（名单外的两层本来就不送动作，#72 第十九次：带了 act 的 join 放不进紧凑记录，约 200 字节对 32 字节）
  pub(p, withAct = true) {
    const c = posAt(p, this.now());
    const o = { id: p.id, seat: p.seat, color: p.color, n: p.n, sitting: p.sitting, away: p.away || !p.online, x: r2(c.x), z: r2(c.z), dx: p.dx, dz: p.dz };
    const act = withAct && this.actOf(p);
    if (act) o.act = act;
    if (p.carry) o.w = p.carry; // 挑着水（#369）：没挑的人不写，紧凑的 join 记录照旧
    if (p.brick) o.b = 1;       // 抱着一块砖（#367）：没抱的人不写
    if (p.tg) o.tg = p.tg;      // 线上开发、测试的标识（#579）：1 测试、2 维护；普通访客不写（b 已经是砖）
    return o;
  }
  // 进行中的动作：{a, t0, to?}（t0 是服务器时间）；动画已经结束、或之后走动了，就没有
  actOf(p) {
    const k = p.act; if (!k) return null;
    if (this.now() - k.t0 >= this.actions[k.a].dur) { p.act = null; return null; }
    return k;
  }
  presentCount() { return this.present; } // 实际在线（含带标识的人）：容量、候补、负载用它
  publicCount() { return this.kinds[0]; }   // 公开的在线人数（#579）：只数普通访客，访客看到的都用它
  // 后台、/health、opstats 并列显示（#579 d）：加起来就是 presentCount()
  kindCounts() { const k = this.kinds; return { visitors: k[0], test: k[1], maint: k[2], npc: k[3] }; }
  publicMapCounts() { return { ...this._mcPub }; } // 每张图在场的普通访客（访客看到的各图人数）
  // 每张图在场的真实人数（#414 第 4 步，山门显示各区人数）：照人数，不照兴趣范围的区域计数（没有人在看的图不会重建索引，那个数会停住，#429 审计第 4 点）。
  // 加起来就是 presentCount()；最多每 count.ms 算一次（和全寺人数一起发）
  // 跟着 join / disconnect / remove / go 加减（和 present 一样，#432 审计第 2 点：不要每次扫全寺的人），回一份复本
  mapCounts() { return { ...this._mc }; }
  // 照扫一遍算（只给测试对照用：跟着改的数要等于扫出来的数）
  mapCountsScan() {
    const o = {}; for (const id of Object.keys(this.maps)) o[id] = 0;
    for (const p of this.people.values()) if (p.online) o[this.mcKey(p)]++;
    return o;
  }
  // 同上，分类和公开的各图人数也照扫一遍（只给测试对照）
  countsScan() {
    const kinds = KINDS.map(() => 0), mcPub = {}; for (const id of Object.keys(this.maps)) mcPub[id] = 0;
    for (const p of this.people.values()) if (p.online) { kinds[p.tg || 0]++; if (!p.tg) mcPub[this.mcKey(p)]++; }
    return { kinds, mcPub };
  }
  mcKey(p) { return p.map != null && Object.prototype.hasOwnProperty.call(this.maps, p.map) ? p.map : this.defaultMap; }
  where(id, t = this.now()) { const p = this.people.get(id); return p ? posAt(p, t) : null; }

  // 名字编号：在寺中不重复
  freeName() {
    const used = new Set([...this.people.values()].map((p) => p.n));
    const free = [];
    for (let i = 0; i < NAME_ADJ * NAME_NOUN; i++) if (!used.has(i)) free.push(i);
    if (!free.length) return (this.rand() * NAME_ADJ * NAME_NOUN) | 0; // 名字用完了（超过 NAME_ADJ × NAME_NOUN = 1,024 人才会，例如压测）：允许重复
    return free[(this.rand() * free.length) | 0];
  }
  spawnPoint(M = this.map0) {
    const w = M.world, s = w.spawn;
    for (let k = 0; k < 20; k++) {
      const x = r2(s.x + (this.rand() * 2 - 1) * s.r), z = r2(s.z + (this.rand() * 2 - 1) * s.r);
      if (walkable(x, z, w)) return { x, z };
    }
    return { x: s.x, z: s.z };
  }
  // 停在此刻的位置（之后的 posAt 都是这里）
  halt(p, t) {
    const c = posAt(p, t), x = r2(c.x), z = r2(c.z);
    const changed = p.dx !== x || p.dz !== z;
    p.x = p.dx = x; p.z = p.dz = z; p.mt = t;
    return changed;
  }

  // visible：只放这些人（兴趣范围）；不给就放同一张图的所有人。自己一定在里面。count 是全寺在场的真实人数。
  // 地图是 you 所在的那一张；没有 you（观礼）就是默认地图
  snapshot(you, visible) {
    const me = you != null && this.people.get(you), M = me ? this.mapOf(me) : this.map0;
    const list = [...this.people.values()].filter((p) => p.id === you || (this.mapOf(p) === M && (!visible || visible.has(p.id))));
    return {
      t: 'snapshot', you, map: M.id, now: this.now(), count: this.publicCount(), mc: this.publicMapCounts(), // map：这份快照是哪一张图（#414：画面照它换地图）；mc：每张图在场的人数（第 4 步）；都只数普通访客（#579）
      people: list.map((p) => this.pub(p)),
      ...M.pub(this.now()), // 供奉，和这张图有的菜园、落叶、砖
    };
  }

  freeSeat() {
    // 后台把座位数改小时，已经在寺里的人留着（座位号可能超过新的座位数），人数到了座位数就如实说满了
    if (this.people.size >= this.seats) return -1;
    const used = new Set([...this.people.values()].map((p) => p.seat));
    const free = [];
    for (let i = 0; i < this.seats; i++) if (!used.has(i)) free.push(i);
    if (!free.length) return -1;
    const front = free.slice(0, Math.max(1, Math.ceil(free.length / 2))); // 优先坐前排
    return front[(this.rand() * front.length) | 0];
  }

  // ---------- 在场 ----------
  // 同一个 token 在宽限期内回来，接管原来的座位和静坐状态。
  // tag（#579）：服务器兑换了 hello 带的票才给（1 测试、2 维护）；只有这次新建人物才用，回来的人照原来的。
  // 没有票、但这个 token 记在 tagged 里（宽限期过了又回来，#579 a）：新建人物照表给。p.tg 写进存档，重启后照旧
  join(token, tag = 0) {
    if (!validToken(token)) return { error: 'hello' };
    const known = this.byToken.get(token);
    if (known) {
      const p = this.people.get(known);
      if (!p.online) this._tally(p, 1); // 已经在线的同一个 token 再 hello：人数不变
      p.online = true; p.away = false; p.leftAt = 0;
      this._remember(token, p.tg);
      return { person: p, resumed: true, events: [this.stateEv(p)] };
    }
    const seat = this.freeSeat();
    if (seat < 0) return { error: 'full' };
    const t = this.now();
    let id; do { id = randomId(this.rand); } while (this.people.has(id));
    const at = this.spawnPoint();
    const p = {
      id, token, seat, color: (this.rand() * 8) | 0, n: this.freeName(), map: this.defaultMap, // 新来的人在默认地图的山门
      x: at.x, z: at.z, dx: at.x, dz: at.z, mt: t, moves: [],
      sitting: false, away: false, online: true, leftAt: 0,
      last: {},
    };
    const tg = tag === 1 || tag === 2 ? tag : this.tagOf(token);
    if (tg) { p.tg = tg; this._remember(token, tg); }
    this.people.set(id, p); this._tally(p, 1);
    this.byToken.set(token, id);
    return { person: p, resumed: false, events: [{ t: 'ev', a: 'join', p: this.pub(p) }] };
  }

  // 连接断开：不立刻离开，标记为暂离，宽限期后由 tick() 移除。
  disconnect(id) {
    const p = this.people.get(id);
    if (!p || !p.online) return { events: [] };
    this._tally(p, -1); p.online = false; p.leftAt = this.now();
    this._remember(p.token, p.tg); // 宽限期从这一刻算：表里的期限一定比它长
    p.carry = 0; // 挑着的水（#369）：断线就倒回井里，不会凭空进缸
    p.brick = 0; // 抱着的砖（#367）：断线就放回砖堆，工地不会凭空多
    return { events: [this.stateEv(p)] };
  }

  // 回来的人已经送了 hello、在山门外排队（#327，#144 D3）：排队期间不算过期，座位、名字、位置、静坐都留着。
  // 同一个 token 可能有两条连线在排，所以是计数。不在排了（轮到、断线）就 release：还没回来的人从这一刻重新算宽限期。
  hold(token) {
    const p = this.people.get(this.byToken.get(token));
    if (!p) return false;
    p.held = (p.held || 0) + 1;
    return true;
  }
  release(token) {
    const p = this.people.get(this.byToken.get(token));
    if (!p || !p.held) return;
    if (--p.held === 0 && !p.online) p.leftAt = this.now();
  }

  // 立即离开（不给宽限期）：用于违规被踢的连接
  remove(id) {
    const p = this.people.get(id);
    if (!p) return { events: [] };
    if (p.online) this._tally(p, -1);
    this.unsit(p);
    this.people.delete(id); this.byToken.delete(p.token);
    return { events: [onMap({ t: 'ev', a: 'leave', id }, this.mapOf(p).id)] };
  }

  stateEv(p) { const e = { t: 'ev', a: 'state', id: p.id, sitting: p.sitting, away: p.away || !p.online }; if (p.carry) e.w = p.carry; if (p.brick) e.b = 1; return e; } // w：挑着几份水（#369）；b：抱着砖（#367）；没有就不写

  // 只有状态真的变了才广播（防止"出定"广播风暴）
  // 要坐下（sitting: true）一定回请求者一条（#344，有界：一个请求一条）：ok{a:'state', sitting} 坐下了；no{a:'state', reason:'taken'} 蒲团已经有人，reason:'monk' 是留给寺里僧人的坐垫
  // 停下来正好在蒲团上就占住它（服务器串行处理，先到的先得）；别的地方照旧自由静坐、不占任何东西
  setState(id, s = {}) {
    const p = this.people.get(id);
    if (!p || !p.online) return { events: [], reply: [] };
    let changed = false;
    const events = [], reply = [];
    if (typeof s.sitting === 'boolean' && s.sitting !== p.sitting) {
      if (s.sitting) {
        const halted = this.halt(p, this.now()); // 坐下就停在原地；还在走的话，告诉大家停在哪里
        if (halted) events.push(this.moveEv(p));
        const M = this.mapOf(p), c = cushionAt(M.world, p.dx, p.dz), holder = c && M.cushions.get(c.key);
        if (c && isMonkCushion(M.world, c.key)) reply.push({ t: 'no', a: 'state', reason: 'monk' }); // 留给寺里僧人的坐垫（temple-front#146）：他们去经行时也空着
        else if (holder && holder !== p.id && this.people.has(holder)) reply.push({ t: 'no', a: 'state', reason: 'taken' });
        else {
          p.sitting = true; changed = true;
          if (c) { M.cushions.set(c.key, p.id); p.cushion = c.key; }
          reply.push({ t: 'ok', a: 'state', sitting: true });
        }
      } else { p.sitting = false; changed = true; this.unsit(p); }
    } else if (s.sitting === true) reply.push({ t: 'ok', a: 'state', sitting: true }); // 本来就坐着（重连对齐）：照样确认
    if (typeof s.away === 'boolean' && s.away !== p.away) { p.away = s.away; changed = true; }
    if (changed) events.push(this.stateEv(p));
    return { events, reply };
  }

  // ---------- 移动：只同步目的地 ----------
  moveEv(p) { return { t: 'ev', a: 'move', id: p.id, x: p.dx, z: p.dz }; }

  // 从此刻的位置直线走向 (x, z)。目的地要能站、直线不能穿过建筑和水池；绕路由客户端拆成几段。
  // 被拒绝时回传服务器认为的位置，让画面改正。静坐中移动 = 起身。
  // 礼拜中（三拜 18 秒，#246）：没带 interrupt 的移动照旧拒绝（no:worship，例如走到一半的路线还在送），礼拜继续；
  // 带了 interrupt（访客按方向键、点地面、Esc = 走到原地）就照一般的移动检查，通过了才结束礼拜（发 ev:move，看得到起拜的人都收到）；
  // 被拒绝（blocked、rate）就什么都不改，礼拜照样继续。
  move(id, x, z, interrupt = false) {
    const p = this.people.get(id);
    if (!p || !p.online) return { events: [], reply: [] };
    const t = this.now(), cur = posAt(p, t);
    const no = (reason, wait) => ({ events: [], reply: [{ t: 'no', a: 'move', reason, x: r2(cur.x), z: r2(cur.z), ...(wait ? { wait: Math.ceil(wait) } : {}) }] });
    if (interrupt !== true && this.worshipLeft(p, t) > 0) return no('worship');
    p.moves = p.moves.filter((m) => t - m < 1000);
    if (p.moves.length >= MOVE_PER_SEC) return no('rate', 1000 - (t - p.moves[0]));
    if (typeof x !== 'number' || typeof z !== 'number') return no('blocked');
    const to = { x: r2(x), z: r2(z) };
    if (!clearPath(cur, to, this.mapOf(p).world)) return no('blocked');
    p.moves.push(t);
    p.x = cur.x; p.z = cur.z; p.dx = to.x; p.dz = to.z; p.mt = t;
    p.act = null; // 一走动，进行中的动作就结束了
    const events = [];
    if (p.sitting) { p.sitting = false; this.unsit(p); events.push(this.stateEv(p)); }
    events.push(this.moveEv(p));
    return { events, reply: [] };
  }

  // ---------- 动作 ----------
  // 礼拜还剩几毫秒（没在礼拜、已经拜完、走动中断了都是 0）
  worshipLeft(p, t) { return p.act?.a === 'worship' ? Math.max(0, this.actions.worship.dur - (t - p.act.t0)) : 0; }

  act(id, a, arg = {}) {
    if (a === 'garden') return this.work(id, arg);
    if (a === 'water') return this.haul(id);
    if (a === 'sweep') return this.sweep(id, arg);
    if (a === 'brick') return this.carryBrick(id);
    const p = this.people.get(id);
    const r = Object.prototype.hasOwnProperty.call(this.actions, a) ? this.actions[a] : null;
    if (!p || !p.online || !r) return { events: [], reply: [] };
    const t = this.now(), M = this.mapOf(p);
    const no = (reason, wait) => ({ events: [], reply: [{ t: 'no', a, reason, ...(wait ? { wait: Math.ceil(wait) } : {}) }] });

    // 还在三拜（#246）：冷却（10 秒，从起拜算）过了也不重新开始，回 no:worship 和还剩几毫秒；中断了（走动）才照冷却算
    if (a === 'worship') { const left = this.worshipLeft(p, t); if (left > 0) return no('worship', left); }
    if (r.cooldown) {
      const wait = r.cooldown - TOLERANCE_MS - (t - (p.last[a] || 0));
      if (wait > 0) return no('cooldown', wait + TOLERANCE_MS);
    }
    if (r.roomCooldown) {
      const wait = r.roomCooldown - TOLERANCE_MS - (t - (M.roomLast[a] || 0));
      if (wait > 0) return no('room', wait + TOLERANCE_MS);
    }
    if (r.near && !nearObject(r.near, posAt(p, t), M.world)) return no('far');

    let to = null, back = false;
    if (r.target) {
      to = typeof arg.to === 'string' ? arg.to : '';
      const q = this.people.get(to), monk = a === 'bow' && !q ? monksAt(M.world, t)[monkIndex(to)] : null; // 寺里的僧人（temple-front#146）：照行程表算他在哪里
      if (monk) { if (!monk.free) return no('monk'); } // 打坐、经行的时候不回应，如实说；先说这个，不叫人走过去
      else if (!q || !q.online || to === id || this.mapOf(q) !== M) return no('target'); // 别的地图上的人：看不到，也不能向他鞠躬（#414）
      if (r.reach) {
        const a = posAt(p, t), b = monk || posAt(q, t);
        if (Math.hypot(a.x - b.x, a.z - b.z) > r.reach + REACH_SLACK) return no('far');
      }
      const pair = this.bows.get(id + '>' + to);
      if (pair && t - pair.at < r.pairCooldown) return no('pair', r.pairCooldown - (t - pair.at));
      const rev = this.bows.get(to + '>' + id);
      back = !!(rev && !rev.answered && t - rev.at < BOW_BACK_MS);
      if (back) rev.answered = true;
      this.bows.set(id + '>' + to, { at: t, answered: back || !!monk }); // 回礼本身不再要求回礼
    }

    if (r.kind === 'offering') {
      const list = M.offerings[a];
      if (list.filter((o) => o.by === id).length >= r.perPerson) return no('mine');
      if (list.length >= r.slots) return no('full'); // 后台把位置数改小时，已经供上的照样留着，满了就不能再供
      const used = new Set(list.map((o) => o.slot));
      const free = [];
      for (let s = 0; s < r.slots; s++) if (!used.has(s)) free.push(s);
      if (!free.length) return no('full');
      const item = { id: randomId(this.rand), slot: free[(this.rand() * free.length) | 0], at: t, by: id, ttl: r.ttl };
      list.push(item);
      p.last[a] = t; if (r.roomCooldown) M.roomLast[a] = t;
      if (r.dur) p.act = { a, t0: t };
      return { events: [onMap({ t: 'ev', a, item, t0: t }, M.id)], reply: [] };
    }

    // gesture
    // 佛前礼拜垫（#359）：停下来正好在垫子上礼拜就占着它，这一拜做完（dur）或走开（act 清掉）自然放掉；别人正在那个垫子上拜就如实说有人
    let mat = null;
    if (a === 'worship') {
      const c = posAt(p, t); mat = matAt(M.world, r2(c.x), r2(c.z));
      const h = mat && M.mats.get(mat.key), q = h && h.id !== id && this.people.get(h.id);
      if (q && q.act?.a === 'worship' && q.act.t0 === h.t0 && t - h.t0 < r.dur) return no('taken');
    }
    p.last[a] = t; if (r.roomCooldown) M.roomLast[a] = t;
    if (r.dur) p.act = to ? { a, t0: t, to } : { a, t0: t };
    if (mat) M.mats.set(mat.key, { id, t0: t }); // 最多 3 笔（垫子数），不用另外清
    const ev = { t: 'ev', a, by: id, t0: t }; // t0：服务器时间，画面据此算动画进度（和快照里的 act.t0 同一个基准）
    if (to) { ev.to = to; ev.back = back; }
    // 先同步停下的位置，再播放礼拜。
    if (a === 'worship' && this.halt(p, t)) return { events: [this.moveEv(p), ev], reply: [] };
    return { events: [ev], reply: [] };
  }

  // 菜园劳动（#366）：do{a:'garden', n: 第几块畦, s: 访客看到的状态}。要站在那块畦旁边，每人 GARDEN.cooldown 一次；
  // 做了什么（播种、浇水、收）由畦现在的状态决定，结果发给所有人（ev{a:'garden', by, t0, n, step, plot, tank}）
  work(id, arg) {
    const p = this.people.get(id);
    if (!p || !p.online) return { events: [], reply: [] };
    const t = this.now(), a = 'garden', M = this.mapOf(p);
    const no = (reason, wait) => ({ events: [], reply: [{ t: 'no', a, reason, ...(wait ? { wait: Math.ceil(wait) } : {}) }] });
    const n = arg.n;
    if (!M.garden || !Number.isInteger(n) || n < 0 || n >= M.garden.plots.length) return no('target'); // 这张图没有菜园（#414）
    const wait = GARDEN.cooldown - TOLERANCE_MS - (t - (p.last[a] || 0));
    if (wait > 0) return no('cooldown', wait + TOLERANCE_MS);
    if (!nearObject(`plot${n}`, posAt(p, t), M.world)) return no('far');
    const r = M.garden.work(n, arg.s, t, this.rand);
    if (r.reason) return no(r.reason);
    p.last[a] = t;
    const ev = { t: 'ev', a, by: id, t0: t, n, step: r.step, plot: r.plot, tank: M.garden.tank };
    return this.halt(p, t) ? { events: [this.moveEv(p), ev], reply: [] } : { events: [ev], reply: [] }; // 先停下来，再弯腰
  }

  // 挑水（#369）：do{a:'water'}，做什么看站在哪里：
  //   井边、没挑着 → 打两桶（p.carry = GARDEN.carry）；井边、挑着 → 倒回井里（不想挑了）；
  //   缸边、挑着 → 倒进缸里（满了回 full、照样挑着；缸只剩一份就倒一份、另一份照样挑着）；缸边、没挑着 → empty；都不在 → far。
  // 挑着的状态跟着 ev:state 走（w），只有看得到他的人收到；缸里的水变了是 ev:garden（pour）发给所有人（倒水的次数有缸的上限管着）。
  // 断线、离寺、重启都不留着（不存档）：水回到井里，缸里不会凭空多
  haul(id) {
    const p = this.people.get(id);
    if (!p || !p.online) return { events: [], reply: [] };
    const t = this.now(), a = 'water', M = this.mapOf(p);
    const no = (reason, wait) => ({ events: [], reply: [{ t: 'no', a, reason, ...(wait ? { wait: Math.ceil(wait) } : {}) }] });
    const wait = GARDEN.cooldown - TOLERANCE_MS - (t - (p.last[a] || 0));
    if (wait > 0) return no('cooldown', wait + TOLERANCE_MS);
    const at = posAt(p, t), well = nearObject('well', at, M.world), tank = nearObject('tank', at, M.world);
    const events = [];
    if (well) {
      p.carry = p.carry ? 0 : GARDEN.carry;
    } else if (tank && M.garden) {
      if (!p.carry) return no('empty');
      const k = M.garden.fill(p.carry);
      if (!k) return no('full');
      p.carry -= k;
      events.push({ t: 'ev', a: 'garden', by: id, t0: t, step: 'pour', tank: M.garden.tank });
    } else return no('far');
    p.last[a] = t;
    if (this.halt(p, t)) events.unshift(this.moveEv(p)); // 先停下来
    events.unshift(this.stateEv(p));
    return { events, reply: [] };
  }

  // 打扫（#368）：do{a:'sweep', n: 第几处, s: 访客看到的堆数}。要站在那处旁边，每人 SWEEP.cooldown 一次；
  // 扫掉一堆发给所有人（ev{a:'sweep', by, t0, n, spot:[n0, t0]}）：次数受落回来的速度管着
  sweep(id, arg) {
    const p = this.people.get(id);
    if (!p || !p.online) return { events: [], reply: [] };
    const t = this.now(), a = 'sweep', M = this.mapOf(p);
    const no = (reason, wait) => ({ events: [], reply: [{ t: 'no', a, reason, ...(wait ? { wait: Math.ceil(wait) } : {}) }] });
    const n = arg.n;
    if (!M.leaves || !Number.isInteger(n) || n < 0 || n >= M.leaves.spots.length) return no('target'); // 这张图没有落叶（#414）
    const wait = SWEEP.cooldown - TOLERANCE_MS - (t - (p.last[a] || 0));
    if (wait > 0) return no('cooldown', wait + TOLERANCE_MS);
    if (!nearObject(`leaf${n}`, posAt(p, t), M.world)) return no('far');
    const r = M.leaves.sweep(n, arg.s, t);
    if (r.reason) return no(r.reason);
    p.last[a] = t;
    const ev = { t: 'ev', a, by: id, t0: t, n, spot: r.spot };
    return this.halt(p, t) ? { events: [this.moveEv(p), ev], reply: [] } : { events: [ev], reply: [] };
  }

  // 搬砖（#367）：do{a:'brick'}，做什么看站在哪里：
  //   砖堆旁、没抱着 → 抱一块（p.brick = 1）；砖堆旁、抱着 → 放回去（不想搬了）；
  //   工地旁、抱着 → 放下，工地多一块（满了回 full、照样抱着）；工地旁、没抱着 → empty；都不在 → far。
  // 抱着的状态跟着 ev:state 走（b），只有看得到他的人收到；工地的砖数变了是 ev{a:'brick', step:'put', count} 发给所有人（次数有工地的上限管着）。
  // 断线、离寺、重启都不留着（不存档）：砖回到砖堆，工地只因为真的放下而多
  carryBrick(id) {
    const p = this.people.get(id);
    if (!p || !p.online) return { events: [], reply: [] };
    const t = this.now(), a = 'brick', M = this.mapOf(p);
    const no = (reason, wait) => ({ events: [], reply: [{ t: 'no', a, reason, ...(wait ? { wait: Math.ceil(wait) } : {}) }] });
    const wait = BRICKS.cooldown - TOLERANCE_MS - (t - (p.last[a] || 0));
    if (wait > 0) return no('cooldown', wait + TOLERANCE_MS);
    const at = posAt(p, t), pile = nearObject('brickpile', at, M.world), site = nearObject('bricksite', at, M.world);
    const events = [];
    if (pile) p.brick = p.brick ? 0 : 1;
    else if (site && M.bricks) {
      if (!p.brick) return no('empty');
      if (!M.bricks.put()) return no('full');
      p.brick = 0;
      events.push({ t: 'ev', a, by: id, t0: t, step: 'put', count: M.bricks.count });
    } else return no('far');
    p.last[a] = t;
    if (this.halt(p, t)) events.unshift(this.moveEv(p)); // 先停下来
    events.unshift(this.stateEv(p));
    return { events, reply: [] };
  }

  // ---------- 传送（#414）：go{map} ----------
  // 要站在这张图往那张图的入口旁边（world.objects 里 to 是那张图的物件），每人 GO_MS 一次，礼拜中不能走（和 move 一样）。
  // admit()：其他检查都过了才问（服务器：山门的入寺令牌桶，#414 审计），回 true 才走，回数字是要等几毫秒（回 no:busy）。
  // 照"离开旧图"的规则：起身、放掉蒲团（礼拜垫跟着动作结束自然放掉），挑着的水、抱着的砖照断线的规则放回，进行中的动作结束；
  // 然后放到新图的到达点（spawn）。全寺人数、座位、名字都不变。
  // 回传 { reply, from }：from 是原来那张图的 id（服务器照它在旧图的兴趣范围拿掉他、给看得到他的人发 leave）；成功时 reply 是空的，他自己收到新的快照
  go(id, to, admit = () => true) {
    const p = this.people.get(id);
    if (!p || !p.online) return { reply: [] };
    const t = this.now(), a = 'go', M = this.mapOf(p);
    const no = (reason, wait) => ({ reply: [{ t: 'no', a, reason, ...(wait ? { wait: Math.ceil(wait) } : {}) }] });
    if (!this.hasMap(to) || this.maps[to] === M) return no('target'); // 不认得的地图（含 constructor、__proto__ 这类继承来的名字）、已经在那张图
    const wait = GO_MS - TOLERANCE_MS - (t - (p.last[a] || 0));
    if (wait > 0) return no('cooldown', wait + TOLERANCE_MS);
    const objs = M.world.objects, gate = Object.keys(objs).find((k) => objs[k].to === to);
    if (!gate) return no('target'); // 这张图没有往那里的入口
    if (!nearObject(gate, posAt(p, t), M.world)) return no('far');
    if (this.worshipLeft(p, t) > 0) return no('worship');
    const ok = admit();
    if (ok !== true) return no('busy', ok);
    this.unsit(p); p.sitting = false; // 起身，放掉蒲团（unsit 照旧图）
    p.carry = 0; p.brick = 0;         // 水回到井里、砖回到砖堆（和断线一样）
    p.act = null; p.moves = []; p.last[a] = t;
    const at = this.spawnPoint(this.maps[to]);
    if (p.online) this._tally(p, -1); // 各图人数跟着换（分类、公开的各图人数也一起）：旧图减、新图加
    p.map = to; p.x = p.dx = at.x; p.z = p.dz = at.z; p.mt = t;
    if (p.online) this._tally(p, 1);
    return { reply: [], from: M.id };
  }

  // ---------- 定时：每秒调用一次 ----------
  tick() {
    const t = this.now();
    const events = [];
    for (const M of Object.values(this.maps)) { // 每张图的供奉各自到期（只有一张图时和原来一样）
      for (const [a, list] of Object.entries(M.offerings)) {
        const ttl = this.actions[a].ttl;
        for (let i = list.length - 1; i >= 0; i--) {
          if (t - list[i].at >= (list[i].ttl || ttl)) { events.push(onMap({ t: 'ev', a: 'expire', kind: a, id: list[i].id }, M.id)); list.splice(i, 1); }
        }
      }
    }
    for (const p of [...this.people.values()]) {
      if (!p.online && !p.held && t - p.leftAt >= GRACE_MS) {
        this.unsit(p);
        this.people.delete(p.id); this.byToken.delete(p.token);
        events.push(onMap({ t: 'ev', a: 'leave', id: p.id }, this.mapOf(p).id));
      }
    }
    for (const [k, b] of this.bows) if (t - b.at > this.actions.bow.pairCooldown) this.bows.delete(k);
    return { events };
  }

  // ---------- 存档 ----------
  // 默认地图的菜园、落叶、砖、供奉照旧写在最上层（旧版程序、旧的存档都是这个样子）；别的地图写在 maps 里，人带 map（在默认地图的不写）。
  // 只有一张图时，写出来的和原来完全一样
  toJSON() {
    const M0 = this.map0, others = Object.values(this.maps).filter((M) => M !== M0);
    return {
      v: 2, savedAt: this.now(),
      people: [...this.people.values()].map((p) => {
        const c = posAt(p, this.now());
        const o = { id: p.id, token: p.token, seat: p.seat, color: p.color, n: p.n, sitting: p.sitting, x: r2(c.x), z: r2(c.z) };
        if (!p.online) o.leftAt = p.leftAt; // 已经断线的人：照原来离开的时间算宽限期，重启不让他多留（#327）
        if (this.mapOf(p) !== M0) o.map = p.map;
        if (p.tg) o.tg = p.tg; // 标识（#579 a）：重启后照旧，不被算进公开人数
        return o;
      }),
      ...(this.tagged.size ? { tags: [...this.tagged].map(([token, e]) => [token, e.tg, e.exp]) } : {}), // 没有就不写：旧的存档样子不变
      ...M0.toJSON(),
      ...(others.length ? { maps: Object.fromEntries(others.map((M) => [M.id, M.toJSON()])) } : {}),
    };
  }

  // 重启后：所有人先算"暂离"，宽限期内回来就能回到原座位、原位置、原名字。
  // 存档时在线的人从重启这一刻起算宽限期；存档时已经断线的人照原来离开的时间算（#327：连续重启不会一直留着）
  // v1 存档（还没有位置和名字）也能读：位置放在山门内，名字重新分配。
  // 地图（#414）：没写 map 的（旧存档、在默认地图的）在默认地图；写了但现在没有那张图（设定改了）就放到默认地图的山门、站着
  restore(d) {
    if (!d || (d.v !== 1 && d.v !== 2)) return;
    const t = this.now();
    for (const q of d.people || []) {
      // 座位号超过现在的座位数（后台刚改小）也留着：在寺里的人不会因为改设定被请出去，离开后就不再补人
      if (!validToken(q.token) || this.people.has(q.id) || !(Number.isInteger(q.seat) && q.seat >= 0)) continue;
      if ([...this.people.values()].some((p) => p.seat === q.seat)) continue;
      const known = q.map === undefined || (typeof q.map === 'string' && Object.prototype.hasOwnProperty.call(this.maps, q.map));
      const M = known && q.map !== undefined ? this.maps[q.map] : this.map0;
      const at = known && walkable(q.x, q.z, M.world) ? { x: r2(q.x), z: r2(q.z) } : this.spawnPoint(M);
      const nameOk = Number.isInteger(q.n) && q.n >= 0 && q.n < NAME_ADJ * NAME_NOUN && ![...this.people.values()].some((p) => p.n === q.n);
      this.people.set(q.id, {
        id: q.id, token: q.token, seat: q.seat, color: (q.color | 0) % 8, n: nameOk ? q.n : this.freeName(), map: M.id, sitting: known && !!q.sitting,
        x: at.x, z: at.z, dx: at.x, dz: at.z, mt: t, moves: [],
        away: false, online: false, leftAt: Number.isFinite(q.leftAt) && q.leftAt > 0 && q.leftAt <= t ? q.leftAt : t, last: {},
        ...(TAGS.has(q.tg) ? { tg: q.tg } : {}), // 读回的人都不在线，计数不用动；不认得的值照普通访客
      });
      this.byToken.set(q.token, q.id);
    }
    // 带标识的 token 表（#579 a）：照存档的顺序放回（最旧的在前），过期的、不认得的不要
    if (Array.isArray(d.tags)) for (const e of d.tags) {
      if (!Array.isArray(e) || !validToken(e[0]) || !TAGS.has(e[1]) || !Number.isFinite(e[2]) || e[2] <= t) continue;
      this.tagged.delete(e[0]); this.tagged.set(e[0], { tg: e[1], exp: Math.min(e[2], t + TAG_TTL_MS) });
      while (this.tagged.size > TAG_MAX) this.tagged.delete(this.tagged.keys().next().value);
    }
    // 蒲团照"谁坐在哪个蒲团上"重建（#344），每张图各自一份；旧存档里两个人坐在同一个蒲团上（锁之前的资料）：留先读到的，后面的改成站着
    for (const M of Object.values(this.maps)) M.cushions.clear();
    for (const p of this.people.values()) {
      p.cushion = null;
      if (!p.sitting) continue;
      const M = this.mapOf(p), c = cushionAt(M.world, p.x, p.z);
      if (!c) continue;
      if (M.cushions.has(c.key) || isMonkCushion(M.world, c.key)) { p.sitting = false; continue; } // 留给僧人的坐垫也一样改成站着（temple-front#146）
      M.cushions.set(c.key, p.id); p.cushion = c.key;
    }
    // 菜园、落叶、砖、供奉：默认地图读最上层（旧存档就是这样），别的地图读 maps 里自己的那一份（没有就是新的）
    for (const M of Object.values(this.maps)) M.restore(M === this.map0 ? d : d.maps?.[M.id], t);
  }
}
