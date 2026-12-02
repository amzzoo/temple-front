import * as THREE from '../vendor/three.module.min.js';
import {VAT,MONK_TONE_GLSL} from './monk-vat.js';
import {MONK_ATLAS, MONK_FRAMES, patchMonkFade, sampleMonkAnimation} from './monk-lod.js';

export const ATLAS_URL=new URL('../models/monk-impostor-atlas.webp',import.meta.url).href; // 相对这个模块（#301）
// 半解析度的图集（amzzoo/temple#481）：前台画质选项"远景人物图集：一半"（monkAtlas.scale 0.5），一格 96 → 48 像素，首访少下载。
// 格子的排法（几行几列）不变，只是每格小一半；画在画面上的大小照完整那张的格子算（sizeCell），远景人物不会变小。
export const ATLAS_SCALES=[1,.5];
const halves=new WeakMap();
export function atlasFormat(format=MONK_ATLAS,scale=1){
  if(scale!==.5)return format;
  let half=halves.get(format);
  if(!half){
    half=Object.freeze({...format,width:format.width/2,height:format.height/2,cell:format.cell/2,sizeCell:format.sizeCell??format.cell});
    halves.set(format,half);
  }
  return half;
}
export const atlasUrl=(variant,scale=1)=>new URL('../models/'+(variant?.prefix??'monk')+'-impostor-atlas'+(scale===.5?'-half':'')+'.webp',import.meta.url).href;

export function impostorCell(clip, yaw, dx, dy, dz, manifest=MONK_FRAMES) {
  const action=manifest.vat.clips.find(row=>row.start===clip[0]);
  const relativeYaw=Math.atan2(dx,dz)-yaw;
  const elevation=Math.atan2(dy,Math.hypot(dx,dz))*180/Math.PI;
  const divisor=manifest!==MONK_FRAMES&&action.oneShot?Math.max(1,clip[1]-1):clip[1];
  return sampleMonkAnimation(manifest,action.name,clip[2]/divisor,{relativeYaw,elevation});
}

export function patchImpostor(vertex, fragment, atlasFormat=MONK_ATLAS, scale=VAT.scale) {
  const {cell,width,height,originY=84,lowOrigin}=atlasFormat,sizeCell=atlasFormat.sizeCell??cell;
  // 脚底锚点（monk-lod.js MONK_ATLAS）：照完整格子的像素换成方片的比例，一半解析度也一样；V34 那几行锚点低一点
  const lift=y=>String(y/sizeCell-.5);
  const groundY=lowOrigin?`(aCell.y >= ${lowOrigin.row}. ? ${lift(lowOrigin.originY)} : ${lift(originY)})`:lift(originY);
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
  mvPosition.xy += vec2(position.x, position.y + ${groundY}) * ${scale * sizeCell / 75};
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
// scale：1 完整、0.5 一半（#481）；两种解析度各自下载、各自快取，检查的是那一种的大小
export function loadMonkAtlas(loadImage=defaultLoad, variant, scale=1){
  const format=atlasFormat(variant?.atlas??MONK_ATLAS,scale);
  const url=atlasUrl(variant,scale);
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

export function createMonkImpostors(scene, loadImage=defaultLoad, onDraw, variant, scale=1) {
  const manifest=variant??MONK_FRAMES;
  let format=atlasFormat(manifest.atlas,scale),epoch=0;
  const matrix=new THREE.Matrix4();
  const toneUniform={value:new THREE.Vector3(1,1,1)};
  let state='idle',mesh,material,atlas,capacity=0,count=0;
  // 放掉 GPU 上的网格、材质、贴图（下载的快取留着，换回来不用再下载）
  function release(){
    if(mesh){scene.remove(mesh);mesh.dispose();mesh.geometry.dispose();mesh=null;capacity=0;}
    material?.dispose();atlas?.dispose();material=atlas=null;
  }
  async function load(){
    if(state!=='idle')return;
    state='loading';
    const mine=epoch,fmt=format;
    try{
      const texture=await loadMonkAtlas(loadImage,variant,scale);
      if(state==='disposed'||mine!==epoch)return; // 载入中被拆掉了（#414），或换了解析度（#481）：这一份不用
      atlas=texture;
      material=new THREE.MeshBasicMaterial({map:atlas,alphaTest:.40,toneMapped:false});
      material.onBeforeCompile=shader=>{
        shader.uniforms.monkTintColor=toneUniform;
        const {vertex,fragment}=patchImpostor(shader.vertexShader,shader.fragmentShader,fmt,variant?.vat.scale??VAT.scale);
        shader.vertexShader=vertex;shader.fragmentShader=fragment;
      };
      material.customProgramCacheKey=()=>'monk-atlas-lod-env1-'+(variant?.prefix??'original')+'-'+fmt.cell; // 格子大小写死在着色器里
      state='ready';
    }catch(error){
      if(state==='disposed'||mine!==epoch)return;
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
    dispose(){state='disposed';release();},
    // 换解析度（#481，前台画质选项马上生效）：旧的材质和贴图整组放掉、回到没载入的样子（照旧画 VAT / 替身），
    // 下一次远处有人时载入新的那张；材质、格子大小、贴图一定是同一种解析度，不会画错格、拉长
    setScale(next){
      if(next===scale||state==='disposed')return;
      scale=next;format=atlasFormat(manifest.atlas,scale);epoch++;release();state='idle';count=0;
    },
    get scale(){return scale;},
    get format(){return format;},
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
