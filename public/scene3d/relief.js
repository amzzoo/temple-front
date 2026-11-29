import * as THREE from '../vendor/three.module.min.js';
import {subdivide} from './height.js';
// 地势起伏（#73）的 three.js 部分：地面切细后照 heightAt 抬高；其他贴地的几何（石板路）整份照同一个高度抬高。
// 法线用高度的斜率算（不是每个三角形各算各的），起伏看起来是圆滑的。
export const GROUND_EDGE = 1.5; // 地面三角形最长边（米）：约 2 万个三角形
export function reliefNormal(at,x,z,e=.5){const dx=(at(x+e,z)-at(x-e,z))/(2*e),dz=(at(x,z+e)-at(x,z-e))/(2*e),l=Math.hypot(dx,1,dz);return [-dx/l,1/l,-dz/l];}
// flat：平放在 y = 0 的地面（ShapeGeometry 转平的）。relief 关掉就回传它本身
export function reliefGround(flat,relief){
 if(!relief.on)return flat;
 const src=flat.index?flat.toNonIndexed():flat,pos=subdivide(src.attributes.position.array,GROUND_EDGE),normal=new Float32Array(pos.length);
 if(src!==flat)src.dispose();
 for(let i=0;i<pos.length;i+=3){const x=pos[i],z=pos[i+2];pos[i+1]=relief.at(x,z);normal.set(reliefNormal(relief.at,x,z),i);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(normal,3));
 g.computeBoundingSphere();g.computeBoundingBox();return g;
}
// 贴地的几何（世界坐标、平放在 y ≈ 0）整份照高度抬高：每个顶点加上它那里的高度
export function lift(g,at){const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+at(p.getX(i),p.getZ(i)));p.needsUpdate=true;g.computeBoundingSphere();g.computeBoundingBox?.();return g;}
