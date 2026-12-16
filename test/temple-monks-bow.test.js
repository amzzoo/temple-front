// 向寺里的僧人鞠躬、有人走近转头看（temple-front#146）：他只点头，不合掌、不弯腰；点头照服务器给的 t0 演；没画出来的僧人选不到；不碰 S.people
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import { buildWorld } from '../shared/world.js';
import { buildBamboo } from '../shared/bamboo.js';
import { monksAt, monkId, MONKS } from '../shared/monks.js';
import { I18N } from '../public/i18n.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) };
const { createTempleMonks, monkFigures, nodDepth, lookAt, LOOK, MONK3 } = await import('../public/scene3d/temple-monks.js');
const { patchVertex } = await import('../public/scene3d/monk-vat.js');
const { applyPose } = await import('../public/scene3d/people.js');

const world = buildWorld(), T0 = MONKS.cycleMs * 1000, IDLE = MONK3.vat.clips.find((c) => c.name === 'idle');
// 一轮里第 i 位会回礼的第一刻、最后一刻
const freeSpan = (i) => { let a = null, b = null; for (let u = 0; u < MONKS.cycleMs; u += 20) if (monksAt(world, T0 + u)[i].free) { a ??= T0 + u; b = T0 + u; } return [a, b]; };

test('点头：1.2 秒后开始，低下、停一下、抬起共 1.9 秒；两个人前后脚鞠躬，中间不会抬起一半又低下去', () => {
  const at = (bows, s) => nodDepth(bows, 1000 + s), start = MONKS.bowBackMs, end = start + MONKS.bowMs;
  assert.equal(at([1000], start), 0); assert.equal(at([1000], end), 0); assert.equal(at([1000], start + MONKS.bowMs / 2), 1); assert.equal(at(undefined, start + 500), 0);
  for (const gap of [100, 600, 1000]) {
    let last = 0, biggest = 0; for (let s = 0; s <= end + gap; s += 20) { const d = at([1000, 1000 + gap], s); biggest = Math.max(biggest, Math.abs(d - last)); last = d; if (s > start + 800 && s < start + gap + 1100) assert.ok(d >= 0.5, `${gap} ${s} ${d}`); }
    assert.ok(biggest < 0.05 && last === 0);
  }
  assert.equal(at([1000, 1000], start + 400), at([1000], start + 400), '同一下来两次一样');
});

test('服务器说会回礼的每一刻，点头都从站定开始、转身走之前已经抬起来；身体一直站着不弯，别的僧人不动', () => {
  for (const i of [0, 7]) for (const t of freeSpan(i)) {
    const bows = new Map([[i, [t]]]); let deepest = 0;
    for (let s = 0; s <= MONKS.bowBackMs + MONKS.bowMs + 40; s += 20) {
      const all = monkFigures(world, t + s, bows), f = all[i], on = s > MONKS.bowBackMs && s < MONKS.bowBackMs + MONKS.bowMs;
      if (on) { assert.deepEqual(f.clip, [IDLE.start, IDLE.frames, 0], `第 ${i} 位 ${s}`); assert.ok(f.nod > 0 && !f.still, '灯的影子要跟着动'); deepest = Math.max(deepest, f.nod); }
      else assert.equal(f.nod, 0);
      assert.ok(all.every((o, k) => k === i || o.nod === 0));
    }
    assert.equal(deepest, 1);
  }
});

test('转头：看几米以内最近的人，转到背后的不看，转不过头', () => {
  const f = { x: 0, z: 0, yaw: 0 }; // 面向 +z
  assert.equal(lookAt(f, []), 0); assert.equal(lookAt(f, [{ x: 0, z: LOOK.near + 1 }]), 0);
  assert.ok(Math.abs(lookAt(f, [{ x: 1, z: 3 }]) - Math.atan2(1, 3)) < 1e-9);
  assert.ok(lookAt(f, [{ x: 3, z: 3 }, { x: -0.5, z: 1 }]) < 0, '近的那位');
  assert.equal(lookAt(f, [{ x: 3, z: 0 }]), LOOK.max); assert.equal(lookAt(f, [{ x: 0.1, z: -2 }]), 0);
  assert.ok(Math.abs(lookAt({ x: 0, z: 0, yaw: Math.PI - 0.1 }, [{ x: -0.2, z: -2 }])) < 0.3, '跨过 180 度');
});

test('转头、点头只加在寺里僧人的着色器里，访客的照旧', () => {
  const src = 'void main() {\n#include <beginnormal_vertex>\n#include <begin_vertex>\n}';
  const mine = patchVertex(src, MONK3.vat, MONK3.vat.clips);
  assert.match(mine, /attribute vec2 aLook;/); assert.match(mine, /objectNormal\.yz = nodM \* objectNormal\.yz; objectNormal\.xz = lookM \* objectNormal\.xz;/); assert.match(mine, /transformed\.yz = nodM \*[^\n]*\n transformed\.xz = lookM \*/);
  assert.ok(mine.indexOf('mat2 lookM') > mine.indexOf('float vatF') && mine.indexOf('mat2 lookM') < mine.indexOf('vec3 objectNormal'));
  assert.doesNotMatch(patchVertex(src), /look|nodM/i);
});

const view = (x, y, z, tx, ty, tz) => {
  const camera = new THREE.PerspectiveCamera(50, 1.6, 0.1, 200); camera.position.set(x, y, z); camera.lookAt(tx, ty, tz); camera.updateMatrixWorld();
  return { camera, frustum: new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), focal: 900 / (2 * Math.tan(25 * Math.PI / 180)), dpr: 1, brightness: 1 };
};
const vatOptions = { fetchBytes: async (u) => { const b = readFileSync(new URL(u)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, loadImage: async () => new THREE.Texture() };

test('点得到画出来的僧人；有人走近会慢慢转头；有人向他鞠躬就看着那一位点头，不看更近的人；断线后选不到；S.people 一直没有他们', async () => {
  const [t] = freeSpan(0), m0 = monksAt(world, t)[0], me = { id: 'a', x: m0.x + 2, z: m0.z + 2, dx: m0.x + 2, dz: m0.z + 2, mt: 0 };
  const far = { id: 'b', x: m0.x + 2.5, z: m0.z - 2.5, dx: m0.x + 2.5, dz: m0.z - 2.5, mt: 0 }; // 在他另一边，比 a 远一点
  const S = { status: 'live', me: 'a', people: new Map([['a', me], ['b', far]]) }, scene = new THREE.Scene(), m = createTempleMonks(scene, world, { vatOptions });
  const eye = [m0.x + 6, 1.6, m0.z], w = view(...eye, m0.x, 1, m0.z), ray = new THREE.Ray(new THREE.Vector3(...eye), new THREE.Vector3(-1, -0.05, 0).normalize());
  m.update(S, true, t, w); assert.deepEqual(m.ids(), [], '还没载到'); assert.equal(m.pick(ray), null); assert.equal(m.at('monk0'), null);
  await new Promise((r) => setTimeout(r, 50));
  const look = () => scene.children.find((o) => o.name === 'monk3-vat').geometry.getAttribute('aLook').array, turned = () => look()[0], side = (p) => Math.sign(lookAt(monkFigures(world, t)[0], [p]));
  m.update(S, true, t + 1500, w);
  assert.deepEqual(m.ids(), Array.from({ length: 8 }, (_, i) => monkId(i))); assert.equal(m.pick(ray).id, 'monk0'); assert.ok(Math.abs(m.pick(ray).distance - 5.7) < 0.1);
  assert.equal(m.pick(new THREE.Ray(new THREE.Vector3(...eye), new THREE.Vector3(1, 0, 0))), null);
  assert.ok(m.at('monk0').height > 1.7); assert.equal(m.at('monk9'), null); assert.equal(m.at('a'), null);
  let last = turned(); const run = (from, to) => { for (let s = from; s < to; s += 40) { m.update(S, true, t + s, w); assert.ok(Math.abs(turned() - last) < 0.25, '一下子转过去'); last = turned(); } };
  run(1540, 5000); assert.ok(Math.abs(last) > 0.5 && Math.sign(last) === side(me) && side(me) !== side(far), '看着最近的人：' + last); assert.equal(look()[1], 0);
  m.bow('monk0', t + 5000, 'b'); m.bow('monk0', t + 5000, 'b'); m.bow('a', t, 'a'); m.bow('monk9', t, 'a');
  run(5040, 5000 + MONKS.bowBackMs + MONKS.bowMs / 2); assert.ok(m.at('monk0').nod > 0.99); assert.ok(look()[1] > 0.3 && look()[1] < 0.5, '微微低头'); assert.equal(Math.sign(last), side(far), '看着向他鞠躬的那一位');
  run(5000 + MONKS.bowBackMs + MONKS.bowMs / 2, 10400); assert.equal(look()[1], 0); assert.equal(Math.sign(last), side(me), '点完头又看最近的人');
  S.status = 'reconnecting'; m.update(S, true, t + 11000, w); assert.deepEqual(m.ids(), []); assert.equal(m.pick(ray), null); assert.equal(m.at('monk0'), null);
  assert.deepEqual([...S.people.keys()], ['a', 'b']); m.dispose();
  const grove = createTempleMonks(new THREE.Scene(), buildBamboo()); assert.deepEqual(grove.ids(), []); assert.equal(grove.at('monk0'), null); assert.equal(grove.pick(ray), null); grove.bow('monk0', t, 'a');
});

test('打坐、经行、转身时不转头，旁边有人也一样；只有站定时才看人', async () => {
  const seen = {}, me = { id: 'a', mt: 0 }, S = { status: 'live', me: 'a', people: new Map([['a', me]]) };
  const scene = new THREE.Scene(), m = createTempleMonks(scene, world, { vatOptions }), w = { frustum: { intersectsSphere: () => true }, brightness: 1 };
  const step = (t) => { // 人一直在第 0 位僧人斜前方 2 米
    const f = monkFigures(world, t)[0]; me.x = me.dx = f.x + Math.sin(f.yaw + 0.8) * 2; me.z = me.dz = f.z + Math.cos(f.yaw + 0.8) * 2;
    m.update(S, true, t, w); return f;
  };
  step(T0); await new Promise((r) => setTimeout(r, 50));
  for (let t = T0; t < T0 + MONKS.cycleMs; t += 5000) {
    const kind = (f) => (f.st === 'stand' && !f.still ? 'turn' : f.st), k = kind(monkFigures(world, t)[0]); if ((seen[k] ?? 0) >= 2) continue;
    if (kind(monkFigures(world, t - 4000)[0]) !== k || kind(monkFigures(world, t + 2000)[0]) !== k) continue; // 前后都是同一个姿势：上一段转的头已经转回来
    for (let s = -4000; s <= 2000; s += 40) step(t + s);
    const look = scene.children.find((o) => o.name === 'monk3-vat').geometry.getAttribute('aLook').array[0]; seen[k] = (seen[k] ?? 0) + 1;
    if (k === 'stand') assert.ok(look > 0.5, `站定时看着旁边的人：${look}`); else assert.equal(look, 0, `${k} 时不转头`);
  }
  assert.ok(seen.sit && seen.walk && seen.stand, JSON.stringify(seen)); m.dispose();
});

test('「僧人向你点头」等他点头的那一刻才说，不提早（诚实原则 3）', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const wait = /monkIndex\(m\.to\) >= 0\) setTimeout\(\(\) => \{ if \(canAct\(\)\) toast\(t\('monk_nod'\)\); \}, (.+?)\); \/\//.exec(app);
  assert.ok(wait, 'app.js 里排这句提示的地方'); assert.equal(app.split("t('monk_nod')").length, 2, '只有这一处会说');
  const ms = new Function('m', 'MONKS', 'S', 'Date', `return ${wait[1]}`), at = (now, offset) => ms({ t0: 5000 }, MONKS, { offset }, { now: () => now });
  assert.equal(at(5000, 0), MONKS.bowBackMs); assert.equal(at(4800, 300), MONKS.bowBackMs - 100, '照服务器的时间算'); assert.equal(at(9000, 0), 0, '消息到得晚：马上说');
});

test('访客向僧人鞠躬会转向他；提示每种语言都有，不用真人的「已回礼」；app.js 接上了', () => {
  const mesh = new THREE.Object3D(), S = { people: new Map() }, p = { x: 0, z: 0, dx: 0, dz: 0, mt: 0, anim: { type: 'bow', t0: 0, dur: 1900, to: null, at: { x: 3, z: 0 } } };
  assert.notEqual(applyPose(mesh, p, 900, S, 0), null); p.anim.at = undefined; assert.equal(applyPose(mesh, p, 900, S, 0), null);
  for (const [lang, d] of Object.entries(I18N)) { assert.ok(d.monk_busy && d.monk_nod && d.monk_name && d.monk_tag, lang); assert.notEqual(d.monk_nod, d.bowed_back, lang); }
  assert.equal(I18N.zh.monk_nod, '僧人向你点头'); assert.doesNotMatch(Object.values(I18N).map((d) => d.monk_nod).join(), /合掌|鞠躬|bow|palm/i);
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /if \(q\.monk && !q\.free\) return toast\(t\('monk_busy'\)\)/); assert.match(app, /monk: \(\) => 'monk_busy'/);
  assert.match(app, /scene\.monkBow\(m\.to, m\.t0, m\.by\)/); assert.match(app, /scene\.monkBow\(p\.act\.to, p\.act\.t0, p\.id\)/);
  assert.doesNotMatch(app, /S\.people\.set\([^)]*monk/);
});
