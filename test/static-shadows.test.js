import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import {WORLD} from '../shared/rules.js';
import {defaults,normalizeEffects,presetPatch} from '../public/scene3d/effects-config.js';
import {createSunShadows,staticShadowFrame,INVALIDATE_MS} from '../public/scene3d/lighting.js';
import {I18N} from '../public/i18n.js';

test('静态投影（amzzoo/temple#74）：设定、档位、标签', () => {
  assert.equal(defaults().staticShadows.on,true,'桌面默认开');
  assert.equal(defaults(true).staticShadows.on,false,'手机默认关（每个受光的片元都多取样一张阴影图）');
  assert.equal(normalizeEffects({staticShadows:{on:false}}).staticShadows.on,false);
  assert.equal(presetPatch('saver').staticShadows.on,false);
  assert.equal(presetPatch('fine').staticShadows.on,true);
  for(const lang of Object.keys(I18N))assert.ok(I18N[lang].fx_staticShadows,lang);
  const f=staticShadowFrame(WORLD);
  for(const [x,z] of WORLD.walk)assert.ok(Math.hypot(x-f.x,z-f.z)<=f.radius,'阴影图盖住整个可走范围');
});

test('静态投影：只在太阳转过 1°、几何载入一批（最多每 2 秒）时重画；实时阴影开着就停用', () => {
  const scene=new THREE.Scene(),sun=new THREE.DirectionalLight();
  const s=createSunShadows(scene,sun,WORLD),eye={x:3,z:4};
  s.setDirection(0.3,0.9,0.3);
  s.update(eye,false,true,1024,true,0);
  assert.equal(s.mode(),'static');
  assert.equal(sun.castShadow,true);
  assert.equal(sun.shadow.autoUpdate,false,'平常每帧不跑阴影 pass');
  assert.equal(sun.shadow.needsUpdate,true,'第一次要画');
  assert.equal(s.redraws(),1);
  const f=staticShadowFrame(WORLD);
  assert.deepEqual(sun.target.position.toArray(),[f.x,0,f.z],'不跟着访客走');
  assert.equal(sun.shadow.camera.right,f.radius);
  sun.shadow.needsUpdate=false; // three 画完会设回 false
  s.update({x:30,z:-20},false,true,1024,true,16);
  assert.equal(sun.shadow.needsUpdate,false,'走动不重画');
  assert.equal(s.redraws(),1);
  s.setDirection(0.3,0.9,0.31);
  s.update(eye,false,true,1024,true,32);
  assert.equal(sun.shadow.needsUpdate,false,'转了不到 1°');
  const a=Math.PI/90,d=new THREE.Vector3(0.3,0.9,0.3).normalize().applyAxisAngle(new THREE.Vector3(1,0,0),a);
  s.setDirection(d.x,d.y,d.z);
  s.update(eye,false,true,1024,true,48);
  assert.equal(sun.shadow.needsUpdate,true,'转了 2°');
  sun.shadow.needsUpdate=false;
  s.invalidate();
  s.update(eye,false,true,1024,true,48+INVALIDATE_MS/2);
  assert.equal(sun.shadow.needsUpdate,false,'载入一批：离上次重画不到 2 秒，先等');
  s.update(eye,false,true,1024,true,48+INVALIDATE_MS);
  assert.equal(sun.shadow.needsUpdate,true,'到了 2 秒就重画');
  sun.shadow.needsUpdate=false;
  s.update(eye,false,true,2048,true,9000);
  assert.equal(sun.shadow.needsUpdate,true,'换解析度要重画');

  s.update({x:7.2,z:9.6},true,true,1024,true,9100);
  assert.equal(s.mode(),'live','实时阴影开着：静态投影停用');
  assert.equal(sun.shadow.autoUpdate,true);
  assert.equal(sun.shadow.camera.right,16);
  assert.deepEqual(sun.target.position.toArray(),[7,0,10],'实时阴影照旧跟着访客');
  s.update(eye,false,false,1024,true,9200);
  assert.equal(s.mode(),'off','夜里不投影');
  assert.equal(sun.castShadow,false);
  s.update(eye,false,true,1024,false,9300);
  assert.equal(sun.castShadow,false,'关掉');
  assert.equal(createSunShadows(new THREE.Scene(),new THREE.DirectionalLight()).update(eye,false,true,1024,true),undefined);
});

test('静态投影：重画那一帧把会动的东西（自己、人物）拿出阴影 pass，画完还原', () => {
  const scene=new THREE.Scene(),sun=new THREE.DirectionalLight();
  const s=createSunShadows(scene,sun,WORLD);
  const monk=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());monk.castShadow=true;monk.userData.dynamicCaster=true;
  const hall=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());hall.castShadow=true;
  scene.add(monk,hall);
  s.setDirection(0,1,0);
  s.update({x:0,z:0},false,true,1024,true,0);
  const restore=s.beforeRender(scene);
  assert.equal(monk.castShadow,false,'人物不进静态阴影图');
  assert.equal(hall.castShadow,true,'建筑照投');
  restore();
  assert.equal(monk.castShadow,true);
  sun.shadow.needsUpdate=false;
  assert.equal(s.beforeRender(scene),null,'不重画的帧什么都不动');
  s.update({x:0,z:0},true,true,1024,true,10);
  sun.shadow.needsUpdate=true;
  assert.equal(s.beforeRender(scene),null,'实时阴影：人物照常投影');
});
