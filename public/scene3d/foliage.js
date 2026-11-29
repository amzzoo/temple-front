import * as THREE from '../vendor/three.module.min.js';
import {seeded} from './effects-config.js';

// The two 512 px atlases come from the V6.7.23 prototype. The transparent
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
export const BODHI_CROWNS = [
  [0,4.2,0,2.4], [1.6,3.6,.6,1.6], [-1.5,3.7,-.4,1.7],
  [.3,3.4,-1.6,1.5], [-.4,3.4,1.6,1.5], [.2,5.4,.2,1.4],
];

export function createFoliageAtlases() {
  const leaf=leafAtlas(),tree=fullTreeAtlas();
  return {
    leaf,tree,
    setFilter(level){
      for(const texture of [leaf,tree]){
        if(texture.anisotropy===level)continue;
        texture.anisotropy=level;
        texture.needsUpdate=true;
      }
    },
    dispose(){leaf.dispose();tree.dispose();},
  };
}

export function createBodhiCards(texture) {
  const geometry=new THREE.PlaneGeometry(1,1);
  const material=new THREE.MeshLambertMaterial({
    map:texture,color:0x8ba965,side:THREE.DoubleSide,alphaTest:.32,
    shadowSide:THREE.DoubleSide,
  });
  const count=3;
  const leaves=new THREE.InstancedMesh(geometry,material,BODHI_CROWNS.length*count);
  const card=new THREE.Object3D();
  BODHI_CROWNS.forEach(([x,y,z,r],i)=>{
    for(let j=0;j<count;j++){
      card.position.set(x,y,z);
      card.rotation.set(j===2?-Math.PI/4:0,Math.PI*j/count+i*.37,0);
      card.scale.set(2.25*r,1.82*r,1);
      card.updateMatrix();
      leaves.setMatrixAt(i*count+j,card.matrix);
    }
  });
  leaves.castShadow=true;
  leaves.receiveShadow=true;
  leaves.computeBoundingSphere();
  return leaves;
}
