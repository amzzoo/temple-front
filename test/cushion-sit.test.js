// 蒲团 V2 的画面这一半（amzzoo/temple#344）：布局用 shared/cushions.js（服务器同一份）；点到第几个蒲团（instanceId）就是那个蒲团；
// 演示模式坐下和服务器一样回 ok（浏览器等 ok 才开始计时）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import { WORLD } from '../shared/rules.js';
import { cushionLayout as shared, cushionAt } from '../shared/cushions.js';
import { I18N } from '../public/i18n.js';

const { cushionLayout, createCushions } = await import('../public/scene3d/temple.js');
const { startDemo } = await import('../public/demo.js');

test('画的就是服务器用的那一份布局；instanceId 对得到蒲团，坐标查得回来', () => {
  assert.equal(cushionLayout, shared);
  const scene = new THREE.Scene(), c = createCushions(scene, WORLD);
  for (const mesh of c.meshes) {
    const pts = mesh.userData.cushions;
    assert.equal(pts.length, mesh.count);
    const m = new THREE.Matrix4(), v = new THREE.Vector3();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m); v.setFromMatrixPosition(m);
      assert.ok(Math.abs(v.x - pts[i].x) < 1e-4 && Math.abs(v.z - pts[i].z) < 1e-4, `第 ${i} 个`); // 矩阵是 32 位浮点
      assert.equal(cushionAt(WORLD, pts[i].x, pts[i].z), pts[i]);
    }
  }
  // 点到蒲团：光线打下去，拿到 instanceId → 那个蒲团
  const p = c.layout[0].points[5];
  const ray = new THREE.Raycaster(new THREE.Vector3(p.x, 5, p.z), new THREE.Vector3(0, -1, 0));
  scene.updateMatrixWorld(true);
  const h = ray.intersectObjects(c.meshes, false)[0];
  assert.ok(h, '打得到');
  assert.equal(h.object.userData.cushions[h.instanceId], p);
  c.dispose();
});

test('演示模式：坐下回 ok（和服务器一样），只改暂离不回', async () => {
  const got = [];
  let demo;
  const snap = new Promise((resolve) => { demo = startDemo((m) => { got.push(m); if (m.t === 'snapshot') resolve(m); }, { solo: true }); });
  demo.send({ t: 'hello', v: 0, token: 'cushion-demo-token-000001' });
  await snap;
  demo.send({ t: 'state', sitting: true });
  demo.send({ t: 'state', away: true });
  await new Promise((r) => setTimeout(r, 200));
  demo.stop();
  assert.deepEqual(got.filter((m) => m.t === 'ok'), [{ t: 'ok', a: 'state', sitting: true }]);
});

test('留给僧人的坐垫（temple-front#146）：点下去就说、不走过去；服务器拒绝的也说同一句；每种语言都有', () => {
  for (const [lang, d] of Object.entries(I18N)) assert.ok(d.monk_cushion && d.monk_cushion !== d.cushion_taken, lang);
  const src = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), tap = src.slice(src.indexOf('  tapCushion: (c) => {'));
  const at = tap.indexOf("if (isMonkCushion(WORLD, c.key)) return toast(t('monk_cushion'))");
  assert.ok(at > 0 && at < tap.indexOf('walker.to('));
  assert.match(src, /\{ taken: 'cushion_taken', monk: 'monk_cushion' \}\[m\.reason\]/);
});

test('"蒲团已经有人"每种语言都有', () => {
  for (const [lang, d] of Object.entries(I18N)) assert.ok(d.cushion_taken && d.cushion_taken !== d.my_cushion, lang);
});

test('amzzoo/temple#359 佛前礼拜垫：画 3 个，位置就是共享的 matLayout；点到第几个就是那个垫子；"礼拜垫有人"每种语言', async () => {
  const { matLayout, matAt } = await import('../shared/cushions.js');
  const scene = new THREE.Scene(), c = createCushions(scene, WORLD), mats = matLayout(WORLD);
  assert.ok(c.mats?.isInstancedMesh); assert.equal(c.mats.count, 3); assert.equal(c.mats.userData.mats, mats);
  const m = new THREE.Matrix4(), v = new THREE.Vector3();
  for (let i = 0; i < 3; i++) { c.mats.getMatrixAt(i, m); v.setFromMatrixPosition(m); assert.ok(Math.abs(v.x - mats[i].x) < 1e-4 && Math.abs(v.z - mats[i].z) < 1e-4); assert.equal(matAt(WORLD, mats[i].x, mats[i].z), mats[i]); }
  scene.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(new THREE.Vector3(mats[2].x, 5, mats[2].z), new THREE.Vector3(0, -1, 0));
  const h = ray.intersectObject(c.mats, false)[0];
  assert.equal(h.object.userData.mats[h.instanceId], mats[2]);
  c.dispose(); assert.equal(scene.children.length, 0);
  for (const [lang, d] of Object.entries(I18N)) assert.ok(d.mat_taken && d.mat_taken !== d.cushion_taken, lang);
});
