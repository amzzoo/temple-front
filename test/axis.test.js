// 中轴（amzzoo/temple#73 第 2 步）：4.8 m 石板路 + 17 m 夯土带。草不长在夯土带上，碎石、落叶只是不撒在石板路上
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../public/vendor/three.module.min.js';
import './_browser-paths.js';
const { WORLD } = await import('../shared/rules.js');
const { scatterPoints } = await import('../public/scene3d/scatter.js');
const { createPaving, AXIS, EDGE_WOBBLE } = await import('../public/scene3d/paving.js');

test('原型的尺寸：石板路 4.8 m、夯土带 17 m', () => {
  assert.equal(AXIS.road, 4.8);
  assert.equal(AXIS.earth, 17);
});

test('草（种子 734）一棵都不在夯土带上；碎石（735）可以在夯土带上，但不在石板路上', () => {
  const grass = scatterPoints(WORLD, 1600, 734, AXIS.earth / 2);
  assert.ok(grass.length > 100);
  assert.equal(grass.filter((p) => Math.abs(p.x) < AXIS.earth / 2).length, 0);
  const gravel = scatterPoints(WORLD, 1600, 735);
  assert.equal(gravel.filter((p) => Math.abs(p.x) < AXIS.road / 2).length, 0);
  assert.ok(gravel.some((p) => Math.abs(p.x) < AXIS.earth / 2), '碎石照样会落在夯土带上');
});

test('夯土带跟着地势、宽 17 m、从殿门到山门；关掉时一起释放', () => {
  const scene = new THREE.Scene(), mat = new THREE.MeshLambertMaterial(), heightAt = (x, z) => 0.01 * x + 0.02 * z;
  const paving = createPaving(scene, WORLD, mat, { on: true, size: 1 }, heightAt);
  const earth = scene.children.find((m) => m.name === 'axis earth');
  assert.ok(earth);
  const pos = earth.geometry.attributes.position;
  let xmin = Infinity, xmax = -Infinity, zmin = Infinity, zmax = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    xmin = Math.min(xmin, x); xmax = Math.max(xmax, x); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z);
    assert.ok(Math.abs(pos.getY(i) - heightAt(x, z) - 0.006) < 1e-5, '贴着地面（高 6 mm）');
  }
  assert.ok(xmax <= AXIS.earth / 2 + 1e-3 && xmin >= -AXIS.earth / 2 - 1e-3, "边缘只往里收，不超出 17 m（草从那里开始长）");
  assert.ok(xmax > AXIS.earth / 2 - 0.3 && xmin < -AXIS.earth / 2 + 0.3, "大致还是 17 m 宽");
  const right = [], left = [];
  const cols = Math.ceil(AXIS.earth) + 1; // PlaneGeometry：每排 cols 个顶点，第 0 列、最后一列是两边的边缘
  for (let i = 0; i < pos.count; i++) { if (i % cols === cols - 1) right.push(pos.getX(i)); if (i % cols === 0) left.push(pos.getX(i)); }
  assert.ok(Math.min(...right) >= AXIS.earth / 2 - EDGE_WOBBLE - 1e-3, "最多收 EDGE_WOBBLE 米");
  assert.ok(Math.max(...right) - Math.min(...right) > 0.6, "右边的边缘有进有出，不是直线（#74）");
  assert.ok(Math.max(...left) - Math.min(...left) > 0.6, "左边也是");
  assert.ok(Math.abs(zmin - (WORLD.regions.hall.door.z + 0.04)) < 1e-3, '从殿门开始');
  let disposed = false; earth.geometry.addEventListener('dispose', () => { disposed = true; });
  paving.configure({ on: false, size: 1 });
  assert.equal(scene.children.length, 0);
  assert.equal(disposed, true);
  paving.dispose(); mat.dispose();
});
