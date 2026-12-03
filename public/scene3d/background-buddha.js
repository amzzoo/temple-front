// #111: static, posed Tripo asset; independent of the interactive courtyard Buddha.
import * as THREE from '../vendor/three.module.min.js';
export const HEIGHT=99;
export function backgroundBuddhaSite(world){
  if(!world.blocks?.dais)return null; // no statue on the bamboo map
  const north=Math.min(...world.walk.map(p=>p[1]));
  return {x:0,z:north-74,y:2,height:HEIGHT};
}
export function parseBackgroundBuddha(buffer){
  const check=v=>{if(!v)throw new Error('Unexpected background Buddha GLB');};
  check(buffer.byteLength===338500);
  const d=new DataView(buffer),n=d.getUint32(12,true),start=28+n;
  check(d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===buffer.byteLength&&n===1708&&d.getUint32(16,true)===0x4e4f534a&&d.getUint32(24+n,true)===0x004e4942&&d.getUint32(20+n,true)===buffer.byteLength-start);
  const g=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
  check(g.nodes.length===1&&g.nodes[0].mesh===0&&g.meshes.length===1&&g.materials.length===1&&!g.skins&&!g.animations);
  const p=g.meshes[0].primitives[0];
  check(g.meshes[0].primitives.length===1&&(p.mode??4)===4&&p.indices===3&&p.material===0&&p.attributes.POSITION===0&&p.attributes.NORMAL===1&&p.attributes.TEXCOORD_0===2);
  function view(i,len){const v=g.bufferViews[i],o=v.byteOffset??0;check(v.buffer===0&&v.byteLength===len&&!v.byteStride&&Number.isInteger(o)&&o>=0&&start+o+len<=buffer.byteLength);return start+o;}
  function attr(i,count,width,component,type,T){const a=g.accessors[i];check(a.bufferView===i&&a.count===count&&a.componentType===component&&a.type===type&&!a.byteOffset&&!a.sparse&&!a.normalized);return new T(buffer,view(i,count*width*T.BYTES_PER_ELEMENT),count*width);}
  const position=attr(0,2784,3,5126,'VEC3',Float32Array),normal=attr(1,2784,3,5126,'VEC3',Float32Array),uv=attr(2,2784,2,5126,'VEC2',Float32Array),index=attr(3,13035,1,5123,'SCALAR',Uint16Array);
  check(position.every(Number.isFinite)&&normal.every(Number.isFinite)&&uv.every(Number.isFinite)&&index.every(i=>i<2784));
  check(g.images.length===1&&g.images[0].bufferView===4&&g.images[0].mimeType==='image/jpeg'&&g.textures[0].source===0);
  return {position,normal,uv,index,image:new Blob([new Uint8Array(buffer,view(4,221604),221604)],{type:'image/jpeg'})};
}
const modelURL=new URL('../models/background-buddha.glb',import.meta.url).href;
export function createBackgroundBuddha(scene,world,{fetchBytes=async()=>{const r=await fetch(modelURL);if(!r.ok)throw Error('background Buddha HTTP '+r.status);return r.arrayBuffer();},decode=b=>createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'})}={}){
  const site=backgroundBuddhaSite(world);let stopped=false,mesh=null,texture=null,bitmap=null,root=null,state=site?'loading':'absent';
  async function load(){
    try{
      const data=parseBackgroundBuddha(await fetchBytes());if(stopped)return;
      const image=await decode(data.image);if(stopped){image.close?.();return;}
      bitmap=image;texture=new THREE.Texture(image);texture.flipY=false;texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(data.position,3));g.setAttribute('normal',new THREE.BufferAttribute(data.normal,3));g.setAttribute('uv',new THREE.BufferAttribute(data.uv,2));g.setIndex(new THREE.BufferAttribute(data.index,1));
      g.computeBoundingBox();const b=g.boundingBox,scale=site.height/(b.max.y-b.min.y);
      mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:texture,roughness:.9,metalness:0,side:THREE.DoubleSide}));
      mesh.scale.setScalar(scale);mesh.position.y=site.y-b.min.y*scale;
      root=new THREE.Group();root.name='background-buddha';root.position.set(site.x,0,site.z);root.add(mesh);
      // The existing horizon supplies terrain; these tapered stone courses ground the statue.
      const stone=new THREE.MeshLambertMaterial({color:0x776e58});
      const bottom=new THREE.Mesh(new THREE.CylinderGeometry(25,31,1,32),stone);bottom.position.y=0.5;root.add(bottom);
      const top=new THREE.Mesh(new THREE.CylinderGeometry(18,23,1,32),stone);top.position.y=1.5;root.add(top);
      // No giant shadow map contribution; ordinary fog and local daylight remain unchanged.
      scene.add(root);state='ready';
    }catch(e){release();if(!stopped){state='failed';console.warn('[background-buddha]',e);}}
  }
  function release(){if(root){scene.remove(root);const mats=new Set();root.traverse(o=>{o.geometry?.dispose();if(o.material)mats.add(o.material);});mats.forEach(m=>m.dispose());root=null;mesh=null;}else if(mesh){mesh.geometry.dispose();mesh.material.dispose();mesh=null;}texture?.dispose();texture=null;bitmap?.close?.();bitmap=null;}
  if(site)void load();
  return {debug:()=>state,dispose(){if(stopped)return;stopped=true;release();}};
}
