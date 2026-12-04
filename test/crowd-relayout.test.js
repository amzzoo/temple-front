// amzzoo/temple#333 第 2 步（R1）：单独画的人走动、跨过格线不再每帧重排；重排最多每秒一次；任何一帧都不超过真实人数
import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import {WORLD} from '../shared/rules.js';
import {walkable,regionAt} from '../shared/room.js';

const {createTestCrowd}=await import('../public/scene3d/render-test.js');
const {createCrowd}=await import('../public/scene3d/crowd.js');

function outsideSpots(n,seed=5){
  let s=seed>>>0;const r=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
  const xs=WORLD.walk.map((p)=>p[0]),zs=WORLD.walk.map((p)=>p[1]),out=[];
  while(out.length<n){const x=Math.min(...xs)+r()*(Math.max(...xs)-Math.min(...xs)),z=Math.min(...zs)+r()*(Math.max(...zs)-Math.min(...zs));if(walkable(x,z)&&!regionAt(x,z))out.push({x,z});}
  return out;
}

test('#333 R1：1,000 帧里有人走动、进出、人数变少：单独画的 + 人群每帧不超过真实人数；重排不超过每秒一次',()=>{
  const scene={add(){},remove(){}};
  const cells=createTestCrowd(WORLD,600,{act:0}).cells; // 600 人的格子（服务器送的样子）
  const spots=outsideSpots(400);let r=7;const rnd=()=>{r=(Math.imul(r,1664525)+1013904223)>>>0;return r/4294967296;};
  const people=new Map();
  const put=(id,q)=>people.set(id,{id,x:q.x,z:q.z,dx:q.x,dz:q.z,mt:0});
  for(let i=0;i<120;i++)put('p'+i,spots[i]); // 120 个一个一个画的人（在殿外）
  const S={status:'live',me:null,people,count:600,rc:{},crowd:{s:2,v:1,cells}};
  const c=createCrowd(scene,S);
  let next=120,frames=0;
  for(let f=0;f<1000;f++){
    const pnow=f*16; // 约 60 fps，共 16 秒
    for(let k=0;k<5;k++){const ids=[...people.keys()];const id=ids[(rnd()*ids.length)|0];put(id,spots[(rnd()*spots.length)|0]);} // 每帧 5 个人换位置（跨格线）
    if(f%50===10){put('p'+next,spots[next%400]);next++;} // 有人进来
    if(f%70===20){const id=[...people.keys()][0];people.delete(id);S.count--;} // 有人离开：真实人数跟着少
    if(f===500)S.count-=200; // 一下子走了很多人（例如断线）：还没重排时也不能多画
    c.update(0,pnow,true);frames++;
    const drawn=[...people.values()].length;
    assert.ok(c.count+drawn<=Math.max(S.count,drawn),`第 ${f} 帧：人群 ${c.count} + 单独画的 ${drawn} 超过真实人数 ${S.count}`);
  }
  assert.ok(c.layouts<=Math.ceil(frames*16/1000)+2,`重排了 ${c.layouts} 次，16 秒里应该最多每秒一次`);
  assert.ok(c.layouts>=2,'名单变了照样会重排（只是限次）');
});

test('#333 R1：新的格子（v 变了）马上重排，不等一秒',()=>{
  const scene={add(){},remove(){}};
  const cells=createTestCrowd(WORLD,200,{act:0}).cells;
  const S={status:'live',me:null,people:new Map(),count:200,rc:{},crowd:{s:2,v:1,cells}};
  const c=createCrowd(scene,S);
  c.update(0,0,true);const n0=c.layouts;
  c.update(0,16,true);assert.equal(c.layouts,n0,'什么都没变：不重排');
  S.crowd={...S.crowd,v:2};c.update(0,32,true);assert.equal(c.layouts,n0+1,'服务器送来新的格子：马上重排');
});

test('#579：带 tg 的人不在公开人数里，单独画在殿外也不从人群里扣；普通访客照扣；人群 + 单独画的普通访客不超过公开人数',()=>{
  const scene={add(){},remove(){}};
  const cells=createTestCrowd(WORLD,600,{act:0}).cells;
  const spots=outsideSpots(40,11),people=new Map();
  for(let i=0;i<30;i++)people.set('p'+i,{id:'p'+i,x:spots[i].x,z:spots[i].z,dx:spots[i].x,dz:spots[i].z,mt:0});
  for(let i=30;i<40;i++)people.set('t'+i,{id:'t'+i,tg:i%2?1:2,x:spots[i].x,z:spots[i].z,dx:spots[i].x,dz:spots[i].z,mt:0});
  const S={status:'live',me:null,people,count:500,rc:{},crowd:{s:2,v:1,cells}}; // 公开人数 500：只数普通访客（服务器 #595）
  const c=createCrowd(scene,S);
  c.update(0,0,true);
  // 上限是 500 − 30 = 470（格子分配取整，实际可能略少）；把带 tg 的 10 人也扣掉的话上限只剩 460
  assert.ok(c.count>500-40&&c.count<=500-30,`人群应在 461–470 之间，现在 ${c.count}（带 tg 的 10 人不该扣）`);
  assert.ok(c.count+30<=S.count,'人群 + 单独画的普通访客不超过公开人数');
});
