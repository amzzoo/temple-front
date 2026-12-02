import {PointLight, Vector3} from '../vendor/three.module.min.js';
import { lampFlames } from './lamps.js';

export function createTempleLights(scene, world, limit) {
  const lanterns = lampFlames(world); // 石柱油灯的火焰（#73 第 3 步）：大道两旁的、墙顶和栏柱上的；照样只点亮离镜头最近的 limit 盏
  const stand = world.objects.lampstand;
  const pool = Array.from({length:limit}, () => new PointLight(0xffb874,0,7,2));
  const shadowLight=pool[0];
  shadowLight.shadow.mapSize.set(512,512);
  shadowLight.shadow.camera.near=.15;
  shadowLight.shadow.camera.far=7;
  shadowLight.shadow.bias=-.0004;
  shadowLight.shadow.normalBias=.035;
  let shown = false;
  function update(viewer, glow, litCount, {on, strength}, shadowOn=false) {
    const active=on && strength>0 && (glow>0.02 || (stand && litCount>0));
    if(Boolean(active)!==shown){
      for(const light of pool){
        if(active)scene.add(light);
        else scene.remove(light);
      }
      shown=Boolean(active);
    }
    if(!shown){shadowLight.castShadow=false;return;}
    const lamps=glow>0.02 ? lanterns.map(p=>({...p,intensity:4.5*glow})) : [];
    if(stand && litCount>0)lamps.push({...stand,y:1.05,intensity:Math.min(4,1+litCount*.35)*(0.3+0.7*glow)});
    const dist=p=>(p.x-viewer.x)**2+(p.z-viewer.z)**2;
    lamps.sort((a,b)=>dist(a)-dist(b));
    for(const [i,light] of pool.entries()){
      const p=lamps[i];
      light.intensity=p && dist(p)<=8**2 ? p.intensity*strength : 0;
      if(p)light.position.set(p.x,p.y,p.z);
    }
    shadowLight.castShadow=shadowOn&&shadowLight.intensity>0;
  }
  return {update,shadowActive:()=>shadowLight.castShadow};
}

// 静态投影（amzzoo/temple#74）：实时太阳阴影关着的时候，用同一盏太阳光投一张盖住整个核心区的阴影图，只在需要时重画
// （太阳方向变了超过 STATIC_TURN、换了解析度、几何载入了一批），平常每帧不跑阴影 pass。
// 只有建筑、墙、树投进去：重画那一帧把会动的东西（自己、人物，userData.dynamicCaster）暂时不投影，不会留下冻住的人影。
// 只有太阳的阴影镜头看得到的图层，和 temple.js 的 SHADOW_ONLY_LAYER 同一个数字（不互相 import：temple.js 也在预生成几何的 Worker 里跑）
export const SHADOW_ONLY_LAYER = 1;
export const STATIC_TURN = Math.cos(Math.PI / 180); // 1°
export const INVALIDATE_MS = 2000;
export function staticShadowFrame(world) {
  const xs = world.walk.map((p) => p[0]), zs = world.walk.map((p) => p[1]); // walk：可以走的范围（一个多边形）
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, radius: Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2) + 4 };
}
export function createSunShadows(scene, sun, world = null) {
  scene.add(sun.target);
  const camera=sun.shadow.camera;
  camera.layers.enable(SHADOW_ONLY_LAYER);
  const follow={left:-16,right:16,top:16,bottom:-16,near:1,far:60};
  Object.assign(camera,follow);
  camera.updateProjectionMatrix();
  sun.shadow.normalBias=0.035;
  sun.shadow.bias=-0.0002;
  const direction=new Vector3(),drawn=new Vector3();
  const frame=world?.walk?.length?staticShadowFrame(world):null;
  let mode='off',dirty=true,pending=false,lastDraw=-Infinity,redraws=0;
  function setFrustum(next){
    const r=next==='static'?frame.radius:16;
    const box=next==='static'?{left:-r,right:r,top:r,bottom:-r,near:1,far:r*2+30}:follow;
    if(camera.right===box.right&&camera.far===box.far)return;
    Object.assign(camera,box);camera.updateProjectionMatrix();
  }
  return {
    setDirection(x,y,z){direction.set(x,y,z);},
    // 几何渐进载入了一批：静态阴影要重画；载入时一批接一批，最多每 INVALIDATE_MS 重画一次
    invalidate(){pending=true;},
    update(viewer,on,daylight,resolution=1024,staticOn=false,now=performance.now()){
      const shadow=sun.shadow;
      if(shadow.mapSize.x!==resolution){
        shadow.mapSize.set(resolution,resolution);
        shadow.map?.dispose();shadow.map=null;
        shadow.mapPass?.dispose();shadow.mapPass=null;
        shadow.needsUpdate=true;dirty=true;
      }
      const next=!daylight?'off':on?'live':staticOn&&frame?'static':'off';
      if(next!==mode){dirty=true;mode=next;setFrustum(mode);}
      sun.castShadow=mode!=='off';
      shadow.autoUpdate=mode!=='static';
      if(mode==='static'){
        const len=direction.length()||1;
        if(!dirty&&drawn.dot(direction)/len<STATIC_TURN)dirty=true;
        if(pending&&now-lastDraw>=INVALIDATE_MS)dirty=true;
        sun.target.position.set(frame.x,0,frame.z);
        sun.position.copy(sun.target.position).addScaledVector(direction,frame.radius+15);
        if(dirty){shadow.needsUpdate=true;drawn.copy(direction).divideScalar(len);dirty=false;pending=false;lastDraw=now;redraws++;}
        return;
      }
      if(mode==='live')sun.target.position.set(Math.round(viewer.x),0,Math.round(viewer.z));
      else sun.target.position.set(0,0,0);
      sun.position.copy(sun.target.position).addScaledVector(direction,30);
    },
    // 这一帧要重画静态阴影：把会动的东西暂时拿出阴影 pass，画完还原
    beforeRender(root){
      if(mode!=='static'||!sun.shadow.needsUpdate)return null;
      const off=[];
      root.traverse((o)=>{if(o.userData.dynamicCaster&&o.castShadow){o.castShadow=false;off.push(o);}});
      return ()=>{for(const o of off)o.castShadow=true;};
    },
    active:()=>sun.castShadow,
    mode:()=>mode,
    redraws:()=>redraws, // 静态投影重画过几次（性能面板）
    resolution:()=>sun.shadow.mapSize.x,
  };
}
