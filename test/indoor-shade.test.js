import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import {WORLD} from '../shared/rules.js';
import {defaults,normalizeEffects,presetPatch} from '../public/scene3d/effects-config.js';
const {buildTemple,SHADOW_ONLY_LAYER}=await import('../public/scene3d/temple.js');
import {createSunShadows,SHADOW_ONLY_LAYER as SUN_LAYER} from '../public/scene3d/lighting.js';
import {I18N} from '../public/i18n.js';

test('室内遮光（amzzoo/temple#74）：设定、档位、标签；太阳阴影镜头看得到只投影的图层', () => {
  assert.equal(defaults().indoorShade.on,true);
  assert.equal(normalizeEffects({indoorShade:{on:false}}).indoorShade.on,false);
  assert.equal(presetPatch('saver').indoorShade.on,false);
  assert.equal(presetPatch('fine').indoorShade.on,true);
  for(const lang of Object.keys(I18N))assert.ok(I18N[lang].fx_indoorShade,lang);
  assert.equal(SHADOW_ONLY_LAYER,SUN_LAYER,'temple.js 和 lighting.js 用同一个图层');
  const sun=new THREE.DirectionalLight();createSunShadows(new THREE.Scene(),sun,WORLD);
  assert.ok(sun.shadow.camera.layers.isEnabled(0)&&sun.shadow.camera.layers.isEnabled(SHADOW_ONLY_LAYER));
  assert.ok(!new THREE.PerspectiveCamera().layers.isEnabled(SHADOW_ONLY_LAYER),'一般镜头看不到');
});

test('室内遮光：在殿里剖开的屋顶镜头看不到、照样挡太阳；关掉就照旧整个藏起来；不算挡视线', () => {
  const scene=new THREE.Scene(),options=defaults();
  const temple=buildTemple(scene,options,null,false);
  const poly=WORLD.regions.hall.poly,inside={x:poly.reduce((s,p)=>s+p[0],0)/poly.length,z:poly.reduce((s,p)=>s+p[1],0)/poly.length};
  const meshes=()=>scene.children.filter(m=>m.isMesh);
  const shadowOnly=()=>meshes().filter(m=>m.layers.mask===1<<SHADOW_ONLY_LAYER);
  temple.update({x:200,z:200});
  assert.equal(shadowOnly().length,0,'在外面：屋顶照常画');
  temple.update(inside);
  const [roof]=shadowOnly();
  assert.ok(roof,'在殿里：屋顶只给阴影镜头看');
  assert.equal(roof.visible,true,'照样投影（three 不画 visible=false 的阴影）');
  assert.ok(!temple.occluders().includes(roof),'剖开的屋顶不挡点选');
  temple.configure(normalizeEffects({indoorShade:{on:false}}));
  assert.equal(roof.visible,false,'关掉：照旧整个藏起来');
  assert.equal(roof.layers.mask,1);
  temple.configure(normalizeEffects({indoorShade:{on:true}}));
  assert.equal(roof.visible,true);
  temple.update({x:200,z:200});
  assert.equal(roof.layers.mask,1);
  assert.ok(temple.occluders().includes(roof));
  temple.dispose();
});
