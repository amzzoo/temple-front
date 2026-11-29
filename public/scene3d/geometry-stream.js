import {buildGeometryJob} from './temple.js';
import {geometryOptions,unpackGeometry} from './geometry-data.js';

export function geometryPriority(job,{player,eye,target,direction,moving}){
  const distance=Math.min(...[player,eye,target].map(p=>Math.hypot(job.x-p.x,job.z-p.z)));
  const forward=(job.x-player.x)*direction.x+(job.z-player.z)*direction.z;
  return distance-(moving&&forward>0?Math.min(12,forward*.15):0);
}

export function createGeometryStream(world,options,temple,notify){
  const pending=[...temple.jobs],total=pending.length;
  const sources={archive:0,cache:0,worker:0,main:0};
  let worker=null,workerBroken=false,active=null,closed=false,done=0,failed=0,timer;
  const status=()=>({done,total,failed,sources:{...sources},working:active?.job.id??null});
  function closeWorker(){
    clearTimeout(timer);
    worker?.terminate();
    worker=null;
  }
  function mainFallback(){
    if(closed)return;
    closeWorker();
    workerBroken=true;
    notify();
  }
  function openWorker(){
    worker=new Worker(new URL('./geometry-worker.js',import.meta.url),{type:'module'});
    worker.onmessage=({data})=>{
      if(!active||data.id!==active.job.id||closed)return;
      clearTimeout(timer);
      if(data.error){mainFallback();return;}
      try{
        active.records=unpackGeometry(data.buffer);
        active.source=data.source;
      }catch{mainFallback();}
      notify();
    };
    worker.onerror=event=>{event.preventDefault();mainFallback();};
    worker.onmessageerror=mainFallback;
    worker.postMessage({world,options:geometryOptions(options)});
  }
  function complete(){
    const {job,staged,source}=active;
    temple.commit(staged,job);
    sources[source]++;
    done++;
    active=null;
    if(done===total)closeWorker();
    notify();
  }
  function tick(view){
    if(closed||done===total)return false;
    if(!active){
      pending.sort((a,b)=>geometryPriority(a,view)-geometryPriority(b,view));
      active={job:pending.shift(),staged:[],cursor:0,records:null,source:null};
      if(!workerBroken){
        try{
          if(!worker)openWorker();
          worker.postMessage({job:active.job});
          timer=setTimeout(mainFallback,12000);
        }catch{mainFallback();}
      }
      notify();
      return true;
    }
    if(!active.records&&workerBroken){
      try{
        active.records=buildGeometryJob(world,active.job,options);
        active.source='main';
      }catch{
        failed++;done++;active=null;notify();
      }
      return true;
    }
    if(!active.records)return false;
    const began=performance.now();
    do{
      if(active.cursor===active.records.length){complete();break;}
      active.staged.push(temple.prepare(active.records[active.cursor++]));
    }while(performance.now()-began<3);
    return true;
  }
  return {status,tick,get busy(){return done<total;},dispose(){
    closed=true;
    closeWorker();
    if(!active)return;
    for(const {mesh} of active.staged)mesh.geometry.dispose();
    for(const record of active.records?.slice(active.cursor)||[])record.geometry?.dispose();
    active=null;
  }};
}
