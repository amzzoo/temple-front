import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import {WORLD,PROTOCOL} from '../shared/rules.js';
import {clearPath,walkable} from '../shared/room.js';

const {createTestActors,createRenderTest,TEST_COUNTS,sampleTestActor}=await import('../public/scene3d/render-test.js');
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
