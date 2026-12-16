import * as THREE from '../vendor/three.module.min.js';
import {bounds,seeded,inPolygon} from './effects-config.js';
import {AXIS,lecturePaved} from './paving.js';
// 固定随机种子，分块实例化。密度变化重建；距离变化仅切可见性。
// clear：中轴两边留空的半宽。石板路（AXIS.road）和讲堂门前的铺石上不撒；草连夯土带（AXIS.earth，#73 第 2 步）也不长
export function scatterPoints(world,count,seed,clear=AXIS.road/2+.1){const random=seeded(seed),b=bounds(world.walk),out=[],blocks=Object.values(world.blocks).map(p=>bounds(p)),rooms=Object.values(world.regions||{});
 for(let i=0;i<count*12&&out.length<count;i++){const x=b.x0+random()*(b.x1-b.x0),z=b.z0+random()*(b.z1-b.z0);
  if(Math.abs(x)<clear||!inPolygon(x,z,world.walk)||blocks.some(p=>x>p.x0-.3&&x<p.x1+.3&&z>p.z0-.3&&z<p.z1+.3)||rooms.some(r=>inPolygon(x,z,r.poly))||lecturePaved(x,z,world))continue;
  out.push({x,z,scale:.6+random()*.8,angle:random()*Math.PI*2});
 }return out;}
export function createScatter(scene,world,kind,options,heightAt=()=>0){
 const grass=kind==='grass',stone=kind==='gravel',seed=grass?734:stone?735:736;
 const geo=grass?new THREE.ConeGeometry(.09,.3,3):stone?new THREE.IcosahedronGeometry(.055,0):new THREE.PlaneGeometry(.09,.22);
 if(!grass&&!stone)geo.rotateX(-Math.PI/2);
 const mat=new THREE.MeshLambertMaterial({color:grass?0x657440:stone?0xa59b83:0x9a693e,side:THREE.DoubleSide});const meshes=[];
 function clear(){for(const m of meshes){scene.remove(m);m.dispose();}meshes.length=0;}
 function configure(o){clear();options=o;if(!o.on)return;
  const buckets=new Map();for(const p of scatterPoints(world,Math.round(1600*o.density),seed,grass?AXIS.earth/2:undefined)){const key=Math.floor(p.x/16)+':'+Math.floor(p.z/16);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(p);}
  const obj=new THREE.Object3D();for(const list of buckets.values()){const mesh=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((p,i)=>{obj.position.set(p.x,heightAt(p.x,p.z)+(grass?.16:p.scale*.025+.025),p.z);obj.rotation.set(0,p.angle,0);obj.scale.setScalar(p.scale);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);});mesh.computeBoundingSphere();scene.add(mesh);meshes.push(mesh);}
 }configure(options);
 return {configure,update(eye){for(const m of meshes)m.visible=Math.hypot(m.boundingSphere.center.x-eye.x,m.boundingSphere.center.z-eye.z)<28+m.boundingSphere.radius;},debug:()=>({chunks:meshes.length,visible:meshes.filter(m=>m.visible).length,instances:meshes.reduce((n,m)=>n+m.count,0)}),dispose(){clear();geo.dispose();mat.dispose();}};
}
