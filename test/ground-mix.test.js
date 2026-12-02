import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import {defaults,normalizeEffects,presetPatch} from '../public/scene3d/effects-config.js';
import {groundMixUniforms,configureGroundMix,patchGroundMix,SURFACES} from '../public/scene3d/ground-mix.js';
import {I18N} from '../public/i18n.js';

test('地面多材质（amzzoo/temple#74）：设定、档位、标签', () => {
  const d=defaults();
  assert.equal(d.groundMix.on,true);
  assert.ok(d.groundMix.strength>0&&d.groundMix.strength<=1);
  assert.equal(normalizeEffects({groundMix:{strength:9}}).groundMix.strength,1,'强度在范围里');
  assert.equal(presetPatch('saver').groundMix.on,false);
  assert.equal(presetPatch('fine').groundMix.on,true);
  for(const lang of Object.keys(I18N))assert.ok(I18N[lang].fx_groundMix,lang);
  for(const c of Object.values(SURFACES))for(const v of c)assert.ok(v>0.3&&v<1.2,'颜色倍数不会把地面变成别的颜色');
});

test('地面多材质：开关、强度只改 uniform；着色器加在颜色贴图之后、光照之前', () => {
  const u=groundMixUniforms(defaults());
  assert.equal(u.jsGroundMix.value,defaults().groundMix.strength);
  configureGroundMix(u,normalizeEffects({groundMix:{on:false}}));
  assert.equal(u.jsGroundMix.value,0);
  configureGroundMix(u,normalizeEffects({groundMix:{on:true,strength:.3}}));
  assert.equal(u.jsGroundMix.value,.3);

  const lib=THREE.ShaderLib.standard,shader={vertexShader:lib.vertexShader,fragmentShader:lib.fragmentShader,uniforms:{}};
  patchGroundMix(shader);
  assert.ok(shader.vertexShader.includes('vJsGround=(modelMatrix*vec4(transformed,1.)).xyz;'));
  const f=shader.fragmentShader;
  assert.ok(f.indexOf('jsGroundMixing(diffuseColor.rgb)')>f.indexOf('#include <map_fragment>'),'乘在颜色贴图上');
  assert.ok(f.indexOf('jsGroundMixing(diffuseColor.rgb)')<f.indexOf('#include <lights_fragment_begin>'),'在光照之前');
  assert.throws(()=>patchGroundMix({vertexShader:'',fragmentShader:''}),/ground mix/);
});
