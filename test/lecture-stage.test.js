// #102: the outdoor statue is independent of programme state; indoor video is unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import { buildWorld } from '../shared/world.js';
import { parsePlazaBuddha,loadPlazaBuddha,BUDDHA_HEIGHT } from '../public/scene3d/plaza-buddha.js';
const ctx=new Proxy({}, {get:()=>()=>{}});
globalThis.document??={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
const {createLectureStage}=await import('../public/scene3d/lecture.js');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('indoor screen unchanged; outdoor Buddha always visible and never displays curtain/plaque',async()=>{
  const scene=new THREE.Scene();let disposed=0,ready=0;
  const mesh=new THREE.Group();
  const stage=createLectureStage(scene,buildWorld(),{loadBuddha:async()=>({mesh,dispose:()=>disposed++}),onBuddhaReady:()=>ready++});
  await flush();
  assert.deepEqual(stage.places.map(p=>p.id),['lecture1','dais']);
  const root=scene.getObjectByName('plaza-buddha'),dais=stage.places[1];
  assert.deepEqual(root.position.toArray(),[dais.x,dais.y,dais.z]);
  assert.deepEqual(root.children,[mesh]);assert.equal(ready,1);
  const group=scene.children.find(c=>c!==root&&c.isGroup);
  assert.equal(group.children.length,1);
  const [frame,cloth,image,,,platform,figure,plaque]=group.children[0].children;
  const video={videoWidth:0,videoHeight:0};
  for(const kind of ['video','audio']){
    stage.setFrame({active:true,label:'recording',episode:{kind,title:'t'},media:video,listening:false});
    assert.equal(cloth.visible,kind==='video');assert.equal(figure.visible,kind==='audio');
    assert.equal(root.visible,true);assert.deepEqual(root.children,[mesh]);
  }
  stage.setFrame({active:false});assert.equal(group.visible,false);assert.equal(root.visible,true);
  stage.dispose();assert.equal(disposed,1);assert.equal(root.parent,null);
});
test('late Buddha load is disposed after map switch',async()=>{
  const scene=new THREE.Scene();let finish,disposed=0;
  const stage=createLectureStage(scene,buildWorld(),{loadBuddha:()=>new Promise(r=>finish=r)});
  await flush();stage.dispose();finish({mesh:new THREE.Group(),dispose:()=>disposed++});
  await flush();assert.equal(disposed,1);assert.equal(scene.getObjectByName('plaza-buddha'),undefined);
});
test('original Buddha GLB geometry, PBR maps and resource disposal',async()=>{
  const bytes=await readFile(new URL('../public/models/plaza-buddha.glb',import.meta.url));
  const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
  const p=parsePlazaBuddha(buffer);
  assert.equal(p.index.length/3,5424);assert.equal(p.position.length/3,3134);
  assert.deepEqual(p.images.map(x=>x.type),['image/jpeg','image/jpeg','image/png']);
  assert.throws(()=>parsePlazaBuddha(buffer.slice(0,100)));
  let closed=0;
  const a=await loadPlazaBuddha({fetchBytes:async()=>buffer,decode:async()=>({width:1024,height:1024,close:()=>closed++})});
  assert.equal(a.mesh.scale.x,BUDDHA_HEIGHT);assert.equal(a.mesh.material.map.colorSpace,THREE.SRGBColorSpace);
  assert.equal(a.mesh.material.normalMap.colorSpace,THREE.NoColorSpace);assert.equal(a.mesh.material.side,THREE.DoubleSide);
  assert.equal(a.mesh.material.roughnessMap,a.mesh.material.metalnessMap);assert.equal(a.mesh.material.map.flipY,false);
  a.dispose();assert.equal(closed,3);
});
