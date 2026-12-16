// 静山寺 · 寺里的僧人（temple-front#146）：一队僧人经行、打坐的固定行程表。纯函数，服务器、画面、测试共用一份。
// - 他们不是访客：不进 Room.people，服务器不存、不广播、不算进任何人数。每个人的画面照服务器时间算出他们在哪里，所以大家看到的一样。
//   画面一定要一直标明「寺里的僧人，不是访客」（CLAUDE.md 诚实原则第 1 条；窗口1 Fable 7769489949、7769740179）。
// - 打坐坐大殿最靠近佛像那一排、中间走道两边的真坐垫（维护者 7769884753「以身示范」）：固定留给他们，访客坐不了（Room.setState 回 no:monk）。
// - 一轮 cycleMs：起身 → 排成一列沿中间走道出殿 → 顺时针绕林荫道一圈（右手朝圈里，照绕佛的习惯）→
//   整队在林荫道西侧停 pauseMs，转身面向大道 → 回殿、坐回原来的坐垫，坐到下一轮。
// - 停着的时候向他们鞠躬，僧人会回礼（Room.act 的 bow，to 是 monkId）：鞠躬的 t0 过 bowBackMs 由每个人的画面一起演；打坐、经行、起身、准备坐下时不回应。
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
  bowMs: 1900,        // 回礼这一躬多长，和访客的鞠躬一样
  cycleMs: 600_000,   // 一轮多久：其余时间都在打坐
});
const LANE = 5, SOUTH = 4; // 林荫道上走的那条线离中轴多远；掉头的圆心最南到哪里（再往南没有树荫）
const SMOOTH = 0.5;        // 转弯前后各取几米平均，转角不会折一下

const plans = new WeakMap();
// 这张地图的行程：null = 没有僧人；{ seats: [蒲团…], keys: Set, monks: [{ seat, path, up, go, end, down }…], halt }（没算停下来那段的时刻；halt：整队几时停下。时刻是一轮里的毫秒，同一份 world 只算一次）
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
        return { seat, lead: lengthOf([...out, loop[0]]), path: measure([...out, ...loop, ...out.slice().reverse()]) };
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
// { x, z, yaw, st, since, d, free }：yaw 和坐垫一样是 atan2(dx, dz)（0 = 朝南 +z）；
//   st：'sit' 打坐、'rise' 起身转身、'walk' 经行、'stand' 停在林荫道上、'settle' 回到坐垫站定准备坐下；
//   since：这个状态几时开始（服务器时间，动作播到哪里照它算）；d：这一圈走了几米（脚步照它对）；
//   free：现在向他鞠躬会不会回礼（停着、已经转过身，而且走之前来得及回完）
export function monksAt(world, t) {
  const P = plan(world);
  if (!P || !Number.isFinite(t)) return [];
  const { pauseMs, turnMs, standMs, speed, cycleMs } = MONKS;
  const u = ((t % cycleMs) + cycleMs) % cycleMs, t0 = t - u, on = u - P.halt; // on：停下来以后过了多久
  const v = on < 0 ? u : Math.max(P.halt, u - pauseMs), late = on < pauseMs ? 0 : pauseMs; // v：扣掉停着的时间
  return P.monks.map(({ seat, path, up, go, end, down }) => {
    const at = (st, since, yaw, d) => ({ x: seat.x, z: seat.z, yaw, st, since, d, free: false });
    if (v < up) return at('sit', t0 + down + pauseMs - cycleMs, seat.yaw, 0);
    if (v < go) return at('rise', t0 + up, turnTo(seat.yaw, pose(path, 0).yaw, (v - up) / standMs), 0);
    if (v < end) {
      const d = ((v - go) / 1000) * speed, p = pose(path, d);
      if (on < 0 || on >= pauseMs) return { ...p, st: 'walk', since: t0 + (late ? P.halt + pauseMs : go), d, free: false };
      const turned = Math.min(1, on / turnMs, (pauseMs - on) / turnMs);
      return { ...p, yaw: p.yaw - (Math.PI / 2) * turned, st: 'stand', since: t0 + P.halt, d, free: on >= turnMs && on + MONKS.bowBackMs + MONKS.bowMs <= pauseMs - turnMs };
    }
    return v < down ? at('settle', t0 + end + pauseMs, seat.yaw, path.len) : at('sit', t0 + down + pauseMs, seat.yaw, 0);
  });
}
