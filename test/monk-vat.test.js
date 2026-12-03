// 人物低模（#168）：资料格式、动作选段、着色器替换、载入与回退、替身（选人）照旧
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import { VAT, CLIPS, FILES, BYTES, vatClip, worshipBow, vatOwnsPose, phaseOf, patchVertex, patchFragment, createMonkVat } from '../public/scene3d/monk-vat.js';
import { ACTIONS } from '../shared/rules.js';
const { createPeople, vatMatrix } = await import('../public/scene3d/people.js');

const file = (u) => fs.readFileSync(new URL(u)); // 资料的网址相对模块（#301），在 Node 里就是 file:// 网址
const SHA = {
  vat: 'c600a798283431c50641a7c3c49410fd7559858c51b9efca68e91b93c38aa541', uv: '68df7517d641db15df1fed693259aef9f216864c15e548814583279fa72b462d',
  index: '350eafc57f39718931189f5843c30576f143adb4527378f48b278f8ae193293d', color: '14606e6632cfe8e5476a82472cc4d8edbc91124122b3bc636a48328aea00eaa8',
};

test('资料：SHA-256 与发布资源一致，大小对得上格式；编号都在顶点数以内；帧都在 VAT 里', () => {
  for (const k of Object.keys(FILES)) assert.equal(crypto.createHash('sha256').update(file(FILES[k])).digest('hex'), SHA[k], k);
  for (const k of ['vat', 'uv', 'index']) assert.equal(file(FILES[k]).length, BYTES[k], k);
  const idx = new Uint16Array(new Uint8Array(file(FILES.index)).buffer);
  assert.equal(idx.length, VAT.tris * 3);
  assert.ok(Math.max(...idx) < VAT.verts);
  for (const [s, n] of Object.values(CLIPS)) assert.ok((s + n) * 3 <= VAT.rows && (VAT.verts * 2) <= VAT.width * 3, `${s}+${n}`);
  const oldFrameBytes=86*3*VAT.width*8;
  const vat=file(FILES.vat),frameBytes=3*VAT.width*8;
  const frame=i=>vat.subarray(i*frameBytes,(i+1)*frameBytes);
  assert.equal(crypto.createHash('sha256').update(vat.subarray(0,oldFrameBytes)).digest('hex'),
    'e2b07b81cd9b2d4988dd83422aea5574d514bda217cdcf2021eb664571b7ea42');
  assert.deepEqual(frame(CLIPS.rise[0]),frame(CLIPS.sit[0]));
  assert.deepEqual(frame(CLIPS.rise[0]+CLIPS.rise[1]-1),frame(CLIPS.idle[0]));
  // V34 礼拜（amzzoo/temple#246）：前 183 帧原样不动；183 起 48 帧，位置（float16）就是原预览的 26c263e5…，首末帧相同
  const [w0, wn, wms] = CLIPS.worshipV34;
  assert.deepEqual([w0, wn, wms, VAT.rows, vat.length], [183, 48, 6000, 693, 5_677_056]);
  assert.equal(crypto.createHash('sha256').update(vat.subarray(0, w0 * frameBytes)).digest('hex'),
    '644847a4535e5dc88e3b82fd14a8088cd80b1b48534495acf964974352eafb9b');
  const pos = crypto.createHash('sha256');
  for (let f = w0; f < w0 + wn; f++) for (let v = 0; v < VAT.verts; v++) pos.update(frame(f).subarray(2 * v * 8, 2 * v * 8 + 6));
  assert.equal(pos.digest('hex'), '26c263e5afe752d89a9620448906562888d052c74f5870defc4ddd70c6a3bce9');
  assert.deepEqual(frame(w0), frame(w0 + wn - 1));
});

test('V33 动作使用确认的开始时间和规则时长，起身从确认的出定状态开始', () => {
  for (const type of ['incense','bell','lamp']) {
    const dur=ACTIONS[type].dur,start=1000,[s,n]=CLIPS[type];
    const p={anim:{type,t0:start,dur}};
    assert.deepEqual(vatClip(p,start,false),[s,n,0]);
    assert.deepEqual(vatClip(p,start+dur/2,false),[s,n,n/2]);
    assert.deepEqual(vatClip(p,start-1,false),[CLIPS.idle[0],1,0]);
    assert.deepEqual(vatClip(p,start+dur,false),[CLIPS.idle[0],1,0]);
    assert.ok(vatOwnsPose(p.anim));
  }
  const [s,n,dur]=CLIPS.rise;
  assert.deepEqual(vatClip({riseAt:500},500,false),[s,n,0]);
  assert.equal(vatClip({riseAt:500},500+dur,false)[0],CLIPS.idle[0]);
  assert.equal(vatClip({riseAt:500},750,true)[0],CLIPS.walk[0]);
  assert.equal(vatClip({riseAt:500,sitting:true},750,false)[0],CLIPS.sit[0]);
});

test('礼拜（V34，amzzoo/temple#246）：一拜 6 秒，从服务器的 t0 按第几拜循环；三拜 18 秒，第 1、2、3 拜进度一样；dur 一到就回去', () => {
  const [s, n, ms] = CLIPS.worshipV34, t0 = 1000, p = { anim: { type: 'worship', t0, dur: 3 * ms } };
  for (const bow of [0, 1, 2]) {
    const at = t0 + bow * ms;
    assert.deepEqual(worshipBow(p.anim, at), { bow, phase: 0 }, `第 ${bow + 1} 拜开始`);
    assert.deepEqual(vatClip(p, at, false), [s, n, 0]);
    assert.deepEqual(vatClip(p, at + ms / 2, false), [s, n, n / 2], `第 ${bow + 1} 拜的一半`);
    assert.deepEqual(worshipBow(p.anim, at + ms / 4), { bow, phase: .25 });
    const end = vatClip(p, at + ms - 1, false);
    assert.ok(end[0] === s && end[2] > n - 1 && end[2] < n, `第 ${bow + 1} 拜的最后`);
  }
  assert.deepEqual(vatClip(p, t0 + 3 * ms, false), [CLIPS.idle[0], 1, 0], '三拜播完回到待机');
  assert.deepEqual(vatClip(p, t0 - 1, false), [CLIPS.idle[0], 1, 0], '还没开始');
  // 提前结束（服务器确认中断）就是动作结束：anim 拿掉或 dur 改短，同一帧就回到待机 / 行走
  assert.deepEqual(vatClip({ anim: { ...p.anim, dur: ms + 2000 } }, t0 + ms + 2500, false), [CLIPS.idle[0], 1, 0]);
  assert.equal(vatClip({ anim: { ...p.anim, dur: ms + 2000 } }, t0 + ms + 2500, true)[0], CLIPS.walk[0]);
  // 规则表现在的 dur（不论 6 秒一拜还是 18 秒三拜）：开始是一拜的开头，晚进来的人从同一帧开始
  const dur = ACTIONS.worship.dur, q = { anim: { type: 'worship', t0, dur } };
  assert.deepEqual(vatClip(q, t0, false), [s, n, 0]);
  assert.deepEqual(vatClip(q, t0 + dur - ms / 2, false), [s, n, n / 2]);
  assert.equal(vatClip(q, t0 + dur, false)[0], CLIPS.idle[0], '播完就回到待机');
  assert.deepEqual(CLIPS.bow, [40, 34, 5000], '人际鞠躬是 11 号合掌鞠躬：原来的 40–73 帧（以前叫 worship，远处人群也用它，#168）');
  assert.equal(CLIPS.worship, undefined, '没有叫 worship 的片段：礼拜只用 V34');
});

test('动作选段：静坐、行走、待机循环；相位固定', () => {
  assert.equal(vatClip({ sitting: true }, 5, true)[0], CLIPS.sit[0], '静坐优先');
  assert.equal(vatClip({}, 5, true)[0], CLIPS.walk[0]);
  // 人际鞠躬（#168）：VAT 播 11 号合掌鞠躬，从服务器的 t0 起、照规则表的 dur（1.9 秒）播完整段，播完回到待机
  const bowAnim = { anim: { type: 'bow', t0: 1000, dur: ACTIONS.bow.dur } };
  assert.deepEqual(vatClip(bowAnim, 1000, false), [40, 34, 0]);
  assert.deepEqual(vatClip(bowAnim, 1000 + ACTIONS.bow.dur / 2, false), [40, 34, 17], '一半');
  assert.equal(vatClip(bowAnim, 1000 + ACTIONS.bow.dur, false)[0], CLIPS.idle[0], '播完回到待机');
  assert.equal(vatClip(bowAnim, 1000 + ACTIONS.bow.dur, true)[0], CLIPS.walk[0], '播完在走就走');
  for (const t of [0, 1234.5, 1e12, -50]) for (const c of [CLIPS.idle, CLIPS.walk, CLIPS.sit]) {
    const [, n, f] = vatClip(c === CLIPS.sit ? { sitting: true } : {}, t, c === CLIPS.walk, 0.3);
    assert.ok(f >= 0 && f < n, `${t}: ${f}`);
  }
  assert.ok(vatOwnsPose({ type: 'worship' }) && vatOwnsPose({ type: 'bow' }) && !vatOwnsPose({ type: 'gassho' }) && !vatOwnsPose(undefined));
  assert.equal(phaseOf('abc'), phaseOf('abc'));
  assert.notEqual(phaseOf('abc'), phaseOf('abd'));
  assert.ok(phaseOf('x') >= 0 && phaseOf('x') < 1);
});

test('着色器：three.js 0.185 的 Lambert 和深度着色器都换得到顶点来源（没换到就会画成一个点）', () => {
  for (const [name, sh] of [['lambert', THREE.ShaderLib.lambert], ['depth', THREE.ShaderLib.depth]]) {
    const v = patchVertex(sh.vertexShader), f = patchFragment(sh.fragmentShader);
    assert.ok(!v.includes('#include <begin_vertex>'), `${name} begin_vertex`);
    assert.ok(!v.includes('#include <beginnormal_vertex>'), `${name} beginnormal_vertex`);
    assert.match(v, /vec3 transformed = mix\(vatAt/);
    assert.equal((v.match(/int vatId/g) || []).length, 1, `${name} 帧只算一次`);
    assert.ok(v.indexOf('int vatId') < v.indexOf('vec3 transformed'), `${name} 先算帧`);
    assert.match(f, /discard/);
  }
});

const fakeLoad = (over = {}) => ({
  fetchBytes: async (u) => { const b = over[u] ?? file(u); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); },
  loadImage: async () => new THREE.Texture(),
});

test('载入：第一次打开才下载；资料不对就回退（照旧画原来的模型）；实例数照每帧加了几个', async () => {
  const scene = new THREE.Scene();
  let fetched = 0;
  const opts = fakeLoad(); const fb = opts.fetchBytes; opts.fetchBytes = (u) => { fetched++; return fb(u); };
  const states = [];
  const v = createMonkVat(scene, { ...opts, onState: (s) => states.push(s) });
  v.configure(false); assert.equal(fetched, 0, '关着不下载');
  v.configure(true); await new Promise((r) => setTimeout(r, 20));
  assert.equal(v.state, 'ready'); assert.deepEqual(states, ['loading', 'ready']); assert.equal(fetched, 3);
  const mesh = scene.getObjectByName('monk-vat');
  v.begin(); for (let i = 0; i < 100; i++) v.add(new THREE.Matrix4().makeTranslation(i, 0, 0), [0, 16, 3.5], i % 2 ? 1 : 0.4); v.add(new THREE.Matrix4(), [0, 16, 0], 0); v.end();
  const big = scene.getObjectByName('monk-vat');
  assert.equal(v.count, 100, '完全透明的不画'); assert.equal(big.count, 100); assert.ok(big.instanceMatrix.count >= 100);
  assert.notEqual(big, mesh, '不够就换大一点的'); assert.equal(scene.children.filter((o) => o.name === 'monk-vat').length, 1, '旧的拿掉');
  assert.deepEqual([...big.geometry.getAttribute('aAnim').array.slice(3, 6)], [0, 16, 3.5]);
  assert.ok(Math.abs(big.geometry.getAttribute('aFade').array[0] - 0.4) < 1e-6);
  v.configure(false); assert.equal(v.ready, false); assert.equal(big.visible, false, '关掉就不画');
  v.begin(); v.add(new THREE.Matrix4(), [0, 16, 0], 1); v.end(); assert.equal(big.count, 0);

  const bad = createMonkVat(new THREE.Scene(), { ...fakeLoad({ [FILES.vat]: Buffer.alloc(10) }) });
  const warn = console.warn; console.warn = () => {};
  try { bad.configure(true); await new Promise((r) => setTimeout(r, 20)); } finally { console.warn = warn; }
  assert.equal(bad.state, 'failed'); assert.equal(bad.ready, false);
});

test('people.js：低模好了，替身看不见但照旧选得到；关掉低模就照旧画；礼拜不再整个人前倾（VAT 自己播）', async () => {
  const scene = new THREE.Scene();
  const p = { x: 2, z: 3, dx: 2, dz: 3 }, me = { x: 0, z: 0, dx: 0, dz: 0 };
  const S = { status: 'live', me: 'me', people: new Map([['v', p], ['me', me]]) };
  const people = createPeople(scene, S, { on: true, detail: 1 }, fakeLoad());
  const group = new THREE.Group(), body = new THREE.Mesh(people.geo.selfStand); group.add(body); group.visible = true;
  people.configure({ on: true, detail: 1 }, true); await new Promise((r) => setTimeout(r, 20));
  people.update(1000, 1000, { p: me, group, body });
  const [proxy] = people.meshes();
  assert.ok(proxy, '替身还在名单里（选人用）');
  assert.equal(proxy.visible, false); assert.equal(body.visible, false);
  assert.equal(people.vat.count, 2, '别人和自己');
  const ray = new THREE.Raycaster(new THREE.Vector3(2, 5, 3), new THREE.Vector3(0, -1, 0));
  proxy.updateMatrixWorld(true);
  assert.equal(ray.intersectObjects(people.meshes(), false)[0]?.object, proxy, '看不见也点得到');

  S.status = 'connecting'; people.update(1100, 1100, { p: me, group, body });
  assert.equal(people.vat.count, 1, '看不到大家时不画别人（只剩自己）');
  S.status = 'live';

  people.configure({ on: true, detail: 1 }, false); people.update(1200, 1200, { p: me, group, body });
  assert.equal(people.meshes()[0].visible, true, "看不到大家时拿掉了，回来是新的替身"); assert.equal(body.visible, true); assert.equal(scene.getObjectByName('monk-vat').count, 0);

  // 礼拜、鞠躬：替身照旧前倾（选人的形状），低模的矩阵只取位置和朝向（鞠躬不再叠加替身的前倾，#168）
  const m = new THREE.Mesh(); m.rotation.order = 'YXZ'; m.position.set(1, -0.3, 2); m.rotation.set(1, 0.5, 0);
  const e = vatMatrix(m, null, { type: 'worship' }).elements;
  assert.ok(Math.abs(e[13]) < 1e-9, '不往下低'); assert.ok(Math.abs(e[5] - 1) < 1e-9, '不前倾'); assert.ok(Math.abs(e[12] - 1) < 1e-9 && Math.abs(e[14] - 2) < 1e-9);
  assert.ok(Math.abs(vatMatrix(m, null, { type: 'worship' }, undefined, 0.4).elements[13] - 0.4) < 1e-9, '地势起伏（#73）：礼拜时站在脚下地面的高度，不是 0');
  const b = vatMatrix(m, null, { type: 'bow' }).elements;
  assert.ok(Math.abs(b[13]) < 1e-9 && Math.abs(b[5] - 1) < 1e-9 && Math.abs(b[12] - 1) < 1e-9 && Math.abs(b[14] - 2) < 1e-9, '鞠躬：只取位置和朝向，不前倾');
  // 自己：group 是位置和朝向，body 是替身的姿势；鞠躬时只用 group
  const g = new THREE.Group(); g.position.set(3, 0.2, 4); g.rotation.y = 0.7; g.updateMatrix();
  assert.deepEqual([...vatMatrix(m, g, { type: 'bow' }).elements], [...g.matrix.elements], '自己鞠躬也不叠加前倾');
});
