import * as THREE from '../vendor/three.module.min.js';
import {seeded} from './effects-config.js';

// The leaf and tree 512 px atlases come from the V6.7.23 prototype; the bamboo one is drawn the same way (#74). The transparent
// shapes, palettes and seeds are shared by every tree using each atlas.
function leafAtlas(){const cvs=document.createElement('canvas');cvs.width=cvs.height=512;const c=cvs.getContext('2d'),r=seeded(71616);c.clearRect(0,0,512,512);
 // Clusters of individually drawn elliptical leaves, with holes between sprays.
 for(let b=0;b<31;b++){const ang=b*2.399,rad=170*Math.sqrt(r()),cx=256+Math.cos(ang)*rad,cy=256+Math.sin(ang)*rad*.87,theta=r()*Math.PI*2;
  c.strokeStyle='rgba(116,105,65,.78)';c.lineWidth=1.8;c.beginPath();c.moveTo(256+(cx-256)*.5,256+(cy-256)*.5);c.lineTo(cx,cy);c.stroke();
  for(let j=0;j<18;j++){const a=r()*Math.PI*2,rr=40*Math.sqrt(r()),x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;if(Math.hypot(x-256,(y-256)*1.12)>224)continue;const len=8+r()*17,wide=3.6+r()*7,rot=theta+(r()-.5)*2.9,v=Math.round(148+r()*102);c.save();c.translate(x,y);c.rotate(rot);c.fillStyle=`rgb(${v},${Math.min(255,v+8)},${Math.round(v*.82)})`;c.beginPath();c.moveTo(-len,0);c.bezierCurveTo(-len*.4,-wide,len*.55,-wide,len,0);c.bezierCurveTo(len*.45,wide,-len*.4,wide,-len,0);c.fill();c.strokeStyle='rgba(238,237,211,.30)';c.lineWidth=.7;c.beginPath();c.moveTo(-len*.8,0);c.lineTo(len*.8,0);c.stroke();c.restore();}}
 const t=new THREE.CanvasTexture(cvs);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=1;t.generateMipmaps=true;return t;}

function fullTreeAtlas(){
 const cvs=document.createElement('canvas');cvs.width=cvs.height=512;const c=cvs.getContext('2d'),r=seeded(6719);c.clearRect(0,0,512,512);
 const stroke=(pts,w,shade)=>{c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.strokeStyle=shade;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke();};
 const fork=[250,305],tops=[[105,190],[155,115],[240,85],[335,105],[411,191],[325,238],[172,245]];
 stroke([[258,497],[247,410],[253,354],fork,[244,239],[245,175]],19,'#67503a');
 stroke([[253,496],[242,408],[248,353],fork,[239,239]],5,'#92775a');
 for(let i=0;i<tops.length;i++){const [x,y]=tops[i],mid=[250+(x-250)*.54,302+(y-302)*.5];stroke([fork,mid,[x,y]],7+i%3,'#6d563d');stroke([mid,[x+(r()-.5)*65,y-28]],3,'#746345');}
 // Irregular broadleaf crown: overlapping sprays with small gaps at the edges.
 const palette=['#426238','#52743b','#638144','#77904e','#82984f','#385a33','#496c36'];
 const leaves=[];for(const [cx,cy] of tops){for(let i=0;i<175;i++){const a=r()*Math.PI*2,d=Math.sqrt(r()),rx=72+20*r(),ry=55+22*r(),x=cx+Math.cos(a)*d*rx,y=cy+Math.sin(a)*d*ry;if(x<14||x>498||y<16||y>340)continue;leaves.push({x,y,ang:r()*Math.PI*2,len:5+r()*12,wide:2.6+r()*5,col:palette[Math.floor(r()*palette.length)]});}}
 leaves.sort((a,b)=>b.y-a.y);for(const l of leaves){c.save();c.translate(l.x,l.y);c.rotate(l.ang);c.fillStyle=l.col;c.beginPath();c.moveTo(-l.len,0);c.bezierCurveTo(-l.len*.4,-l.wide,l.len*.55,-l.wide,l.len,0);c.bezierCurveTo(l.len*.5,l.wide,-l.len*.5,l.wide,-l.len,0);c.fill();c.restore();}
 const tex=new THREE.CanvasTexture(cvs);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=1;tex.generateMipmaps=true;return tex;
}
// 竹叶（维护者 2026-12-03，amzzoo/temple#74：所有树、竹叶都要有贴图）：一枝一枝细长的披针形竹叶，往外、往下垂；
// 颜色偏浅，画的时候乘上每一团叶子自己的绿（bamboo-grove.js 的三种绿），所以和原来的纯色竹叶同一个色调
function bambooAtlas(){const cvs=document.createElement('canvas');cvs.width=cvs.height=512;const c=cvs.getContext('2d'),r=seeded(30211);c.clearRect(0,0,512,512);
 for(let b=0;b<28;b++){const ang=b*2.399,rad=168*Math.sqrt(r()),cx=256+Math.cos(ang)*rad,cy=246+Math.sin(ang)*rad*.92,dir=Math.atan2(cy-256,cx-256)+(r()-.5)*.9,len=46+r()*30;
  const ex=cx+Math.cos(dir)*len,ey=cy+Math.sin(dir)*len*.7+10;
  c.strokeStyle='rgba(120,128,70,.8)';c.lineWidth=1.6;c.beginPath();c.moveTo(cx,cy);c.lineTo(ex,ey);c.stroke();
  for(let j=0;j<8;j++){const t=.2+.8*r(),x=cx+(ex-cx)*t,y=cy+(ey-cy)*t,side=j%2?1:-1,a=dir+side*(.45+r()*.55)+.35,l=26+r()*26,w=3.2+r()*2.8;
   if(Math.hypot(x-256,(y-256)*1.1)>214)continue;const v=Math.round(168+r()*82);c.save();c.translate(x,y);c.rotate(a);
   c.fillStyle=`rgb(${Math.round(v*.9)},${v},${Math.round(v*.7)})`;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(l*.3,-w,l*.7,-w*.8,l,0);c.bezierCurveTo(l*.7,w*.8,l*.3,w,0,0);c.fill();
   c.strokeStyle='rgba(240,240,210,.28)';c.lineWidth=.6;c.beginPath();c.moveTo(l*.08,0);c.lineTo(l*.9,0);c.stroke();c.restore();}}
 const t=new THREE.CanvasTexture(cvs);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=1;t.generateMipmaps=true;return t;}

export const BODHI_CROWNS = [
  [0,4.2,0,2.4], [1.6,3.6,.6,1.6], [-1.5,3.7,-.4,1.7],
  [.3,3.4,-1.6,1.5], [-.4,3.4,1.6,1.5], [.2,5.4,.2,1.4],
];

export function createFoliageAtlases() {
  const leaf=leafAtlas(),tree=fullTreeAtlas(),bamboo=bambooAtlas();
  return {
    leaf,tree,bamboo,
    setFilter(level){
      for(const texture of [leaf,tree,bamboo]){
        if(texture.anisotropy===level)continue;
        texture.anisotropy=level;
        texture.needsUpdate=true;
      }
    },
    dispose(){leaf.dispose();tree.dispose();bamboo.dispose();},
  };
}

// 菩提树的叶片卡片：每团叶子三张（两张直立交叉、一张斜的）。照"第几张"排（先每团的第 1 张、再第 2 张……），
// 远了只画前面两张直立的（mesh.count = userData.far），近了全画（userData.full）：远处照样是贴图，只少一张卡片（#74 维护者 2026-12-03）
export function createBodhiCards(texture) {
  const geometry=new THREE.PlaneGeometry(1,1);
  const material=new THREE.MeshLambertMaterial({
    map:texture,color:0x8ba965,side:THREE.DoubleSide,alphaTest:.32,
    shadowSide:THREE.DoubleSide,
  });
  const count=3;
  const leaves=new THREE.InstancedMesh(geometry,material,BODHI_CROWNS.length*count);
  const card=new THREE.Object3D();
  const n=BODHI_CROWNS.length;
  BODHI_CROWNS.forEach(([x,y,z,r],i)=>{
    for(let j=0;j<count;j++){
      card.position.set(x,y,z);
      card.rotation.set(j===2?-Math.PI/4:0,Math.PI*j/count+i*.37,0);
      card.scale.set(2.25*r,1.82*r,1);
      card.updateMatrix();
      leaves.setMatrixAt(j*n+i,card.matrix);
    }
  });
  leaves.userData.full=n*count;leaves.userData.far=n*2;
  leaves.castShadow=true;
  leaves.receiveShadow=true;
  leaves.computeBoundingSphere();
  return leaves;
}

// 一团一团叶子的贴图卡片（竹林精舍的竹叶、禅修场两旁的树，#74）：每团 faces 张直立交叉的卡片，一个 InstancedMesh、一次 draw。
// puffs：[{x, y, z, r, sy, color}]（卡片宽 width × r、高 height × r × sy），或直接给 w、h（整棵树的图集）
export function createPuffCards(texture,puffs,{faces=2,width=2.3,height=2.1,seed=1}={}) {
  const geometry=new THREE.PlaneGeometry(1,1);
  const material=new THREE.MeshLambertMaterial({map:texture,side:THREE.DoubleSide,alphaTest:.32,shadowSide:THREE.DoubleSide});
  const mesh=new THREE.InstancedMesh(geometry,material,Math.max(1,puffs.length*faces));
  mesh.count=puffs.length*faces;
  const card=new THREE.Object3D(),color=new THREE.Color(),rand=seeded(seed);
  puffs.forEach((p,i)=>{
    const yaw=rand()*Math.PI;
    for(let j=0;j<faces;j++){
      card.position.set(p.x,p.y,p.z);
      card.rotation.set(0,yaw+Math.PI*j/faces,0);
      card.scale.set(p.w??width*p.r,p.h??height*p.r*(p.sy??1),1);
      card.updateMatrix();
      mesh.setMatrixAt(i*faces+j,card.matrix);
      mesh.setColorAt(i*faces+j,color.set(p.color??0xffffff));
    }
  });
  mesh.castShadow=true;
  mesh.receiveShadow=true;
  mesh.computeBoundingSphere();
  return mesh;
}
