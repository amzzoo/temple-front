// 讲堂投影与录播讲经人物：独立展示物，不加入 Room.people，也不参与人物点选。
import * as THREE from '../vendor/three.module.min.js';
import { lectureGain, lecturePlaces } from '../shared/lectures.js';
import { monkGeometry } from './people.js';
import { loadPlazaBuddha } from './plaza-buddha.js';

export function createLectureStage(scene,world,{loadBuddha=loadPlazaBuddha,onBuddhaReady=()=>{}}={}) {
  const places=lecturePlaces(world), group=new THREE.Group();group.visible=false;scene.add(group);
  // #102: the outdoor statue is independent of the lecture programme and visitor actors.
  const dais=places.find(p=>p.id==='dais');
  const statueRoot=new THREE.Group();statueRoot.name='plaza-buddha';
  let disposed=false,statue=null,buddhaState=dais?'loading':'absent';
  if(dais){
    statueRoot.position.set(dais.x,dais.y||0,dais.z);statueRoot.rotation.y=dais.yaw||0;scene.add(statueRoot);
    Promise.resolve().then(()=>disposed?null:loadBuddha()).then(asset=>{
      if(!asset)return;
      if(disposed){asset.dispose();return;}
      statue=asset;statueRoot.add(asset.mesh);buddhaState='ready';onBuddhaReady();
    }).catch(e=>{if(!disposed){buddhaState='failed';console.warn('[plaza-buddha]',e);}});
  }
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const context=canvas.getContext('2d'), poster=new THREE.CanvasTexture(canvas);poster.colorSpace=THREE.SRGBColorSpace;
  const geometry=new THREE.PlaneGeometry(1,1), figureGeometry=monkGeometry(true);
  const rollerGeometry=new THREE.CylinderGeometry(0.07,0.07,7.5,8);
  const platformGeometry=new THREE.BoxGeometry(2.1,0.45,1.3);
  const posterMaterial=new THREE.MeshBasicMaterial({map:poster});
  const clothMaterial=new THREE.MeshLambertMaterial({color:0xeee7d4,side:THREE.DoubleSide});
  const frameMaterial=new THREE.MeshLambertMaterial({color:0x30271e});
  const figureMaterial=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true});
  const stages=places.filter(p=>p.id!=='dais').map(p=>{
    const root=new THREE.Group();root.position.set(p.x,p.y||0,p.z);root.rotation.y=p.yaw||0;group.add(root);
    const frame=new THREE.Mesh(geometry,frameMaterial);frame.position.set(0,3.9,-0.03);frame.scale.set(7.4,4.3,1);root.add(frame);
    const cloth=new THREE.Mesh(geometry,clothMaterial);cloth.position.set(0,3.9,0);cloth.scale.set(7,3.94,1);root.add(cloth);
    const image=new THREE.Mesh(geometry,posterMaterial);image.position.set(0,3.9,0.02);image.scale.set(7,3.94,1);root.add(image);
    const rollers=[-1,1].map(sign=>{const m=new THREE.Mesh(rollerGeometry,frameMaterial);m.rotation.z=Math.PI/2;m.position.set(0,3.9+sign*2.15,0.05);root.add(m);return m;});
    const platform=new THREE.Mesh(platformGeometry,frameMaterial);platform.position.set(0,0.225,0.05);root.add(platform);
    const figure=new THREE.Mesh(figureGeometry,figureMaterial);figure.position.set(0,p.builtInPlatform?0:0.45,0.12);figure.scale.setScalar(1.55);root.add(figure);
    const plaque=new THREE.Mesh(geometry,posterMaterial);plaque.position.set(0,2.7,0.18);plaque.scale.set(3.2,1.6,1);root.add(plaque);
    return {frame,cloth,image,figure,plaque,rollers,platform,builtInPlatform:p.builtInPlatform,screen:p.screen!==false}; // 室内讲堂保持原节目展示
  });
  let texture=null,video=null,lastText='',lastFrame={active:false};
  const setText=(label,episode)=>{
    const value=[label,episode?.speaker,episode?.title].filter(Boolean).join('\n');if(value===lastText)return;lastText=value;
    context.fillStyle='#e8dfc8';context.fillRect(0,0,1024,512);context.fillStyle='#4d3b22';context.textAlign='center';
    const lines=value.split('\n');for(let i=0;i<lines.length;i++){context.font=i===0?'38px serif':'46px serif';context.fillText(lines[i],512,130+i*105,930);}poster.needsUpdate=true;
  };
  return {
    places,
    setFrame(f){lastFrame=f;group.visible=!!f.active;if(!f.active)return;setText(f.label,f.episode);
      const showVideo=f.episode?.kind==='video';
      if(showVideo&&f.media!==video){texture?.dispose();video=f.media;texture=new THREE.VideoTexture(video);texture.colorSpace=THREE.SRGBColorSpace;}
      const ready=showVideo&&f.listening&&video?.videoWidth>0;
      const map=ready?texture:poster;if(posterMaterial.map!==map){posterMaterial.map=map;posterMaterial.needsUpdate=true;}
      for(const s of stages){const screen=showVideo&&s.screen;s.frame.visible=s.cloth.visible=s.image.visible=screen;s.figure.visible=s.plaque.visible=!screen;s.platform.visible=!screen&&!s.builtInPlatform;s.rollers.forEach(m=>m.visible=screen);
        if(ready){const a=video.videoWidth/video.videoHeight,box=6.7/3.77;s.image.scale.set(a>box?6.7:3.77*a,a>box?6.7/a:3.77,1);}else{s.image.scale.set(6.7,3.77,1);}}
    },
    update(t){if(!group.visible)return;for(const s of stages)s.figure.rotation.x=lastFrame.episode?.kind==='audio'?Math.sin(t/900)*0.018:0;},
    volumeAt: (position) => lectureGain(position, places),
    debug:()=>({visible:group.visible,kind:lastFrame.episode?.kind,places:places.length,videoReady:!!video?.videoWidth,buddhaState}),
    dispose(){if(disposed)return;disposed=true;scene.remove(statueRoot);statue?.dispose();statue=null;scene.remove(group);texture?.dispose();poster.dispose();geometry.dispose();figureGeometry.dispose();rollerGeometry.dispose();platformGeometry.dispose();for(const m of [posterMaterial,clothMaterial,frameMaterial,figureMaterial])m.dispose();},
  };
}
