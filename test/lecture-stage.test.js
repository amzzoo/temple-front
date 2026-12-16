// #102：四间讲堂 + 露天说法场；说法场常驻坐佛，分堂及门牌照旧。
// 分堂（#76 P2）：哪一处有节目在播才画哪一处的讲经人物；访客在听的那一处才挂海报、放视频；每间讲堂门口一块门牌
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import { buildWorld } from '../shared/world.js';
import { parsePlazaBuddha,loadPlazaBuddha,BUDDHA_HEIGHT,buddhaReflectionIntensity } from '../public/scene3d/plaza-buddha.js';

const ctx = new Proxy({}, { get: () => () => {} });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
const { createLectureStage,HALL_BUDDHA_HEIGHT,HALL_ALTAR_TOP,HALL_BUDDHA_REFLECTION } = await import('../public/scene3d/lecture.js');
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
  assert.equal(figure(0).visible, true, '主堂也在播：画人物');assert.equal(plaque(0).visible, true, '人物画出来就一定有「录播」的字（temple-front#146）');
  assert.notEqual(plaque(0).material, plaque(1).material, '不挂别堂的海报');
  assert.equal(plaque(0).material.map.image.width, 512);assert.equal(plaque(1).material.map.image.width, 1024);
  for (const i of [0, 1]) { const back = roots[i].children[8]; assert.equal(back.visible, true, '从后面看也有字'); assert.equal(back.material, plaque(0).material); assert.equal(back.rotation.y, Math.PI); }
  stage.setFrame({ active: true, label: '录播', episode: { kind: 'video', title: 't' }, media: { videoWidth: 0 }, listening: true, place: 'lecture2', halls: halls(['lecture1', 'lecture2'], extra), words });
  for (const i of [0, 1]) for (const k of [7, 8]) assert.equal(roots[i].children[k].visible, figure(i).visible, '放录像的那一处没有人物，也就没有名牌');
  assert.equal(figure(1).visible, false); assert.equal(figure(0).visible, true);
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

test('#74 大殿佛座上也放一尊坐佛：同一份 GLB 只载一次，几何、贴图、反射共用，自己的材质照殿内调低反射；坐在佛座正中、朝殿门；切图、晚到都释放',async()=>{
  const glb=await readFile(new URL('../public/models/plaza-buddha.glb',import.meta.url));
  const {position}=parsePlazaBuddha(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength));
  const ext=(k)=>{let lo=Infinity,hi=-Infinity;for(let i=k;i<position.length;i+=3){lo=Math.min(lo,position[i]);hi=Math.max(hi,position[i]);}return [lo,hi];};
  const scene=new THREE.Scene(),world=buildWorld();let disposed=0,loads=0;
  const map=new THREE.Texture(),env=new THREE.Texture(),geometry=new THREE.BufferGeometry();
  const material=new THREE.MeshStandardMaterial({map,envMap:env}),mesh=new THREE.Mesh(geometry,material);
  const stage=createLectureStage(scene,world,{loadBuddha:async()=>{loads++;return {mesh,dispose:()=>disposed++,setLight:(d)=>{material.envMapIntensity=buddhaReflectionIntensity(d);}};}});
  stage.setBuddhaLight(1);await flush();
  const root=scene.getObjectByName('hall-buddha'),hall=root.children[0],A=world.blocks.altar,xs=A.map(p=>p[0]),zs=A.map(p=>p[1]);
  assert.equal(loads,1,'只下载、解析、解码一次');assert.equal(hall.name,'hall-buddha-mesh');
  assert.equal(hall.geometry,geometry,'共用几何');assert.notEqual(hall.material,material,'自己一份材质');
  assert.equal(hall.material.map,map,'共用贴图');assert.equal(hall.material.envMap,env,'共用反射，不另做 PMREM');
  assert.deepEqual(root.position.toArray(),[(Math.min(...xs)+Math.max(...xs))/2,HALL_ALTAR_TOP,(Math.min(...zs)+Math.max(...zs))/2],'佛座正中、坐在顶面');
  assert.equal(root.rotation.y,0,'朝 +z：礼拜垫、殿门');assert.equal(hall.scale.y,HALL_BUDDHA_HEIGHT);
  const [x0,x1]=ext(0),[y0,y1]=ext(1),[z0,z1]=ext(2);
  assert.equal(y0,0,'模型底在 0：坐在佛座上，不穿进去');
  assert.ok((x1-x0)*HALL_BUDDHA_HEIGHT<Math.max(...xs)-Math.min(...xs)-0.4&&(z1-z0)*HALL_BUDDHA_HEIGHT<Math.max(...zs)-Math.min(...zs)-0.4,'不出佛座顶面那块');
  assert.ok(HALL_ALTAR_TOP+y1*HALL_BUDDHA_HEIGHT<4.4,'低于殿墙 4.4 米，不穿屋顶');
  assert.ok(Math.abs(hall.material.envMapIntensity-buddhaReflectionIntensity(1)*HALL_BUDDHA_REFLECTION)<1e-9);assert.ok(hall.material.envMapIntensity<material.envMapIntensity,'殿内反射比广场低');
  stage.setBuddhaLight(0.2);assert.ok(Math.abs(hall.material.envMapIntensity-buddhaReflectionIntensity(0.2)*HALL_BUDDHA_REFLECTION)<1e-9,'跟着天光');
  assert.equal(hall.material.emissive.getHex(),0,'不自发光');assert.equal(stage.debug().hallBuddha.sharesGeometry,true);
  let own=0,shared=0;hall.material.addEventListener('dispose',()=>own++);map.addEventListener('dispose',()=>shared++);
  stage.dispose();assert.equal(own,1,'自己那份材质释放');assert.equal(disposed,1,'共用的交给原来那份释放一次');assert.equal(shared,0);assert.equal(root.parent,null);
  // 切图时还没载完：晚到的不放进场景
  const scene2=new THREE.Scene();let finish,late=0;
  const stage2=createLectureStage(scene2,world,{loadBuddha:()=>new Promise(r=>finish=r)});
  await flush();stage2.dispose();finish({mesh:new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshStandardMaterial()),dispose:()=>late++});await flush();
  assert.equal(late,1);assert.equal(scene2.getObjectByName('hall-buddha'),undefined);assert.equal(scene2.getObjectByName('hall-buddha-mesh'),undefined);
});
