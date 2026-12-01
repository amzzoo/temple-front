// amzzoo/temple#333 第 3 步：远处人群用图集。和远景人物同一张图、选格子的算法一样；排好之后每帧不上传（礼拜也一样）；不超过真实人数
import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import {WORLD} from '../shared/rules.js';

const THREE=await import('../public/vendor/three.module.min.js');
const {createCrowd,crowdCell,crowdClock,crowdPhase,patchCrowdAtlas,CROWD_CLIPS}=await import('../public/scene3d/crowd.js');
const {MONK_FRAMES,MONK_ATLAS,sampleMonkAnimation}=await import('../public/scene3d/monk-lod.js');
const {loadMonkAtlas}=await import('../public/scene3d/monk-impostors.js');
const {createRenderTest,createTestCrowd}=await import('../public/scene3d/render-test.js');

const scene={add(){},remove(){}};
const fakeAtlas=()=>{let loads=0;const fn=async()=>{loads++;return {image:{width:MONK_ATLAS.width,height:MONK_ATLAS.height},dispose(){}};};return {fn,get loads(){return loads;}};};
const settle=()=>new Promise(r=>setTimeout(r,0));

test('选哪一格：和远景人物的 sampleMonkAnimation 完全一样（方位、俯角、动作帧）',()=>{
  let seed=7;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<5000;i++){
    const yaw=(rnd()-.5)*20,phase=rnd(),acting=rnd()<.5;
    const dx=(rnd()-.5)*200,dz=(rnd()-.5)*200,dy=rnd()*80-5;
    const clock=[rnd(),rnd()];
    const got=crowdCell(yaw,phase,acting,dx,dy,dz,clock);
    const clip=acting?CROWD_CLIPS.act:CROWD_CLIPS.idle;
    const want=sampleMonkAnimation(MONK_FRAMES,clip.name,got.p,{relativeYaw:Math.atan2(dx,dz)-yaw,elevation:Math.atan2(dy,Math.hypot(dx,dz))*180/Math.PI});
    assert.deepEqual([got.col,got.row],[want.col,want.row],`第 ${i} 个`);
    assert.ok(got.col>=0&&got.col<MONK_ATLAS.columns&&got.row>=0&&got.row<MONK_ATLAS.rows);
  }
  assert.equal(CROWD_CLIPS.idle.name,'idleV6');assert.equal(CROWD_CLIPS.act.name,'worship');
  const [a,b]=crowdClock(CROWD_CLIPS.idle.ms*3.25);assert.ok(Math.abs(a-.25)<1e-9&&b>=0&&b<1,'共享时间是每个动作循环到哪里');
  const ph=new Set();for(let i=0;i<20;i++)ph.add(crowdPhase(3,-4,i).toFixed(6));assert.equal(ph.size,20,'同一格里每个人相位不同');
});

test('着色器：three.js 的 MeshBasicMaterial 每个接点都换到了（换不到就会画成整张图）',()=>{
  const {vertexShader,fragmentShader}=THREE.ShaderLib.basic;
  for(const s of ['void main() {','#include <uv_vertex>','#include <project_vertex>'])assert.ok(vertexShader.includes(s),s);
  for(const s of ['void main() {','#include <map_fragment>'])assert.ok(fragmentShader.includes(s),s);
  const {vertex,fragment}=patchCrowdAtlas(vertexShader,fragmentShader);
  assert.ok(!vertex.includes('#include <project_vertex>'),'换成看板（一直面向镜头）');
  for(const s of ['attribute vec3 aCrowd','uniform vec2 crowdClock','crowdCellOf(','vMapUv ='])assert.ok(vertex.includes(s),s);
  for(const s of ['uniform float crowdFaint','discard','monkTone('])assert.ok(fragment.includes(s),s);
  assert.doesNotMatch(vertex+fragment,/NaN|undefined/);
});

test('图集：排好之后每帧不上传，礼拜也一样（#315 更正 8）；没载完先画简化小人',async()=>{
  const atlas=fakeAtlas();
  const S={status:'demo',me:null,people:new Map(),count:1,rc:{},crowd:null};
  const c=createCrowd(scene,S,undefined,createRenderTest(WORLD,{crowd:3000,crowdAct:.25}),{loadAtlas:atlas.fn});
  const look={atlas:true,faint:.2,brightness:.9,light:{tint:[1,.95,.9]}};
  c.update(Date.now(),0,true,look);
  assert.equal(c.mode,'simple','图集还在载：先画简化小人，不空着');
  await settle();
  assert.equal(c.atlasState,'ready');
  c.update(Date.now(),33,true,look);
  assert.equal(c.mode,'atlas');
  const n=c.count;assert.ok(n>2800&&n<=3000,`画了 ${n}`);
  assert.equal(c.uploadBytes,n*(16+3)*4,'换画法马上重排一次：只传用到的部分（位置 + 每人 3 个数）');
  for(let f=2;f<=60;f++){c.update(Date.now(),f*33,true,look);assert.equal(c.uploadBytes,0,`第 ${f} 帧：四分之一的人在礼拜，也不上传`);}
  assert.equal(c.count,n);
  // 关掉图集：回到简化小人（礼拜照旧每帧整块上传，量得到差别）
  c.update(Date.now(),3000,true,{...look,atlas:false});
  assert.equal(c.mode,'simple');
  c.update(Date.now(),3033,true,{...look,atlas:false});
  assert.equal(c.uploadBytes,4096*16*4);
  // 同一个载入函数只下载一次（远景人物和人群共用，R5 先叫就是预载）
  const again=createCrowd(scene,S,undefined,createRenderTest(WORLD,{crowd:100}),{loadAtlas:atlas.fn});again.preload();await settle();
  assert.equal(await loadMonkAtlas(atlas.fn),await loadMonkAtlas(atlas.fn));
  assert.equal(atlas.loads,1);
});

test('图集：格子里的人都已经一个一个画出来（一个都不剩）也不出错，之后有人了照样画',async()=>{
  // 两个人在寺里、都在名单上：远处人群减完是 0。原来第一次排列时图集网格还没建、growAtlas 回 null，每一帧都丢例外（本机两个浏览器验收 #344 时发现）
  const atlas=fakeAtlas();
  const [[key,[cx,cz]]]=createTestCrowd(WORLD,1).cells;
  const S={status:'live',me:null,people:new Map(),count:2,rc:{},crowd:{s:2,cells:new Map([[key,[cx,cz,2,0]]])}};
  for(const id of ['a','b'])S.people.set(id,{id,x:cx*2+1,z:cz*2+1,dx:cx*2+1,dz:cz*2+1,mt:0,sitting:false});
  const c=createCrowd(scene,S,undefined,undefined,{loadAtlas:atlas.fn});
  c.preload();await settle();
  c.update(Date.now(),0,true,{atlas:true});
  assert.equal(c.mode,'atlas');assert.equal(c.count,0);
  S.count=5;S.crowd={s:2,v:2,cells:new Map([[key,[cx,cz,5,0]]])};
  c.update(Date.now(),2000,true,{atlas:true});
  assert.ok(c.count>=1&&c.count<=3,`多出来的人画成人群（${c.count}）`);
});

test('图集：不超过此刻的真实人数，人少了马上少画（诚实原则 #158）',async()=>{
  const atlas=fakeAtlas();
  const [[key,[cx,cz]]]=createTestCrowd(WORLD,1).cells;
  const S={status:'live',me:null,people:new Map(),count:5,rc:{},crowd:{s:2,cells:new Map([[key,[cx,cz,5,2]]])}};
  const c=createCrowd(scene,S,undefined,undefined,{loadAtlas:atlas.fn});
  c.preload();await settle();
  const look={atlas:true};
  c.update(Date.now(),0,true,look);
  assert.equal(c.mode,'atlas');
  const full=c.count;assert.ok(full>=1&&full<=5);
  S.count=2;c.update(Date.now(),16,true,look);
  assert.ok(c.count<=2,`真实人数变 2：这一帧就只画 ${c.count}`);
  S.status='connecting';c.update(Date.now(),32,true,look);
  assert.equal(c.count,0,'看不到大家时不画');
});

test('图集载入失败：一直用简化小人，不会空着',async()=>{
  const S={status:'demo',me:null,people:new Map(),count:1,rc:{},crowd:null};
  const warn=console.warn;console.warn=()=>{};
  try{
    const c=createCrowd(scene,S,undefined,createRenderTest(WORLD,{crowd:500}),{loadAtlas:async()=>{throw new Error('404');}});
    c.update(Date.now(),0,true,{atlas:true});await settle();await settle();
    c.update(Date.now(),33,true,{atlas:true});
    assert.equal(c.atlasState,'failed');assert.equal(c.mode,'simple');assert.ok(c.count>450);
  }finally{console.warn=warn;}
});
