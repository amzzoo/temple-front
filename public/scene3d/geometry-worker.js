import {buildGeometryJob} from './temple.js';
import {geometryKey,packGeometry,unpackGeometry} from './geometry-data.js';

const archiveRoot=new URL('../scene-data/',import.meta.url); // 相对这个模块（#301）
const archive=fetch(new URL('manifest.json',archiveRoot),{cache:'no-cache'})
  .then(response=>response.ok?response.json():null).catch(()=>null);
let cache;
function openCache(){
  return cache??=new Promise(resolve=>{
    try{
      const request=indexedDB.open('temple-scene-geometry',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('jobs').createIndex('updated','updated');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=request.onblocked=()=>resolve(null);
    }catch{resolve(null);}
  });
}

async function readCache(key){
  const db=await openCache();
  if(!db)return null;
  return new Promise(resolve=>{
    try{
      const request=db.transaction('jobs').objectStore('jobs').get(key);
      request.onsuccess=()=>resolve(request.result?.buffer??null);
      request.onerror=()=>resolve(null);
    }catch{resolve(null);}
  });
}

async function saveCache(key,buffer){
  const db=await openCache();
  if(!db)return;
  await new Promise(resolve=>{
    try{
      const tx=db.transaction('jobs','readwrite'),store=tx.objectStore('jobs');
      tx.oncomplete=tx.onerror=tx.onabort=()=>resolve();
      store.put({buffer,updated:Date.now()},key);
      const count=store.count();
      count.onsuccess=()=>{
        let remove=count.result-32;
        if(remove<=0)return;
        const cursor=store.index('updated').openKeyCursor();
        cursor.onsuccess=()=>{
          const row=cursor.result;
          if(!row||remove<=0)return;
          if(row.primaryKey!==key){store.delete(row.primaryKey);remove--;}
          row.continue();
        };
      };
    }catch{resolve();}
  });
}

async function staticGeometry(hash){
  if(typeof DecompressionStream==='undefined'||!/^[0-9a-f]{64}$/.test(hash))return null;
  try{
    const response=await fetch(new URL(hash+'.bin',archiveRoot));
    if(!response.ok||!response.body)return null;
    const buffer=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    unpackGeometry(buffer);
    return buffer;
  }catch{return null;}
}

async function load(world,job,options){
  const manifest=await archive;
  // The server fingerprint covers the geometry recipe. The other hash covers
  // the exact map variant and the visitor's geometry-affecting settings.
  const signature=manifest&&await geometryKey(world,options);
  const key=signature&&[manifest.version,signature,job.id].join(':');
  if(key){
    const hit=await readCache(key);
    if(hit)try{unpackGeometry(hit);return {buffer:hit,source:'cache'};}catch{}
    const prebuilt=await staticGeometry(manifest.worlds?.[signature]?.[job.id]||'');
    if(prebuilt){await saveCache(key,prebuilt);return {buffer:prebuilt,source:'archive'};}
  }
  const records=buildGeometryJob(world,job,options);
  const buffer=packGeometry(records);
  for(const {geometry} of records)geometry.dispose();
  if(key)await saveCache(key,buffer);
  return {buffer,source:'worker'};
}

let world,options;
self.onmessage=async ({data})=>{
  if(data.world){({world,options}=data);return;}
  try{
    const result=await load(world,data.job,options);
    self.postMessage({id:data.job.id,...result},[result.buffer]);
  }catch{
    self.postMessage({id:data.job.id,error:true});
  }
};
