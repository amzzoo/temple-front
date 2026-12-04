import * as THREE from '../vendor/three.module.min.js';
import {bounds} from './effects-config.js';
// 近处立体砖（amzzoo/temple#74 墙面 Three.js V1 的 C，维护者 2026-12-04 17:48 UTC 验收）：28×10 厘米错缝、缝 8 毫米，
// 每块砖的色差（±「色差」强度，默认 ±18%）、砖面深浅（总幅 4 mm）、砖位偏移（总幅 2 mm）都照「墙 ID + 全局行列」的固定种子取，
// 跨 4.2 米分块一致：分块切开的砖两半刚好接上、颜色一样，不多出一条缝。墙两头留半条缝，不和墙脚、压顶的端面共面。
// 大范围自然色差在着色器里（brick-tone.js，和远处整面墙同一个世界坐标噪声）。最多一段同步构建/帧，另设时间预算；远处保留原墙。
export const BRICK=Object.freeze({width:.28,rowH:.10,seam:.008,depth:.002,jitter:.001,inset:.09,color:0x9c5038});
function idSeed(id){let h=2166136261;for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619);return h>>>0;}
// 0–1 的固定随机数：同一面墙、同一行、同一列、同一个用途永远一样
export function brickRandom(seed,row,col,channel){
 let h=(seed^Math.imul(row+1,0x9e3779b1)^Math.imul(col+0x10000,0x85ebca6b)^Math.imul(channel+1,0xc2b2ae35))>>>0;
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);return ((h^(h>>>16))>>>0)/4294967296;
}
// 纯函数：一段墙（wallChunks 的一项）里的每块砖 [x,y,z,宽,高,深,色差 -1…1]
export function wallBricks(p){
 const {width,rowH,seam,depth,jitter,inset}=BRICK,half=seam/2,seed=idSeed(p.id),wall=p.axis?p.b.z1-p.b.z0:p.b.x1-p.b.x0,rows=Math.floor(p.h/rowH+1e-6),out=[];
 for(let row=0;row<rows;row++){const shift=row%2?width/2:0,first=Math.floor((p.start+shift)/width);
  for(let j=first;j*width-shift<p.end;j++){
   const r=c=>brickRandom(seed,row,j,c)*2-1,dx=r(1)*jitter,dy=r(2)*jitter,dz=r(3)*depth;
   let lo=Math.max(j*width-shift+dx+half,half),hi=Math.min((j+1)*width-shift+dx-half,p.len-half); // 砖缝；墙两头留半条缝
   lo=Math.max(lo,p.start);hi=Math.min(hi,p.end); // 分块切开的地方不留缝
   if(hi-lo<.001)continue;
   const at=(lo+hi)/2,thick=wall-2*inset+2*dz; // 底墙比 WORLD 每边窄 0.1 m，砖面凸出底墙 1 cm ± 2 mm，不 Z-fighting
   out.push([p.axis?p.b.x0+at:(p.b.x0+p.b.x1)/2,(row+.5)*rowH+dy,p.axis?(p.b.z0+p.b.z1)/2:p.b.z0+at,p.axis?hi-lo:thick,rowH-seam,p.axis?thick:hi-lo,r(0)]);
  }}
 return out;
}
export function wallChunks(world){const out=[];for(const [id,poly]of Object.entries(world.blocks)){
  if(!/^(hall[WES]|court\d+|lecture\d+Wall)/.test(id))continue;const b=bounds(poly),axis=b.x1-b.x0>=b.z1-b.z0,len=axis?b.x1-b.x0:b.z1-b.z0,h=id.startsWith('hall')?4.4:id.startsWith('lecture')?3.2:2.8;
  for(let start=0;start<len;start+=4.2){
   const end=Math.min(len,start+4.2);
   const box=new THREE.Box3(
    new THREE.Vector3(axis?b.x0+start:b.x0,0,axis?b.z0:b.z0+start),
    new THREE.Vector3(axis?b.x0+end:b.x1,h,axis?b.z1:b.z0+end)
   );
   out.push({id,b,box,axis,len,h,start,end,mesh:null,last:0});
  }
 }return out;}
export function chunkDistance(p,eye){const a=p.axis?eye.x-p.b.x0:eye.z-p.b.z0,b=p.axis?Math.max(p.b.z0-eye.z,0,eye.z-p.b.z1):Math.max(p.b.x0-eye.x,0,eye.x-p.b.x1);return Math.hypot(Math.max(p.start-a,0,a-p.end),b);}
export function selectChunks(parts,eye,range,max=24,view=null){
 const pixels=view ? .09*view.screenH/(2*Math.tan(view.fov*Math.PI/360)) : 0;
 return parts.map(p=>({p,d:chunkDistance(p,eye)})).filter(({p,d})=>{
  const visible=p.mesh?.visible;
  if(d>range+(visible?4:0))return false;
  if(!view||view.sunShadows)return true;
  return pixels/Math.max(.1,d)>=(visible?1.35:1.9)&&view.frustum.intersectsBox(p.box);
 }).sort((a,b)=>(a.d-(a.p.mesh?.visible ? .8 : 0))-(b.d-(b.p.mesh?.visible ? .8 : 0))).slice(0,max).map(v=>v.p);
}
export function createWalls(scene,world,material){
 const parts=wallChunks(world),geo=new THREE.BoxGeometry(1,1,1);geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count*3).fill(1),3));
 const matrix=new THREE.Object3D(),color=new THREE.Color();let builds=0,pending=0,variation=.18;
 const paint=(m,tones)=>{for(let i=0;i<m.count;i++){color.setHex(BRICK.color).multiplyScalar(1+variation*tones[i]);m.setColorAt(i,color);}if(m.instanceColor)m.instanceColor.needsUpdate=true;};
 function drop(p){if(!p.mesh)return;scene.remove(p.mesh);p.mesh.dispose();p.mesh=null;p.tones=null;}
 function build(p){const records=wallBricks(p);
  const m=new THREE.InstancedMesh(geo,material,records.length);
  m.receiveShadow=true;
  records.forEach(([x,y,z,w,h,d],i)=>{matrix.position.set(x,y,z);matrix.scale.set(w,h,d);matrix.updateMatrix();m.setMatrixAt(i,matrix.matrix);});
  p.tones=Float32Array.from(records,r=>r[6]);paint(m,p.tones);
  m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();scene.add(m);p.mesh=m;builds++;
 }
 return {update(eye,options,colorVariation=.18,view=null){if(colorVariation!==variation){variation=colorVariation;for(const p of parts)if(p.mesh)paint(p.mesh,p.tones);}const now=performance.now(),chosen=options.on?selectChunks(parts,eye,options.distance,24,view):[],wanted=new Set(chosen),start=performance.now();let built=0;pending=0;
   for(const p of parts)if(p.mesh&&!wanted.has(p)){p.mesh.visible=false;if(!options.on||now-p.last>8000)drop(p);}
   for(const p of chosen){if(!p.mesh){if(built||performance.now()-start>2){pending++;continue;}build(p);built++;}p.mesh.visible=true;p.last=now;}
   const cached=parts.filter(p=>p.mesh&&!p.mesh.visible).sort((a,b)=>b.last-a.last);for(const p of cached.slice(8))drop(p);
  },debug:()=>({chunks:parts.length,active:parts.filter(p=>p.mesh?.visible).length,cached:parts.filter(p=>p.mesh).length,pending,builds}),dispose(){parts.forEach(drop);geo.dispose();}};
}
