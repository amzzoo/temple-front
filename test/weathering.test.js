import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import {defaults,normalizeEffects,presetPatch} from '../public/scene3d/effects-config.js';
import {createSurfaces} from '../public/scene3d/materials.js';
import {weatheringUniforms,configureWeathering,patchWeathering} from '../public/scene3d/weathering.js';
import {I18N} from '../public/i18n.js';

test('墙脚风化、青苔（amzzoo/temple#74）：替换点在 three 的原始着色器里都还在；开关、强度只改 uniform', () => {
  const shader={vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader,uniforms:{}};
  patchWeathering(shader);
  assert.match(shader.vertexShader,/vJsWeather=\(modelMatrix\*jsWeatherPos\)\.xyz/);
  assert.match(shader.vertexShader,/instanceMatrix\*jsWeatherPos/,'InstancedMesh 也用世界坐标');
  assert.match(shader.fragmentShader,/#include <color_fragment>\njsWeathering\(diffuseColor\.rgb\);/,'颜色贴图、顶点色乘完之后、光照之前');
  assert.throws(()=>patchWeathering({vertexShader:'',fragmentShader:''}),/missing/,'three 升级后替换点不见了就报错，不悄悄失效');
  const o=defaults();
  assert.ok(o.weathering.on&&defaults(true).weathering.on,'默认开着（只多几次运算，手机也开）');
  const u=weatheringUniforms(o);
  assert.equal(u.jsWeather.value,.5);
  configureWeathering(u,normalizeEffects({weathering:{on:false,strength:.8}}));
  assert.equal(u.jsWeather.value,0,'关掉等于强度 0，着色器直接跳过');
  configureWeathering(u,normalizeEffects({weathering:{strength:3}}));
  assert.equal(u.jsWeather.value,1,'强度照设定表的上限');
  assert.equal(presetPatch('saver').weathering.on,false);
  assert.equal(presetPatch('fine').weathering.on,true);
  for(const lang of Object.keys(I18N))assert.ok(I18N[lang].fx_weathering,lang);
});

test('墙脚风化：砖、石、木、铺装都有、地面没有；开关不重新编译', () => {
  const s=createSurfaces(4),o=defaults();
  const stone=s.material('stone'),brick=s.material('brick'),ground=s.material('ground');
  s.configure(o,false);
  const compile=m=>{const shader={vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader,uniforms:{}};m.onBeforeCompile(shader);return shader;};
  const a=compile(stone),b=compile(brick),g=compile(ground);
  assert.ok(a.fragmentShader.includes('jsWeathering(')&&b.fragmentShader.includes('jsWeathering('));
  assert.ok(!g.fragmentShader.includes('jsWeathering('),'地面是水平的，不加');
  assert.equal(a.uniforms.jsWeather,b.uniforms.jsWeather,'所有材质共用同一个 uniform');
  const key=stone.customProgramCacheKey(),version=stone.version;
  s.configure(normalizeEffects({weathering:{on:false}}),false);
  assert.equal(a.uniforms.jsWeather.value,0);
  s.configure(normalizeEffects({weathering:{strength:.9}}),false);
  assert.equal(a.uniforms.jsWeather.value,.9);
  assert.equal(stone.customProgramCacheKey(),key);
  assert.equal(stone.version,version,'不标 needsUpdate');
  s.dispose();
});
