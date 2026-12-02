import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import {WORLD} from '../shared/rules.js';
import {defaults,normalizeEffects,presetPatch} from '../public/scene3d/effects-config.js';
const {buildTemple,SHADOW_ONLY}=await import('../public/scene3d/temple.js');
import {I18N} from '../public/i18n.js';

test('室内遮光（amzzoo/temple#74）：设定、档位、标签；剖开的屋顶材质不画颜色和深度、照样投影', () => {
  assert.equal(defaults().indoorShade.on,true);
  assert.equal(normalizeEffects({indoorShade:{on:false}}).indoorShade.on,false);
  assert.equal(presetPatch('saver').indoorShade.on,false);
  assert.equal(presetPatch('fine').indoorShade.on,true);
  for(const lang of Object.keys(I18N))assert.ok(I18N[lang].fx_indoorShade,lang);
  assert.equal(SHADOW_ONLY.colorWrite,false);
  assert.equal(SHADOW_ONLY.depthWrite,false);
  assert.equal(SHADOW_ONLY.visible,true,'three 的阴影 pass 跳过 material.visible=false 的东西');
});

test('室内遮光：在殿里剖开的屋顶镜头看不到、照样挡太阳；关掉就照旧整个藏起来；不算挡视线', () => {
  const scene=new THREE.Scene(),options=defaults();
  const temple=buildTemple(scene,options,null,false);
  const poly=WORLD.regions.hall.poly,inside={x:poly.reduce((s,p)=>s+p[0],0)/poly.length,z:poly.reduce((s,p)=>s+p[1],0)/poly.length};
  const meshes=()=>scene.children.filter(m=>m.isMesh);
  const shadowOnly=()=>meshes().filter(m=>m.material===SHADOW_ONLY);
  temple.update({x:200,z:200});
  assert.equal(shadowOnly().length,0,'在外面：屋顶照常画');
  assert.equal(temple.update(inside),false,'开着室内遮光：走进殿里，屋顶照样投影，静态投影不用重画');
  const [roof]=shadowOnly();
  assert.ok(roof,'在殿里：屋顶只给阴影镜头看');
  assert.equal(roof.visible,true,'照样投影（three 不画 visible=false 的阴影）');
  assert.equal(roof.castShadow,true);
  const original=roof.userData.material;assert.ok(original&&original!==SHADOW_ONLY);
  assert.ok(!temple.occluders().includes(roof),'剖开的屋顶不挡点选');
  temple.configure(normalizeEffects({indoorShade:{on:false}}));
  assert.equal(roof.visible,false,'关掉：照旧整个藏起来');
  assert.equal(roof.material,original,'换回原来的材质');
  assert.equal(temple.update({x:200,z:200}),true,'关着室内遮光：走出殿外，屋顶露出来，要重画');
  assert.equal(temple.update(inside),true,'走进殿里，屋顶藏起来，要重画');
  temple.configure(normalizeEffects({indoorShade:{on:true}}));
  assert.equal(roof.visible,true);
  temple.update({x:200,z:200});
  assert.equal(roof.material,original);
  assert.ok(temple.occluders().includes(roof));
  temple.dispose();
});
