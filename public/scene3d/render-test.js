// 完整寺院的人物渲染测试。数据只交给渲染器，始终独立于 Room 和 S.people。
import {walkable,clearPath,regionAt} from '../shared/room.js';
import {WALK_SPEED} from '../shared/rules.js';
import {cellOf} from '../shared/crowd.js';
import {bounds,seeded} from './effects-config.js';
import {CLIPS,vatClip} from './monk-vat.js';

export const TEST_COUNTS=Object.freeze([0,100,500,1000,3000,10000]);
export const TEST_SEED=168;
const ACTIONS=['idle','walk','sit','worship'];
const WORSHIP_CYCLE=12000; // 一拜（V34，6 秒）之后待机 6 秒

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

// 远处人群（amzzoo/temple#333 第 1 步，审计 R2）：真实连线时殿外名单外的人只走 crowd.js，原来的模拟人物全部交给 VAT + 图集、量不到这条路。
// ?render-test&crowd=N（&crowdAct=礼拜的百分比，默认 25）：只在这个浏览器里把 N 个假人照服务器同样的格子格式（shared/crowd.js：
// Map("cx,cz" -> [cx, cz, 人数, 其中礼拜 / 鞠躬的人数])）放进人群，不进 Room、不进 S.people、不连线，横幅照样是整行的模拟测试。
export const TEST_CROWD_MAX=100000;
export function testCrowdOptions(params) {
  const n=Math.floor(Number(params.get('crowd'))),act=params.has('crowdAct')?Number(params.get('crowdAct')):25;
  return {n:Number.isFinite(n)&&n>0?Math.min(n,TEST_CROWD_MAX):0,act:Number.isFinite(act)?Math.min(100,Math.max(0,act))/100:.25};
}
export function createTestCrowd(world,n,{act=.25,s=2}={}) {
  const cells=new Map();
  let placed=0;
  if(n>0){
    const random=seeded(TEST_SEED+1),site=bounds(world.walk),areas=[world.zones?.assembly??site,site];
    const outdoor=(area)=>{ // 殿、讲堂里的人不在格子里（和服务器的 crowdCells 一样）
      for(let i=0;i<64;i++){
        const x=area.x0+random()*(area.x1-area.x0),z=area.z0+random()*(area.z1-area.z0);
        if(walkable(x,z)&&!regionAt(x,z))return {x,z};
      }
      return null;
    };
    for(let i=0;i<n;i++){
      const p=outdoor(areas[i%areas.length])??outdoor(site);
      if(!p)continue;
      const [cx,cz]=cellOf(p.x,p.z,s),k=cx+','+cz;
      let c=cells.get(k);if(!c)cells.set(k,c=[cx,cz,0,0]);
      c[2]++;if(random()<act)c[3]++;
      placed++;
    }
  }
  return {s,v:1,n:placed,cells};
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
    anim:{type:'worship',dur:CLIPS.worshipV34[2],t0:elapsed-(elapsed+phase*WORSHIP_CYCLE)%WORSHIP_CYCLE},
  }:{sitting:action==='sit'},elapsed,legMs>0,phase);
  return actor;
}

export function createRenderTest(world,{crowd:crowdN=0,crowdAct=.25}={}) {
  const plaza=world.zones?.assembly;
  let crowd=createTestCrowd(world,crowdN,{act:crowdAct});
  const presets={
    entrance:{x:world.spawn.x,z:world.spawn.z,yaw:0,pitch:.46,dist:12},
    plaza:{x:plaza?(plaza.x0+plaza.x1)/2:world.spawn.x,z:plaza?(plaza.z0+plaza.z1)/2:world.spawn.z-30,yaw:0,pitch:.57,dist:18},
  };
  let count=0,lod=true,view='entrance',started=null,actors=[];
  return {
    get count(){return count;},
    get lod(){return lod;},
    get view(){return view;},
    get crowd(){return crowd.n?crowd:null;}, // 模拟的人群格子（没有就 null）：crowd.js 在测试时只画这一份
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
    clear(){count=0;actors=[];started=null;crowd=createTestCrowd(world,0);},
  };
}
