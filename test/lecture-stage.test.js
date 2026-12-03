// #102：四间讲堂 + 露天说法场；说法场常驻坐佛，分堂及门牌照旧。
// 分堂（#76 P2）：哪一处有节目在播才画哪一处的讲经人物；访客在听的那一处才挂海报、放视频；每间讲堂门口一块门牌
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import { buildWorld } from '../shared/world.js';
import { parsePlazaBuddha,loadPlazaBuddha,BUDDHA_HEIGHT } from '../public/scene3d/plaza-buddha.js';

const ctx = new Proxy({}, { get: () => () => {} });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
const { createLectureStage } = await import('../public/scene3d/lecture.js');
const words = { hall: '讲堂', preparing: '筹备中' };
const halls = (playing, extra = {}) => ['lecture1', 'lecture2', 'lecture3', 'lecture4', 'dais'].map((id) => ({ id, name: '', speaker: '', lang: '', ready: playing.includes(id), playing: playing.includes(id), ...(extra[id] || {}) }));

const flush=()=>new Promise(resolve=>setImmediate(resolve));
const fakeBuddha=async()=>({mesh:new THREE.Group(),dispose:()=>{}});
test('四间讲堂分堂展示；广场坐佛常驻、不立幕布和海报', async()=>{
  const scene=new THREE.Scene();let disposed=0,ready=0,day=-1;
  const mesh=new THREE.Group();
  const stage=createLectureStage(scene,buildWorld(),{loadBuddha:async()=>({mesh,dispose:()=>disposed++,setLight:v=>{day=v;}}),onBuddhaReady:()=>ready++});
  stage.setBuddhaLight(0.5);await flush();assert.equal(day,0.5);
  stage.setBuddhaLight(0);assert.equal(day,0);
  assert.deepEqual(stage.places.map(p=>p.id),['lecture1','lecture2','lecture3','lecture4','dais']);
  const root=scene.getObjectByName('plaza-buddha'),dais=stage.places[4];
  assert.deepEqual(root.position.toArray(),[dais.x,dais.y,dais.z]);
  assert.equal(root.rotation.y,dais.yaw);assert.deepEqual(root.children,[mesh]);assert.equal(ready,1);
  const group=scene.children.find(c=>c!==root&&c.isGroup);
  assert.equal(group.children.length,4);
  const [frame,cloth,image,,,platform,figure,plaque]=group.children[0].children;
  const video={videoWidth:0,videoHeight:0};
  for(const kind of ['video','audio']){
    stage.setFrame({active:true,label:'录播',episode:{kind,title:'t'},media:video,listening:false,place:null,halls:halls(['lecture1','dais']),words});
    assert.equal(cloth.visible,kind==='video');assert.equal(figure.visible,kind==='audio');
    assert.deepEqual(stage.debug().shown,['lecture1']);
    assert.equal(root.visible,true);assert.deepEqual(root.children,[mesh]);
  }
  stage.setFrame({active:true,place:'dais',episode:{kind:'audio'},halls:halls(['dais']),words});
  assert.equal(group.visible,false);assert.equal(root.visible,true);
  assert.equal(stage.placeAt({x:dais.x,z:dais.z}).id,'dais');
  stage.setFrame({active:false,halls:halls([]),words});assert.equal(group.visible,false);assert.equal(root.visible,true);
  stage.dispose();assert.equal(disposed,1);assert.equal(root.parent,null);
});

test('#76 P2 分堂：在听的那一处才有海报；别处有节目只画人物；没有节目的讲堂空着；门牌照实写', () => {
  const scene = new THREE.Scene(), stage = createLectureStage(scene, buildWorld(),{loadBuddha:fakeBuddha});
  const roots = scene.children.find((c) => c.isGroup).children, plaque = (i) => roots[i].children[7], figure = (i) => roots[i].children[6];
  const extra = { lecture2: { name: '英语堂', speaker: 'Lama', lang: 'English' }, lecture4: { name: '米拉日巴堂', speaker: '道歌', ready: false } };
  stage.setFrame({ active: true, label: '录播', episode: { kind: 'audio', title: 't', speaker: 'Lama' }, listening: true, place: 'lecture2', halls: halls(['lecture1', 'lecture2', 'dais'], extra), words });
  assert.deepEqual(stage.debug().shown, ['lecture1', 'lecture2']);
  assert.equal(plaque(1).visible, true, '在听的那一处挂海报');
  assert.equal(plaque(0).visible, false);assert.equal(figure(0).visible, true, '主堂也在播：画人物，不挂别堂的海报');
  const signs = Object.fromEntries(stage.debug().signs.map((t, i) => [['lecture1', 'lecture2', 'lecture3', 'lecture4'][i], t]));
  assert.equal(signs.lecture2, '英语堂|Lama|English');
  assert.equal(signs.lecture3, '讲堂 3|筹备中', '没有门牌、没有节目：编号 + 筹备中');
  assert.equal(signs.lecture4, '米拉日巴堂|筹备中', '有门牌、还没有节目：不写讲者，写筹备中');
  stage.setFrame({ active: false, place: null, halls: halls([], { lecture3: { name: '元音老人', speaker: '元音老人', ready: true, offsite: true } }), words: { ...words, offsite: '站外收听' } });
  assert.equal(stage.debug().signs[2], '元音老人|元音老人|站外收听', '只有外部链接：写站外收听，不写语言、不像正在播');assert.equal(stage.debug().visible, false, '站外收听的不画讲经人物');
  // 节目单还没拿到（或拿不到）：只写堂名，不说"筹备中"
  stage.setFrame({ active: false, place: null, halls: [], words });
  assert.equal(stage.debug().signs[1], '讲堂 2');assert.equal(stage.debug().visible, false);
  // 离得最近的那一处
  const L2 = stage.places.find((p) => p.id === 'lecture2');
  assert.equal(stage.placeAt({ x: (L2.poly[0][0] + L2.poly[1][0]) / 2, z: -35 }).id, 'lecture2');
  assert.equal(stage.placeAt({ x: 0, z: 200 }), null);
  stage.dispose();
});

test('late Buddha load is disposed after map switch',async()=>{
  const scene=new THREE.Scene();let finish,disposed=0,prepared=0;
  const stage=createLectureStage(scene,buildWorld(),{renderer:{},loadBuddha:()=>new Promise(r=>finish=r)});
  await flush();stage.dispose();finish({mesh:new THREE.Group(),dispose:()=>disposed++,prepareReflection:()=>prepared++});
  await flush();assert.equal(disposed,1);assert.equal(prepared,0);assert.equal(scene.getObjectByName('plaza-buddha'),undefined);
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
  const mat=a.mesh.material,env=mat.envMap;
  assert.equal(env.mapping,THREE.EquirectangularReflectionMapping);
  assert.equal(env.colorSpace,THREE.LinearSRGBColorSpace);
  assert.equal(env.image.width,128);assert.equal(env.image.height,64);
  const day=mat.envMapIntensity;a.setLight(0.5);assert.ok(mat.envMapIntensity<day);
  const dusk=mat.envMapIntensity;a.setLight(0);assert.ok(mat.envMapIntensity<dusk);
  assert.equal(mat.emissive.getHex(),0,'not self luminous');
  let envDisposed=0;env.addEventListener('dispose',()=>envDisposed++);
  let created=0,generated=0,generatorDisposed=0,targetDisposed=0;
  const filtered=new THREE.Texture();filtered.mapping=THREE.CubeUVReflectionMapping;
  const makeGenerator=()=>{created++;return {fromEquirectangular(source){assert.equal(source,env);generated++;return {texture:filtered,dispose(){targetDisposed++;}};},dispose(){generatorDisposed++;}};};
  a.prepareReflection({},makeGenerator);a.prepareReflection({},makeGenerator);
  assert.equal(mat.envMap,filtered);assert.equal(created,1);assert.equal(generated,1);assert.equal(generatorDisposed,1);
  a.dispose();a.dispose();a.prepareReflection({},makeGenerator);
  assert.equal(closed,3);assert.equal(envDisposed,1);assert.equal(targetDisposed,1);assert.equal(created,1);
});
