import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import {defaults,normalizeEffects} from '../public/scene3d/effects-config.js';
const {buildTemple}=await import('../public/scene3d/temple.js');

test('叶片距离（amzzoo/temple#74）：20 / 36 / 60 m 三档，默认 36；别的数字不收', () => {
  assert.equal(defaults().treeCards.distance,36);
  assert.equal(defaults().treeCards.on,true);
  assert.equal(normalizeEffects({treeCards:{distance:60}}).treeCards.distance,60);
  assert.equal(normalizeEffects({treeCards:{distance:45}}).treeCards.distance,36);
  assert.equal(normalizeEffects({treeCards:{on:false}}).treeCards.distance,36,'旧的存档没有 distance：用默认值');
});

test('叶片距离：镜头在范围里画叶片卡片，远了换简单树冠；切换时回传 true（静态投影重画），调距离马上生效', () => {
  const scene=new THREE.Scene(),options=defaults();
  const temple=buildTemple(scene,options,null,false);
  const before=new Set(scene.children);
  temple.setFoliage(new THREE.Texture());
  const cards=scene.children.find(m=>!before.has(m)&&m.isInstancedMesh);
  assert.ok(cards,'有叶片卡片');
  const fallback=[...before].find(m=>m.isMesh&&!m.visible);
  assert.ok(fallback,'简单树冠先藏起来');
  const b=fallback.position,at=d=>({x:b.x+d,z:b.z});
  temple.update(at(10),at(10));
  assert.equal(cards.visible,true);
  assert.equal(temple.update(at(50),at(50)),true,'走远：换成简单树冠，投影要重画');
  assert.equal(cards.visible,false);assert.equal(fallback.visible,true);
  assert.equal(temple.update(at(50),at(50)),false,'没变就不重画');
  temple.configure(normalizeEffects({treeCards:{distance:60}}));
  assert.equal(cards.visible,true,'调成 60 m：马上换回叶片卡片');
  assert.equal(fallback.visible,false);
  temple.setFoliage(null);
  assert.equal(fallback.visible,true,'关掉树木贴图：照旧是简单树冠');
  temple.dispose();
});
