import * as THREE from '../vendor/three.module.min.js';
import {normalMap} from './normal-map.js';
import {terrainTexture} from './terrain.js';
import {seeded} from './effects-config.js';
import {createPhotoTextures} from './photo-textures.js';
import {tilingUniforms,configureTiling,patchTiling} from './ground-tiling.js';
import {patchPbrDistance} from './pbr-distance.js';
import {weatheringUniforms,configureWeathering,patchWeathering} from './weathering.js';
import {patchLampLight} from './lamp-light.js';
import {groundMixUniforms,configureGroundMix,patchGroundMix} from './ground-mix.js';
import {brickToneUniforms,configureBrickTone,patchBrickTone,contrasted,linearMean,PHOTO_BRICK_MEAN,BRICK_NORMAL_RATIO} from './brick-tone.js';
// UV repeat counts account for the scene's UV units and the physical tile sizes.
const photoRepeat={brick:[.56/2.5,.4/2.5],ground:[2.5,2.5],stone:[1/1.53,1/1.53],paving:[1/1.8,1/1.8],wood:[1,1]};
// 世界坐标的米制 UV，整面墙合并后砖缝仍连续。
export function worldUV(g,scale=1,scaleV=scale){const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));uv[i*2]=(y>=Math.max(x,z)?p.getX(i):x>z?p.getZ(i):p.getX(i))/scale;uv[i*2+1]=(y>=Math.max(x,z)?p.getZ(i):p.getY(i))/scaleV;}
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g;
}
// lampLight：远处灯火照明的 uniform（lamp-light.js，#74）；有就加进每一种材质（同一组 uniform，每帧只改数字）
export function createSurfaces(maxAnisotropy=1, loadImage=null, reportPhotos, stageTexture=texture=>texture, lampLight=null){
  const n=128,r=seeded(73),height=new Float32Array(n*n),pixels=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const row=Math.floor(y/32),xx=(x+(row%2)*32)%64,seam=xx<2||y%32<2,h=seam?.18:.75+r()*.12,i=y*n+x;height[i]=h;const v=seam?.65:.94+r()*.06;pixels.set([v*255,v*255,v*255,255],i*4);}
  const brick=new THREE.DataTexture(pixels,n,n);
  brick.colorSpace=THREE.SRGBColorSpace;
  brick.wrapS=brick.wrapT=THREE.RepeatWrapping;
  brick.generateMipmaps=true;
  brick.minFilter=THREE.LinearMipmapLinearFilter;
  brick.magFilter=THREE.LinearFilter;
  brick.needsUpdate=true;
  const normal=normalMap(height,n),grain=normalMap(Float32Array.from({length:n*n},()=>.5+r()*.1),n),terrain=terrainTexture(),mats=new Map();
  const textures=[brick,normal,grain,terrain],tiling=tilingUniforms();
  const pbrRange={value:24},weather=weatheringUniforms(),groundMix=groundMixUniforms(),brickTone=brickToneUniforms(),brickMean=linearMean(pixels);
  let options;
  function anisotropy(){
    return options.anisotropy.on?Math.min(maxAnisotropy,Math.round(options.anisotropy.samples)):1;
  }
  const photos=loadImage && createPhotoTextures(async (url, channel, kind) => {
    const texture=await loadImage(url);
    if(channel==='color')texture.colorSpace=THREE.SRGBColorSpace;
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.repeat.set(...photoRepeat[kind]);
    texture.anisotropy=anisotropy();texture.needsUpdate=true;
    return stageTexture(texture);
  }, apply, reportPhotos);
  function material(kind='stone'){
    if(!mats.has(kind)){
      const m=new THREE.MeshStandardMaterial({vertexColors:kind!=='ground',roughness:.94,metalness:0,color:kind==='ground'?0xb8ad93:0xffffff});
      const ground=kind==='ground',brickish=kind==='brick'||kind==='brickDetail';
      m.onBeforeCompile=shader=>{
        shader.uniforms.jsPbrRange=pbrRange;
        if(ground){
          Object.assign(shader.uniforms,tiling);
          patchTiling(shader,'#include <normal_fragment_maps>');
          Object.assign(shader.uniforms,groundMix);patchGroundMix(shader); // 地面多材质（#74）：开关、强度只改 uniform
        }
        patchPbrDistance(shader,THREE.ShaderChunk,ground);
        if(!ground){Object.assign(shader.uniforms,weather);patchWeathering(shader);} // 墙脚风化、青苔（#74）：开关、强度只改 uniform，不重新编译
        if(brickish){Object.assign(shader.uniforms,brickTone);patchBrickTone(shader,THREE.ShaderChunk);} // 砖墙色图对比、大范围色差（#74 墙面 B）
        if(lampLight)patchLampLight(shader,lampLight); // 远处灯火照到地面、墙壁的暖光（#74）
      };
      const key=(ground?'temple-ground-pbr-mix':brickish?'temple-pbr-weather-brick':'temple-pbr-weather')+(lampLight?'-lamp':'');
      m.customProgramCacheKey=()=>key;
      mats.set(kind,m);
      if(options)apply();
    }
    return mats.get(kind);
  }
  function apply(){
    const samples=anisotropy();
    function filterTexture(texture) {
      if(!texture || texture.anisotropy===samples)return;
      texture.anisotropy=samples;
      texture.needsUpdate=true;
    }
    for(const texture of textures)filterTexture(texture);
    configureTiling(tiling,options);
    pbrRange.value=options.pbr.on?options.pbr.distance:0;
    configureWeathering(weather,options);configureGroundMix(groundMix,options);configureBrickTone(brickTone,options);
    const colorMap=kind=>{
      const showColor=kind==='ground' ? options.terrain.on : kind!=='brick'||options.bricks.on;
      const procedural=kind==='brick'?brick:kind==='ground'?terrain:null;
      return showColor ? photos?.get(kind)?.color??procedural : null;
    };
    // 近处立体砖没有颜色贴图：底色乘上远处整面墙那张贴图（对比调过以后）的平均亮度，近远色调一致
    const brickMap=colorMap('brick'),detailTone=brickMap?contrasted(brickMap===brick?brickMean:PHOTO_BRICK_MEAN):1;
    for(const [kind,m] of mats){
      const photo=photos?.get(kind);
      const map=colorMap(kind);
      const allMaps=options.allMaps.on;
      // 近处立体砖照实验 C：只有几何、每块砖的颜色和大范围色差，不加法线贴图
      const normalMap=allMaps&&options.normals.on&&kind!=='brickDetail' ? photo?.normal??(kind==='brick'?normal:grain) : null;
      const aoMap=allMaps?photo?.ao??null:null;
      const roughnessMap=allMaps?photo?.rough??null:null;
      for(const texture of [map,normalMap,aoMap,roughnessMap])filterTexture(texture);
      const flatShading=!options.smooth.on;
      if(m.map!==map||m.normalMap!==normalMap||m.aoMap!==aoMap||m.roughnessMap!==roughnessMap||m.flatShading!==flatShading){
        Object.assign(m,{map,normalMap,aoMap,roughnessMap,flatShading});
        m.needsUpdate=true;
      }
      m.normalScale.setScalar(options.normals.strength*(kind==='brick'?BRICK_NORMAL_RATIO:1));
      if(kind==='brickDetail')m.color.setScalar(detailTone);
      m.aoMapIntensity=.65;
      if(kind==='ground')m.color.setScalar(options.terrain.on?1-options.terrain.strength*.3:.67);
    }
  }
  function configure(next,loadPhotos=true){
    options=next;
    photos?.setEnabled(loadPhotos&&next.photo.on);
    apply();
  }
  return {material,configure,dispose(){
    photos?.setEnabled(false);
    for(const m of mats.values())m.dispose();
    for(const t of textures)t.dispose();
  }};
}
