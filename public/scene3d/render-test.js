// 完整寺院的人物渲染测试。数据只交给渲染器，始终独立于 Room 和 S.people。
import {walkable,clearPath} from '../shared/room.js';
import {WALK_SPEED} from '../shared/rules.js';
import {bounds,seeded} from './effects-config.js';
import {CLIPS,vatClip} from './monk-vat.js';

export const TEST_COUNTS=Object.freeze([0,100,500,1000,3000,10000]);
export const TEST_SEED=168;
const ACTIONS=['idle','walk','sit','worship'];
const WORSHIP_CYCLE=11000;

export function createTestActors(world,count) {
  if(!TEST_COUNTS.includes(count))throw new RangeError('Invalid render test count');
  const random=seeded(TEST_SEED),site=bounds(world.walk),spawn=world.spawn;
  const areas=[
    {x0:spawn.x-12,x1:spawn.x+12,z0:spawn.z-30,z1:spawn.z+4},
    world.zones?.assembly??site,
    site,
  ];
  function point(area){
    for(let i=0;i<64;i++){
      const x=area.x0+random()*(area.x1-area.x0),z=area.z0+random()*(area.z1-area.z0);
      if(walkable(x,z))return {x,z};
    }
    return {x:spawn.x,z:spawn.z};
  }
  return Array.from({length:count},(_,i)=>{
    const start=point(areas[i%areas.length]);
    const action=ACTIONS[i%ACTIONS.length],yaw=random()*2*Math.PI,phase=random();
    let end=start,legMs=0,walkYaw=yaw;
    if(action==='walk'){
      for(let j=0;j<8;j++){
        const angle=yaw+j*Math.PI/4,distance=2+random()*5;
        const candidate={x:start.x+Math.sin(angle)*distance,z:start.z+Math.cos(angle)*distance};
        if(clearPath(start,candidate)){end=candidate;legMs=1000*distance/WALK_SPEED;walkYaw=angle;break;}
      }
    }
    return {id:'render-test-'+i,start,end,action,phase,yaw:walkYaw,legMs,x:start.x,z:start.z,y:0,px:0,opacity:1,tint:.91+.09*phase};
  });
}

export function sampleTestActor(actor,elapsed) {
  const {start,end,phase,legMs,action}=actor;
  actor.heading=actor.yaw;
  if(legMs){
    const cycle=(elapsed/legMs+phase*2)%2,progress=cycle<=1?cycle:2-cycle;
    actor.x=start.x+(end.x-start.x)*progress;actor.z=start.z+(end.z-start.z)*progress;
    if(cycle>1)actor.heading+=Math.PI;
  }
  actor.clip=vatClip(action==='worship'?{
    anim:{type:'worship',dur:CLIPS.worship[2],t0:elapsed-(elapsed+phase*WORSHIP_CYCLE)%WORSHIP_CYCLE},
  }:{sitting:action==='sit'},elapsed,legMs>0,phase);
  return actor;
}

export function createRenderTest(world) {
  const plaza=world.zones?.assembly;
  const presets={
    entrance:{x:world.spawn.x,z:world.spawn.z,yaw:0,pitch:.46,dist:12},
    plaza:{x:plaza?(plaza.x0+plaza.x1)/2:world.spawn.x,z:plaza?(plaza.z0+plaza.z1)/2:world.spawn.z-30,yaw:0,pitch:.57,dist:18},
  };
  let count=0,lod=true,view='entrance',started=null,actors=[];
  return {
    get count(){return count;},
    get lod(){return lod;},
    get view(){return view;},
    setCount(next){
      if(next===count)return;
      actors=createTestActors(world,next);
      count=next;started=null;
    },
    setLOD(on){lod=on;started=null;},
    setView(next){
      if(!Object.hasOwn(presets,next))return null;
      view=next;started=null;
      return presets[view];
    },
    manualView(){view='manual';},
    actors(now){
      if(started===null)started=now;
      for(const actor of actors)sampleTestActor(actor,now-started);
      return actors;
    },
    clear(){count=0;actors=[];started=null;},
  };
}
