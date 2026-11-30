import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import {WORLD,PROTOCOL} from '../shared/rules.js';
import {clearPath,walkable,regionAt} from '../shared/room.js';
import {crowdLeft,cellOf} from '../shared/crowd.js';

const {createTestActors,createRenderTest,TEST_COUNTS,sampleTestActor,createTestCrowd,testCrowdOptions,TEST_CROWD_MAX}=await import('../public/scene3d/render-test.js');
const {createCrowd}=await import('../public/scene3d/crowd.js');
const {startDemo}=await import('../public/demo.js');

test('各档共用固定种子，首批位置和动作一致，路段都在正式地图的可走范围内',()=>{
  const first=createTestActors(WORLD,100),large=createTestActors(WORLD,10000);
  assert.deepEqual(large.slice(0,100),first);
  assert.deepEqual(TEST_COUNTS,[0,100,500,1000,3000,10000]);
  assert.equal(new Set(large.map(actor=>actor.id)).size,10000);
  assert.deepEqual([...new Set(first.map(actor=>actor.action))],['idle','walk','sit','worship']);
  for(const actor of large){
    assert.ok(walkable(actor.start.x,actor.start.z));
    if(actor.legMs)assert.ok(clearPath(actor.start,actor.end));
  }
  const moving=first.find(actor=>actor.legMs),original={x:moving.x,z:moving.z};
  sampleTestActor(moving,1250);
  assert.notDeepEqual({x:moving.x,z:moving.z},original);
  assert.ok(walkable(moving.x,moving.z));
  assert.equal(moving.clip[0],16);
  const sitting=first.find(actor=>actor.action==='sit');
  assert.equal(sampleTestActor(sitting,1000).clip[0],74);
});

test('重选相机可从相同姿势开始对比；退出清空且不改变地图',()=>{
  const state=createRenderTest(WORLD);
  assert.deepEqual(state.actors(100),[]);
  state.setCount(500);
  state.setView('entrance');
  const first=state.actors(1200).map(({x,z,clip})=>({x,z,clip}));
  state.actors(2480);state.setView('entrance');
  assert.deepEqual(state.actors(3500).map(({x,z,clip})=>({x,z,clip})),first);
  assert.notDeepEqual(state.setView('plaza'),state.setView('entrance'));
  state.setLOD(false);assert.equal(state.lod,false);
  state.clear();assert.deepEqual(state.actors(3600),[]);
  assert.equal(state.count,0);
});

test('渲染测试创建的本地演示房间只有自己，生成渲染数据不增添房间人物',async()=>{
  let demo;
  try{
    const received=new Promise(resolve=>{demo=startDemo(m=>{if(m.t==='snapshot')resolve(m);},{solo:true});});
    const renderTest=createRenderTest(WORLD);
    renderTest.setCount(10000);
    demo.send({t:'hello',v:PROTOCOL,token:'test-benchmark-room-self'});
    const snapshot=await received;
    assert.equal(snapshot.count,1);
    assert.deepEqual(snapshot.people.map(p=>p.id),[snapshot.you]);
    assert.equal(renderTest.actors(200).length,10000);
  }finally{demo?.stop();}
});

test('amzzoo/temple#333 R2：?render-test&crowd=N 的参数：不是正整数就是 0，礼拜比例 0–100%，默认 25%',()=>{
  const q=(s)=>testCrowdOptions(new URLSearchParams(s));
  assert.deepEqual(q(''),{n:0,act:.25});
  assert.deepEqual(q('render-test&crowd=3000'),{n:3000,act:.25});
  assert.deepEqual(q('crowd=1000.7&crowdAct=0'),{n:1000,act:0});
  assert.deepEqual(q('crowd=-5&crowdAct=250'),{n:0,act:1});
  assert.deepEqual(q('crowd=abc&crowdAct=x'),{n:0,act:.25});
  assert.equal(q('crowd=1e9').n,TEST_CROWD_MAX);
});

test('amzzoo/temple#333 R2：模拟人群照服务器的格子格式，人数守恒、不在殿和讲堂里、固定种子',()=>{
  for(const n of [0,1000,3000,10000]){
    const c=createTestCrowd(WORLD,n);
    assert.equal(c.s,2);
    let sum=0,acting=0;
    for(const [k,[cx,cz,cnt,a]] of c.cells){
      assert.equal(k,cx+','+cz);
      assert.ok(Number.isInteger(cnt)&&cnt>0&&a>=0&&a<=cnt);
      sum+=cnt;acting+=a;
      const corners=[[0,0],[1,0],[0,1],[1,1]].map(([i,j])=>regionAt((cx+i)*c.s,(cz+j)*c.s));
      assert.ok(!corners.every(Boolean)||new Set(corners.map(r=>r?.id??r)).size>1,`格子 ${k} 整格在殿里`);
    }
    assert.equal(sum,c.n,'格子人数加起来就是模拟的人数');
    assert.equal(c.n,n,'这张地图上每个都放得下');
    if(n)assert.ok(acting>n*.2&&acting<n*.3,`约四分之一在礼拜（${acting}/${n}）`);
    // crowd.js 用的同一个函数：测试时不减 S.people、预算就是模拟人数，不多也不少
    assert.equal(crowdLeft(c.cells,[],c.s,c.n).reduce((t,x)=>t+x[2],0),n);
  }
  assert.deepEqual([...createTestCrowd(WORLD,500).cells],[...createTestCrowd(WORLD,500).cells],'同一个种子同样的格子');
  assert.equal([...createTestCrowd(WORLD,800,{act:0}).cells.values()].reduce((t,x)=>t+x[3],0),0);
  const state=createRenderTest(WORLD,{crowd:300});
  assert.equal(state.crowd.n,300);
  assert.equal(createRenderTest(WORLD).crowd,null,'没给 crowd 就没有模拟人群');
  state.clear();assert.equal(state.crowd,null,'退出测试清掉');
});

test('amzzoo/temple#333 R2：crowd.js 在渲染测试只画模拟的格子（不读 S.crowd、不进 S.people），真实连线照旧；量得到礼拜时每帧的上传',()=>{
  const scene={add(){},remove(){}};
  const [[key,[cx,cz]]]=createTestCrowd(WORLD,1).cells; // 殿外一个真的格子
  const S={status:'demo',me:null,people:new Map(),count:1,rc:{},crowd:{s:2,cells:new Map([[key,[cx,cz,3,0]]])}};
  const c=createCrowd(scene,S,undefined,createRenderTest(WORLD,{crowd:1000,crowdAct:0}));
  c.update(Date.now(),0,true);
  assert.ok(c.count>950&&c.count<=1000,`画出模拟的人群（${c.count}；格子里的位置落在墙上宁可不画）`);
  assert.equal(S.people.size,0,'不进 S.people');
  assert.ok(c.uploadBytes>=1000*64,'第一次排列整块上传');
  c.update(Date.now(),16,true);
  assert.equal(c.uploadBytes,0,'没人礼拜、格子没变：不再上传');
  c.update(Date.now(),32,false);
  assert.equal(c.count,0,'前台关掉就不画');
  c.update(Date.now(),48,true);assert.ok(c.count>950);
  S.status='offline';c.update(Date.now(),64,true);
  assert.equal(c.count,0,'渲染测试也只在演示房间里画（看不到大家时不画）');
  // 礼拜：每帧把整块 instanceMatrix 标成要上传，含没用到的容量（这一步只量不改）
  const w=createCrowd(scene,{...S,status:'demo'},undefined,createRenderTest(WORLD,{crowd:3000,crowdAct:.25}));
  w.update(Date.now(),0,true);
  for(let f=1;f<=3;f++){w.update(Date.now(),f*33,true);assert.equal(w.uploadBytes,4096*16*4,`第 ${f} 帧：3,000 人的缓冲（容量 4,096）整块 256 KB`);}
  // 真实连线（没有 renderTest）：照旧只在 live / watch 画 S.crowd，演示时不画
  const real=createCrowd(scene,{...S,status:'demo'});
  real.update(Date.now(),0,true);assert.equal(real.count,0);
  const live=createCrowd(scene,{...S,status:'live',count:5});
  live.update(Date.now(),0,true);assert.equal(live.count,3,'真实连线画 S.crowd 的格子');
  const capped=createCrowd(scene,{...S,status:'live',count:2});
  capped.update(Date.now(),0,true);assert.equal(capped.count,2,'真实连线照旧不超过此刻的真实人数');
  // 渲染测试里没给 crowd：不画，不会把演示房间的 S.crowd 当成模拟人群
  const none=createCrowd(scene,{...S,status:'demo'},undefined,createRenderTest(WORLD));
  none.update(Date.now(),0,true);assert.equal(none.count,0);
});
