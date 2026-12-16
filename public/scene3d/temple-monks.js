// 静山寺 · 寺里的僧人（temple-front#146）：一队成年僧人经行、打坐，其中两位扫地、两位往讲堂送经卷。他们不是访客。
// - 在哪里、做什么，全部照 shared/monks.js 的固定行程和服务器时间算，大家看到的一样；这里只画，不送消息、不进 S.people、不算人数。
// - 点得到、可以向他鞠躬（app.js 的 bowTo）：服务器确认了（ev:bow 的 to 是 monkId）才照它的 t0 点头；有人走近会转头看，只是画面。
//   他不合掌、不弯腰（窗口1 Fable，temple-front#146 的 7772326123：戒律不许比丘向未受戒的人敬礼；点头是我们选的做法，没有查到出处）。
// - 头上不挂牌子（维护者 temple-front#146 的 7772858238「只要是成年人都是npc」）：寺里的人一律是成年人，访客的形象一律是小和尚，看身形就分得出来
//   （test/visitor-look.test.js 守着）；看不到大家时一起不画（诚实原则 2）。
// - 扫地、送经卷只是画面：不减少落叶堆。扫帚没用时放在他坐垫的右边；经卷一直捧在手上，不放到地上。
// - 一份低模（monk3-*，scripts/monk3-assets.py），8 位一次画完；资料约 2 MB，入寺以后才下载。没载到就不画。
import * as THREE from '../vendor/three.module.min.js';
import { monksAt, monkCushions, monkId, monkIndex, MONKS } from '../shared/monks.js';
import { regionAt, posAt } from '../shared/room.js';
import { createMonkVat } from './monk-vat.js';
import { PAVING_TOP } from './temple.js';
import { part, merge, flatMaterial } from './build.js';
import { broomGeometry } from './ritual-motion.js';

const clip = (name, start, frames, oneShot = false) => Object.freeze({ name, start, frames, oneShot });
// 站姿（第 0 帧）和行走的第一帧紧挨着：[0, 2, k] 就是从站姿过渡到迈步（袍子差 18 公分，直接换会跳一下），不用另外烘
const IDLE = clip('idle', 0, 1), WALK = clip('walk', 1, 32), SIT = clip('sit', 33, 8), RISE = clip('rise', 41, 24, true), HOLD = clip('hold', 65, 1), SWEEP = clip('sweep', 66, 12);
export const MONK3 = Object.freeze({ prefix: 'monk3', vat: Object.freeze({ width: 1024, rows: 234, rowsPerFrame: 3, verts: 1223, tris: 1904, scale: 1.222, look: Object.freeze({ neck: 1225, soft: 0.04 }), clips: [IDLE, WALK, SIT, RISE, HOLD, SWEEP] }) });
const STEP_OFF = Object.freeze({ start: 0, frames: 2 }), TAKE = Object.freeze({ start: HOLD.start, frames: 2 }); // TAKE：从站姿到扫地的第一帧，也是紧挨着的两帧
const BROOM = 1223, BUNDLE = 1224; // 扫帚、经卷的位置存在第几个「顶点」（scripts/monk3-assets.py）
export const LOOP = 2.152;      // 行走一圈动画（4 步）走多远（米）
export const CUSHION_LIFT = 0.05; // 打坐的那几帧已经抬高这么多（坐垫的厚度）；站在坐垫上时由这里补
const STAND = 1.735, SEATED = 0.95; // 头顶多高（从动画资料量的，含抬高）
const BREATH_MS = 4800, SETTLE_MS = 2000, UP = 0.6, WAIT = 0.2; // 一口气多久；停下来多久站定；起身：前六成站起来、后四成转身；坐下：先站定两成

// 停下来的每一种：停多久、走之前花多久转身（毫秒，照 shared/monks.js 的行程）
const STOPS = { stand: { ms: MONKS.pauseMs, leave: MONKS.turnMs }, sweep: { ms: MONKS.sweepMs, leave: 2000 }, errand: { ms: MONKS.errandMs, leave: 2000 } };
export const BEAT_MS = 2400;     // 扫一下多久
const TAKE_MS = 900, PUT_MS = 600; // 站定以后弯下去开始扫、扫完直起来，各多久
const EASE_MS = 1200, START_MS = 600, NOTICE_MS = 400; // 停下手上这一扫、重新扫起来各多久；有人鞠躬以后多久注意到
const HEAD_UP = 0.34;            // 扫地时低着头；有人鞠躬就先抬起来看他（弧度）
const NOD_MS = 650, NOD = 0.38;  // 点头：低下、抬起各多久（毫秒），中间停一下；低多少（弧度）
export const LOOK = Object.freeze({ near: 4.5, behind: 1.9, max: 1, ease: 350, every: 250 }); // 几米以内的人才看；转到背后（弧度）的不看；最多转多少；多快转过去；多久重新找一次最近的人（毫秒）

const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// 每位僧人一圈动画走几米：微调到整趟路正好是整数圈，走回坐垫时两脚并拢，接得上站姿。经行和做事是两趟，长短不一样。
const trips = new WeakMap();
function tripsOf(world) {
  let out = trips.get(world);
  if (!out) {
    out = monkCushions(world).map(() => ({ job: null, strides: new Map() }));
    for (let u = 0; u < MONKS.cycleMs; u += MONKS.standMs / 2) monksAt(world, u).forEach((m, i) => { if (m.st === 'settle') { out[i].strides.set(m.job, m.d / Math.round(m.d / LOOP)); out[i].job ??= m.job; } });
    trips.set(world, out);
  }
  return out;
}
export const strideOf = (world, i, job = null) => tripsOf(world)[i]?.strides.get(job) ?? LOOP;
export const jobOf = (world, i) => tripsOf(world)[i]?.job ?? null; // 这一位做什么：'sweep'、'carry' 或 null

// 扫到第几下（1 = 来回一下，整数 = 扫帚停在右边）。t：停下来以后过了多久；从 start 扫到 end；bows：有人向他鞠躬的时刻（同样从停下来算起）。
// 有人鞠躬就把手上这一扫收到整数再停，点完头接着扫。只照时间和 bows 算，每个人看到的一样
export function sweepBeat(t, start, end, bows = []) {
  const stops = [];
  for (const b of [...bows].sort((p, q) => p - q)) {
    const done = b + MONKS.bowBackMs + MONKS.bowMs, from = Math.max(start, b + NOTICE_MS), to = Math.max(done, from + EASE_MS), last = stops.at(-1);
    if (done <= start || from >= end) continue;
    if (last && from <= last[1]) last[1] = Math.max(last[1], to); else stops.push([from, to]);
  }
  if (stops.length && stops.at(-1)[1] >= end) stops.at(-1)[1] = Infinity; else stops.push([end, Infinity]);
  const run = (ms) => (ms <= 0 ? 0 : ms < START_MS ? ms * ms / (2 * START_MS) : ms - START_MS / 2) / BEAT_MS; // 慢慢扫起来
  let from = start, beat = 0;
  for (const [a, b] of stops) {
    if (t <= a) return beat + run(t - from);
    const p = beat + run(a - from), v = clamp((a - from) / START_MS) * EASE_MS / BEAT_MS, to = Math.round(p + 0.25), k = (t - a) / EASE_MS;
    if (k < 1) return p + v * k * (1 - k) ** 2 + (to - p) * k * k * (3 - 2 * k); // 接着原来的速度慢下来
    if (t <= b) return to;
    beat = to; from = b;
  }
  return beat;
}
// 扫地时抬起头看向他鞠躬的人：0 低着，1 抬着
const headUp = (bows, t) => Math.max(0, ...(bows ?? []).map((t0) => { const s = t - t0, end = MONKS.bowBackMs + MONKS.bowMs; return Math.min(smooth(NOTICE_MS, NOTICE_MS + 700, s), 1 - smooth(end, end + 600, s)); }));

// 头低到多深（0 抬着，1 最低）。bows：向他鞠躬的那几下的 t0（服务器时间）。几个人前后脚鞠躬就接着低着，不会抬起一半又低下去；每个人的画面照同样的时间算，看到的一样
export const nodDepth = (bows, t) => smooth(0, 1, Math.max(0, ...(bows ?? []).map((t0) => { const s = t - t0 - MONKS.bowBackMs; return Math.min(1, s / NOD_MS, (MONKS.bowMs - s) / NOD_MS); })));

// 头该往哪边转（弧度，相对身体的朝向）：几米以内、不在背后的人里最近的那一位；没有人就看前面
export function lookAt(f, spots) {
  let best = LOOK.near, out = 0;
  for (const p of spots) {
    const dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz); if (d >= best || d < 0.2) continue;
    const a = Math.atan2(dx, dz) - f.yaw, rel = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(rel) > LOOK.behind) continue;
    best = d; out = Math.max(-LOOK.max, Math.min(LOOK.max, rel));
  }
  return out;
}

// t（服务器时间）这一刻每一位怎么画：{ x, z, yaw, lift 比地面高多少, height 头顶, clip: [起始帧, 帧数, 第几帧], st, still 坐定或站定了，灯的影子不用每帧重画, nod 正在点头、低到多深, up 扫地时抬头看人、抬到多高, look 现在会不会转头看人, grip 扫帚拿起来多少（0 放在地上，1 在手上）, free 现在向他鞠躬会不会点头 }
// bows：向每一位鞠躬的 t0（第几位 → [t0…]）
export function monkFigures(world, t, bows) {
  const seats = monkCushions(world);
  return monksAt(world, t).map((m, i) => {
    const seat = seats[i], k = clamp((t - m.since) / MONKS.standMs);
    const at = (c, f, lift = 0, height = STAND, yaw = m.yaw) => ({ x: m.x, z: m.z, yaw, lift, height, clip: [c.start, c.frames, f], st: m.st, free: m.free, nod: 0, up: 0, look: false, grip: m.job ? 1 : 0 });
    const rising = (up, yaw) => ({ ...at(RISE, up * (RISE.frames - 1), CUSHION_LIFT * smooth(0.5, 1, up), SEATED + (STAND - SEATED) * smooth(0.05, 0.95, up), yaw), grip: m.job ? smooth(0.1, 1, up) : 0 });
    if (m.st === 'sit') return { ...at(SIT, (((t - m.since) / BREATH_MS) % 1) * SIT.frames, 0, SEATED), still: t - m.since > 300 };
    if (m.st === 'rise') { // 行程表的 yaw 从一开始就匀速转；这里先站起来再转身，起点、终点不变（front#146 7770352567）
      if (k < UP) return rising(k / UP, seat.yaw);
      const turn = clamp((k - UP) / (1 - UP));
      const step = (turn - 0.3) / 0.7, yaw = seat.yaw + ((m.yaw - seat.yaw) / k) * smooth(0, 1, turn); // 先迈开（0.5 秒），再原地踏两步转过去
      return at(step < 0 ? STEP_OFF : WALK, step < 0 ? turn / 0.3 : step * WALK.frames / 2, CUSHION_LIFT, STAND, yaw);
    }
    if (m.st === 'settle' && k < WAIT) return at(STEP_OFF, 1 - k / WAIT - 1e-6, CUSHION_LIFT); // 两脚站定
    if (m.st === 'settle') return rising(1 - clamp((k - WAIT) / (1 - WAIT)), m.yaw); // 坐下 = 起身倒着播
    const lift = CUSHION_LIFT * (1 - smooth(0.3, 0.65, Math.hypot(m.x - seat.x, m.z - seat.z))); // 从坐垫上走下来
    const foot = ((m.d / strideOf(world, i, m.job)) % 1) * WALK.frames; // 这一刻迈到哪里
    if (m.st === 'walk') return at(WALK, foot, lift);
    if (!STOPS[m.st]) return at(IDLE, 0, lift); // 以后新加的状态：先当作站着
    // 停下来。停的那一刻不一定两脚并拢：原地踏到并拢再站定；走之前一边转身一边踏，迈开、踏回原来的步子，接得上前后
    const { ms, leave } = STOPS[m.st], on = t - m.since, left = ms - on, back = on > ms / 2, half = WALK.frames / 2, mine = bows?.get(i), nod = nodDepth(mine, t);
    const set = back ? left / leave : on / SETTLE_MS; // 0 = 在走，1 = 站定
    if (set >= 1) {
      if (m.st !== 'sweep') return { ...at(IDLE, 0, lift), nod, look: set > 1.15 || nod > 0, still: set > 1.15 && !nod };
      const bent = smooth(0, 1, Math.min((on - SETTLE_MS) / TAKE_MS, (left - leave) / PUT_MS)), up = bent * headUp(mine, t);
      const beat = sweepBeat(on, SETTLE_MS + TAKE_MS, ms - leave - PUT_MS - EASE_MS, (mine ?? []).map((t0) => t0 - m.since)), pose = bent < 1 ? at(TAKE, bent, lift) : at(SWEEP, (((beat % 1) + 1) % 1) * SWEEP.frames, lift);
      return { ...pose, nod, up, look: up > 0 || nod > 0 };
    }
    if (set > 0.75) return { ...at(STEP_OFF, clamp((1 - set) * 4), lift), nod };
    let close = half * (back ? Math.floor(foot / half) : Math.ceil(foot / half)); if (!back && close - foot < 5) close += half; // 至少踏一步
    if (back && Math.cos(monksAt(world, m.since + ms)[i].yaw - monksAt(world, m.since)[i].yaw) < 0.5) close -= half; // 转得多就多踏两步
    return { ...at(WALK, (foot + (close - foot) * set / 0.75 + 2 * WALK.frames) % WALK.frames, lift), nod };
  });
}

// 经卷：贝叶经，长条的，两叠（本色布、橙黄布各包一叠）放在木板上，两道绳子捆着。中心在下面那一叠，长边沿 x。比腰窄、叠得厚，才不会看成腰带
const bundleGeometry = () => merge([[0.33, 0.012, 0.106, 0x6b3f1d, -0.026], [0.31, 0.052, 0.1, 0xe9dbb6, 0.006], [0.29, 0.052, 0.094, 0xe0912a, 0.058]].map(([x, y, z, color, at]) => part(new THREE.BoxGeometry(x, y, z), color, { y: at }))
  .concat([-0.08, 0.08].map((x) => part(new THREE.BoxGeometry(0.013, 0.12, 0.108), 0x7d2419, { x, y: 0.03 }))));
const BROOM_SIZE = 1.36; // 扫帚 1.39 米
const LAID = Object.freeze({ x: -0.85, y: 0.085, z: -0.6 }); // 扫帚放在地上时帚尖在坐垫的哪里（他的右边、后面一点；帚柄往前）

const NONE = Object.freeze([]);

export function createTempleMonks(scene, world, { heightAt = () => 0, groundAt = heightAt, vatOptions } = {}) {
  if (!monkCushions(world).length) return { update: () => {}, positions: () => NONE, busy: () => false, ids: () => NONE, at: () => null, pick: () => null, bow() {}, debug: () => null, dispose() {} }; // 竹林精舍没有
  const vat = createMonkVat(scene, { ...vatOptions, variant: MONK3 });
  const door = world.regions.hall.door, matrix = new THREE.Matrix4(), sphere = new THREE.Sphere(new THREE.Vector3(), 1.1);
  const bows = new Map(), asked = new Map(), look = monkCushions(world).map(() => 0), want = look.map(() => 0), box = new THREE.Box3(), hit = new THREE.Vector3();
  let figures = NONE, drawn = 0, lookT = 0, foundT = 0;
  // 手上的东西：扫帚、经卷各画一次
  const material = flatMaterial(), seats = monkCushions(world), tool = (name, geo) => {
    const mesh = new THREE.InstancedMesh(geo, material, Math.max(1, seats.length)); mesh.name = name; mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = true; mesh.userData.dynamicCaster = true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(mesh); return mesh;
  };
  const tools = { sweep: tool('temple-monk-broom', broomGeometry().scale(BROOM_SIZE, BROOM_SIZE, BROOM_SIZE)), carry: tool('temple-monk-bundle', bundleGeometry()) };
  const pos = new THREE.Vector3(), dir = new THREE.Vector3(), side = new THREE.Vector3(), front = new THREE.Vector3(), laid = new THREE.Vector3(), AXIS_Y = new THREE.Vector3(0, 1, 0);
  const turned = (v, yaw) => v.applyAxisAngle(AXIS_Y, yaw);
  function placeTool(f, i) {
    const kind = jobOf(world, i), mesh = tools[kind]; if (!mesh) return;
    vat.anchor(f.clip, kind === 'sweep' ? BROOM : BUNDLE, pos, dir); turned(pos, f.yaw); turned(dir, f.yaw); pos.x += f.x; pos.y += f.y; pos.z += f.z; turned(front.set(0, 0, 1), f.yaw);
    if (kind === 'carry') side.copy(dir), front.crossVectors(side, AXIS_Y).normalize(), dir.crossVectors(front, side);
    else {
      if (f.grip < 1) { // 放在坐垫右边，起身时拿起来
        const seat = seats[i], ground = floor(seat.x, seat.z); turned(laid.copy(LAID), seat.yaw); laid.x += seat.x; laid.y += ground; laid.z += seat.z;
        pos.lerpVectors(laid, pos, f.grip); pos.y = Math.max(pos.y, ground + 0.03); dir.lerpVectors(turned(laid.set(0, -0.05, 1), seat.yaw), dir, f.grip).normalize(); front.lerpVectors(turned(laid.set(-1, 0, 0), seat.yaw), front, f.grip);
      }
      side.copy(front).addScaledVector(dir, -front.dot(dir)).normalize(); front.crossVectors(side, dir); // 帚面朝着扫的方向
    }
    sphere.center.copy(pos).addScaledVector(dir, kind === 'sweep' ? 0.7 : 0); if (!shown.intersectsSphere(sphere)) return;
    mesh.setMatrixAt(mesh.count++, matrix.makeBasis(side, dir, front).setPosition(pos));
  }
  let shown = null;

  // 脚下：殿外照地面、石板的顶面；殿里是石板，中间走道铺着地毯
  const floor = (x, z) => (z < door.z ? Math.max(heightAt(x, z), PAVING_TOP + (Math.abs(x) < 1.5 ? 0.01 : 0)) : groundAt(x, z));

  // 有人走近会转头看（只是画面）：只在停着的时候；位置是服务器确认过的。有人向他鞠躬就看着那一位，点完头为止；没有人就转回前面
  function turnHeads(S, t) {
    if (Math.abs(t - foundT) >= LOOK.every) {
      foundT = t; const idle = (f) => f.look, seen = (p) => p && !p.leaving && !p.away;
      const spots = figures.some(idle) ? [...S.people.values()].filter(seen).map((p) => posAt(p, Date.now())) : NONE;
      figures.forEach((f, i) => {
        const a = asked.get(i), by = a && t < a.t0 + MONKS.bowBackMs + MONKS.bowMs ? S.people.get(a.by) : null;
        want[i] = idle(f) ? lookAt(f, seen(by) ? [posAt(by, Date.now())] : f.st === 'sweep' ? NONE : spots) : 0;
      });
    }
    const k = 1 - Math.exp(-Math.min(1000, Math.abs(t - lookT)) / LOOK.ease); lookT = t;
    look.forEach((a, i) => { const next = a + (want[i] - a) * k; look[i] = Math.abs(next) < 0.002 ? 0 : next; });
  }

  return {
    // t：服务器时间；view：{ frustum, brightness, monkLight }
    update(S, on, t, view) {
      const visible = on && (S.status === 'live' || S.status === 'demo' || S.status === 'watch'); // 看不到大家时不画（诚实原则 2）
      if (visible && (S.status === 'watch' || S.people.has(S.me))) vat.configure(true); // 第一次才下载
      for (const [i, list] of bows) if (list.every((t0) => Math.abs(t - t0) > 60_000)) { bows.delete(i); asked.delete(i); }
      figures = visible && vat.ready ? monkFigures(world, t, bows) : NONE;
      turnHeads(S, t);
      vat.begin(view.brightness, view.monkLight);
      drawn = 0; shown = view.frustum; for (const mesh of Object.values(tools)) mesh.count = 0;
      for (const [i, f] of figures.entries()) {
        const y = f.y = floor(f.x, f.z) + f.lift; placeTool(f, i); sphere.center.set(f.x, y + 0.9, f.z);
        if (!view.frustum.intersectsSphere(sphere)) continue;
        drawn++; vat.add(matrix.makeRotationY(f.yaw).setPosition(f.x, y, f.z), f.clip, 1, 1, 1, look[i], NOD * f.nod - HEAD_UP * f.up);
      }
      vat.end(); for (const mesh of Object.values(tools)) mesh.instanceMatrix.needsUpdate = true;
    },
    positions: () => figures, // 接触阴影用
    ids: () => figures.map((_, i) => monkId(i)), // 画面上有的那几位（没画出来就是空的：选不到、鞠不了躬）
    at: (id) => figures[monkIndex(id)] ?? null, // { x, z, y 脚下多高, height, … }；没画出来是 null
    // 光线碰到哪一位（身体）→ { id, distance }，离镜头近的优先
    pick(ray) {
      let best = null;
      figures.forEach((f, i) => {
        if (f.y === undefined) return; // 不在画面上
        const r = f.height < 1.3 ? 0.42 : 0.3; box.min.set(f.x - r, f.y, f.z - r); box.max.set(f.x + r, f.y + f.height, f.z + r);
        const d = ray.intersectBox(box, hit)?.distanceTo(ray.origin); if (d !== undefined && (!best || d < best.distance)) best = { id: monkId(i), distance: d };
      });
      return best;
    },
    // 服务器确认了 by 向他鞠躬（ev:bow，或入寺时快照里还没做完的那一下）：看向 by、照 t0 点头。同一下来两次也一样
    bow(id, t0, by) {
      const i = monkIndex(id); if (look[i] === undefined || !Number.isFinite(t0)) return;
      bows.set(i, [...(bows.get(i) ?? []).filter((b) => b !== t0), t0].slice(-32)); if (!(t0 < asked.get(i)?.t0)) asked.set(i, { by, t0 });
    },
    busy: (x, z, r) => figures.some((f) => !f.still && (f.x - x) ** 2 + (f.z - z) ** 2 < (r + 1) ** 2), // 灯的影子要每帧重画
    debug: () => ({ state: vat.state, drawn, at: figures.map((f, i) => ({ x: +f.x.toFixed(2), z: +f.z.toFixed(2), st: f.st, nod: +f.nod.toFixed(2), look: +look[i].toFixed(2) })) }),
    dispose() { vat.dispose(); for (const mesh of Object.values(tools)) { scene.remove(mesh); mesh.geometry.dispose(); mesh.dispose(); } material.dispose(); },
  };
}
