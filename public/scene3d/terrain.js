import * as THREE from '../vendor/three.module.min.js';
import {seeded} from './effects-config.js';
// 宏观泥土/苔草混合与细粒变化烘进一张小纹理，不在每个像素做多路采样。
export function terrainTexture(){
  const n=128,data=new Uint8Array(n*n*4),random=seeded(731);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const f=(Math.sin(x/n*Math.PI*6+Math.sin(y/n*Math.PI*4)*2)+Math.sin(y/n*Math.PI*6-x/n*Math.PI*4))*.18+.5,j=(random()-.5)*.09,i=(y*n+x)*4;
    data[i]=(0.57-f*.08+j)*255;data[i+1]=(0.52-f*.015+j)*255;data[i+2]=(0.40-f*.08+j)*255;data[i+3]=255;}
  const t=new THREE.DataTexture(data,n,n);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
