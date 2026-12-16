import * as THREE from '../vendor/three.module.min.js';
import {createLampLight} from './lamp-light.js';
import {normalizeEffects,migrateEffects,EFFECTS_REV} from './effects-config.js';
import {buildTemple} from './temple.js';
import {createSurfaces,worldUV} from './materials.js';
import {createWalls} from './walls.js';
import {createPaving} from './paving.js';
import {createSupport} from './support.js';
import {createGrass} from './grass.js';
import {createGravel} from './gravel.js';
import {createLeaves} from './leaves.js';
import {createContact} from './contact.js';
import {createHorizon} from './horizon.js';
import {createBranches} from './branches.js';
import {createFoliageAtlases} from './foliage.js';
import {PHOTO_COUNT} from './photo-textures.js';
import {createGeometryStream} from './geometry-stream.js';
import {createRelief} from './height.js';
import {reliefGround} from './relief.js';
const STORAGE='js_effects_v1';
// 渐进载入这一帧做不做（纯函数）：访客刚操作过（650 ms 内）或画面慢（这一帧隔了 40 ms 以上）就先让路，平常每 75 ms 做一点。
// 但一直慢（低阶手机每帧都超过 40 ms、软件绘图）或一直在拖时，也至少每 STARVE_MS 做一点：不然几何永远载不完，院落、灯、佛塔一直是代理方块
export const STARVE_MS=1500;
export function loadGate(now,frameGap,lastInput,lastWork){
 const reason=now-lastInput<650?'activity':frameGap>40?'slow':'';
 return {reason,run:now-lastWork>=(reason?STARVE_MS:75)};
}
export function createEffects(scene,world,mobile,ground,maxAnisotropy=1,outsideColor=0x4a5640,onLoad=()=>{},prepareTexture=()=>{},{persist=true}={}){
 let saved=null;
 if(persist)try{saved=JSON.parse(localStorage.getItem(STORAGE));}catch{}
 const limits=Object.freeze({anisotropy:Math.max(1,maxAnisotropy)});
 const loader=new THREE.TextureLoader();
 let options=normalizeEffects(migrateEffects(saved,mobile),mobile);
 let atlases=null,foliageReady=false,foliageFailed=false,photosStarted=false,paused=false,stream=null;
 let photoProgress={done:0,failed:0},lastWork=-Infinity,waiting='';
 const uploads=[];
 let photoEpoch=0,preferUpload=true;
 const status=()=>{
  const geometry=stream?.status();
  return {
   done:Number(foliageReady)+(options.photo.on?photoProgress.done:0)+(geometry?.done??0),
   total:1+(options.photo.on?PHOTO_COUNT:0)+(geometry?.total??0),
   failed:Number(foliageFailed&&options.treeCards.on)+(options.photo.on?photoProgress.failed:0)+(geometry?.failed??0),
   paused,waiting,pausable:!foliageReady||(options.photo.on&&photoProgress.done<PHOTO_COUNT)||geometry?.done<geometry?.total,geometry,
   missing:options.photo.on?photoProgress.missing:undefined,
  };
 };
 const report=()=>onLoad(status());
 function cancelUploads(){
  photoEpoch++;
  for(const {texture,reject} of uploads.splice(0)){
   texture.dispose();reject(new Error('Texture request superseded'));
  }
 }
 function uploadOne(){
  const {texture,resolve,reject}=uploads.shift();
  try{prepareTexture(texture);resolve(texture);}
  catch(error){texture.dispose();reject(error);}
 }
 function loadTexture(url){
  const epoch=photoEpoch;
  return new Promise((resolve,reject)=>{
   let expired=false;
   const timer=setTimeout(()=>{expired=true;reject(new Error('Texture load timed out'));},10000);
   loader.loadAsync(url).then(texture=>{
    clearTimeout(timer);
    if(expired||epoch!==photoEpoch){texture.dispose();reject(new Error('Texture request superseded'));}
    else resolve(texture);
   },error=>{clearTimeout(timer);reject(error);});
  });
 }
 const lampLight=createLampLight(THREE,world); // 远处灯火照到地面、墙壁的暖光（#74）：开场烘焙一次，每帧只改 uniform
 const surfaces=createSurfaces(limits.anisotropy,loadTexture,progress=>{photoProgress=progress;report();},
  texture=>new Promise((resolve,reject)=>{uploads.push({texture,resolve,reject});}),lampLight.uniforms);
 ground.material.dispose();ground.material=surfaces.material('ground');worldUV(ground.geometry,10);
 // 地势起伏（#73）：地面、石板路、草 / 碎石 / 落叶、接触阴影、人物都用同一个 heightAt；改了设定就重建这些
 let relief=createRelief(world,options.relief);const heightAt=(x,z)=>relief.at(x,z),flatGround=ground.geometry;
 function applyGround(){const old=ground.geometry,g=reliefGround(flatGround,relief);if(g!==flatGround)worldUV(g,10);ground.geometry=g;if(old!==flatGround&&old!==g)old.dispose();}
 applyGround();
 let support=null,supportVersion=0; // 脚下光圈贴地（#74 7445207104）：地面、石板、夯土的承托面，第一次用才建；地势、石板改了丢掉重建
 const dropSupport=()=>{support=null;supportVersion++;};
 let temple;
 function build(glow){
  temple=buildTemple(scene,options,surfaces,options.geometryStream.on);
  if(glow)temple.glow.color.copy(glow);
  stream=createGeometryStream(world,options,temple,report);
 }
 build();
 const walls=createWalls(scene,world,surfaces.material('brickDetail'));
 const paving=createPaving(scene,world,surfaces.material('paving'),options.paving,heightAt,lampLight.uniforms);
 const scatter={grass:createGrass(scene,world,options.grass,heightAt),gravel:createGravel(scene,world,options.gravel,heightAt),leaves:createLeaves(scene,world,options.leaves,heightAt)};
 const contact=createContact(scene,world,heightAt);surfaces.configure(options,false);
 const horizon=createHorizon(scene,world,outsideColor);
 const branches=createBranches(scene,world,surfaces.material('wood'));branches.configure(options.branches.on);
 function applyFoliage(){
  if(!foliageReady)return;
  if(options.treeCards.on&&!atlases&&!foliageFailed){
   try{atlases=createFoliageAtlases();}
   catch{foliageFailed=true;}
  }
  const filter=options.anisotropy;
  atlases?.setFilter(filter.on?Math.min(limits.anisotropy,Math.round(filter.samples)):1);
  temple.setFoliage(options.treeCards.on?atlases:null); // 菩提树的叶片、竹林的竹叶和树冠（#74）
  horizon.configure(options.horizon.on,options.treeCards.on?atlases?.tree??null:null);
  if(!options.treeCards.on&&atlases){atlases.dispose();atlases=null;}
 }
 const api={
  get temple(){return temple;},get options(){return structuredClone(options);}, limits, mobile,
  get lampOptions(){return options.lamps;},get lampGlow(){return options.lampGlow;},get lampShadows(){return options.lampShadows.on;},get lampLight(){return options.lampLight;},lampLightMap:lampLight,
  get sunShadows(){return options.sunShadows.on;},get staticShadows(){return options.staticShadows.on;},get shadowResolution(){return options.sunShadows.resolution;},get clouds(){return options.clouds.on;},
  get pixelRatio(){return options.dpr.on?options.dpr.pixelRatio:null;},
  get loadingPending(){return !paused&&(!photosStarted||stream.busy||uploads.length>0);},
  get monkAppearance(){return options.monkSmooth;},get relief(){return relief;},
  // 承托面的高度（光圈贴地用）：(x, z) 脚下地面、石板顶面、夯土带最高的那一点；可走范围外照地势
  groundAt(x,z){support??=createSupport([ground.geometry,...paving.meshes().map(m=>m.geometry)]);const y=support.at(x,z);return y===null?heightAt(x,z):y;},get supportVersion(){return supportVersion;},
  get mist(){return options.mist;},heightAt,get crowdOn(){return options.crowd.on;},get crowdLook(){return {atlas:options.crowdAtlas.on,atlasScale:api.monkAtlasScale,faint:options.crowd.faint};},get monkModelOn(){return options.monkModel.on;},get birds(){return options.birds;},
  // 新院落（temple-front#143）：远山跟着「远景」的开关
  get courtyard(){const {courtyard:c,pollen:p}=options;return {on:c.on,distance:c.distance,ridges:options.horizon.on,pollen:p.on?p.density:0};},get ritualMotion(){return options.ritualMotion.on;},get templeMonks(){return options.templeMonks.on;},get lotus(){return options.lotus;},
  get monkLod(){return options.monkLod;},
  // 远景人物和远处人群的图集用哪一种解析度（#481）：1 完整、0.5 一半（少下载）；关掉这一项就是完整的
  get monkAtlasScale(){return options.monkAtlas.on?options.monkAtlas.scale:1;},
  get contactShadows(){return options.contact.on;},
  setLoadPaused(on){paused=on;report();},
  tickLoading(now,frameGap,lastInput,view){
   const {reason,run}=loadGate(now,frameGap,lastInput,lastWork);
   if(waiting!==reason){waiting=reason;report();}
   if(!run)return;
   lastWork=now;
   if(!foliageReady){foliageReady=true;applyFoliage();}
   else if(!photosStarted){photosStarted=true;surfaces.configure(options);}
   else if(uploads.length&&(!stream.busy||preferUpload)){uploadOne();preferUpload=false;}
   else{stream.tick(view);preferUpload=true;}
   report();
  },
  configure(patch){const before=options,next=normalizeEffects(Object.fromEntries(Object.keys(options).map(k=>[k,{...options[k],...patch?.[k]}])),mobile);
   options=next;
   if(before.geometryStream.on!==next.geometryStream.on||JSON.stringify(before.smooth)!==JSON.stringify(next.smooth)||JSON.stringify(before.bevel)!==JSON.stringify(next.bevel)||JSON.stringify(before.bamboo)!==JSON.stringify(next.bamboo)){
    const glow=temple.glow.color.clone();
    stream.dispose();temple.dispose();build(glow);
   }
   temple.configure(options);surfaces.configure(options,photosStarted);
   if(before.photo.on&&!next.photo.on)cancelUploads();
   branches.configure(options.branches.on);applyFoliage();report();
   const reliefChanged=JSON.stringify(before.relief)!==JSON.stringify(next.relief);
   if(reliefChanged){relief=createRelief(world,next.relief);applyGround();}
   if(reliefChanged||JSON.stringify(before.paving)!==JSON.stringify(next.paving)){paving.configure(next.paving);dropSupport();}
   for(const [k,m]of Object.entries(scatter))if(reliefChanged||JSON.stringify(before[k])!==JSON.stringify(next[k]))m.configure(next[k]);
   if(persist)try{localStorage.setItem(STORAGE,JSON.stringify({...options,rev:EFFECTS_REV}));}catch{}
  },
  reset(){api.configure(normalizeEffects(null,mobile));},
  // 回传：在殿里剖开的屋顶有没有改变投不投影（静态投影要重画）
  update(eye,positions,viewer=eye,view=null){const shadowsChanged=temple.update(viewer,eye);walls.update(eye,options.bricks,options.variation.on?options.variation.strength:0,view);for(const m of Object.values(scatter))m.update(eye);contact.update(options.contact,positions);return shadowsChanged;},
  debug:()=>({options:structuredClone(options),geometry:stream.status(),uploads:uploads.length,walls:walls.debug(),scatter:Object.fromEntries(Object.entries(scatter).map(([k,m])=>[k,m.debug()])),contact:contact.debug()}),
  dispose(){lampLight.dispose();support=null;if(ground.geometry!==flatGround)ground.geometry.dispose();ground.geometry=flatGround;stream.dispose();temple.dispose();branches.dispose();walls.dispose();paving.dispose();Object.values(scatter).forEach(m=>m.dispose());contact.dispose();horizon.dispose();atlases?.dispose();surfaces.dispose();cancelUploads();},
 };report();return api;
}
