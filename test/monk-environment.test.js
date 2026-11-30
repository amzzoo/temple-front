import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../public/vendor/three.module.min.js';
import {monkSceneLight,MONK_TONE_GLSL,patchFragment} from '../public/scene3d/monk-vat.js';
import {patchImpostor} from '../public/scene3d/monk-impostors.js';
import {normalizeEffects} from '../public/scene3d/effects-config.js';
import {createContact} from '../public/scene3d/contact.js';
import {skyAt,sunDir} from '../public/scene3d/sky.js';
test('角色共用色调，近景方向光不影响深度 shader，LOD遮罩保留',()=>{
 const near=patchFragment(THREE.ShaderLib.lambert.fragmentShader,true),far=patchImpostor(THREE.ShaderLib.basic.vertexShader,THREE.ShaderLib.basic.fragmentShader).fragment;
 assert.ok(near.includes(MONK_TONE_GLSL)&&far.includes(MONK_TONE_GLSL));
 assert.ok(near.includes('monkTone(diffuseColor.rgb)')&&far.includes('monkTone(diffuseColor.rgb)'));
 assert.ok(!patchFragment(THREE.ShaderLib.depth.fragmentShader).includes('monkTone'));
 assert.ok(near.includes('dot(worldN,monkLightDirection)'));
 for(let h=0;h<=24;h+=.05){const a=monkSceneLight(skyAt(h),sunDir(h));assert.ok(a.brightness>=.4675-1e-10&&a.brightness<=.82);assert.ok(a.tint.every(v=>v>=.82&&v<=1));}
 assert.deepEqual(normalizeEffects(null,true).contact,{on:true,strength:.2});
 assert.equal(normalizeEffects({contact:{on:false}},true).contact.on,false);
});
test('脚底阴影复用网格，增量上传范围，关闭隐藏并释放',()=>{
 const scene=new THREE.Scene(),contact=createContact(scene,{blocks:{}},()=>.2),positions=[{x:2,z:3},{x:4,z:5}];
 contact.update({on:true,strength:.2},positions);assert.equal(contact.debug().people,2);
 const m=scene.children.at(-1),a=m.instanceMatrix;assert.equal(a.updateRanges[0].count,32);
 contact.update({on:true,strength:.2},positions.slice(0,1));assert.equal(scene.children.at(-1),m);assert.equal(a.updateRanges[0].count,16);
 contact.update({on:false,strength:.2},positions);assert.equal(contact.debug().people,0);
 contact.dispose();assert.equal(scene.children.length,0);
});

 test('V2 夜间亮度降低15%，白天不变，方向光强有界',()=>{
  const d={x:0,y:1,z:0};
  assert.ok(Math.abs(monkSceneLight({glow:1,hemiSky:0xffffff},d).brightness-.4675)<1e-12);
  assert.equal(monkSceneLight({glow:0,hemiSky:0xffffff},d).brightness,.82);
  for(let i=0;i<=100;i++)for(const w of ['clear','rain','overcast','fog']){const v=monkSceneLight({glow:i/100,hemiSky:0xffffff},d,w);assert.ok(v.brightness>=.411&&v.brightness<=.82);assert.ok(v.strength>=0&&v.strength<=.18);}
 });
