import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import './_browser-paths.js';
import { WORLD } from '../shared/rules.js';

const G = await import('../public/scene3d/geom.js');
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('3D 取代 2D：没有人再用 2D 的 scene.js；3D 只依赖 shared/ 和 vendor/；共用的规则和走路不依赖画面', () => {
  assert.ok(!fs.existsSync(new URL('../public/scene.js', import.meta.url)), '2D 画面的代码已经删掉');
  assert.match(read('public/app.js'), /^import \{[^}]*createScene3D[^}]*\} from '\.\/scene3d\/index\.js';$/m);
  for (const f of ['public/app.js', 'public/index.html']) assert.doesNotMatch(read(f), /['"\/]scene\.js/, `${f} 还在用 scene.js`);
  for (const f of ['public/walk.js', 'public/demo.js', 'public/audio.js', 'public/i18n.js', 'public/commands.js', 'shared/room.js', 'shared/rules.js']) {
    assert.doesNotMatch(read(f), /(from|import\()\s*['"][^'"]*(scene3d|vendor\/)/, `${f} 不能依赖画面`);
  }
  for (const f of fs.readdirSync(new URL('../public/scene3d/', import.meta.url))) {
    for (const [, spec] of read('public/scene3d/' + f).matchAll(/from ['"]([^'"]+)['"]/g)) {
      assert.match(spec, /^(\.\/|\.\.\/shared\/|\.\.\/vendor\/)/, `scene3d/${f} 载入了 ${spec}`);
    }
  }
});

test('第三方文件没有被改过（three.js 0.185.1，SHA-256）', () => {
  const SHA = {
    'three.module.min.js': '86bcee248b64f44bcfc23c331ae74619061957d59cab040171dcb6fb5900beb6',
    'three.core.min.js': '05b2609338c76cd65daf74f3ac515bc9a5045e1b3b33edc07d8c9bd55250fa90',
    'three.LICENSE': '8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc',
  };
  const dir = new URL('../public/vendor/', import.meta.url);
  for (const f of fs.readdirSync(dir).filter((f) => f !== 'README.md')) assert.ok(f in SHA, `vendor/${f} 没有登记`);
  for (const [f, h] of Object.entries(SHA)) assert.equal(crypto.createHash('sha256').update(fs.readFileSync(new URL(f, dir))).digest('hex'), h, f);
});

test('3D 视角：镜头绕着自己转；yaw = 0 时在南边看向大殿；看出去的方向和人物转身一致', () => {
  const t = { x: 2, y: 1.2, z: 5 };
  const c = G.orbit(t, 0, 0.5, 10);
  assert.ok(c.z > t.z && Math.abs(c.x - t.x) < 1e-9 && c.y > t.y, '在南边、高一点');
  assert.ok(Math.abs(Math.hypot(c.x - t.x, c.y - t.y, c.z - t.z) - 10) < 1e-9, '距离不变');
  for (const yaw of [0, 0.7, 2, -2.5]) {
    const o = G.orbit(t, yaw, 0.3, 8), look = { x: t.x - o.x, z: t.z - o.z };
    const f = G.cameraFacing(yaw);
    assert.ok(Math.abs(Math.atan2(Math.sin(f - G.facing(look.x, look.z)), Math.cos(f - G.facing(look.x, look.z)))) < 1e-9, `yaw ${yaw}`);
  }
  assert.equal(G.facing(0, -1), Math.PI, '面向大殿（z 负方向）');
});

test('3D 点地面：视线和地面的交点；朝上看没有交点；拖动超过几像素就不算点', () => {
  assert.deepEqual(G.groundHit({ x: 0, y: 10, z: 0 }, { x: 0, y: -1, z: 1 }), { x: 0, z: 10 });
  assert.equal(G.groundHit({ x: 0, y: 10, z: 0 }, { x: 0, y: 0.2, z: 1 }), null);
  assert.equal(G.groundHit({ x: 0, y: 10, z: 0 }, { x: 1, y: 0, z: 0 }), null);
  assert.equal(G.isTap({ button: 0, moved: 0, pinched: false }), true);
  assert.equal(G.isTap({ button: 0, moved: G.TAP_PX, pinched: false }), true);
  assert.equal(G.isTap({ button: 0, moved: G.TAP_PX + 1, pinched: false }), false, '拖动');
  assert.equal(G.isTap({ button: 2, moved: 0, pinched: false }), false, '右键不走');
  assert.equal(G.isTap({ button: 0, moved: 0, pinched: true }), false, '双指缩放不走');
});

test('3D 地图从 WORLD 生成：每个障碍都画出来，物件标成 object', () => {
  const list = G.blockList();
  assert.deepEqual(list.map((b) => b.key).sort(), Object.keys(WORLD.blocks).sort());
  // 有占地的物件标成 object；落叶（amzzoo/temple#368 leaf0…）只是地上的一处、不是障碍，没有占地（不挡路）。和私有仓库的 test/scene3d.test.js 一样
  for (const k of Object.keys(WORLD.objects)) if (WORLD.blocks[k]) assert.equal(list.find((b) => b.key === k).kind, 'object', k);
  for (const k of Object.keys(WORLD.objects)) assert.ok(WORLD.blocks[k] || /^leaf\d+$/.test(k), `${k} 没有占地`);
  if (WORLD.blocks.pool) assert.equal(list.find((b) => b.key === 'pool').kind, 'water');
  for (const b of list) assert.ok(b.h > 0 && b.poly.length >= 3, b.key);
});

test('人（#30）：Q 版僧人是程序生成的低多边形 + 顶点颜色，大家同一种颜色；静坐比站着矮；不用贴图', async () => {
  const P = await import('../public/scene3d/people.js');
  for (const sitting of [false, true]) {
    const g = P.monkGeometry(sitting);
    assert.ok(g.attributes.position && g.attributes.normal && g.attributes.color, '有位置、法线、顶点颜色');
    assert.equal(g.attributes.uv, undefined, '没有贴图座标');
    assert.ok(g.attributes.position.count < 1500, `低多边形（${g.attributes.position.count} 个顶点）`);
    // 用到的颜色只有表里那几种
    const cols = new Set(), c = g.attributes.color.array;
    for (let i = 0; i < c.length; i += 3) cols.add([c[i], c[i + 1], c[i + 2]].map((v) => Math.round(v * 255)).join(','));
    assert.ok(cols.size <= Object.keys(P.MONK).length, `颜色 ${cols.size} 种`);
  }
  const top = (g) => { g.computeBoundingBox(); return g.boundingBox.max.y; };
  assert.ok(top(P.monkGeometry(true)) < top(P.monkGeometry(false)), '静坐比站着矮');
  assert.ok(P.HEAD_Y.sit < P.HEAD_Y.stand);
  // people.js 不自己决定画谁：没有连上（不是 live / demo）就不画别人（诚实原则 2）
  assert.match(read('public/scene3d/people.js'), /S\.status === 'live' \|\| S\.status === 'demo'/);
});

test('人物 smooth 使用三档共享几何，切换时同步更新可选的访客并释放旧几何',async()=>{
  const THREE=await import('../public/vendor/three.module.min.js');
  const {createPeople}=await import('../public/scene3d/people.js');
  const scene=new THREE.Scene();
  const p={x:0,z:0,dx:0,dz:0,sitting:true};
  const state={status:'live',me:'me',people:new Map([['visitor',p]])};
  const people=createPeople(scene,state,{on:true,detail:1});
  people.update(1000,1000);
  const [mesh]=people.meshes();
  assert.equal(mesh.material.flatShading,false);
  assert.equal(mesh.geometry,people.geo.sit);
  const first=people.geo.sit;
  let released=0;
  first.addEventListener('dispose',()=>released++);
  assert.ok(people.geo.selfSit.attributes.position.count>first.attributes.position.count);
  for(const detail of [2,3]){
    people.configure({on:true,detail});
    assert.equal(mesh.geometry,people.geo.sit);
    assert.equal(mesh.material.flatShading,false);
    assert.ok(mesh.geometry.attributes.position.count>first.attributes.position.count);
  }
  assert.equal(released,1);
  people.configure({on:false,detail:3});
  assert.equal(mesh.material.flatShading,true);
  assert.equal(people.geo.selfSit,people.geo.sit);
  assert.equal(people.meshes()[0],mesh);
});

test('寺院（#30）：每个障碍都有样子、物件都对得到动作；程序生成的低多边形 + 顶点颜色，不用贴图', async () => {
  const T = await import('../public/scene3d/temple.js');
  const { ACTIONS } = await import('../shared/rules.js');
  for (const k of Object.keys(WORLD.blocks)) {
    if (k.startsWith('shadeTree')) continue; // 林荫树画在 courtyard-art.js（test/courtyards.test.js 查它一定看得见）
    assert.ok(T.MODELS[k], `${k} 没有样子（会画成方块）`);
    const g = T.MODELS[k]();
    assert.ok(g.attributes.color, `${k} 有顶点颜色`);
    assert.equal(g.attributes.uv, undefined, `${k} 没有贴图座标`);
  }
  // 可以点的物件，每个都有一个动作要站在它旁边做（点了就去做那个动作）
  // 菜园的土畦、水缸（#366）、水井（#369）、落叶（#368）、砖堆和工地（#367）不在动作表：点了照物件的名字做（app.js 的 tapObject、scene3d/index.js 的 actionOf）
  // 带 to 的是往别张地图的入口（#414）：点了送 go（app.js 的 goTap）
  for (const k of Object.keys(WORLD.objects)) assert.ok(Object.values(ACTIONS).some((r) => r.near === k) || /^plot\d+$|^tank$|^well$|^leaf\d+$|^brickpile$|^bricksite$/.test(k) || WORLD.objects[k].to, `${k} 没有对应的动作`);
});

test('大殿（#73）：墙围住大殿的区域，南墙中间留门；门前有香炉', async () => {
  const H = WORLD.regions.hall, xs = H.poly.map((p) => p[0]), zs = H.poly.map((p) => p[1]);
  const { walkable, clearPath } = await import('../shared/room.js');
  const inside = { x: 0, z: Math.max(...zs) - 3 }, out = { x: 0, z: Math.max(...zs) + 3 };
  assert.ok(walkable(inside.x, inside.z) && walkable(out.x, out.z));
  assert.ok(clearPath(out, inside), '从门走得进去');
  assert.ok(!clearPath({ x: Math.min(...xs) + 2, z: Math.max(...zs) + 2 }, { x: Math.min(...xs) + 2, z: Math.max(...zs) - 2 }), '门以外的南墙走不过去');
  assert.ok(WORLD.objects.burner.z > Math.max(...zs), '香炉在大殿门前');

});

test('时辰（#30）：天色和光线跟着钟点渐变，过了午夜接得上；白天亮、晚上暗；灯笼和星星晚上才亮', async () => {
  const K = await import('../public/scene3d/sky.js');
  const lum = (c) => ((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11;
  const noon = K.skyAt(12.5), night = K.skyAt(0), dawn = K.skyAt(6.5);
  assert.ok(lum(noon.sky) > lum(night.sky) * 3, '中午的天比半夜亮很多');
  assert.ok(noon.sunI > night.sunI && noon.hemi > night.hemi);
  assert.equal(noon.glow, 0); assert.equal(night.glow, 1); assert.equal(noon.stars, 0); assert.ok(night.stars > 0.9);
  assert.ok(dawn.glow > 0 && dawn.glow < 1, '天亮时灯笼慢慢暗下去');
  // 渐变：每 6 分钟比一次，不会突然跳（包括 23:54 → 0:00）
  for (let h = 0; h < 24; h += 0.1) {
    const a = K.skyAt(h), b = K.skyAt(h + 0.1);
    assert.ok(Math.abs(lum(a.sky) - lum(b.sky)) < 25, `${h.toFixed(1)} 点天色跳太多`);
    assert.ok(Math.abs(a.sunI - b.sunI) < 0.15, `${h.toFixed(1)} 点光线跳太多`);
  }
  assert.deepEqual(K.skyAt(24), K.skyAt(0)); assert.deepEqual(K.skyAt(-1), K.skyAt(23));
  // 太阳：早上在东边、傍晚在西边、中午最高；永远在地平线上（晚上换成月光）
  const d6 = K.sunDir(6.5), d12 = K.sunDir(12), d18 = K.sunDir(17.5), dn = K.sunDir(2);
  assert.ok(d6.x > 0 && d18.x < 0, '东升西落');
  assert.ok(d12.y > d6.y && d12.y > d18.y, '中午最高');
  for (const d of [d6, d12, d18, dn]) { assert.ok(d.y > 0); assert.ok(Math.abs(Math.hypot(d.x, d.y, d.z) - 1) < 1e-9); }
});

test('动作的姿势（#30）：有动画长度的动作都有姿势；一开始和结束都站直；三拜真的拜三次；鞠躬比合掌深', async () => {
  const { poseAt } = await import('../public/scene3d/anim.js');
  const { ACTIONS } = await import('../shared/rules.js');
  for (const [a, r] of Object.entries(ACTIONS)) {
    if (!r.dur) continue;
    const anim = { type: a, t0: 1000, dur: r.dur };
    assert.ok(poseAt(anim, 1000 + r.dur * 0.25), `${a} 进行中要有姿势`);
    assert.equal(poseAt(anim, 999), null, `${a} 还没开始`);
    assert.equal(poseAt(anim, 1000 + r.dur), null, `${a} 结束了就站直`);
    const end = poseAt(anim, 1000 + r.dur * 0.999); assert.ok(Math.abs(end.tilt) < 0.15 && end.drop < 0.05, `${a} 快结束时差不多站直了`);
  }
  assert.equal(poseAt(null, 0), null);
  // 三拜：在 1/6、3/6、5/6 的地方各低一次，中间起身
  const w = { type: 'worship', t0: 0, dur: 6000 };
  for (const k of [1, 3, 5]) assert.ok(poseAt(w, 6000 * k / 6).tilt > 1, `第 ${(k + 1) / 2} 拜`);
  for (const k of [2, 4]) assert.ok(poseAt(w, 6000 * k / 6).tilt < 0.05, '拜完起身');
  const peak = (type, dur) => poseAt({ type, t0: 0, dur }, dur / 2).tilt;
  assert.ok(peak('bow', 1900) > peak('gassho', 2500) * 2, '鞠躬比合掌深');
});
