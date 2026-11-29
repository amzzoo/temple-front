import * as THREE from '../vendor/three.module.min.js';
import {bounds, seeded} from './effects-config.js';

const RINGS = [0, 12, 35, 65, 100, 150, 215, 290];
const RING_POINTS = 64;
const EDGE_Y = -0.008;

// The prototype's outer terrain starts at its original scale, or farther out
// when the authoritative courtyard map needs more room.
export function horizonBounds(world) {
  const {x0,x1,z0,z1}=bounds(world.walk);
  return {
    x:(x0+x1)/2, z:(z0+z1)/2,
    width:Math.max(100,(x1-x0)/2+12),
    depth:Math.max(125,(z1-z0)/2+12),
  };
}

function distantHeight(x,z,{width,depth}) {
  const distance=Math.hypot(Math.max(Math.abs(x)-width,0),Math.max(Math.abs(z)-depth,0));
  const t=Math.min(1,distance/55), easing=t*t*(3-2*t);
  const ridge=.5+.5*Math.sin(x*.024+Math.sin(z*.018)*1.4);
  const rolling=1.5+5*ridge+2.8*Math.sin(z*.021+x*.013)**2;
  return EDGE_Y*(1-easing)+easing*(rolling+3*Math.sin(x*.011-z*.018)**2);
}

function horizonRing(core,color) {
  const positions=[],colors=[],indices=[],cornersPerSide=RING_POINTS/4;
  const inner=new THREE.Color(color), farA=new THREE.Color(0x596540), farB=new THREE.Color(0x667348);
  const tint=new THREE.Color();
  for(const [j,r] of RINGS.entries()){
    const w=core.width+r,d=core.depth+r;
    const corners=[[-w,-d],[w,-d],[w,d],[-w,d]];
    for(let i=0;i<RING_POINTS;i++){
      const side=Math.floor(i/cornersPerSide),u=(i%cornersPerSide)/cornersPerSide;
      const [ax,az]=corners[side], [bx,bz]=corners[(side+1)%4];
      const x=ax+(bx-ax)*u,z=az+(bz-az)*u;
      positions.push(x,distantHeight(x,z,core),z);
      const v=.5+.5*Math.sin(x*.039+Math.sin(z*.033)*2);
      tint.copy(farA).lerp(farB,v).lerp(inner,1-Math.min(1,r/60));
      colors.push(tint.r,tint.g,tint.b);
      if(j===RINGS.length-1)continue;
      const a=j*RING_POINTS+i,b=j*RING_POINTS+(i+1)%RING_POINTS;
      indices.push(a,b,a+RING_POINTS,b,b+RING_POINTS,a+RING_POINTS);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function distantTreeSites({width,depth}) {
  const random=seeded(6717),sites=[];
  for(let i=0;i<18;i++){
    const angle=(i+.25+random()*.5)*2*Math.PI/18;
    const cx=Math.cos(angle)*(width+48+random()*85), cz=Math.sin(angle)*(depth+45+random()*85);
    for(let j=0;j<17;j++){
      const x=cx+(random()-.5)*44,z=cz+(random()-.5)*39;
      if(Math.abs(x)<width+13&&Math.abs(z)<depth+13)continue;
      if(Math.hypot(x,z)>Math.max(width,depth)+210)continue;
      if(sites.some(t=>Math.hypot(t.x-x,t.z-z)<4.5))continue;
      sites.push({x,z,h:4+random()*6,w:2+random()*2.6,rotation:random()*6.28,tint:random()});
    }
  }
  return sites;
}

function buildHorizon(world,outsideColor,texture) {
  const core=horizonBounds(world),sites=distantTreeSites(core);
  const group=new THREE.Group();
  group.position.set(core.x,0,core.z);
  group.name='Distant terrain and groves';
  group.add(new THREE.Mesh(horizonRing(core,outsideColor),
    new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})));
  if(texture){
    const faces=2,matrix=new THREE.Object3D(),color=new THREE.Color();
    const cards=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshLambertMaterial({
      map:texture,alphaTest:.32,side:THREE.DoubleSide,
    }),sites.length*faces);
    for(const [i,t] of sites.entries()){
      matrix.position.set(t.x,distantHeight(t.x,t.z,core)+t.h*.5,t.z);
      matrix.scale.set(t.w*2.1,t.h,1);
      for(let j=0;j<faces;j++){
        matrix.rotation.y=t.rotation+j*Math.PI/2;
        matrix.updateMatrix();
        cards.setMatrixAt(i*faces+j,matrix.matrix);
        cards.setColorAt(i*faces+j,color.setRGB(.84+t.tint*.16,.85+t.tint*.15,.8+t.tint*.20));
      }
    }
    group.add(cards);
    return group;
  }
  const crowns=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshLambertMaterial(),sites.length);
  const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.11,.19,1,5),
    new THREE.MeshLambertMaterial({color:0x6b5133}),sites.length);
  const matrix=new THREE.Object3D(),color=new THREE.Color();
  for(const [i,t] of sites.entries()){
    const y=distantHeight(t.x,t.z,core);
    matrix.rotation.y=t.rotation;
    matrix.position.set(t.x,y+t.h*.36,t.z);
    matrix.scale.set(t.w*.28,t.h*.72,t.w*.28);
    matrix.updateMatrix();
    trunks.setMatrixAt(i,matrix.matrix);
    matrix.position.y=y+t.h*.77;
    matrix.scale.set(t.w,t.h*.38,t.w*.86);
    matrix.updateMatrix();
    crowns.setMatrixAt(i,matrix.matrix);
    crowns.setColorAt(i,color.setRGB(.18+t.tint*.10,.27+t.tint*.12,.10+t.tint*.07));
  }
  group.add(crowns,trunks);
  return group;
}

export function createHorizon(scene,world,outsideColor) {
  let group=null,currentTexture=null;
  function configure(on,texture=null) {
    if(group&&(!on||texture!==currentTexture)){
      scene.remove(group);
      for(const mesh of group.children){
        mesh.geometry.dispose();
        mesh.material.dispose();
        mesh.dispose?.();
      }
      group=null;
    }
    if(group||!on)return;
    group=buildHorizon(world,outsideColor,texture);
    currentTexture=texture;
    scene.add(group);
  }
  return {configure,dispose(){configure(false);}};
}
