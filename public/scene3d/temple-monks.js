// 静山寺 · 寺里的僧人（temple-front#146）：一队成年僧人经行、打坐。他们不是访客。
// - 在哪里、做什么，全部照 shared/monks.js 的固定行程和服务器时间算，大家看到的一样；这里只画，不送消息、不进 S.people、不算人数。
// - 点得到、可以向他鞠躬（app.js 的 bowTo）：服务器确认了（ev:bow 的 to 是 monkId）才照它的 t0 点头；有人走近会转头看，只是画面。
//   他不合掌、不弯腰（窗口1 Fable，temple-front#146 的 7772326123：戒律不许比丘向未受戒的人敬礼；点头是我们选的做法，没有查到出处）。
// - 诚实原则第 1 条：画出来的每一位，身上或紧挨着一定看得到「寺里的僧人 / 不是访客」的牌子，不用点；看不到大家时一起不画。
// - 一份低模（monk3-*，scripts/monk3-assets.py），8 位一次画完；资料约 2 MB，入寺以后才下载。没载到就不画（也就没有牌子）。
import * as THREE from '../vendor/three.module.min.js';
import { monksAt, monkCushions, monkId, monkIndex, MONKS } from '../shared/monks.js';
import { regionAt, posAt } from '../shared/room.js';
import { createMonkVat } from './monk-vat.js';
import { PAVING_TOP } from './temple.js';

const clip = (name, start, frames, oneShot = false) => Object.freeze({ name, start, frames, oneShot });
// 站姿（第 0 帧）和行走的第一帧紧挨着：[0, 2, k] 就是从站姿过渡到迈步（袍子差 18 公分，直接换会跳一下），不用另外烘
const IDLE = clip('idle', 0, 1), WALK = clip('walk', 1, 32), SIT = clip('sit', 33, 8), RISE = clip('rise', 41, 24, true);
export const MONK3 = Object.freeze({ prefix: 'monk3', vat: Object.freeze({ width: 1024, rows: 195, rowsPerFrame: 3, verts: 1223, tris: 1904, scale: 1.222, look: Object.freeze({ from: 1.45, to: 1.53, z: 0.02 }), clips: [IDLE, WALK, SIT, RISE] }) });
const STEP_OFF = Object.freeze({ start: 0, frames: 2 });
export const LOOP = 2.152;      // 行走一圈动画（4 步）走多远（米）
export const CUSHION_LIFT = 0.05; // 打坐的那几帧已经抬高这么多（坐垫的厚度）；站在坐垫上时由这里补
const STAND = 1.735, SEATED = 0.95; // 头顶多高（从动画资料量的，含抬高）
const BREATH_MS = 4800, SETTLE_MS = 2000, UP = 0.6, WAIT = 0.2; // 一口气多久；停下来多久站定；起身：前六成站起来、后四成转身；坐下：先站定两成

const NOD_MS = 650, NOD = 0.38;  // 点头：低下、抬起各多久（毫秒），中间停一下；低多少（弧度）
export const LOOK = Object.freeze({ near: 4.5, behind: 1.9, max: 1, ease: 350, every: 250 }); // 几米以内的人才看；转到背后（弧度）的不看；最多转多少；多快转过去；多久重新找一次最近的人（毫秒）

const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// 每位僧人一圈动画走几米：微调到整圈路正好是整数圈，走回坐垫时两脚并拢，接得上站姿。
const strides = new WeakMap();
export function strideOf(world, i) {
  let out = strides.get(world);
  if (!out) {
    out = [];
    for (let u = 0; u < MONKS.cycleMs; u += MONKS.standMs / 2) monksAt(world, u).forEach((m, k) => { if (m.st === 'settle') out[k] = m.d / Math.round(m.d / LOOP); });
    strides.set(world, out);
  }
  return out[i] || LOOP;
}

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

// t（服务器时间）这一刻每一位怎么画：{ x, z, yaw, lift 比地面高多少, height 头顶, clip: [起始帧, 帧数, 第几帧], st, still 坐定或站定了，灯的影子不用每帧重画, nod 正在点头、低到多深, free 现在向他鞠躬会不会点头 }
// bows：向每一位鞠躬的 t0（第几位 → [t0…]）
export function monkFigures(world, t, bows) {
  const seats = monkCushions(world);
  return monksAt(world, t).map((m, i) => {
    const seat = seats[i], k = clamp((t - m.since) / MONKS.standMs);
    const at = (c, f, lift = 0, height = STAND, yaw = m.yaw) => ({ x: m.x, z: m.z, yaw, lift, height, clip: [c.start, c.frames, f], st: m.st, free: m.free, nod: 0 });
    const rising = (up, yaw) => at(RISE, up * (RISE.frames - 1), CUSHION_LIFT * smooth(0.5, 1, up), SEATED + (STAND - SEATED) * smooth(0.05, 0.95, up), yaw);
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
    const foot = ((m.d / strideOf(world, i)) % 1) * WALK.frames; // 这一刻迈到哪里
    if (m.st === 'walk') return at(WALK, foot, lift);
    if (m.st !== 'stand') return at(IDLE, 0, lift); // 以后新加的状态：先当作站着
    // 停在林荫道上。停的那一刻不一定两脚并拢：一边转身一边原地踏到并拢再站定；走之前迈开、踏回原来的步子，接得上前后
    const on = t - m.since, back = on > MONKS.pauseMs / 2, half = WALK.frames / 2;
    const set = back ? (MONKS.pauseMs - on) / MONKS.turnMs : on / SETTLE_MS; // 0 = 在走，1 = 站定
    if (set >= 1) {
      const nod = nodDepth(bows?.get(i), t); return { ...at(IDLE, 0, lift), nod, still: set > 1.15 && !nod };
    }
    if (set > 0.75) return at(STEP_OFF, clamp((1 - set) * 4), lift);
    let close = half * (back ? Math.floor(foot / half) : Math.ceil(foot / half)); if (!back && close - foot < 5) close += half; // 至少踏一步
    return at(WALK, (foot + (close - foot) * set / 0.75) % WALK.frames, lift);
  });
}

// 牌子：画面上（像素，正中是 0,0，往上是正）的长方形 { i, x, y, w, h, depth, cover }。近的先放；和已经放好的叠在一起就不放——
// 那一块就在他旁边。只有整块看得到的牌子（cover：和镜头在同一处，或从敞开的殿门看得到）才能这样代替别人的：隔着殿墙的那块可能根本看不到。
export function pickSigns(list, shown = new Set()) {
  const rank = (a) => a.depth * (shown.has(a.i) ? 0.92 : 1), out = [];
  for (const a of [...list].sort((p, q) => rank(p) - rank(q))) {
    const pad = shown.has(a.i) ? 0.85 : 1; // 真的叠上才省；已经挂着的多叠一点也留着，走动时不会一闪一闪
    if (!out.some((b) => b.cover && a.cover && Math.abs(a.x - b.x) < (a.w + b.w) / 2 * pad && Math.abs(a.y - b.y) < (a.h + b.h) / 2 * pad)) out.push(a);
  }
  return new Set(out.map((a) => a.i));
}

// 从镜头看 p 点（左右各留 half 米），视线是不是整段从大殿的门洞穿过；门洞的大小和 room-camera.js 用的一样
export function throughDoor(camera, p, half, door) {
  const k = (door.z - camera.z) / (p.z - camera.z);
  return k > 0 && k < 1 && Math.abs(camera.x + (p.x - camera.x) * k - door.x) + half * k < door.w / 2 - 0.36 && camera.y + (p.y - camera.y) * k < 4.15;
}

const SIGN = { w: 480, h: 168, tall: 0.5, min: 36, max: 64, gap: 0.1 }; // 图的大小；世界里多高（米）；画面上最矮、最高几像素（CSS）；离头顶多远
const NONE = Object.freeze([]);

// 两行字画在木牌上；字太长就压窄，不超出牌子
export function paintSign(canvas, text) {
  const c = canvas.getContext('2d'), lines = text.split('\n'); canvas.width = SIGN.w; canvas.height = SIGN.h;
  c.fillStyle = '#3a2a1c'; c.fillRect(0, 0, SIGN.w, SIGN.h); c.strokeStyle = '#b8955a'; c.lineWidth = 6; c.strokeRect(5, 5, SIGN.w - 10, SIGN.h - 10);
  c.fillStyle = '#f2dfae'; c.textAlign = 'center'; c.textBaseline = 'middle';
  lines.forEach((l, i) => { c.font = `bold ${i ? 56 : 62}px sans-serif`; c.fillText(l, SIGN.w / 2, SIGN.h * (i + 0.5 + (i ? -0.04 : 0.04)) / lines.length, SIGN.w - 36); });
}

export function createTempleMonks(scene, world, { heightAt = () => 0, groundAt = heightAt, word = () => '', vatOptions } = {}) {
  if (!monkCushions(world).length) return { update: () => {}, positions: () => NONE, busy: () => false, ids: () => NONE, at: () => null, pick: () => null, bow() {}, debug: () => null, dispose() {} }; // 竹林精舍没有
  const vat = createMonkVat(scene, { ...vatOptions, variant: MONK3 });
  const door = world.regions.hall.door, canvas = document.createElement('canvas'); canvas.width = SIGN.w; canvas.height = SIGN.h;
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, toneMapped: false });
  const signs = monkCushions(world).map(() => { const s = new THREE.Sprite(material); s.center.set(0.5, 0); s.visible = false; s.name = 'temple-monk-sign'; scene.add(s); return s; });
  const matrix = new THREE.Matrix4(), sphere = new THREE.Sphere(new THREE.Vector3(), 1.1), v = new THREE.Vector3();
  let text = '', figures = NONE, shown = new Set(), drawn = 0;
  const bows = new Map(), asked = new Map(), look = signs.map(() => 0), want = signs.map(() => 0), box = new THREE.Box3(), hit = new THREE.Vector3(); let lookT = 0, foundT = 0;

  const letter = (next) => { if (next === text) return; text = next; paintSign(canvas, next); texture.needsUpdate = true; };
  // 脚下：殿外照地面、石板的顶面；殿里是石板，中间走道铺着地毯
  const floor = (x, z) => (z < door.z ? Math.max(heightAt(x, z), PAVING_TOP + (Math.abs(x) < 1.5 ? 0.01 : 0)) : groundAt(x, z));

  // 有人走近会转头看（只是画面）：只在停着的时候；位置是服务器确认过的。有人向他鞠躬就看着那一位，点完头为止；没有人就转回前面
  function turnHeads(S, t) {
    if (Math.abs(t - foundT) >= LOOK.every) {
      foundT = t; const idle = (f) => f.st === 'stand' && (f.still || f.nod > 0), seen = (p) => p && !p.leaving && !p.away;
      const spots = figures.some(idle) ? [...S.people.values()].filter(seen).map((p) => posAt(p, Date.now())) : NONE;
      figures.forEach((f, i) => {
        const a = asked.get(i), by = a && t < a.t0 + MONKS.bowBackMs + MONKS.bowMs ? S.people.get(a.by) : null;
        want[i] = idle(f) ? lookAt(f, seen(by) ? [posAt(by, Date.now())] : spots) : 0;
      });
    }
    const k = 1 - Math.exp(-Math.min(1000, Math.abs(t - lookT)) / LOOK.ease); lookT = t;
    look.forEach((a, i) => { const next = a + (want[i] - a) * k; look[i] = Math.abs(next) < 0.002 ? 0 : next; });
  }

  function hang(view, near) {
    const { camera, focal, dpr = 1 } = view, halfH = focal * Math.tan(camera.fov * Math.PI / 360), halfW = halfH * camera.aspect;
    const room = regionAt(camera.position.x, camera.position.z, world), list = [];
    const seen = (f, top, half) => { // 这块牌子和镜头之间没有隔着墙
      const at = regionAt(f.x, f.z, world); if (at === room) return true;
      return (at ?? 'hall') === 'hall' && (room ?? 'hall') === 'hall' && throughDoor(camera.position, { x: f.x, y: top, z: f.z }, half, door);
    };
    // 人有没有露在画面里：看这一刻身上真实的点，不看牌子的位置（牌子近，算出来偏外：袍子还露着就会没有牌子）
    const inView = (f, y) => {
      matrix.makeRotationY(f.yaw).setPosition(f.x, y, f.z).premultiply(camera.matrixWorldInverse);
      return vat.some(f.clip, (px, py, pz) => { v.set(px, py, pz).applyMatrix4(matrix); return -v.z > camera.near && Math.abs(v.x) * focal < halfW * -v.z && Math.abs(v.y) * focal < halfH * -v.z; });
    };
    for (const { f, y, i } of near) {
      if (!inView(f, y)) continue;
      v.set(f.x, y + f.height + SIGN.gap, f.z).applyMatrix4(camera.matrixWorldInverse);
      const depth = Math.max(0.3, -v.z - 0.35); // 放在人前面一点：移到身上时不会被身体挡住
      const px = focal / depth, x0 = v.x * px, y0 = v.y * px;
      // 越靠画面边越小，头出了画面就是最小的：挪进来时贴着那一边，不伸到旁边真访客的头上（temple-front#155）
      const fit = Math.min(SIGN.max * dpr, SIGN.tall * px, 2 * (halfW - Math.abs(x0)) * SIGN.h / SIGN.w, halfH * 0.8 - y0), h = Math.max(SIGN.min * dpr, fit), w = h * SIGN.w / SIGN.h;
      const sx = Math.max(w / 2 - halfW, Math.min(halfW - w / 2, x0)), sy = Math.max(-halfH, Math.min(halfH * 0.8 - h, y0));
      list.push({ i, x: sx, y: sy, w, h, depth, cover: Math.abs(sx - x0) + Math.abs(sy - y0) < 0.5 && seen(f, y + f.height + SIGN.gap + h / px, w / px / 2) });
    }
    const next = pickSigns(list, shown);
    for (const a of list) {
      const s = signs[a.i]; s.visible = next.has(a.i); if (!s.visible) continue;
      const m = a.depth / focal;
      s.position.set(a.x * m, a.y * m, -a.depth).applyMatrix4(camera.matrixWorld); s.scale.set(a.w * m, a.h * m, 1);
    }
    return next;
  }

  return {
    // t：服务器时间；view：{ camera, frustum, focal, dpr, brightness, monkLight }
    update(S, on, t, view) {
      const visible = on && (S.status === 'live' || S.status === 'demo' || S.status === 'watch'); // 看不到大家时不画（诚实原则 2）
      if (visible && (S.status === 'watch' || S.people.has(S.me))) vat.configure(true); // 第一次才下载
      for (const [i, list] of bows) if (list.every((t0) => Math.abs(t - t0) > 60_000)) { bows.delete(i); asked.delete(i); }
      figures = visible && vat.ready ? monkFigures(world, t, bows) : NONE;
      turnHeads(S, t);
      for (const s of signs) s.visible = false;
      if (figures.length) letter(word('monk_sign'));
      vat.begin(view.brightness, view.monkLight); material.color.setScalar(Math.max(0.75, Math.min(1, view.brightness ?? 1)));
      const near = [];
      for (const [i, f] of figures.entries()) {
        const y = f.y = floor(f.x, f.z) + f.lift; sphere.center.set(f.x, y + 0.9, f.z);
        if (!view.frustum.intersectsSphere(sphere)) continue;
        near.push({ f, y, i }); vat.add(matrix.makeRotationY(f.yaw).setPosition(f.x, y, f.z), f.clip, 1, 1, 1, look[i], NOD * f.nod);
      }
      vat.end(); drawn = near.length;
      shown = near.length ? hang(view, near) : new Set();
    },
    positions: () => figures, // 接触阴影用
    ids: () => figures.map((_, i) => monkId(i)), // 画面上有的那几位（没画出来就是空的：选不到、鞠不了躬）
    at: (id) => figures[monkIndex(id)] ?? null, // { x, z, y 脚下多高, height, … }；没画出来是 null
    // 光线碰到哪一位（身体；不含牌子，免得挡住后面的地面）→ { id, distance }，离镜头近的优先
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
      const i = monkIndex(id); if (!signs[i] || !Number.isFinite(t0)) return;
      bows.set(i, [...(bows.get(i) ?? []).filter((b) => b !== t0), t0].slice(-32)); if (!(t0 < asked.get(i)?.t0)) asked.set(i, { by, t0 });
    },
    busy: (x, z, r) => figures.some((f) => !f.still && (f.x - x) ** 2 + (f.z - z) ** 2 < (r + 1) ** 2), // 灯的影子要每帧重画
    debug: () => ({ state: vat.state, drawn, signs: [...shown], at: figures.map((f, i) => ({ x: +f.x.toFixed(2), z: +f.z.toFixed(2), st: f.st, nod: +f.nod.toFixed(2), look: +look[i].toFixed(2) })) }),
    dispose() { vat.dispose(); for (const s of signs) scene.remove(s); material.dispose(); texture.dispose(); },
  };
}
