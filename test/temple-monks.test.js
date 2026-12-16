// 寺里的僧人（temple-front#146）：照 shared/monks.js 的行程画；看不到大家时不画
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import { buildWorld } from '../shared/world.js';
import { buildBamboo } from '../shared/bamboo.js';
import { monkCushions, monksAt, MONKS } from '../shared/monks.js';
import { I18N } from '../public/i18n.js';

const { createTempleMonks, monkFigures, strideOf, jobOf, sweepBeat, BEAT_MS, MONK3, LOOP } = await import('../public/scene3d/temple-monks.js');
const { presetPatch, defaults } = await import('../public/scene3d/effects-config.js');

const file = (n) => new URL('../public/models/monk3-' + n, import.meta.url), V = MONK3.vat, world = buildWorld();
const CY = MONKS.cycleMs, T0 = CY * 1000;

// 动画资料：第 f 帧第 v 个顶点（米）
const raw = readFileSync(file('vat.bin')), u16 = new Uint16Array(raw.buffer, raw.byteOffset, raw.length / 2);
const half = (x) => { const s = x >> 15 ? -1 : 1, e = (x >> 10) & 31, f = x & 1023; return s * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * f / 1024); };
const vert = (f, v) => [0, 1, 2].map((c) => half(u16[(f * V.rowsPerFrame * V.width + 2 * v) * 4 + c]) * V.scale);
const picks = Array.from({ length: 60 }, (_, i) => Math.floor(i * V.verts / 60));
// 和着色器同一种内插，再照位置、朝向放到寺里
function skinned(f, which = picks) {
  const [s, n, k] = f.clip, one = !!V.clips.find((c) => c.start === s).oneShot, a = Math.floor(k) % n, b = one ? Math.min(a + 1, n - 1) : (a + 1) % n, q = k - Math.floor(k), cos = Math.cos(f.yaw), sin = Math.sin(f.yaw);
  return which.map((v) => { const A = vert(s + a, v), B = vert(s + b, v), [x, y, z] = A.map((p, i) => p + (B[i] - p) * q); return [f.x + x * cos + z * sin, y + f.lift, f.z - x * sin + z * cos]; });
}

test('动画资料的大小对得上；上线的开关默认开，不跟着画质档', () => {
  assert.equal(statSync(file('vat.bin')).size, V.width * V.rows * 8); assert.equal(statSync(file('uv.bin')).size, V.verts * 8); assert.equal(statSync(file('index.bin')).size, V.tris * 6);
  const readme = readFileSync(new URL('../public/models/README.md', import.meta.url), 'utf8');
  for (const n of ['vat.bin', 'uv.bin', 'index.bin', 'color.jpg']) assert.ok(readme.includes(createHash('sha256').update(readFileSync(file(n))).digest('hex')), n + ' 的 SHA-256 和 README 对不上');
  assert.equal(V.rows, V.rowsPerFrame * V.clips.reduce((n, c) => n + c.frames, 0));
  for (const c of V.clips) assert.equal(c.start, V.clips.slice(0, V.clips.indexOf(c)).reduce((n, p) => n + p.frames, 0), c.name);
  for (const mobile of [false, true]) { assert.equal(defaults(mobile).templeMonks.on, true); for (const p of ['saver', 'balanced', 'fine']) assert.ok(!('templeMonks' in presetPatch(p, mobile))); }
});

test('一整轮都接得上：坐、起身、转身、走、站定、坐下，身上没有一点会跳；脚步和走的路对得上', () => {
  const step = 40, seen = new Set(); let last = null, worst = 0, where = '';
  for (let u = 0; u <= CY; u += step) {
    const now = monkFigures(world, T0 + u).map((f) => ({ st: f.st, clip: f.clip, p: skinned(f), h: f.height })); assert.equal(now.length, 8);
    now.forEach((f, i) => {
      seen.add(f.st); const [s, n, k] = f.clip; assert.ok((V.clips.some((c) => c.start === s && c.frames === n) || ([0, 65].includes(s) && n === 2 && k < 1)) && k >= 0 && k < n, `${f.st} ${f.clip}`);
      if (last) f.p.forEach((p, j) => { const d = Math.hypot(...p.map((c, a) => c - last[i].p[j][a])); if (d > worst) { worst = d; where = `${u} 第 ${i} 位 ${last[i].st}→${f.st} ${last[i].clip} → ${f.clip}`; } });
    });
    last = now;
  }
  assert.deepEqual([...seen].sort(), ['errand', 'rise', 'settle', 'sit', 'stand', 'sweep', 'walk']);
  assert.ok(worst < 0.14, `${step} 毫秒里最多动 ${worst.toFixed(3)} 米：${where}`); // 迈出去的那只脚自己就快（约 0.12）；站姿直接换成走路会到 0.16
  for (let i = 0; i < 8; i++) for (const job of [null, jobOf(world, i)]) assert.ok(Math.abs(strideOf(world, i, job) / LOOP - 1) < 0.02, '步幅只微调');
  assert.deepEqual(Array.from({ length: 8 }, (_, i) => jobOf(world, i)), [null, null, null, null, 'sweep', 'sweep', 'carry', 'carry']);
});

test('起身先站直、再转身；打坐时在坐垫上、面向佛像', () => {
  const seats = monkCushions(world);
  for (let i = 0; i < 8; i++) {
    let up = null; for (let u = 0; u < CY && up === null; u += 20) if (monkFigures(world, T0 + u)[i].st === 'rise') up = u;
    for (let k = 0; k < 0.6; k += 0.05) assert.ok(Math.abs(monkFigures(world, T0 + up + k * MONKS.standMs)[i].yaw - seats[i].yaw) < 1e-9, '还没站直就转了');
    const end = monkFigures(world, T0 + up + MONKS.standMs - 1)[i]; assert.ok(Math.cos(end.yaw) > 0.99, '站直以后面向殿门'); assert.ok(end.height > 1.7);
    const sit = monkFigures(world, T0 + CY - 1000)[i]; assert.equal(sit.st, 'sit'); assert.deepEqual([sit.x, sit.z, sit.yaw], [seats[i].x, seats[i].z, seats[i].yaw]);
  }
});

test('停在林荫道上：两分钟站着不动，转身时脚在踏步；站定以后灯的影子不用每帧重画', () => {
  let a = null, b = null; for (let u = 0; u < CY; u += 20) { const st = monkFigures(world, T0 + u)[0].st; if (st === 'stand') { a ??= u; b = u; } }
  assert.ok(Math.abs(b - a - MONKS.pauseMs) <= 40);
  for (const [from, to] of [[a, a + 1400], [b - MONKS.turnMs * 0.7, b]]) for (let i = 0; i < 8; i++) {
    let moved = 0, last = null; for (let u = from; u <= to; u += 20) { const f = monkFigures(world, T0 + u)[i]; assert.equal(f.clip[0], 1, '转身时是踏步'); if (last !== null) { const d = Math.abs(f.clip[2] - last); moved += Math.min(d, 32 - d); } last = f.clip[2]; }
    assert.ok(moved < 22 && (from !== a || moved > 4), `第 ${i} 位踏了 ${moved.toFixed(1)} 帧`);
  }
  for (let u = a + 2400; u < b - 1500; u += 5000) for (const f of monkFigures(world, T0 + u)) { assert.deepEqual(f.clip, [0, 1, 0]); assert.equal(f.still, true); }
  assert.ok(monkFigures(world, T0 + a + 200).every((f) => !f.still));
});

const view = (x, y, z, tx, ty, tz) => {
  const camera = new THREE.PerspectiveCamera(50, 1.6, 0.1, 200); camera.position.set(x, y, z); camera.lookAt(tx, ty, tz); camera.updateMatrixWorld();
  return { frustum: new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), brightness: 1 };
};
const bytes = (asked) => ({ fetchBytes: async (u) => { asked.push(u); const b = readFileSync(new URL(u)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, loadImage: async (u) => { asked.push(u); return new THREE.Texture(); } });

// 扫地、送经卷（第三步）
const spans = (i, st) => { const out = []; for (let u = 0, last = null; u < CY; u += 20) { const m = monksAt(world, T0 + u)[i]; if (m.st === st && last?.since !== m.since) out.push(last = { since: m.since, yaw: m.yaw }); } return out; };

test('走之前才转身：画面用的时间和行程表的一样', () => {
  for (const [i, st, ms] of [[4, 'sweep', MONKS.sweepMs], [7, 'errand', MONKS.errandMs]]) {
    const { since, yaw } = spans(i, st).at(-1), at = (t) => monksAt(world, since + t)[i];
    assert.equal(at(ms - 1).st, st); assert.notEqual(at(ms + 1).st, st); assert.ok(Math.abs(at(ms - 2000).yaw - yaw) < 1e-9); assert.ok(Math.abs(at(ms - 1800).yaw - yaw) > 0.05, '行程表改了转身的时间，STOPS.leave 也要改');
  }
});

test('扫地：一下接一下不跳；有人鞠躬就收住、点完接着扫，收住时扫帚停在右边；走之前停好', () => {
  const start = 2900, end = 41200;
  for (const bows of [[], [-900], [0], [1500], [5000], [5000, 5600], [5000, 7900, 8400], [39000], [40500], ...Array.from({ length: 24 }, (_, i) => [12000 + i * 100])]) {
    let last = 0; for (let t = 0; t <= 45000; t += 20) {
      const p = sweepBeat(t, start, end, bows); assert.ok(Math.abs(p - last) < 20 / BEAT_MS * 2.2, `${bows} ${t} ${last} → ${p}`); last = p;
      for (const b of bows) if (t >= b + 1650 && t <= b + 3100) assert.ok(Number.isInteger(p), `${bows} ${t} 点头时没停住 ${p}`);
    }
    assert.ok(Number.isInteger(sweepBeat(end + 1200, start, end, bows)) && last >= 14 - 3 * bows.length, `${bows} 扫了 ${last} 下`);
  }
  assert.equal(sweepBeat(5400, start, end, [5000]), sweepBeat(5400, start, end), '消息晚到半秒以内，画面不会跳回去');
});

test('扫地时向他鞠躬：停下、抬头、点头，再低头接着扫；送经卷的站着点头', () => {
  const { since } = spans(4, 'sweep')[0], t0 = since + 9000, bows = new Map([[4, [t0]]]), f = (s) => monkFigures(world, t0 + s, bows)[4];
  assert.equal(f(0).up, 0); assert.equal(f(2100).up, 1); assert.ok(f(2150).nod > 0.99 && f(2150).look); assert.equal(f(2150).clip[2], 0); assert.equal(f(4000).up, 0); assert.ok(f(6000).clip[2] > 0 && !f(6000).look);
  const e = spans(7, 'errand')[0].since, g = monkFigures(world, e + 5000 + 2150, new Map([[7, [e + 5000]]]))[7]; assert.ok(g.nod > 0.99 && g.up === 0); assert.deepEqual(g.clip, [0, 1, 0]);
});

// 画出来的扫帚、经卷（世界坐标）：位置、往上的方向
const props = async () => {
  const scene = new THREE.Scene(), S = { status: 'live', me: 'a', people: new Map([['a', { id: 'a', mt: 0 }]]) }, m = createTempleMonks(scene, world, { vatOptions: bytes([]) }), all = { frustum: { intersectsSphere: () => true }, brightness: 1 };
  m.update(S, true, T0, all); await new Promise((r) => setTimeout(r, 50)); const M = new THREE.Matrix4();
  const of = (name) => { const o = scene.children.find((c) => c.name === name); return Array.from({ length: o.count }, (_, k) => { o.getMatrixAt(k, M); const e = M.elements; return { at: [e[12], e[13], e[14]], up: [e[4], e[5], e[6]], det: M.determinant() }; }); };
  return { m, S, at: (t) => { m.update(S, true, t, all); return { broom: of('temple-monk-broom'), bundle: of('temple-monk-bundle'), figures: m.positions() }; } };
};
const every = Array.from({ length: V.verts }, (_, v) => v);

test('扫帚、经卷一直都在、不会跳：起身时从坐垫旁拿起来，坐下放回去；扫地时帚尖贴着地、两只手都握着帚柄', async () => {
  const P = await props(), seats = monkCushions(world);
  const hands = (f, b) => { const n = [0, 0]; for (const p of skinned({ ...f, lift: f.y }, every)) { const d = p.map((c, k) => c - b.at[k]), h = d[0] * b.up[0] + d[1] * b.up[1] + d[2] * b.up[2]; if (h > 0.95 && Math.hypot(...d.map((c, k) => c - h * b.up[k])) < 0.045) n[h > 1.15 ? 1 : 0]++; } return n; }; // 帚柄下面、上面那只手各有几个顶点贴着它
  let last = null, worst = 0, where = '', swept = 0, low = 9, high = -9;
  for (let u = 0; u <= CY; u += 40) {
    const { broom, bundle, figures } = P.at(T0 + u), now = [...broom, ...bundle]; assert.equal(now.length, 4);
    now.forEach((b, k) => {
      assert.ok(Math.abs(b.det - 1) < 1e-3); b.ends = [...b.at, ...(k < 2 ? b.at.map((c, a) => c + 1.39 * b.up[a]) : [])];
      if (last) { const d = Math.max(Math.hypot(...b.ends.slice(0, 3).map((c, a) => c - last[k].ends[a])), k < 2 ? Math.hypot(...b.ends.slice(3).map((c, a) => c - last[k].ends[3 + a])) : 0); if (d > worst) { worst = d; where = `${u} 第 ${4 + k} 位 ${figures[4 + k].st}`; } }
    });
    broom.forEach((b, k) => {
      const f = figures[4 + k]; if (f.st === 'sit') assert.ok(Math.abs(Math.hypot(b.at[0] - seats[4 + k].x, b.at[2] - seats[4 + k].z) - 1.04) < 0.02, '放在坐垫旁边');
      if (f.st === 'sweep' && f.clip[0] === 66) { low = Math.min(low, b.at[1] - f.y); high = Math.max(high, b.at[1] - f.y); if (swept++ % 250 === 0) assert.ok(hands(f, b).every((n) => n >= 6), `手没握着：${hands(f, b)}`); }
    });
    last = now;
  }
  assert.ok(worst < 0.09, `40 毫秒里最多动 ${worst.toFixed(3)} 米：${where}`); assert.ok(swept > 5000 && low > 0 && low < 0.03 && high > 0.06 && high < 0.15, `帚尖离地 ${low.toFixed(3)}–${high.toFixed(3)} 米，${swept}`);
  P.S.status = 'reconnecting'; const off = P.at(T0); assert.equal(off.broom.length + off.bundle.length, 0, '看不到大家时也不画'); P.m.dispose();
});

test('入寺以后才下载；看不到大家、关掉时不画；不碰 S.people；竹林精舍没有僧人', async () => {
  const scene = new THREE.Scene(), asked = [], S = { status: 'live', me: 'a', people: new Map() };
  const m = createTempleMonks(scene, world, { vatOptions: bytes(asked) }), sit = T0 + CY - 1000, inHall = view(0, 3, -51, 0, 1, -66);
  const bodies = () => scene.children.find((o) => o.name === 'monk3-vat')?.count ?? 0;
  m.update(S, true, sit, inHall); assert.equal(asked.length, 0, '还没入寺');
  S.people.set('a', {}); m.update(S, false, sit, inHall); assert.equal(asked.length, 0, '关掉');
  m.update(S, true, sit, inHall); assert.equal(asked.length, 4); assert.equal(m.positions().length, 0, '人还没载到');
  await new Promise((r) => setTimeout(r, 50));
  m.update(S, true, sit, inHall); assert.equal(asked.length, 4); assert.equal(bodies(), 8); assert.deepEqual(scene.children.map((o) => o.name).sort(), ['monk3-vat', 'temple-monk-broom', 'temple-monk-bundle'], '只画人和他们手上的东西，头上不挂牌子'); assert.equal(m.positions().length, 8);
  for (const status of ['connecting', 'reconnecting', 'off']) { S.status = status; m.update(S, true, sit, inHall); assert.equal(bodies() + m.positions().length, 0, status); }
  S.status = 'live'; m.update(S, false, sit, inHall); assert.equal(bodies(), 0, '关掉');
  assert.equal(S.people.size, 1); assert.ok(!m.busy(0, -66, 20), '都在打坐');
  m.update(S, true, T0 + 60_000, inHall); assert.ok(m.busy(m.positions()[0].x, m.positions()[0].z, 1), '在走');
  m.dispose(); assert.equal(scene.children.length, 0);
  const grove = createTempleMonks(scene, buildBamboo()); grove.update(S, true, sit, inHall); assert.equal(scene.children.length, 0); assert.equal(grove.positions().length, 0);
});

test('开关每种语言都有；旁观的提示只说访客是真的人，不说画面上都是真人（寺里的僧人不是）', () => {
  const visitor = { zh: '访客', 'zh-Hant': '訪客', en: 'visitor', ja: '参拝者', ko: '방문객', vi: 'khách', th: 'ผู้มาเยือน', my: 'ဧည့်သည်', km: 'ភ្ញៀវ', si: 'අමුත්ත', hi: 'आगंतुक' };
  for (const [lang, d] of Object.entries(I18N)) {
    assert.ok(visitor[lang] && d.fx_templeMonks.includes(visitor[lang]), lang);
    for (const k of ['watching', 'watch_idle', 'watch_idle_free', 'watch_http', 'watch_http_pos']) assert.ok(d[k].includes(visitor[lang]), `${lang} ${k}`);
  }
});
