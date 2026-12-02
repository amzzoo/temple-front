import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import {WORLD} from '../shared/rules.js';
import {defaults,normalizeEffects,presetPatch} from '../public/scene3d/effects-config.js';
import {lampFlames} from '../public/scene3d/lamps.js';
import {createLampGlow,glowOpacity,MAX_POINT} from '../public/scene3d/lamp-glow.js';
import {I18N} from '../public/i18n.js';

test('远处灯火柔光（amzzoo/temple#74）：白天、关掉都看不见；夜里照强度', () => {
  const o=defaults();
  assert.ok(o.lampGlow.on&&defaults(true).lampGlow.on,'默认开着（一次 draw，手机也开）');
  assert.equal(glowOpacity(0,o.lampGlow),0,'白天');
  assert.equal(glowOpacity(1,normalizeEffects({lampGlow:{on:false}}).lampGlow),0,'关掉');
  assert.equal(glowOpacity(1,normalizeEffects({lampGlow:{strength:0}}).lampGlow),0,'强度 0');
  assert.equal(glowOpacity(1,o.lampGlow),o.lampGlow.strength);
  assert.equal(glowOpacity(.5,normalizeEffects({lampGlow:{strength:9}}).lampGlow),.75,'强度照设定表的上限 1.5');
  assert.equal(presetPatch('saver').lampGlow.on,false);
  assert.equal(presetPatch('fine').lampGlow.on,true);
  for(const lang of Object.keys(I18N))assert.ok(I18N[lang].fx_lampGlow,lang);
});

test('远处灯火柔光：每盏火焰一个点、合成一个 Points；夜里才显示；拆掉不留东西', () => {
  const scene=new THREE.Scene(),g=createLampGlow(scene,WORLD);
  const flames=lampFlames(WORLD),points=scene.children.find(c=>c.isPoints);
  assert.ok(flames.length>0);
  assert.equal(g.count,flames.length);
  assert.equal(points.geometry.attributes.position.count,flames.length,'一盏一个点');
  assert.equal(points.material.depthWrite,false,'不写深度');
  assert.equal(points.material.blending,THREE.AdditiveBlending);
  assert.match(points.material.vertexShader,new RegExp('min\\('+MAX_POINT.toFixed(1)),'像素大小有上限');
  g.update(0,defaults().lampGlow,500,0);
  assert.equal(g.visible(),false,'白天不画');
  g.update(1,defaults().lampGlow,500,1000);
  assert.equal(g.visible(),true);
  assert.equal(points.material.uniforms.uFocal.value,500);
  g.update(1,normalizeEffects({lampGlow:{on:false}}).lampGlow,500,1000);
  assert.equal(g.visible(),false);
  g.dispose();
  assert.ok(!scene.children.includes(points));
});
