// 寺里的僧人（temple-front#146）：照 shared/monks.js 的行程画；牌子一直看得到；看不到大家时一起不画
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import { buildWorld } from '../shared/world.js';
import { buildBamboo } from '../shared/bamboo.js';
import { monkCushions, MONKS } from '../shared/monks.js';
import { I18N } from '../public/i18n.js';

const texts = [];
const ctx = new Proxy({}, { get: (_, k) => (k === 'fillText' ? (s) => texts.push(s) : () => {}), set: () => true });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
const { createTempleMonks, monkFigures, strideOf, pickSigns, throughDoor, MONK3, LOOP } = await import('../public/scene3d/temple-monks.js');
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
      seen.add(f.st); const [s, n, k] = f.clip; assert.ok((V.clips.some((c) => c.start === s && c.frames === n) || (s === 0 && n === 2 && k < 1)) && k >= 0 && k < n, `${f.st} ${f.clip}`);
      if (last) f.p.forEach((p, j) => { const d = Math.hypot(...p.map((c, a) => c - last[i].p[j][a])); if (d > worst) { worst = d; where = `${u} 第 ${i} 位 ${last[i].st}→${f.st} ${last[i].clip} → ${f.clip}`; } });
    });
    last = now;
  }
  assert.deepEqual([...seen].sort(), ['rise', 'settle', 'sit', 'stand', 'walk']);
  assert.ok(worst < 0.14, `${step} 毫秒里最多动 ${worst.toFixed(3)} 米：${where}`); // 迈出去的那只脚自己就快（约 0.12）；站姿直接换成走路会到 0.16
  for (let i = 0; i < 8; i++) assert.ok(Math.abs(strideOf(world, i) / LOOP - 1) < 0.02, '步幅只微调');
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

test('牌子的取舍：没有牌子的那一位，紧挨着一定有一块整块看得到的；隔着墙、露出一半的不算', () => {
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let n = 0; n < 400; n++) {
    const list = Array.from({ length: 8 }, (_, i) => ({ i, x: (r() - 0.5) * 700, y: (r() - 0.5) * 90, w: 100, h: 36, depth: 5 + r() * 40, cover: r() > 0.3 }));
    const before = new Set([0, 3, 5].filter(() => r() > 0.5)), got = pickSigns(list, before);
    assert.ok(got.has([...list].sort((a, b) => a.depth - b.depth)[0].i) || before.size, '最近的一定有');
    for (const a of list) {
      if (!a.cover) assert.ok(got.has(a.i), '不确定看不看得到别人的，就挂自己的');
      else if (!got.has(a.i)) assert.ok(list.some((b) => got.has(b.i) && b.cover && Math.abs(a.x - b.x) <= 100 && Math.abs(a.y - b.y) <= 36));
    }
  }
});

const view = (x, y, z, tx, ty, tz) => {
  const camera = new THREE.PerspectiveCamera(50, 1.6, 0.1, 200); camera.position.set(x, y, z); camera.lookAt(tx, ty, tz); camera.updateMatrixWorld();
  return { camera, frustum: new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), focal: 900 / (2 * Math.tan(25 * Math.PI / 180)), dpr: 1, brightness: 1 };
};
const bytes = (asked) => ({ fetchBytes: async (u) => { asked.push(u); const b = readFileSync(new URL(u)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, loadImage: async (u) => { asked.push(u); return new THREE.Texture(); } });

test('入寺以后才下载；看不到大家、关掉时人和牌子一起不画；不碰 S.people；竹林精舍没有僧人', async () => {
  const scene = new THREE.Scene(), asked = [], S = { status: 'live', me: 'a', people: new Map() };
  const m = createTempleMonks(scene, world, { word: (k) => I18N.zh[k], vatOptions: bytes(asked) }), sit = T0 + CY - 1000, inHall = view(0, 3, -51, 0, 1, -66);
  const signs = () => scene.children.filter((o) => o.name === 'temple-monk-sign' && o.visible).length, bodies = () => scene.children.find((o) => o.name === 'monk3-vat')?.count ?? 0;
  m.update(S, true, sit, inHall); assert.equal(asked.length, 0, '还没入寺');
  S.people.set('a', {}); m.update(S, false, sit, inHall); assert.equal(asked.length, 0, '关掉');
  m.update(S, true, sit, inHall); assert.equal(asked.length, 4); assert.equal(signs(), 0, '人还没载到，也没有牌子');
  await new Promise((r) => setTimeout(r, 50));
  m.update(S, true, sit, inHall); assert.equal(asked.length, 4); assert.equal(bodies(), 8); assert.equal(signs(), 8, '殿里近看：一人一块'); assert.equal(m.positions().length, 8);
  assert.ok(texts.includes('寺里的僧人') && texts.includes('不是访客'));
  for (const status of ['connecting', 'reconnecting', 'off']) { S.status = status; m.update(S, true, sit, inHall); assert.equal(bodies() + signs() + m.positions().length, 0, status); }
  S.status = 'live'; m.update(S, false, sit, inHall); assert.equal(bodies() + signs(), 0, '关掉');
  assert.equal(S.people.size, 1); assert.ok(!m.busy(0, -66, 20), '都在打坐');
  m.update(S, true, T0 + 60_000, inHall); assert.ok(m.busy(m.positions()[0].x, m.positions()[0].z, 1), '在走');
  m.dispose(); assert.equal(scene.children.length, 0);
  const grove = createTempleMonks(scene, buildBamboo()); grove.update(S, true, sit, inHall); assert.equal(scene.children.length, 0); assert.equal(grove.positions().length, 0);
});

test('从寺里各处、各个时刻看：画面上看得到的每一位，自己有牌子，或紧挨着另一位的牌子', async () => {
  const scene = new THREE.Scene(), S = { status: 'live', me: 'a', people: new Map([['a', {}]]) }, m = createTempleMonks(scene, world, { word: (k) => I18N.en[k], vatOptions: bytes([]) });
  m.update(S, true, T0, view(0, 3, 0, 0, 1, -9)); await new Promise((r) => setTimeout(r, 50));
  const p = new THREE.Vector3(); let most = 0, checked = 0;
  for (let u = 0; u < CY; u += 7000) for (const [x, y, z, tx, tz] of [[0, 3, -50, 0, -66], [8, 2, -10, 5, -20], [0, 12, 40, 0, 0], [5.5, 1.6, 2, 5, -6], [20, 3, -20, 0, -20], [4.5, 2, -40, 0, -60]]) {
    const w = view(x, y, z, tx, 1, tz); m.update(S, true, T0 + u, w);
    const hung = scene.children.filter((o) => o.name === 'temple-monk-sign' && o.visible).map((o) => { const at = o.position.clone().project(w.camera); assert.ok(Math.abs(at.x) < 1 && at.y > -1.001 && at.y < 1, '牌子在画面里'); return { x: at.x * 720, y: at.y * 450 }; });
    most = Math.max(most, hung.length);
    for (const f of m.positions()) {
      p.set(f.x, f.lift + f.height * 0.6, f.z).project(w.camera); if (Math.abs(p.x) > 0.98 || Math.abs(p.y) > 0.98 || p.z > 1 || p.z < -1) continue;
      const depth = Math.hypot(f.x - x, f.z - z); if (depth < 1) continue; checked++;
      const reach = 965 / depth; // 一米在画面上几像素
      assert.ok(hung.some((h) => Math.abs(h.x - p.x * 720) < Math.max(140, 2.2 * reach) && Math.abs(h.y - p.y * 450) < Math.max(90, 2 * reach)), `${u} ${f.x.toFixed(1)},${f.z.toFixed(1)}`);
    }
  }
  assert.ok(checked > 400 && most >= 4, checked + ' ' + most); m.dispose();
});

test('人落在画面左右边上：袍子或脚还露着，就有牌子；整个人出了画面，牌子也不留', async () => {
  const scene = new THREE.Scene(), S = { status: 'live', me: 'a', people: new Map([['a', {}]]) }, m = createTempleMonks(scene, world, { word: (k) => I18N.zh[k], vatOptions: bytes([]) });
  m.update(S, true, T0, view(0, 3, 0, 0, 1, -9)); await new Promise((r) => setTimeout(r, 50));
  const many = Array.from({ length: 600 }, (_, i) => Math.floor(i * V.verts / 600)), p = new THREE.Vector3(), high = Math.tan(25 * Math.PI / 180), wide = 1.6 * high, edge = Math.atan(wide), bare = [], left = []; let seen = 0, gone = 0;
  const times = [T0 + 60_000, ...['stand', 'settle', 'sit'].map((st) => { let t = T0; while (monkFigures(world, t)[7].st !== st) t += 500; return t + 1500; })];
  for (const t of times) for (const [i, f] of monkFigures(world, t).entries()) if (i % 3 === 0) for (const d of [1.2, 1.8, 3, 6]) for (let a = 0; a < 6; a++) for (const side of [-1, 1]) for (const out of [0, 0.15, 0.3, 0.45, 0.6]) {
    // 先对着他，再转开，让他身体的中线落在画面边外 out 米
    const w = view(f.x + d * Math.cos(a * Math.PI / 3), 1.6, f.z + d * Math.sin(a * Math.PI / 3), f.x, 1.6, f.z), { camera } = w;
    camera.rotateY(side * (edge + Math.asin(out * Math.cos(edge) / d))); camera.updateMatrixWorld();
    w.frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    m.update(S, true, t, w); let gap = 9; const xs = []; // gap：离画面最近的一点在画面外几米
    for (const q of skinned(f, many)) { p.set(...q).applyMatrix4(camera.matrixWorldInverse); if (-p.z < 0.1) continue; const g = Math.max(Math.abs(p.x) + p.z * wide, Math.abs(p.y) + p.z * high); gap = Math.min(gap, g); if (g < 0) xs.push(p.x / -p.z * w.focal); }
    const where = `${f.st} 离 ${d} 米、边外 ${out} 米`;
    if (gap > 0.1) { gone++; if (m.debug().signs.includes(i)) left.push(where); }
    if (xs.length < 3) continue;
    seen++; const from = Math.min(...xs), to = Math.max(...xs);
    const hung = scene.children.filter((o) => o.name === 'temple-monk-sign' && o.visible).map((o) => { const at = o.position.clone().applyMatrix4(camera.matrixWorldInverse), k = w.focal / -at.z; return { x: at.x * k, half: o.scale.x * k / 2 }; });
    if (!hung.some((h) => h.x + h.half > from - 60 && h.x - h.half < to + 60)) bare.push(`${where}：露出 ${Math.round(to - from)} 像素`);
  }
  assert.ok(seen > 800 && gone > 300, seen + ' ' + gone);
  assert.equal(bare.length, 0, `${seen} 次里有 ${bare.length} 次露着却没牌子：${bare.slice(0, 5).join('；')}`);
  assert.equal(left.length, 0, `${gone} 次里有 ${left.length} 次人出了画面、牌子还在：${left.slice(0, 5).join('；')}`);
  m.dispose();
});

test('走近画面边，牌子慢慢变小、不跳；头出了画面就是最小的，贴着那一边', async () => {
  const scene = new THREE.Scene(), S = { status: 'live', me: 'a', people: new Map([['a', {}]]) }, m = createTempleMonks(scene, world, { word: (k) => I18N.zh[k], vatOptions: bytes([]) });
  m.update(S, true, T0, view(0, 3, 0, 0, 1, -9)); await new Promise((r) => setTimeout(r, 50));
  let t = T0; while (monkFigures(world, t)[7].st !== 'stand') t += 500; t += 1500;
  const f = monkFigures(world, t)[7], halfW = 720, signs = scene.children.filter((o) => o.name === 'temple-monk-sign'), head = new THREE.Vector3();
  for (const side of [-1, 1]) {
    let before = null, small = 0, big = 0;
    for (let turn = 0; turn < 0.9; turn += 0.004) {
      const w = view(f.x, 1.6, f.z + 2, f.x, 1.6, f.z), { camera } = w; camera.rotateY(side * turn); camera.updateMatrixWorld();
      w.frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); m.update(S, true, t, w);
      const s = signs[7]; if (!s.visible) { before = null; continue; }
      const at = s.position.clone().applyMatrix4(camera.matrixWorldInverse), k = w.focal / -at.z, tall = s.scale.y * k, x = at.x * k, half = s.scale.x * k / 2;
      head.set(f.x, f.lift + f.height, f.z).applyMatrix4(camera.matrixWorldInverse); const hx = head.x / -head.z * w.focal;
      assert.ok(Math.abs(x) + half < halfW + 0.01, '整块都在画面里');
      if (before !== null) assert.ok(Math.abs(tall - before) < 9, `转一点点就从 ${before} 变成 ${tall}`); before = tall;
      if (Math.abs(hx) > halfW * 1.05) { small++; assert.ok(Math.abs(tall - 36) < 0.01, '头在画面外：' + tall); assert.ok(Math.abs(Math.abs(x) + half - halfW) < 0.01 && Math.sign(x) === Math.sign(hx), '贴着他那一边'); }
      if (Math.abs(hx) < halfW * 0.5) { big++; assert.ok(Math.abs(tall - 64) < 0.01, '在中间照旧：' + tall); }
    }
    assert.ok(small > 3 && big > 30, small + ' ' + big);
  }
  m.dispose();
});

test('从殿门外看殿里走来的一队：牌子不叠成一排；隔着殿墙看的照旧每位都挂', async () => {
  const door = world.regions.hall.door, cam = { x: 3, y: 2, z: -40 };
  assert.ok(throughDoor(cam, { x: 0, y: 2.4, z: -60 }, 0.7, door));
  assert.ok(!throughDoor(cam, { x: -18, y: 2.4, z: -50 }, 0.7, door), '门边的墙挡住');
  assert.ok(!throughDoor({ ...cam, y: 9 }, { x: 0, y: 2.4, z: -60 }, 0.7, door), '门楣挡住');
  assert.ok(!throughDoor({ x: 25, y: 2, z: -60 }, { x: 0, y: 2.4, z: -66 }, 0.7, door), '从侧墙外面看');
  const scene = new THREE.Scene(), S = { status: 'live', me: 'a', people: new Map([['a', {}]]) }, m = createTempleMonks(scene, world, { word: (k) => I18N.zh[k], vatOptions: bytes([]) });
  m.update(S, true, T0, view(0, 3, 0, 0, 1, -9)); await new Promise((r) => setTimeout(r, 50));
  const hung = (u, w) => { m.update(S, true, T0 + u, w); return scene.children.filter((o) => o.name === 'temple-monk-sign' && o.visible).length; };
  const front = hung(32_000, view(4.6, 2, -39.8, 0, 1, -53));
  assert.ok(m.positions().every((f) => f.z < door.z), '这一刻一队都在殿里');
  assert.ok(front >= 1 && front <= 4, '挂了 ' + front);
  assert.equal(hung(32_000, view(24, 2, -50, 0, 1, -53)), 8, '隔着侧墙');
  m.dispose();
});

test('牌子、开关每种语言都有；牌子都是两行', () => {
  for (const [lang, d] of Object.entries(I18N)) { assert.equal(d.monk_sign.split('\n').filter((l) => l.trim()).length, 2, lang); assert.ok(d.fx_templeMonks, lang); }
});
