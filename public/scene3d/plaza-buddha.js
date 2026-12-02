// #102: intentionally limited to the single uncompressed Tripo GLB checked by audit.mjs.
// Not a general GLTFLoader. No external resources, no animation or extra scene nodes.
import * as THREE from '../vendor/three.module.min.js';
const URL_MODEL=new URL('../models/plaza-buddha.glb',import.meta.url).href;
export const BUDDHA_HEIGHT=2.4;
// A small local reflection environment, not a skybox or a global scene light.
// The original metalness/roughness maps need reflected radiance, not just direct sun.
export function buddhaReflectionIntensity(day=1){
  return 0.12+1.68*Math.sqrt(THREE.MathUtils.clamp(day,0,1));
}
function createBuddhaEnvironment(){
  const w=128,h=64,pixels=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++){
    const latitude=((y+0.5)/h-0.5)*Math.PI,up=Math.sin(latitude),horizontal=Math.cos(latitude);
    for(let x=0;x<w;x++){
      const azimuth=((x+0.5)/w-0.5)*Math.PI*2;
      const dx=horizontal*Math.cos(azimuth),dz=horizontal*Math.sin(azimuth);
      // Broad neutral sky and two soft reflection sources; no hard mirror hotspot.
      const key=Math.max(0,0.55*dx+0.65*up+0.52*dz)**8;
      const fill=Math.max(0,-0.65*dx+0.52*up-0.55*dz)**5;
      const v=Math.min(1,0.13+0.43*Math.max(0,up)+0.17*horizontal+0.42*key+0.30*fill);
      const i=(y*w+x)*4;
      pixels[i]=Math.round(v*255);pixels[i+1]=Math.round(v*250);pixels[i+2]=Math.round(v*240);pixels[i+3]=255;
    }
  }
  const texture=new THREE.DataTexture(pixels,w,h,THREE.RGBAFormat);
  texture.mapping=THREE.EquirectangularReflectionMapping;
  texture.colorSpace=THREE.LinearSRGBColorSpace;
  texture.minFilter=texture.magFilter=THREE.LinearFilter;
  texture.wrapS=THREE.RepeatWrapping;texture.needsUpdate=true;
  return texture;
}
export function parsePlazaBuddha(buffer){
  const fail=()=>{throw new Error('Unexpected plaza Buddha GLB');};
  const require=(ok)=>{if(!ok)fail();};
  require(buffer.byteLength===1813064);
  const d=new DataView(buffer),n=d.getUint32(12,true),start=28+n;
  require(d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===buffer.byteLength);
  require(n===2160&&d.getUint32(16,true)===0x4e4f534a&&d.getUint32(24+n,true)===0x004e4942&&d.getUint32(20+n,true)===buffer.byteLength-start);
  const g=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
  require(g.meshes?.length===1&&g.nodes?.length===1&&g.nodes[0].mesh===0&&g.materials?.length===1&&!g.extensionsRequired?.length);
  const p=g.meshes[0].primitives[0];
  require(g.meshes[0].primitives.length===1&&p.indices===3&&p.material===0&&(p.mode??4)===4&&p.attributes.POSITION===0&&p.attributes.NORMAL===1&&p.attributes.TEXCOORD_0===2);
  const view=(i,length)=>{
    const b=g.bufferViews[i],off=b.byteOffset??0;
    require(b.buffer===0&&b.byteLength===length&&Number.isInteger(off)&&off>=0&&start+off+length<=buffer.byteLength&&!b.byteStride);
    return start+off;
  };
  const attr=(i,count,width,component,type,ArrayType)=>{
    const a=g.accessors[i];
    require(a.bufferView===i&&a.count===count&&a.componentType===component&&a.type===type&&!a.byteOffset&&!a.sparse&&!a.normalized);
    return new ArrayType(buffer,view(i,count*width*ArrayType.BYTES_PER_ELEMENT),count*width);
  };
  const position=attr(0,3134,3,5126,'VEC3',Float32Array);
  const normal=attr(1,3134,3,5126,'VEC3',Float32Array);
  const uv=attr(2,3134,2,5126,'VEC2',Float32Array);
  const index=attr(3,16272,1,5123,'SCALAR',Uint16Array);
  require(position.every(Number.isFinite)&&normal.every(Number.isFinite)&&uv.every(Number.isFinite)&&index.every(i=>i<3134));
  const m=g.materials[0];
  require(m.doubleSided===true&&m.normalTexture.index===0&&m.pbrMetallicRoughness.baseColorTexture.index===1&&m.pbrMetallicRoughness.metallicRoughnessTexture.index===2);
  const images=[213280,300292,1164471].map((len,i)=>{
    const image=g.images[i],mime=i===2?'image/png':'image/jpeg';
    require(g.textures[i].source===i&&image.bufferView===i+4&&image.mimeType===mime);
    return new Blob([new Uint8Array(buffer,view(i+4,len),len)],{type:mime});
  });
  return {position,normal,uv,index,images};
}
export async function loadPlazaBuddha({fetchBytes=async url=>{
  const r=await fetch(url);if(!r.ok)throw new Error('plaza-buddha HTTP '+r.status);return r.arrayBuffer();
},decode=blob=>createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'})}={}){
  const data=parsePlazaBuddha(await fetchBytes(URL_MODEL));
  const results=await Promise.allSettled(data.images.map(blob=>Promise.resolve().then(()=>decode(blob))));
  const bitmaps=results.filter(r=>r.status==='fulfilled').map(r=>r.value);
  const failed=results.find(r=>r.status==='rejected');
  if(failed){bitmaps.forEach(b=>b.close?.());throw failed.reason;}
  const maps=[];let geometry,material,environment,reflectionTarget,disposed=false;
  const dispose=()=>{if(disposed)return;disposed=true;geometry?.dispose();material?.dispose();reflectionTarget?.dispose();environment?.dispose();maps.forEach(t=>t.dispose());bitmaps.forEach(b=>b.close?.());};
  try{
    for(let i=0;i<bitmaps.length;i++){
      const t=new THREE.Texture(bitmaps[i]);t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;
      t.colorSpace=i===1?THREE.SRGBColorSpace:THREE.NoColorSpace;t.needsUpdate=true;maps.push(t);
    }
    geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(data.position,3));
    geometry.setAttribute('normal',new THREE.BufferAttribute(data.normal,3));
    geometry.setAttribute('uv',new THREE.BufferAttribute(data.uv,2));
    geometry.setIndex(new THREE.BufferAttribute(data.index,1));
    geometry.computeBoundingSphere();
    environment=createBuddhaEnvironment();
    material=new THREE.MeshStandardMaterial({envMap:environment,envMapIntensity:buddhaReflectionIntensity(),map:maps[1],normalMap:maps[0],roughnessMap:maps[2],metalnessMap:maps[2],roughness:1,metalness:1,side:THREE.DoubleSide});
    const mesh=new THREE.Mesh(geometry,material);mesh.name='plaza-buddha-mesh';mesh.scale.setScalar(BUDDHA_HEIGHT);mesh.castShadow=true;mesh.receiveShadow=true;
    return {mesh,dispose,setLight:day=>{material.envMapIntensity=buddhaReflectionIntensity(day);},
      // Own the filtered render target explicitly. The renderer's implicit PMREM
      // cache retains scratch geometries/textures across map changes.
      prepareReflection(renderer,makeGenerator=r=>new THREE.PMREMGenerator(r)){
        if(disposed||reflectionTarget)return;
        const generator=makeGenerator(renderer);
        try{
          reflectionTarget=generator.fromEquirectangular(environment);
          material.envMap=reflectionTarget.texture;material.needsUpdate=true;
        }finally{generator.dispose();}
      }};
  }catch(e){dispose();throw e;}
}
