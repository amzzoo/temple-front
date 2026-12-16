// 坐垫 V5.1 的四款外观（amzzoo/temple#344，维护者 2026-12-04 14:01 选 B/C/D/F，规格 7413746601）
// 查：每款的三角形数、底面贴着承托面往下 2 mm、UV 在 0..1、顶面朝上侧面朝外、同款共用一份几何 / 贴图 / 材质、拆场景时只放一次、
// 区域对到款式（大殿 C、讲堂 B、竹林 D、礼拜垫 F）、承托面高度和真的地面一样、方形对着佛座转。
import test from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import { CUSHION_STYLES, cushionGeometry, cushionPixels, cushionTexture, styleForRegion, TEXTURE_SIZE } from '../public/scene3d/cushion-styles.js';
import { MAT_SIZE } from '../shared/cushions.js';
import { buildWorld } from '../shared/world.js';
import { buildBamboo } from '../shared/bamboo.js';
import { monkCushions } from '../shared/monks.js';
const { createCushions, PAVING_TOP } = await import('../public/scene3d/temple.js');
const { MEDITATION_FIELD_TOP, grove } = await import('../public/scene3d/bamboo-grove.js');

test('每款：顶面 128 + 侧面 128 个三角形；底面 = 承托面 − 2 mm；高度、尺寸照规格；UV 在 0..1', () => {
  for (const [key, s] of Object.entries(CUSHION_STYLES)) {
    const g = cushionGeometry(key, 0.025), pos = g.attributes.position, uv = g.attributes.uv;
    assert.equal(g.index.count / 3, 256, key);
    let minY = Infinity, maxY = -Infinity, maxX = 0, maxZ = 0;
    for (let i = 0; i < pos.count; i++) { minY = Math.min(minY, pos.getY(i)); maxY = Math.max(maxY, pos.getY(i)); maxX = Math.max(maxX, Math.abs(pos.getX(i))); maxZ = Math.max(maxZ, Math.abs(pos.getZ(i))); }
    assert.ok(Math.abs(minY - 0.023) < 1e-6, `${key} 底 ${minY}`);
    assert.ok(maxY > 0.023 + s.h * 0.9 && maxY < 0.023 + s.h * 1.25, `${key} 顶 ${maxY}`);
    assert.ok(Math.abs(maxX - s.w / 2) < 0.008 && Math.abs(maxZ - s.l / 2) < 0.008, `${key} 尺寸 ${maxX} ${maxZ}`);
    for (let i = 0; i < uv.count; i++) assert.ok(uv.getX(i) >= 0 && uv.getX(i) <= 1 && uv.getY(i) >= 0 && uv.getY(i) <= 1, key);
    g.dispose();
  }
  assert.equal(CUSHION_STYLES.F.w, MAT_SIZE.w); assert.equal(CUSHION_STYLES.F.l, MAT_SIZE.d); // 礼拜垫的大小就是服务器那一份
});

test('顶面三角形朝上、侧面朝外（不然从上面点不到、侧面看不见）', () => {
  for (const key of Object.keys(CUSHION_STYLES)) {
    const g = cushionGeometry(key, 0), p = g.attributes.position, idx = g.index.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    let up = 0, out = 0;
    for (let t = 0; t < idx.length; t += 3) {
      a.fromBufferAttribute(p, idx[t]); b.fromBufferAttribute(p, idx[t + 1]); c.fromBufferAttribute(p, idx[t + 2]);
      n.subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b));
      const m = new THREE.Vector3().add(a).add(b).add(c).divideScalar(3);
      if (t < 128 * 3) { if (n.y > 0) up++; } else if (n.x * m.x + n.z * m.z > 0) out++;
    }
    assert.equal(up, 128, key + ' 顶面'); assert.equal(out, 128, key + ' 侧面');
  }
});

test('区域对到款式；承托面就是真的地面（石板顶、竹林禅修场）', () => {
  assert.equal(styleForRegion({ id: 'hall' }), 'C');
  assert.equal(styleForRegion({ id: 'lecture3' }), 'B');
  assert.equal(styleForRegion({ id: 'meditation', open: true }), 'D');
  // 石板：temple.js 里 .02 厚、中心 y .015 的那一块
  const hall = new THREE.BoxGeometry(1, 0.02, 1); hall.translate(0, 0.015, 0); hall.computeBoundingBox();
  assert.ok(Math.abs(hall.boundingBox.max.y - PAVING_TOP) < 1e-9);
  // 竹林禅修场：照 grove() 真的做出来的那块平地（44 × 35 m）量顶面（#135 Codex：flat() 的 y 是中心不是顶面）
  const field = grove(buildBamboo()).map((g) => { g.geometry.computeBoundingBox(); return g.geometry.boundingBox; })
    .find((b) => Math.abs(b.max.x - b.min.x - 44) < 1e-6 && Math.abs(b.max.z - b.min.z - 35) < 1e-6);
  assert.ok(field, '找到禅修场平地');
  assert.ok(Math.abs(field.max.y - MEDITATION_FIELD_TOP) < 1e-6, `平地顶 ${field.max.y}`);
});

test('同款共用一份几何、贴图、材质；只有留给僧人的坐垫染色；方形照 yaw 转；拆场景每份只放一次', () => {
  for (const [world, want] of [[buildWorld(), { C: 1, B: 4, F: 'mats' }], [buildBamboo(), { D: 1 }]]) {
    const scene = new THREE.Scene(), c = createCushions(scene, world);
    const byStyle = new Map();
    for (const m of c.meshes) {
      const red = new Set(monkCushions(world).map((p) => p.key)), tint = new THREE.Color(), dyed = m.userData.cushions.filter((p) => red.has(p.key)).length;
      assert.equal(dyed, m.userData.room === 'hall' ? 8 : 0); assert.equal(!!m.instanceColor, dyed > 0);
      if (dyed) for (const [i, p] of m.userData.cushions.entries()) { m.getColorAt(i, tint); assert.equal(tint.getHex() === 0xffffff, !red.has(p.key), p.key); } // temple-front#146：别的坐垫颜色不变
      const k = m.userData.style; if (!byStyle.has(k)) byStyle.set(k, []); byStyle.get(k).push(m);
      const s = byStyle.get(k)[0]; assert.equal(m.geometry, s.geometry); assert.equal(m.material, s.material);
      assert.equal(m.material.map.name, 'cushion-' + k);
      const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      m.getMatrixAt(0, mat); mat.decompose(new THREE.Vector3(), q, new THREE.Vector3()); e.setFromQuaternion(q, 'YXZ');
      assert.ok(Math.abs(Math.cos(e.y) - Math.cos(m.userData.cushions[0].yaw)) < 1e-5 && Math.abs(Math.sin(e.y) - Math.sin(m.userData.cushions[0].yaw)) < 1e-5);
    }
    for (const [k, n] of Object.entries(want)) if (n !== 'mats') assert.equal(byStyle.get(k)?.length, n, k);
    if (want.F) { assert.equal(c.mats.userData.style, 'F'); assert.equal(c.styles.get('F').geo, c.mats.geometry); }
    assert.equal(c.styles.size, Object.keys(want).length);
    let disposed = 0;
    for (const { geo, map, material } of c.styles.values()) for (const r of [geo, map, material]) r.addEventListener('dispose', () => disposed++);
    c.dispose();
    assert.equal(scene.children.length, 0);
    assert.equal(disposed, Object.keys(want).length * 3);
  }
});

test('贴图：512²、像素同款只算一次、颜色在基色附近、低对比', () => {
  for (const [key, s] of Object.entries(CUSHION_STYLES)) {
    const px = cushionPixels(key);
    assert.equal(px.length, TEXTURE_SIZE * TEXTURE_SIZE * 4);
    assert.equal(cushionPixels(key), px);
    const mean = [0, 0, 0]; let lo = 255, hi = 0;
    for (let i = 0; i < px.length; i += 4) { for (let c = 0; c < 3; c++) mean[c] += px[i + c]; lo = Math.min(lo, px[i + 1]); hi = Math.max(hi, px[i + 1]); }
    for (let c = 0; c < 3; c++) assert.ok(Math.abs(mean[c] / (px.length / 4) - s.rgb[c]) < s.rgb[c] * 0.1, `${key} 平均色 ${c}`);
    assert.ok(hi - lo > 12 && hi - lo < 120, `${key} 对比 ${lo}..${hi}`);
    const t = cushionTexture(key, { anisotropy: 4 });
    assert.equal(t.image.data, px); assert.equal(t.colorSpace, THREE.SRGBColorSpace); assert.ok(t.generateMipmaps); assert.equal(t.minFilter, THREE.LinearMipmapLinearFilter); assert.equal(t.anisotropy, 4);
    t.dispose();
  }
});
