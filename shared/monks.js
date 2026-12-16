// 静山寺 · 寺里的僧人（temple-front#146）：一队僧人经行、打坐的固定行程表。纯函数，服务器、画面、测试共用一份。
// - 他们不是访客：不进 Room.people，服务器不存、不广播、不算进任何人数。每个人的画面照服务器时间算出他们在哪里，所以大家看到的一样。
//   画面上他们是成年人的样子、访客是 Q 版，这样就分得出来，头上不挂牌子（CLAUDE.md 诚实原则第 1 条；维护者 temple-front#146 7772858238）。
// - 打坐坐大殿最靠近佛像那一排、中间走道两边的真坐垫（维护者 7769884753「以身示范」）：固定留给他们，访客坐不了（Room.setState 回 no:monk）。
// - 一轮 cycleMs：起身 → 排成一列沿中间走道出殿 → 顺时针绕林荫道一圈（右手朝圈里，照绕佛的习惯）→
//   整队在林荫道西侧停 pauseMs，转身面向大道 → 回殿、坐回原来的坐垫，一起坐 sitMs →
//   外侧 4 位起身做事（第三步），中间 4 位继续坐：两位到林荫道两边扫地，两位送东西到左右讲堂门口；做完回来坐到下一轮。
// - 做事只是画面：扫地不减少落叶堆，不点灯、不上香、不敲钟（那些都代表真的有访客做过；窗口1 Fable 7769740179）。
// - 停着的时候（整队停下、停着扫地、停在讲堂门口）向他们鞠躬，僧人会回礼（点头，不合掌、不弯腰，见 DECISIONS 2026-12-16；Room.act 的 bow，to 是 monkId）：鞠躬的 t0 过 bowBackMs 由每个人的画面一起演；打坐、经行、起身、准备坐下时不回应。
// 只有有大殿的地图（默认地图）才有；竹林精舍没有。不依赖浏览器、不依赖 three.js。
import { cushionLayout } from './cushions.js';

export const MONKS = Object.freeze({
  perSide: 4,         // 走道每边几位（共 8 位，左右对称）
  speed: 0.7,         // 经行的速度（米/秒），比访客走路慢
  gap: 1.6,           // 一列里前后两位隔多远（米）
  standMs: 4000,      // 起身（转身朝外）、走到坐垫后站定再坐下，各花多久
  pauseMs: 120_000,   // 绕完圈在林荫道上停多久：这段时间会回礼
  turnMs: 1200,       // 停下来转身面向大道、走之前转回去，各花多久
  bowBackMs: 1200,    // 有人鞠躬以后过多久回礼（鞠躬本身 1.9 秒）
  bowMs: 1900,        // 回礼（点头）多长，和访客的鞠躬一样
  sitMs: 180_000,     // 经行回来，大家一起坐多久，外侧 4 位才起身做事
  sweepMs: 45_000,    // 扫地：每一处停多久（共 3 处）
  sweepLagMs: 25_000, // 西边扫地的比东边晚多久起身：不同时走开，找得到人回礼的时间长一点
  errandMs: 60_000,   // 送东西：在讲堂门口停多久
  cycleMs: 900_000,   // 一轮多久：其余时间都在打坐
});
const LANE = 5, SOUTH = 4; // 林荫道上走的那条线离中轴多远；掉头的圆心最南到哪里（再往南没有树荫）
const TURN_BACK = 2000;    // 做完事掉头往回走，转身花多久（毫秒；转 180°，比停下来转 90° 久）
const SMOOTH = 0.5;        // 转弯前后各取几米平均，转角不会折一下

const plans = new WeakMap();
// 这张地图的行程：null = 没有僧人；{ seats: [蒲团…], keys: Set, monks: [{ seat, path, up, go, end, down, work }…], halt }（work：做事那一趟，见 workPlan；没算停下来那段的时刻；halt：整队几时停下。时刻是一轮里的毫秒，同一份 world 只算一次）
function plan(world) {
  let out = plans.get(world);
  if (out !== undefined) return out;
  out = null;
  const hall = cushionLayout(world).find((r) => r.id === 'hall');
  if (hall && world.zones?.avenue) {
    const last = Math.max(...hall.points.map((p) => p.row)); // row 从门口往里数，最后一排最靠近佛像
    // 一列的先后：靠走道的先走，左右轮流（东 0、西 0、东 1、西 1……）
    const seats = hall.points.filter((p) => p.row === last && p.col < MONKS.perSide).sort((a, b) => a.col - b.col || b.x - a.x);
    if (seats.length) {
      const loop = loopPath(world), msPerM = 1000 / MONKS.speed;
      const monks = seats.map((seat) => {
        const side = Math.sign(seat.x), z = seat.z;
        // 坐垫后面的过道 → 穿过礼拜垫（#359）和第二排坐垫之间的空隙 → 中间走道
        const out = [[seat.x, z], [seat.x, z + 1.25], ...(Math.abs(seat.x) > 3 ? [[side * 3, z + 1.25]] : []), [side * 2.5, z + 1.8], [side * 1.6, z + 2.5]];
        return { seat, out, lead: lengthOf([...out, loop[0]]), path: measure([...out, ...loop, ...out.slice().reverse()]) };
      });
      // 第 i 位到中间走道的时刻比第一位晚 i × gap 的路程；倒推每个人几时离开坐垫，最早的那位一轮开始就起身
      const raw = monks.map((m, i) => (i * MONKS.gap - m.lead) * msPerM), first = Math.min(...raw);
      monks.forEach((m, i) => {
        m.up = raw[i] - first;                              // 起身
        m.go = m.up + MONKS.standMs;                        // 开始走
        m.end = m.go + m.path.len * msPerM;                 // 走回坐垫后面、站定
        m.down = m.end + MONKS.standMs;                     // 坐下
      });
      // 领头的走到林荫道西侧北端时整队一起停：后面的人都还在西侧或掉头的那一段
      const k = loop.findIndex(([x, z]) => x === -LANE && z === world.regions.hall.door.z + 15);
      const halt = monks[0].go + (monks[0].lead + lengthOf(loop.slice(0, k + 1))) * msPerM;
      const start = Math.max(...monks.map((m) => m.down)) + MONKS.pauseMs + MONKS.sitMs;
      monks.forEach((m, i) => { m.work = workPlan(world, m, i, start); });
      out = { halt, seats: Object.freeze(seats), keys: new Set(seats.map((s) => s.key)), monks };
    }
  }
  plans.set(world, out);
  return out;
}

// 大家共走的那一圈：殿里的中间走道 → 殿门 → 香炉东边 → 林荫道东侧往南 → 掉头 → 西侧往北 → 香炉西边 → 殿门 → 走道
function loopPath(world) {
  const { door } = world.regions.hall, zs = Math.min(SOUTH, world.zones.avenue.z1 - LANE - 2); // 院落少、寺院短：在石栏以北掉头
  const aisle = [0, door.z - 16], down = [[0, door.z + 1.5], [3, door.z + 4], [3, door.z + 10], [LANE, door.z + 15], [LANE, zs]];
  const turn = Array.from({ length: 11 }, (_, i) => { const a = ((i + 1) / 12) * Math.PI; return [Math.cos(a) * LANE, zs + Math.sin(a) * LANE]; });
  return [aisle, ...down, ...turn, ...down.map(([x, z]) => [-x, z]).reverse(), aisle];
}

// 做事的那一趟：第 4、5 位扫地，第 6、7 位送东西到自己那一边的讲堂；别的人、没有讲堂的小寺院是 null（继续坐着）。
// 左右各走各的一边，不穿过中轴；送东西的贴着大殿前面走，避开灯台和林荫树。{ job, up, end, down, legs: [{ path, d, from, to, stop, yaw, next }…] }：时刻是一轮里的毫秒；
// 每一段 from–to 在走，to–stop 停着做事（最后一段不停）；d：这一段之前走了几米；yaw、next：停下时、走之前的朝向
function workPlan(world, { seat, out }, i, start) {
  const side = Math.sign(seat.x), { door } = world.regions.hall, hall = world.regions[side < 0 ? 'lecture1' : 'lecture2'];
  const job = i === 4 || i === 5 ? 'sweep' : (i === 6 || i === 7) && hall ? 'carry' : null;
  if (!job) return null;
  const up = start + (i === 5 ? MONKS.sweepLagMs : 0), exit = [...out, [side * 1.6, door.z + 1.5]];
  const lane = [...exit, [side * 3, door.z + 4], [side * 3, door.z + 10], [side * LANE, door.z + 15]];
  const routes = job === 'sweep'
    ? [lane, [lane.at(-1), [side * LANE, door.z + 19]], [[side * LANE, door.z + 19], [side * LANE, door.z + 23]], [[side * LANE, door.z + 23], ...lane.slice().reverse()]]
    : [[...exit, [side * 4, door.z + 3], [side * 22, door.z + 3], [side * 26, hall.door.z], ...[[8, 5], [5.7, 4.9], [3.5, 3]].map(([x, z]) => [hall.door.x - side * x, hall.door.z + z])]]; // 停在门边，离门的中线 3 米、斜着面向门：不挡访客进门
  if (job === 'carry') routes.push(routes[0].slice().reverse());
  const stopMs = job === 'sweep' ? MONKS.sweepMs : MONKS.errandMs;
  let at = up + MONKS.standMs, d = 0;
  const legs = routes.map((pts, k) => {
    const path = measure(pts), from = at, to = from + (path.len / MONKS.speed) * 1000, leg = { path, d, from, to, stop: k < routes.length - 1 ? to + stopMs : to };
    at = leg.stop; d += path.len;
    return leg;
  });
  legs.forEach((leg, k) => { leg.yaw = pose(leg.path, leg.path.len).yaw; leg.next = legs[k + 1] ? pose(legs[k + 1].path, 0).yaw : seat.yaw; });
  return { job, up, end: at, down: at + MONKS.standMs, legs };
}

const lengthOf = (pts) => { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; };
function measure(pts) {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, at, len: at[at.length - 1] };
}
// 沿着路走了 s 米的地方
function along({ pts, at, len }, s) {
  s = Math.max(0, Math.min(len, s));
  let lo = 1, hi = pts.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (at[m] < s) lo = m + 1; else hi = m; }
  const a = pts[lo - 1], b = pts[lo], k = at[lo] > at[lo - 1] ? (s - at[lo - 1]) / (at[lo] - at[lo - 1]) : 0;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
function pose(path, s) {
  const d = Math.min(SMOOTH, s, path.len - s), e = Math.max(d, 0.05);
  const p = along(path, s), a = along(path, s - d), b = along(path, s + d), h0 = along(path, s - e), h1 = along(path, s + e);
  return { x: (a[0] + p[0] + b[0]) / 3, z: (a[1] + p[1] + b[1]) / 3, yaw: Math.atan2(h1[0] - h0[0], h1[1] - h0[1]) };
}
const turnTo = (from, to, k) => { const d = Math.atan2(Math.sin(to - from), Math.cos(to - from)); return from + d * k; };

// 留给僧人的坐垫（照一列的先后；没有僧人的地图是空的）。画面给它们换一个看得出来的样子
export const monkCushions = (world) => plan(world)?.seats ?? [];
// 这个坐垫（cushionKey）是不是留给僧人的
export const isMonkCushion = (world, key) => plan(world)?.keys.has(key) ?? false;

// 僧人的编号（鞠躬的对象）：'monk0'…'monk7'，照一列的先后。访客的 id 是随机的 8 个字，不会和它一样
export const monkId = (i) => 'monk' + i;
export const monkIndex = (id) => (typeof id === 'string' && /^monk\d$/.test(id) ? Number(id[4]) : -1);

// t（服务器时间，毫秒）这一刻每位僧人在哪里、在做什么，照一列的先后；没有僧人的地图回 []
// { x, z, yaw, st, since, d, free, job }：yaw 和坐垫一样是 atan2(dx, dz)（0 = 朝南 +z）；
//   st：'sit' 打坐、'rise' 起身转身、'walk' 经行、'stand' 停在林荫道上、'settle' 回到坐垫站定准备坐下、
//     'sweep' 停着扫地、'errand' 停在讲堂门口办事；
//   since：这个状态几时开始（服务器时间，动作播到哪里照它算）；d：这一圈走了几米（脚步照它对）；
//   free：现在向他鞠躬会不会回礼（停着、已经转过身，而且走之前来得及回完）；
//   job：这一趟出去做什么，从起身到坐下都一样：'sweep' 扫地、'carry' 送东西（手上拿什么照它画）；经行、打坐是 null
export function monksAt(world, t) {
  const P = plan(world);
  if (!P || !Number.isFinite(t)) return [];
  const { pauseMs, turnMs, standMs, speed, cycleMs } = MONKS;
  const u = ((t % cycleMs) + cycleMs) % cycleMs, t0 = t - u, on = u - P.halt; // on：停下来以后过了多久
  const v = on < 0 ? u : Math.max(P.halt, u - pauseMs), late = on < pauseMs ? 0 : pauseMs; // v：扣掉停着的时间
  return P.monks.map(({ seat, path, up, go, end, down, work }) => {
    const at = (st, since, yaw, d, job = null) => ({ x: seat.x, z: seat.z, yaw, st, since, d, free: false, job });
    if (v < up) return at('sit', t0 + (work?.down ?? down + pauseMs) - cycleMs, seat.yaw, 0);
    if (work && u >= work.up) {
      const { job, legs } = work;
      if (u < legs[0].from) return at('rise', t0 + work.up, turnTo(seat.yaw, pose(legs[0].path, 0).yaw, (u - work.up) / standMs), 0, job);
      if (u >= work.down) return at('sit', t0 + work.down, seat.yaw, 0);
      const leg = legs.find((l) => u < l.stop);
      if (!leg) return at('settle', t0 + work.end, seat.yaw, legs.at(-1).d + legs.at(-1).path.len, job);
      const s = Math.min(leg.path.len, ((u - leg.from) / 1000) * speed), p = pose(leg.path, s), d = leg.d + s;
      if (u < leg.to) return { ...p, st: 'walk', since: t0 + leg.from, d, free: false, job };
      const left = leg.stop - u; // 停着做事；要掉头的，走之前才转身
      return { ...p, yaw: turnTo(leg.yaw, leg.next, Math.max(0, 1 - left / TURN_BACK)), st: job === 'sweep' ? 'sweep' : 'errand', since: t0 + leg.to, d, free: left >= MONKS.bowBackMs + MONKS.bowMs + TURN_BACK, job };
    }
    if (v < go) return at('rise', t0 + up, turnTo(seat.yaw, pose(path, 0).yaw, (v - up) / standMs), 0);
    if (v < end) {
      const d = ((v - go) / 1000) * speed, p = pose(path, d);
      if (on < 0 || on >= pauseMs) return { ...p, st: 'walk', since: t0 + (late ? P.halt + pauseMs : go), d, free: false, job: null };
      const turned = Math.min(1, on / turnMs, (pauseMs - on) / turnMs);
      return { ...p, yaw: p.yaw - (Math.PI / 2) * turned, st: 'stand', since: t0 + P.halt, d, free: on >= turnMs && on + MONKS.bowBackMs + MONKS.bowMs <= pauseMs - turnMs, job: null };
    }
    return v < down ? at('settle', t0 + end + pauseMs, seat.yaw, path.len) : at('sit', t0 + down + pauseMs, seat.yaw, 0);
  });
}
