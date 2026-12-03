// 换地图时共用的影子深度材质别再把放掉的贴图传回 GPU（#74）
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../public/vendor/three.module.min.js';
import { trackShadowDepth, resetShadowDepth } from '../public/scene3d/shadow-depth.js';

test('影子回圈用过的深度材质，拆画面时标成要重选程式，然后清空记录', () => {
  trackShadowDepth(THREE.Object3D);
  const once = THREE.Object3D.prototype.onBeforeShadow;
  trackShadowDepth(THREE.Object3D); // 装两次也只包一层
  assert.equal(THREE.Object3D.prototype.onBeforeShadow, once);
  const renderer = {}, other = {}, depth = new THREE.MeshDepthMaterial(), distance = new THREE.MeshDistanceMaterial();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  const v = depth.version, w = distance.version;
  mesh.onBeforeShadow(renderer, mesh, null, null, mesh.geometry, depth, null);
  mesh.onBeforeShadow(renderer, mesh, null, null, mesh.geometry, depth, null);
  mesh.onBeforeShadow(renderer, mesh, null, null, mesh.geometry, distance, null);
  assert.equal(resetShadowDepth(other), 0, '别的 renderer 不受影响');
  assert.equal(resetShadowDepth(renderer), 2);
  assert.equal(depth.version, v + 1);
  assert.equal(distance.version, w + 1);
  assert.equal(resetShadowDepth(renderer), 0, '记录清空，下一个画面重新记');
});

test('借来的 renderer 留给下一个画面时，拆画面会重设影子深度材质', () => {
  const src = readFileSync(new URL('../public/scene3d/index.js', import.meta.url), 'utf8');
  assert.match(src, /trackShadowDepth\(THREE\.Object3D\)/);
  assert.match(src, /if \(ownRenderer\) renderer\.dispose\(\);[^\n]*\n\s*else resetShadowDepth\(renderer\);/);
});
