import * as THREE from '../vendor/three.module.min.js';
import {bounds} from './effects-config.js';
// 砖为约 28×10 厘米。最多一段同步构建/帧，另设时间预算；远处保留原墙。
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
 function drop(p){if(!p.mesh)return;scene.remove(p.mesh);p.mesh.dispose();p.mesh=null;}
 function build(p){const records=[],width=.28,rowH=.10,thick=p.axis?p.b.z1-p.b.z0-.18:p.b.x1-p.b.x0-.18,rows=Math.floor(p.h/rowH);
  for(let row=0;row<rows;row++){const shift=row%2?width/2:0,first=Math.floor((p.start+shift)/width);
   for(let j=first;j*width-shift<p.end;j++){const lo=Math.max(0,j*width-shift,p.start),hi=Math.min(p.len,(j+1)*width-shift,p.end);if(hi-lo<.02)continue;const at=(lo+hi)/2;
    records.push([p.axis?p.b.x0+at:(p.b.x0+p.b.x1)/2,(row+.5)*rowH,p.axis?(p.b.z0+p.b.z1)/2:p.b.z0+at,p.axis?hi-lo-.01:thick,rowH-.008,p.axis?thick:hi-lo-.01]);}}
  const m=new THREE.InstancedMesh(geo,material,records.length);
  m.receiveShadow=true;
  records.forEach(([x,y,z,w,h,d],i)=>{matrix.position.set(x,y,z);matrix.scale.set(w,h,d);matrix.updateMatrix();m.setMatrixAt(i,matrix.matrix);color.setHex(0x9c5038).multiplyScalar(1+variation*(((i*13)%17)/16-.5));m.setColorAt(i,color);});
  m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();scene.add(m);p.mesh=m;builds++;
 }
 return {update(eye,options,colorVariation=.18,view=null){if(colorVariation!==variation){variation=colorVariation;for(const p of parts)if(p.mesh){for(let i=0;i<p.mesh.count;i++){color.setHex(0x9c5038).multiplyScalar(1+variation*(((i*13)%17)/16-.5));p.mesh.setColorAt(i,color);}p.mesh.instanceColor.needsUpdate=true;}}const now=performance.now(),chosen=options.on?selectChunks(parts,eye,options.distance,24,view):[],wanted=new Set(chosen),start=performance.now();let built=0;pending=0;
   for(const p of parts)if(p.mesh&&!wanted.has(p)){p.mesh.visible=false;if(!options.on||now-p.last>8000)drop(p);}
   for(const p of chosen){if(!p.mesh){if(built||performance.now()-start>2){pending++;continue;}build(p);built++;}p.mesh.visible=true;p.last=now;}
   const cached=parts.filter(p=>p.mesh&&!p.mesh.visible).sort((a,b)=>b.last-a.last);for(const p of cached.slice(8))drop(p);
  },debug:()=>({chunks:parts.length,active:parts.filter(p=>p.mesh?.visible).length,cached:parts.filter(p=>p.mesh).length,pending,builds}),dispose(){parts.forEach(drop);geo.dispose();}};
}
