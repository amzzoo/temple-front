import {CanvasTexture, Group, Sprite, SpriteMaterial, SRGBColorSpace} from '../vendor/three.module.min.js';
import {seeded} from './effects-config.js';

// V6.7.18 的三张程序贴图和十二片远云，沿用正式站的时辰和天气。
function cloudTexture(seed) {
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=128;
  const ctx=canvas.getContext('2d'),random=seeded(seed);
  for(let i=0;i<19;i++){
    const t=i/18,x=38+t*180+(random()-.5)*20;
    const y=72-Math.sin(t*Math.PI)*(14+random()*14)+(random()-.5)*13;
    const rx=22+random()*24,ry=12+random()*15;
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
    const gradient=ctx.createRadialGradient(0,0,0,0,0,1);
    gradient.addColorStop(0,'rgba(255,255,255,.72)');
    gradient.addColorStop(.42,'rgba(250,249,246,.52)');
    gradient.addColorStop(1,'rgba(235,238,243,0)');
    ctx.fillStyle=gradient;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;
  return texture;
}

export function createClouds(scene) {
  let group,materials;
  function build(){
    group=new Group();group.name='Distant clouds';
    const random=seeded(677);
    materials=Array.from({length:3},(_,i)=>new SpriteMaterial({
      map:cloudTexture(90+i*271),transparent:true,depthWrite:false,fog:false,toneMapped:false,
    }));
    for(let i=0;i<12;i++){
      const angle=i*Math.PI/6+(random()-.5)*.26,radius=225+random()*28,height=20+random()*58;
      const sprite=new Sprite(materials[i%3]);
      sprite.position.set(Math.sin(angle)*radius,height,Math.cos(angle)*radius);
      sprite.scale.set(60+random()*45,17+random()*11,1);
      sprite.renderOrder=-5;group.add(sprite);
    }
    scene.add(group);
  }
  return {update(on,sky,eye,weather){
    if(!on||!sky){if(group)group.visible=false;return;}
    if(!group)build();
    group.visible=true;group.position.copy(eye);
    const darkness=sky.glow;
    const tint=darkness>.7?0x7282a3:darkness>.1?0xffc2a4:0xfffaf1;
    const opacity=(darkness>.7?.23:darkness>.1?.78:.94)*(weather==='fog'?.25:1);
    for(const material of materials){material.color.setHex(tint);material.opacity=opacity;}
  }, count:()=>group?.visible?group.children.length:0};
}
