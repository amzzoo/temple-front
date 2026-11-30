import {CanvasTexture, Group, Sprite, SpriteMaterial, SRGBColorSpace} from '../vendor/three.module.min.js';
import {seeded} from './effects-config.js';

// V6.7.18 的三张程序贴图和十二片远云，沿用正式站的时辰和天气。
export function cloudPixels(seed,w=256,h=128){
 const rng=seeded(seed),levels=[8,16,32,64].map(n=>({n,v:Float32Array.from({length:(n+1)*(n+1)},()=>rng())}));
 const lerp=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t), clamp=t=>Math.max(0,Math.min(1,t));
 const sample=(l,u,v)=>{const n=l.n,x=clamp(u)*n,y=clamp(v)*n,i=Math.min(n-1,Math.floor(x)),j=Math.min(n-1,Math.floor(y)),a=smooth(x-i),b=smooth(y-j),k=j*(n+1)+i;return lerp(lerp(l.v[k],l.v[k+1],a),lerp(l.v[k+n+1],l.v[k+n+2],a),b);};
 const lobes=Array.from({length:7},(_,i)=>({x:.16+i*.112+(rng()-.5)*.025,y:.63-rng()*.085-Math.sin(i*Math.PI/6)*.24,rx:.105+rng()*.055,ry:.12+rng()*.11}));
 const out=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/(w-1),v=y/(h-1);let mass=0;
  for(const l of lobes){const d=((u-l.x)/l.rx)**2+((v-l.y)/l.ry)**2;mass=Math.max(mass,Math.exp(-d*1.45));}
  const n=.52*sample(levels[0],u,v)+.27*sample(levels[1],u,v)+.14*sample(levels[2],u,v)+.07*sample(levels[3],u,v);
  const boundary=smooth(clamp(Math.min(u,1-u,v,1-v)/.095));
  const density=smooth(clamp((mass+(n-.5)*.80-.19)/.65))*boundary;
  const shade=clamp(.32+.59*(1-v)+.19*n),i=(y*w+x)*4;
  out[i]=Math.round(221+34*shade);out[i+1]=Math.round(226+29*shade);out[i+2]=Math.round(233+22*shade);out[i+3]=Math.round(density*222);
 }
 return out;
}
function cloudTexture(seed) {
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(canvas.width,canvas.height);
  image.data.set(cloudPixels(seed,canvas.width,canvas.height));ctx.putImageData(image,0,0);
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;return texture;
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
      sprite.scale.set(55+random()*43,23+random()*13,1);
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
