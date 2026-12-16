// 向寺里的僧人鞠躬、有人走近转头看（temple-front#146）：回礼照服务器给的 t0 演；没画出来的僧人选不到；不碰 S.people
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
const { createTempleMonks, monkFigures, bowDepth, lookAt, LOOK, MONK3 } = await import('../public/scene3d/temple-monks.js');
const { patchVertex } = await import('../public/scene3d/monk-vat.js');
const { applyPose } = await import('../public/scene3d/people.js');

const world = buildWorld(), T0 = MONKS.cycleMs * 1000, BOW = MONK3.vat.clips.find((c) => c.name === 'bow');
// 一轮里第 i 位会回礼的第一刻、最后一刻
const freeSpan = (i) => { let a = null, b = null; for (let u = 0; u < MONKS.cycleMs; u += 20) if (monksAt(world, T0 + u)[i].free) { a ??= T0 + u; b = T0 + u; } return [a, b]; };

test('回礼弯到多深：1.2 秒后开始，弯下、停一下、直起来共 1.9 秒；两个人前后脚鞠躬，中间不会直起一半又弹下去', () => {
  const at = (bows, s) => bowDepth(bows, 1000 + s), start = MONKS.bowBackMs, end = start + MONKS.bowMs;
  assert.equal(at([1000], start), 0); assert.equal(at([1000], end), 0); assert.equal(at([1000], start + MONKS.bowMs / 2), 1); assert.equal(at(undefined, start + 500), 0);
  for (const gap of [100, 600, 1000]) {
    let last = 0, biggest = 0; for (let s = 0; s <= end + gap; s += 20) { const d = at([1000, 1000 + gap], s); biggest = Math.max(biggest, Math.abs(d - last)); last = d; if (s > start + 800 && s < start + gap + 1100) assert.ok(d >= 0.5, `${gap} ${s} ${d}`); }
    assert.ok(biggest < 0.03 && last === 0);
  }
  assert.equal(at([1000, 1000], start + 400), at([1000], start + 400), '同一下来两次一样');
});

test('服务器说会回礼的每一刻，这一躬都从站定开始、转身走之前已经直起来；别的僧人不动', () => {
  for (const i of [0, 7]) for (const t of freeSpan(i)) {
    const bows = new Map([[i, [t]]]); let deepest = 0;
    for (let s = 0; s <= MONKS.bowBackMs + MONKS.bowMs + 40; s += 20) {
      const all = monkFigures(world, t + s, bows), f = all[i], on = s > MONKS.bowBackMs && s < MONKS.bowBackMs + MONKS.bowMs;
      if (on) { assert.equal(f.clip[0], BOW.start, `第 ${i} 位 ${s}`); assert.ok(f.clip[2] >= 0 && f.clip[2] < BOW.frames); assert.ok(!f.still, '灯的影子要跟着动'); deepest = Math.max(deepest, f.bow); }
      else assert.notEqual(f.clip[0], BOW.start);
      assert.ok(all.every((o, k) => k === i || o.bow === 0));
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

test('转头只加在寺里僧人的着色器里，访客的照旧', () => {
  const src = 'void main() {\n#include <beginnormal_vertex>\n#include <begin_vertex>\n}';
  const mine = patchVertex(src, MONK3.vat, MONK3.vat.clips);
  assert.match(mine, /attribute float aLook;/); assert.match(mine, /objectNormal\.xz = lookM \* objectNormal\.xz;/); assert.match(mine, /transformed\.xz = lookM \*/);
  assert.ok(mine.indexOf('mat2 lookM') > mine.indexOf('float vatF') && mine.indexOf('mat2 lookM') < mine.indexOf('vec3 objectNormal'));
  assert.doesNotMatch(patchVertex(src), /look/i);
});

const view = (x, y, z, tx, ty, tz) => {
  const camera = new THREE.PerspectiveCamera(50, 1.6, 0.1, 200); camera.position.set(x, y, z); camera.lookAt(tx, ty, tz); camera.updateMatrixWorld();
  return { camera, frustum: new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), focal: 900 / (2 * Math.tan(25 * Math.PI / 180)), dpr: 1, brightness: 1 };
};
const vatOptions = { fetchBytes: async (u) => { const b = readFileSync(new URL(u)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, loadImage: async () => new THREE.Texture() };

test('点得到画出来的僧人；有人走近会慢慢转头，弯腰时转回前面；断线后选不到；S.people 一直没有他们', async () => {
  const [t] = freeSpan(0), m0 = monksAt(world, t)[0], me = { id: 'a', x: m0.x + 2, z: m0.z + 2, dx: m0.x + 2, dz: m0.z + 2, mt: 0 };
  const S = { status: 'live', me: 'a', people: new Map([['a', me]]) }, scene = new THREE.Scene(), m = createTempleMonks(scene, world, { vatOptions });
  const eye = [m0.x + 6, 1.6, m0.z], w = view(...eye, m0.x, 1, m0.z), ray = new THREE.Ray(new THREE.Vector3(...eye), new THREE.Vector3(-1, -0.05, 0).normalize());
  m.update(S, true, t, w); assert.deepEqual(m.ids(), [], '还没载到'); assert.equal(m.pick(ray), null); assert.equal(m.at('monk0'), null);
  await new Promise((r) => setTimeout(r, 50));
  const look = () => scene.children.find((o) => o.name === 'monk3-vat').geometry.getAttribute('aLook').array, turned = () => Math.max(...Array.from(look()).map(Math.abs));
  m.update(S, true, t + 1500, w);
  assert.deepEqual(m.ids(), Array.from({ length: 8 }, (_, i) => monkId(i))); assert.equal(m.pick(ray).id, 'monk0'); assert.ok(Math.abs(m.pick(ray).distance - 5.7) < 0.1);
  assert.equal(m.pick(new THREE.Ray(new THREE.Vector3(...eye), new THREE.Vector3(1, 0, 0))), null);
  assert.ok(m.at('monk0').height > 1.7); assert.equal(m.at('monk9'), null); assert.equal(m.at('a'), null);
  let last = turned(); for (let s = 1540; s < 5000; s += 40) { m.update(S, true, t + s, w); assert.ok(turned() - last < 0.15, '一下子转过去'); last = turned(); }
  assert.ok(last > 0.5, '看着走近的人：' + last);
  m.bow('monk0', t + 5000); m.bow('monk0', t + 5000); m.bow('a', t); m.bow('monk9', t);
  m.update(S, true, t + 5000 + MONKS.bowBackMs + MONKS.bowMs / 2, w); assert.equal(m.at('monk0').bow, 1); assert.ok(look()[0] === 0, '弯腰时头在前面');
  S.status = 'reconnecting'; m.update(S, true, t + 9000, w); assert.deepEqual(m.ids(), []); assert.equal(m.pick(ray), null); assert.equal(m.at('monk0'), null);
  assert.deepEqual([...S.people.keys()], ['a']); m.dispose();
  const grove = createTempleMonks(new THREE.Scene(), buildBamboo()); assert.deepEqual(grove.ids(), []); assert.equal(grove.at('monk0'), null); assert.equal(grove.pick(ray), null); grove.bow('monk0', t);
});

test('访客向僧人鞠躬会转向他；提示每种语言都有，不用真人的「已回礼」；app.js 接上了', () => {
  const mesh = new THREE.Object3D(), S = { people: new Map() }, p = { x: 0, z: 0, dx: 0, dz: 0, mt: 0, anim: { type: 'bow', t0: 0, dur: 1900, to: null, at: { x: 3, z: 0 } } };
  assert.notEqual(applyPose(mesh, p, 900, S, 0), null); p.anim.at = undefined; assert.equal(applyPose(mesh, p, 900, S, 0), null);
  for (const [lang, d] of Object.entries(I18N)) { assert.ok(d.monk_busy && d.monk_bowed, lang); assert.notEqual(d.monk_bowed, d.bowed_back, lang); }
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /if \(q\.monk && !q\.free\) return toast\(t\('monk_busy'\)\)/); assert.match(app, /monk: \(\) => 'monk_busy'/);
  assert.match(app, /scene\.monkBow\(m\.to, m\.t0\)/); assert.match(app, /scene\.monkBow\(p\.act\.to, p\.act\.t0\)/);
  assert.doesNotMatch(app, /S\.people\.set\([^)]*monk/);
});
