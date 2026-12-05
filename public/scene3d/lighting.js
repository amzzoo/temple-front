import {PointLight, Vector3} from '../vendor/three.module.min.js';
import { lampSources } from './lamp-light.js';

// 离镜头 NEAR_FULL 米内的灯是满亮的真点光源，到 NEAR_END 米平滑淡到 0（以前是 8 m 一刀切）；
// 淡掉的那一份由远处灯火照明（lamp-light.js 的烘焙图）接上，near() 告诉它要扣掉哪一盏、扣几成，不重复加亮（#74）
export const NEAR_FULL = 5, NEAR_END = 8;
export const SHADOW_MS = 200; // 近灯投影（夜间光影）：灯换了马上重画，平常每 200 ms 重画一次（跟上走动的人），不是每帧（#74）
export const SHADOW_GLOW = 0.15; // 近灯投影只在黄昏以后（夜里亮度过这个数）：白天灯台、香炉的光很弱，投影看不出来，不为它多画一遍
export function nearFade(d) { const k = Math.min(1, Math.max(0, (d - NEAR_FULL) / (NEAR_END - NEAR_FULL))); return 1 - k * k * (3 - 2 * k); }
// 这一帧要点哪几盏真的灯（纯函数）：glow 夜里亮度、litCount 供灯数、incense 上香数（看不到大家时都是 0）
export function pickLamps(sources, viewer, glow, litCount, incense, limit) {
  const lamps = [];
  for (const s of sources) {
    let intensity = 0;
    if (s.ch === 0) intensity = glow > 0.02 ? 4.5 * glow : 0;                                              // 石柱油灯：天黑才亮
    else if (s.ch === 1) intensity = litCount > 0 ? Math.min(4, 1 + litCount * 0.35) * (0.3 + 0.7 * glow) : 0; // 灯台：有人供灯就亮（白天弱一点）
    else intensity = incense > 0 ? Math.min(2.2, 0.8 + incense * 0.12) * (0.25 + 0.75 * glow) : 0;          // 香炉：有人上香，香头的红光
    if (intensity > 0) lamps.push({ ...s, y: s.ch === 1 ? 1.05 : s.y, intensity, d: Math.hypot(s.x - viewer.x, s.z - viewer.z) });
  }
  lamps.sort((a, b) => a.d - b.d);
  return lamps.slice(0, limit).map((l) => ({ ...l, fade: nearFade(l.d) })).filter((l) => l.fade > 0);
}

export function createTempleLights(scene, world, limit) {
  const sources = lampSources(world); // 石柱油灯（#73 第 3 步）、灯台、香炉；照样只点亮离镜头最近的 limit 盏
  const pool = Array.from({length:limit}, () => new PointLight(0xffb874,0,7,2));
  const shadowLight=pool[0];
  shadowLight.shadow.mapSize.set(512,512);
  shadowLight.shadow.camera.near=.15;
  shadowLight.shadow.camera.far=7;
  shadowLight.shadow.bias=-.0004;
  shadowLight.shadow.normalBias=.035;
  shadowLight.shadow.autoUpdate=false;
  let shown = false, near = [], shadowAt = -Infinity, shadowRedraws = 0;
  const shadowPos = new Vector3(NaN, NaN, NaN);
  function update(viewer, glow, litCount, {on, strength}, shadowOn=false, incense=0, now=performance.now()) {
    const lamps = on && strength > 0 ? pickLamps(sources, viewer, glow, litCount, incense, limit) : [];
    const active = lamps.length > 0;
    if(active!==shown){
      for(const light of pool){
        if(active)scene.add(light);
        else scene.remove(light);
      }
      shown=active;
    }
    near = lamps.map(({x, z, r, ch, fade}) => ({x, z, r, ch, fade}));
    if(!shown){shadowLight.castShadow=false;return;}
    for(const [i,light] of pool.entries()){
      const p=lamps[i];
      light.intensity=p ? p.intensity*strength*p.fade : 0;
      if(p)light.position.set(p.x,p.y,p.z);
    }
    shadowLight.castShadow=shadowOn&&glow>SHADOW_GLOW&&shadowLight.intensity>0;
    if(shadowLight.castShadow&&(!shadowPos.equals(shadowLight.position)||now-shadowAt>=SHADOW_MS)){
      shadowLight.shadow.needsUpdate=true;shadowPos.copy(shadowLight.position);shadowAt=now;shadowRedraws++;
    }
  }
  return {update,shadowActive:()=>shadowLight.castShadow,near:()=>near,shadowRedraws:()=>shadowRedraws};
}

// 静态投影（amzzoo/temple#74）：实时太阳阴影关着的时候，用同一盏太阳光投一张盖住整个核心区的阴影图，只在需要时重画
// （太阳方向变了超过 STATIC_TURN、换了解析度、几何载入了一批），平常每帧不跑阴影 pass。
// 只有建筑、墙、树投进去：重画那一帧把会动的东西（自己、人物，userData.dynamicCaster）暂时不投影，不会留下冻住的人影。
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
