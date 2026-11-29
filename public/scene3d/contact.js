import * as THREE from '../vendor/three.module.min.js';
import {bounds} from './effects-config.js';
// 接触阴影是柔边贴地平面，不伪称实时遮挡或光线追踪。
export function createContact(scene,world,heightAt=()=>0){
 const n=32,bytes=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const d=Math.max(Math.abs(x/(n-1)*2-1),Math.abs(y/(n-1)*2-1)),i=(y*n+x)*4;bytes.set([40,28,19,Math.round((1-d)**2*230)],i);}
 const tex=new THREE.DataTexture(bytes,n,n);tex.needsUpdate=true;tex.magFilter=THREE.LinearFilter;
 const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 const geo=new THREE.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2);const rects=Object.values(world.blocks).map(bounds);
 const fixed=new THREE.InstancedMesh(geo,mat,rects.length),obj=new THREE.Object3D();
 rects.forEach((b,i)=>{obj.position.set((b.x0+b.x1)/2,.04,(b.z0+b.z1)/2);obj.scale.set(b.x1-b.x0+.8,1,b.z1-b.z0+.8);obj.updateMatrix();fixed.setMatrixAt(i,obj.matrix);});fixed.computeBoundingSphere();scene.add(fixed);
 let people=null,capacity=0;
 return {update(options,positions){fixed.visible=options.on;mat.opacity=options.strength;
   if(!options.on){if(people)people.visible=false;return;}
   if(positions.length>capacity){if(people){scene.remove(people);people.dispose();}capacity=Math.max(16,positions.length);people=new THREE.InstancedMesh(geo,mat,capacity);people.frustumCulled=false;scene.add(people);}
   if(people){people.visible=positions.length>0;people.count=positions.length;positions.forEach((p,i)=>{obj.position.set(p.x,heightAt(p.x,p.z)+.045,p.z);obj.scale.set(1.5,1,1.2);obj.updateMatrix();people.setMatrixAt(i,obj.matrix);});people.instanceMatrix.needsUpdate=true;}
  },debug:()=>({people:people?.visible?people.count:0}),dispose(){for(const m of [fixed,people])if(m){scene.remove(m);m.dispose();}geo.dispose();mat.dispose();tex.dispose();}};
}
