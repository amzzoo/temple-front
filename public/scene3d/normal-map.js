import * as THREE from '../vendor/three.module.min.js';
// 由程序高度场求差分，不把亮度近似冒充扫描材质。
export function normalMap(height,n){
  const bytes=new Uint8Array(n*n*4),at=(x,y)=>height[((y+n)%n)*n+(x+n)%n];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=(at(x+1,y)-at(x-1,y))*3,dy=(at(x,y+1)-at(x,y-1))*3,len=Math.hypot(dx,dy,1),i=(y*n+x)*4;
    bytes[i]=128-127*dx/len;bytes[i+1]=128+127*dy/len;bytes[i+2]=128+127/len;bytes[i+3]=255;}
  const t=new THREE.DataTexture(bytes,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
