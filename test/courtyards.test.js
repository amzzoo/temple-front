// 新院落（temple-front#143）：讲堂 13 米、林荫树、分步建、开关、室内镜头、扫地和上香的动作资料
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './_browser-paths.js';
const gradient = { addColorStop() {} };
const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : /Gradient$/.test(String(k)) ? () => gradient : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
const THREE = await import('../public/vendor/three.module.min.js');
const { buildWorld } = await import('../shared/world.js');
const { buildBamboo } = await import('../shared/bamboo.js');
const { createCourtyards } = await import('../public/scene3d/courtyard-art.js');
const { hallLamps, outerLamps, lectureLamps } = await import('../public/scene3d/interior.js');
const { wallLamps } = await import('../public/scene3d/lamps.js');
const { roomCamera } = await import('../public/scene3d/room-camera.js');
const { createMotion } = await import('../public/scene3d/ritual-motion.js');
const { walkable, regionAt } = await import('../shared/room.js');
const { cushionLayout } = await import('../shared/cushions.js');
const { bounds, inPolygon } = await import('../public/scene3d/effects-config.js');

const flat = () => ({ relief: {}, supportVersion: 0, heightAt: () => 0, groundAt: () => 0 });
const LOOK = { on: true, distance: 33, ridges: true, pollen: 1 }, HALO = { on: true, strength: 0.8 }, SKY = { dir: { x: 0.3, y: 0.8, z: 0.5 }, day: 1, clear: true, glow: 0, halo: HALO, lampLight: { on: true, strength: 1 }, focal: 500, tms: 0 };
const NIGHT = { ...SKY, day: 0, glow: 1 };
function make(world, effects = flat()) {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xffffff, 1, 100);
  const art = createCourtyards(scene, world, effects);
  let frames = 0;
  if (art) for (; !art.ready && frames < 60; frames++) art.step();
  return { scene, art, frames, effects, root: art && scene.children.at(-1) };
}
const visibleMeshes = (root) => { const out = []; root.traverseVisible((o) => { if (o.isMesh || o.isPoints) out.push(o); }); return out; };

test('前两间讲堂深 13 米、各 50 个坐得到的座位', () => {
  const world = buildWorld();
  for (let i = 1; i <= 4; i++) { const b = bounds(world.regions['lecture' + i].poly); assert.equal(Math.round((b.x1 - b.x0) * 100) / 100, i <= 2 ? 13 : 8); }
  for (const room of cushionLayout(world).filter((r) => r.id === 'lecture1' || r.id === 'lecture2')) {
    assert.equal(room.points.length, 50);
    for (const p of room.points) { assert.ok(walkable(p.x, p.z, world)); assert.equal(regionAt(p.x, p.z, world), room.id); }
  }
});
test('后台可以设的每一种院落数都建得起来：没有坏掉的坐标，寺外的树和南边的山不落进走得到的地方', () => {
  for (let courts = 0; courts <= 8; courts++) {
    const world = buildWorld({ courts }), { art, frames, root } = make(world);
    assert.ok(art.ready, courts + ' 座院落');
    assert.ok(frames > 4, '要分几帧建，不要一次卡住');
    const m = new THREE.Matrix4(), at = new THREE.Vector3();
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); assert.ok(m.elements.every(Number.isFinite)); }
      if (o.name === 'ridge') { const v = o.geometry.attributes.position; for (let i = 0; i < v.count; i++) assert.ok(!inPolygon(v.getX(i), v.getZ(i), world.walk), courts + ' 座：山落进寺里'); }
    });
    for (const edge of root.children.filter((g) => g.name === 'edge')) for (const o of edge.children) if (o.userData.shape === 'bark') for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); at.setFromMatrixPosition(m); assert.ok(!inPolygon(at.x, at.z, world.walk), courts + ' 座：寺外的树落进寺里 ' + at.x + ',' + at.z); }
    art.update({ x: 0, z: world.spawn.z }, SKY, LOOK);
  }
});
test('关掉新院落：只留林荫树（障碍一定看得见），灯的盏数不变（不用重新编译材质）', () => {
  const { art, root } = make(buildWorld());
  const lights = () => { let n = 0; root.traverseVisible((o) => { n += o.isLight ? 1 : 0; }); return n; };
  art.update({ x: 0, z: -20 }, SKY, LOOK);
  const all = visibleMeshes(root).length, n = lights();
  assert.ok(n > 0);
  art.update({ x: 0, z: 65 }, SKY, LOOK); assert.equal(lights(), n, '走远');
  art.update({ x: 0, z: -20 }, SKY, { ...LOOK, on: false, ridges: false, pollen: 0 });
  assert.equal(lights(), n, '关掉');
  const left = visibleMeshes(root);
  assert.ok(left.length > 0 && left.length < all);
  for (const o of left) assert.ok(['crown', 'bark'].includes(o.userData.shape), o.userData.shape);
});
test('一进山门就看得到大殿、两边讲堂和树（amzzoo/temple#638）：从到达点看，和走近时画的是同一批', () => {
  for (const courts of [0, 2, 4, 8]) {
    const world = buildWorld({ courts }), { art, root } = make(world), { x, z, r } = world.spawn;
    // 花草、落叶这些小东西、人旁边的花粉本来就照距离收，不算
    const big = () => new Set(visibleMeshes(root).filter((o) => o.isInstancedMesh && !['leaf', 'bud', 'shadow', 'cone', 'ring', 'rock'].includes(o.userData.shape)));
    art.update({ x: 0, z: world.regions.hall.door.z + 60 }, SKY, LOOK); const near = big();
    art.update({ x, z: z + r }, SKY, LOOK); const far = big();
    assert.ok(near.size > 10);
    for (const o of near) assert.ok(far.has(o), `${courts} 座院落：${o.userData.shape} 在到达点看不到`);
  }
});
test('地势改了就重建，旧的整组拿掉；竹林精舍没有新院落', () => {
  const { art, scene, effects } = make(buildWorld());
  const before = scene.children.length; effects.relief = {};
  art.step(); assert.equal(art.ready, false);
  while (!art.ready) art.step();
  assert.equal(scene.children.length, before);
  assert.equal(make(buildBamboo()).art, null);
});
test('室内镜头：收在梁下、门开着就不收、不穿墙', () => {
  const p = { x: -50, y: 1.2, z: -35 }, r = buildWorld().regions;
  const eye = { x: -51, y: 11, z: -35 }; roomCamera(eye, p, r); assert.ok(eye.y < 3.4);
  const door = { x: -42, y: 2, z: -35 }; roomCamera(door, p, r); assert.equal(door.x, -42);
  const wall = { x: -42, y: 2, z: -26 }; roomCamera(wall, p, r); assert.ok(wall.x < -44);
});
test('扫地、上香的资料：每一格都有整个人和工具的位置', () => {
  const load = (file) => fs.readFileSync(new URL('../public/court/' + file, import.meta.url));
  const meta = JSON.parse(load('actions.json'));
  for (const k of ['sweep', 'incense']) { assert.equal(load(k + '.bin').length, meta[k].n * 1189 * 6); assert.equal(meta[k].props.length, meta[k].n); }
});
test('新动作：入寺以前不下载；关掉不下载；载不到照原来的动作，只问一次', async () => {
  const asked = [], old = globalThis.fetch, warn = console.warn;
  globalThis.fetch = async (u) => { asked.push(String(u)); return { ok: false }; }; console.warn = () => {};
  try {
    const motion = createMotion(new THREE.Scene(), buildWorld(), () => 0), me = new THREE.Group(), S = { me: 'a', people: new Map() };
    motion.frame(true, S, me, [], 0); assert.equal(asked.length, 0, '还没入寺');
    S.people.set('a', { dx: 0, dz: 0 });
    motion.frame(false, S, me, [], 0); assert.equal(asked.length, 0, '关掉');
    assert.equal(motion.frame(true, S, me, [], 0), false);
    const n = asked.length; assert.ok(n > 0);
    await new Promise((r) => setTimeout(r, 5));
    motion.frame(true, S, me, [], 1); assert.equal(asked.length, n);
    motion.dispose();
  } finally { globalThis.fetch = old; console.warn = warn; }
});

test('讲堂门前的铺石上不长草、不撒碎石落叶；铺的砖还是原来那些格', async () => {
  const { onApron, lecturePaved } = await import('../public/scene3d/paving.js'), { scatterPoints } = await import('../public/scene3d/scatter.js'), WORLD = buildWorld({ courts: 4 });
  const { x, z, nx } = WORLD.regions.lecture1.door;
  assert.ok(lecturePaved(x + nx * 8, z, WORLD) && lecturePaved(x + nx * 2, z + 9, WORLD), '门前的路、立面前的一条都算铺石');
  assert.ok(!lecturePaved(x + nx * 8, z + 6, WORLD) && !lecturePaved(x - nx * 2, z, WORLD), '路两旁的院子、讲堂里面不算');
  for (const seed of [734, 735, 736]) assert.equal(scatterPoints(WORLD, 3000, seed).filter((p) => lecturePaved(p.x, p.z, WORLD)).length, 0, '种子 ' + seed);
  for (let j = 0; j < 23; j++) for (let i = -11; i <= 11; i++) {
    const u = Math.abs(i * 1.01), v = 0.54 + j * 0.66;
    assert.equal(onApron(u + 0.5, v + 0.33), !(u > 3.4 && v > 4.32), `第 ${i} 列第 ${j} 排`);
  }
});

test('晚上灯光（#146）：大殿的吊灯、灯树、壁灯、后墙前的灯、讲堂门口的灯夜里有光晕，灯自己变亮，殿里的灯光加强；白天没有光晕', () => {
  const { art, root } = make(buildWorld({ courts: 4 })), at = { x: 0, z: -60 };
  const halos = () => { let n = 0; root.traverseVisible((o) => { n += o.userData.lampGlow || 0; }); return n; };
  const light = () => { let v = 0; root.traverseVisible((o) => { if (o.isPointLight) { assert.ok(Number.isFinite(o.intensity)); v += o.intensity; } }); return v; };
  const bodies = []; root.traverse((o) => { if (o.userData.shape === 'lantern') bodies.push(o); });
  assert.deepEqual(bodies.map((o) => o.count).sort((a, b) => a - b), [8, 8, 20], '两间讲堂门口 2 盏、堂里 6 盏；大殿佛像两边 10 盏、红毯两边 8 盏、殿门口 2 盏');
  const body = bodies[0];
  art.update(at, SKY, LOOK); const day = body.material.color.r; assert.equal(halos(), 0);
  art.update(at, { ...NIGHT, glow: 0 }, LOOK); const before = light();
  art.update(at, NIGHT, LOOK);
  assert.equal(halos(), 20 + 10 + 18 + 12 + 16 + 2 * (2 + 8 + 6 + 4 + 6), '大殿原有 20 盏、吊灯 10 盏、灯树 18 盏、里面壁灯 12 盏、外墙 16 盏；两间讲堂各：门口 2 盏、灯笼 8 盏、侧墙 6 盏、屏风 4 盏、正面 6 盏');
  assert.ok(body.material.color.r > day, '灯笼夜里比白天亮'); assert.ok(light() > before * 2, '殿里夜里的灯光');
  art.update(at, NIGHT, { ...LOOK, on: false }); assert.equal(halos(), 0, '关掉新院落，没有灯就没有光晕');
  art.update(at, { ...NIGHT, halo: { on: false } }, LOOK); assert.equal(halos(), 0, '关掉光晕');
});

test('大殿多放的灯（#146「都放上」）：左右对称、不挡路；地面、墙上的暖光只在夜里画，跟着灯火照明的开关', () => {
  const world = buildWorld({ courts: 4 }), z = world.regions.hall.door.z, parts = [], fires = [], lanterns = [];
  const put = (c, x, y, v, w, h, d = w) => parts.push({ x, v, low: y - h / 2, r: Math.max(w, d) / 2 });
  const pools = hallLamps({ box: put, rod: put, ring: (c, x, y, v, w, h) => put(c, x, y, v, w, h), lantern: (...a) => { lanterns.push(a); put(...a); }, fire: (x, y, v) => fires.push({ x, y, v }) }, z);
  assert.equal(lanterns.length, 10); assert.equal(fires.length, 18 + 12); assert.ok(pools.every((p) => p.slice(0, 4).every(Number.isFinite)));
  for (const p of parts) {
    assert.ok([p.x, p.v, p.low, p.r].every(Number.isFinite));
    if (p.low < 1.8) assert.ok(!walkable(p.x, p.v, world), `低的东西不能放在走得到的地方：${JSON.stringify(p)}`);
  }
  for (const list of [fires, lanterns.map((a) => ({ x: a[1], y: a[2], v: a[3] }))]) for (const a of list) assert.ok(list.some((b) => Math.abs(a.x + b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6 && Math.abs(a.v - b.v) < 1e-6), '左右对称');
  const { art, root } = make(world), at = { x: 0, z: -60 }; const all = []; root.traverse((o) => { if (/^lamp-(pools|wash)$/.test(o.name)) all.push(o); });
  assert.equal(all.length, 6, '大殿、两间讲堂：地面、墙面各一次 draw');
  const inHall = all.filter((o) => o.parent.position.x === 0), light = inHall.find((o) => o.name === 'lamp-pools');
  assert.equal(inHall.reduce((n, o) => n + o.count, 0), pools.length + 16, '里面的，加上外墙 16 盏');
  art.update(at, SKY, LOOK); assert.ok(!light.visible, '白天');
  art.update(at, NIGHT, LOOK); assert.ok(light.visible); const full = light.material.opacity;
  art.update(at, { ...NIGHT, lampLight: { on: true, strength: 0.5 } }, LOOK); assert.ok(light.material.opacity < full);
  art.update(at, { ...NIGHT, lampLight: { on: false, strength: 1 } }, LOOK); assert.ok(all.every((o) => !o.visible), '关掉灯火照明');
});

test('大殿外墙、左右讲堂多加的灯（#146 7773049336）：左右对称、比访客高；光斑贴在墙面外、朝外；低的东西不放在走得到的地方', () => {
  const world = buildWorld({ courts: 4 }), lamps = wallLamps(world), of = (key) => lamps.filter((l) => l.of === world.regions[key]);
  assert.deepEqual(['hall', 'lecture1', 'lecture2'].map((k) => of(k).length), [16, 6, 6]);
  assert.equal(wallLamps(buildWorld({ courts: 0 })).length, 16, '没有讲堂时只有大殿');
  for (const l of lamps) {
    assert.ok(lamps.some((m) => Math.abs(m.x + l.x) < 1e-6 && m.z === l.z && Math.abs(m.nx + l.nx) < 1e-6), '东西对称');
    assert.ok(l.y - 0.28 > 1.7, '壁灯最低处比人高');
  }
  for (const [key, count] of [['hall', 16], ['lecture1', 6], ['lecture2', 6]]) {
    const parts = [], fires = [], put = (c, x, y, v, w, h, d = w) => parts.push({ x, v, low: y - h / 2 });
    const tools = { box: put, rod: put, ring: put, lantern: put, fire: (x, y, v) => fires.push([x, y, v]) };
    const pools = outerLamps(tools, world, world.regions[key]);
    assert.equal(pools.length, count); assert.equal(fires.length, count);
    for (const [i, p] of pools.entries()) { const l = of(key)[i]; assert.ok((p[0] - l.x) * l.nx + (p[2] - l.z) * l.nz > 0, '光斑在墙面外'); assert.ok(Math.abs(Math.sin(p[4]) - l.nx) < 1e-9 && Math.abs(Math.cos(p[4]) - l.nz) < 1e-9, '朝外'); }
  }
  const { door, poly } = world.regions.lecture1, depth = Math.max(...poly.map(([a]) => (door.x - a) * door.nx));
  for (const grove of [false, true]) {
    const parts = [], fires = [], put = (c, x, y, v, w, h, d = w) => parts.push({ x, v, low: y - h / 2 });
    const pools = lectureLamps({ box: put, rod: put, ring: put, lantern: put, fire: (x, y, v) => fires.push([x, y, v]) }, depth, -(depth - 8) - 7.43, grove);
    assert.ok(parts.every((p) => [p.x, p.v, p.low].every(Number.isFinite) && p.low > 1.7), '吊着、钉着，都比人高，不挡路'); assert.ok(parts.every((p) => p.v > -depth && Math.abs(p.x) < 13));
    assert.equal(fires.length, 10); assert.ok(pools.every((p) => p.slice(0, 4).every(Number.isFinite)));
  }
});

test('后台的灯光倍数（scene.lamps）：殿里、讲堂里的灯跟着变；0 = 只剩原来的底光', () => {
  const { art, root } = make(buildWorld({ courts: 4 })), at = { x: 0, z: -60 };
  const light = (power) => { let v = 0; art.update(at, { ...NIGHT, power }, LOOK); root.traverseVisible((o) => { if (o.isPointLight) v += o.intensity; }); return v; };
  assert.equal(light(undefined), light(1)); assert.ok(light(2) > light(1) && light(1) > light(0));
});
