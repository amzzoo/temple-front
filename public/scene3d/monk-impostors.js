import * as THREE from '../vendor/three.module.min.js';
import {VAT,MONK_TONE_GLSL} from './monk-vat.js';
import {MONK_ATLAS, MONK_FRAMES, patchMonkFade, sampleMonkAnimation} from './monk-lod.js';

export const ATLAS_URL=new URL('../models/monk-impostor-atlas.webp',import.meta.url).href; // 相对这个模块（#301）

export function impostorCell(clip, yaw, dx, dy, dz, manifest=MONK_FRAMES) {
  const action=manifest.vat.clips.find(row=>row.start===clip[0]);
  const relativeYaw=Math.atan2(dx,dz)-yaw;
  const elevation=Math.atan2(dy,Math.hypot(dx,dz))*180/Math.PI;
  const divisor=manifest!==MONK_FRAMES&&action.oneShot?Math.max(1,clip[1]-1):clip[1];
  return sampleMonkAnimation(manifest,action.name,clip[2]/divisor,{relativeYaw,elevation});
}

export function patchImpostor(vertex, fragment, atlasFormat=MONK_ATLAS, scale=VAT.scale) {
  const {cell,width,height}=atlasFormat;
  vertex=vertex.replace('void main() {', `
attribute vec2 aCell;
attribute vec3 aFade;
varying vec2 vMonkFade;
varying float vMonkTint;
void main() {
  vMonkFade = aFade.xy;
  vMonkTint = aFade.z;
`).replace('#include <uv_vertex>',`#include <uv_vertex>
  vec2 corner = vec2(position.x + .5, .5 - position.y);
  vMapUv = (aCell * ${cell}. + .5 + corner * ${cell-1}.) / vec2(${width}.,${height}.);
`).replace('#include <project_vertex>',`
  vec4 mvPosition = modelViewMatrix * instanceMatrix[3];
  mvPosition.xy += vec2(position.x, position.y + .375) * ${scale * cell / 75};
  gl_Position = projectionMatrix * mvPosition;
`);
  fragment=patchMonkFade(fragment,false)
    .replace('void main() {',MONK_TONE_GLSL+'varying float vMonkTint;\nvoid main() {')
    .replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb = monkTone(diffuseColor.rgb) * vMonkTint;');
  return {vertex,fragment};
}

// 远景人物和远处人群（amzzoo/temple#333 第 3 步）共用同一张图集：同一个载入函数只下载、上传一次；R5：先叫一次就是预载
const defaultLoad=url=>new THREE.TextureLoader().loadAsync(url);
const atlasLoads=new WeakMap();
export function loadMonkAtlas(loadImage=defaultLoad, variant){
  const format=variant?.atlas??MONK_ATLAS;
  const url=variant?new URL("../models/"+variant.prefix+"-impostor-atlas.webp",import.meta.url).href:ATLAS_URL;
  let cache=atlasLoads.get(loadImage);if(!cache){cache=new Map();atlasLoads.set(loadImage,cache);}
  let p=cache.get(url);
  if(!p){
    p=Promise.resolve().then(()=>loadImage(url)).then(image=>{
      if(image.image?.width!==format.width||image.image?.height!==format.height){
        image.dispose?.();throw new Error('Monk atlas dimensions');
      }
      image.flipY=false;image.colorSpace=THREE.SRGBColorSpace;
      image.generateMipmaps=false;image.minFilter=THREE.LinearFilter;image.needsUpdate=true;
      return image;
    });
    cache.set(url,p);
  }
  return p;
}

export function createMonkImpostors(scene, loadImage=defaultLoad, onDraw, variant) {
  const manifest=variant??MONK_FRAMES,format=manifest.atlas;
  const matrix=new THREE.Matrix4();
  const toneUniform={value:new THREE.Vector3(1,1,1)};
  let state='idle',mesh,material,atlas,capacity=0,count=0;
  async function load(){
    if(state!=='idle')return;
    state='loading';
    try{
      atlas=await loadMonkAtlas(loadImage,variant);
      if(state==='disposed')return; // 载入中被拆掉了（#414）
      material=new THREE.MeshBasicMaterial({map:atlas,alphaTest:.40,toneMapped:false});
      material.onBeforeCompile=shader=>{
        shader.uniforms.monkTintColor=toneUniform;
        const {vertex,fragment}=patchImpostor(shader.vertexShader,shader.fragmentShader,format,variant?.vat.scale??VAT.scale);
        shader.vertexShader=vertex;shader.fragmentShader=fragment;
      };
      material.customProgramCacheKey=()=>'monk-atlas-lod-env1-'+(variant?.prefix??'original');
      state='ready';
    }catch(error){
      state='failed';console.warn('人物远景贴图载入失败，保留 VAT 和程序人物',error);
    }
  }
  function grow(size){
    if(size<=capacity)return;
    if(mesh){scene.remove(mesh);mesh.dispose();mesh.geometry.dispose();}
    capacity=Math.max(64,2**Math.ceil(Math.log2(size)));
    const geometry=new THREE.PlaneGeometry(1,1);
    geometry.setAttribute('aCell',new THREE.InstancedBufferAttribute(new Float32Array(capacity*2),2).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('aFade',new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage));
    mesh=new THREE.InstancedMesh(geometry,material,capacity);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.name=variant?variant.prefix+'-impostors':'monk-impostors';mesh.frustumCulled=false;scene.add(mesh);
    if(onDraw)mesh.onAfterRender=()=>onDraw(mesh.count);
  }
  return {
    load,
    // 拆掉（#414 换地图）：图集是整页共用的（loadMonkAtlas 有快取），这里只放掉 GPU 上那份，下一个画面用到会再上传、不用再下载
    dispose(){state='disposed';if(mesh){scene.remove(mesh);mesh.dispose();mesh.geometry.dispose();mesh=null;}material?.dispose();atlas?.dispose();},
    get ready(){return state==='ready';},
    get count(){return count;},
    get state(){return state;},
    draw(entries,eye,brightness,light){
      count=state==='ready'?entries.length:0;
      if(!count){if(mesh)mesh.count=0;return;}
      grow(count);
      const cell=mesh.geometry.getAttribute('aCell'),fade=mesh.geometry.getAttribute('aFade');
      material.color.setScalar(brightness);
      toneUniform.value.fromArray(light?.tint??[1,1,1]);
      for(const [i,{actor,coverage}] of entries.entries()){
        const {x,y,z,yaw,clip,opacity,tint}=actor;
        const frame=impostorCell(clip,actor.heading??yaw,eye.x-x,eye.y-y,eye.z-z,manifest);
        cell.setXY(i,frame.col,frame.row);
        fade.setXYZ(i,opacity,coverage+1,tint);
        mesh.setMatrixAt(i,matrix.makeTranslation(x,y,z));
      }
      mesh.count=count;
      for(const attr of [mesh.instanceMatrix,cell,fade]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,count*attr.itemSize);attr.needsUpdate=true;
      }
    },
  };
}
