// 讲堂投影与录播讲经人物：独立展示物，不加入 Room.people，也不参与人物点选。
// 分堂（amzzoo/temple#76 P2）：四间室内讲堂按各自节目展示；露天说法场（#102）常驻坐佛，音频和地点选择不变。
// 讲经人物不是访客：画出来就一定有「录播」的字，前后两面都有（CLAUDE.md 诚实原则第 1 条，temple-front#146）；访客在听的那一处，前面那块换成写着讲者、题目的海报。
// 每间讲堂门口一块门牌（画面上的牌子）：写堂名、讲者、语言；没有节目也没有外部链接的写"筹备中"，只有外部链接的写"站外收听"，不误标已开讲。
import * as THREE from '../vendor/three.module.min.js';
import { lectureGain, lecturePlaces } from '../shared/lectures.js';
import { monkGeometry } from './people.js';
import { loadPlazaBuddha, buddhaReflectionIntensity } from './plaza-buddha.js';
// 大殿佛座上的坐佛（amzzoo/temple#74 维护者 2026-12-03 23:15）：和广场坐佛同一份 GLB，只下载、解析、解码一次，共用几何、贴图和反射；
// 自己一份材质（clone：贴图、反射是同一份，只多一组 uniform），照殿内的光把反射调低，不自发光。WORLD.blocks.altar 是佛座（temple.js platform(1.0)，顶面 1.08 米），朝 +z（礼拜垫、殿门）
export const HALL_BUDDHA_HEIGHT=3.0, HALL_ALTAR_TOP=1.08, HALL_BUDDHA_REFLECTION=0.4;

export function createLectureStage(scene,world,{loadBuddha=loadPlazaBuddha,onBuddhaReady=()=>{},renderer=null}={}) {
  const places=lecturePlaces(world), group=new THREE.Group();group.visible=false;scene.add(group);
  // #102: the outdoor statue is independent of the lecture programme and visitor actors.
  const dais=places.find(p=>p.id==='dais');
  const statueRoot=new THREE.Group();statueRoot.name='plaza-buddha';
  let disposed=false,statue=null,buddhaDay=1,buddhaState=dais?'loading':'absent';
  const altar=dais?world.blocks?.altar:null,hallRoot=new THREE.Group();hallRoot.name='hall-buddha';let hallMesh=null; // 只在那烂陀寺（有露天说法场的地图）放
  if(altar){const xs=altar.map(p=>p[0]),zs=altar.map(p=>p[1]);hallRoot.position.set((Math.min(...xs)+Math.max(...xs))/2,HALL_ALTAR_TOP,(Math.min(...zs)+Math.max(...zs))/2);scene.add(hallRoot);}
  const hallLight=()=>{if(hallMesh)hallMesh.material.envMapIntensity=buddhaReflectionIntensity(buddhaDay)*HALL_BUDDHA_REFLECTION;};
  if(dais){
    statueRoot.position.set(dais.x,dais.y||0,dais.z);statueRoot.rotation.y=dais.yaw||0;scene.add(statueRoot);
    Promise.resolve().then(()=>disposed?null:loadBuddha()).then(asset=>{
      if(!asset)return;
      if(disposed){asset.dispose();return;}
      if(renderer){try{asset.prepareReflection?.(renderer);}catch(e){asset.dispose();throw e;}}
      statue=asset;asset.setLight?.(buddhaDay);statueRoot.add(asset.mesh);
      if(altar&&asset.mesh.isMesh){hallMesh=new THREE.Mesh(asset.mesh.geometry,asset.mesh.material.clone());hallMesh.name='hall-buddha-mesh';hallMesh.scale.setScalar(HALL_BUDDHA_HEIGHT);
        hallMesh.castShadow=hallMesh.receiveShadow=true;hallLight();hallRoot.add(hallMesh);}
      buddhaState='ready';onBuddhaReady();
    }).catch(e=>{if(!disposed){buddhaState='failed';console.warn('[plaza-buddha]',e);}});
  }
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const context=canvas.getContext('2d'), poster=new THREE.CanvasTexture(canvas);poster.colorSpace=THREE.SRGBColorSpace;
  const labelCanvas=document.createElement('canvas');labelCanvas.width=512;labelCanvas.height=256;
  const label=new THREE.CanvasTexture(labelCanvas);label.colorSpace=THREE.SRGBColorSpace;
  const geometry=new THREE.PlaneGeometry(1,1), figureGeometry=monkGeometry(true);
  const rollerGeometry=new THREE.CylinderGeometry(0.07,0.07,7.5,8);
  const platformGeometry=new THREE.BoxGeometry(2.1,0.45,1.3);
  const posterMaterial=new THREE.MeshBasicMaterial({map:poster}), labelMaterial=new THREE.MeshBasicMaterial({map:label});
  const clothMaterial=new THREE.MeshLambertMaterial({color:0xeee7d4,side:THREE.DoubleSide});
  const frameMaterial=new THREE.MeshLambertMaterial({color:0x30271e});
  const figureMaterial=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true});
  const stages=places.filter(p=>p.id!=='dais').map(p=>{
    const root=new THREE.Group();root.visible=false;root.position.set(p.x,p.y||0,p.z);root.rotation.y=p.yaw||0;group.add(root);
    const frame=new THREE.Mesh(geometry,frameMaterial);frame.position.set(0,3.9,-0.03);frame.scale.set(7.4,4.3,1);root.add(frame);
    const cloth=new THREE.Mesh(geometry,clothMaterial);cloth.position.set(0,3.9,0);cloth.scale.set(7,3.94,1);root.add(cloth);
    const image=new THREE.Mesh(geometry,posterMaterial);image.position.set(0,3.9,0.02);image.scale.set(7,3.94,1);root.add(image);
    const rollers=[-1,1].map(sign=>{const m=new THREE.Mesh(rollerGeometry,frameMaterial);m.rotation.z=Math.PI/2;m.position.set(0,3.9+sign*2.15,0.05);root.add(m);return m;});
    const platform=new THREE.Mesh(platformGeometry,frameMaterial);platform.position.set(0,0.225,0.05);root.add(platform);
    const figure=new THREE.Mesh(figureGeometry,figureMaterial);figure.position.set(0,p.builtInPlatform?0:0.45,0.12);figure.scale.setScalar(1.55);root.add(figure);
    const plaque=new THREE.Mesh(geometry,posterMaterial);plaque.position.set(0,2.7,0.18);plaque.scale.set(3.2,1.6,1);root.add(plaque);
    const back=new THREE.Mesh(geometry,labelMaterial);back.position.set(0,2.7,0.17);back.rotation.y=Math.PI;back.scale.set(3.2,1.6,1);root.add(back);
    return {id:p.id,main:!!p.main,root,frame,cloth,image,figure,plaque,back,rollers,platform,builtInPlatform:p.builtInPlatform,screen:p.screen!==false}; // 室内讲堂保持分堂展示
  });
  // 门牌：门外侧、门洞旁边，两根柱子撑一块木牌，面向院子
  const signGroup=new THREE.Group();scene.add(signGroup);
  const signGeometry=new THREE.PlaneGeometry(2.4,1.2), postGeometry=new THREE.CylinderGeometry(0.06,0.07,2.5,6), boardGeometry=new THREE.BoxGeometry(2.56,1.34,0.08);
  const signs=places.filter(p=>p.door).map(p=>{
    const d=p.door,tx=-d.nz,tz=d.nx,off=(d.w||4)/2+1.6, root=new THREE.Group();
    root.position.set(d.x+d.nx*1.0+tx*off,0,d.z+d.nz*1.0+tz*off);root.rotation.y=Math.atan2(d.nx,d.nz);signGroup.add(root);
    const c=document.createElement('canvas');c.width=512;c.height=256;const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;
    const material=new THREE.MeshBasicMaterial({map:texture});
    const face=new THREE.Mesh(signGeometry,material);face.position.set(0,1.9,0.05);root.add(face);
    const board=new THREE.Mesh(boardGeometry,frameMaterial);board.position.set(0,1.9,0);root.add(board);
    for(const x of [-1.15,1.15]){const post=new THREE.Mesh(postGeometry,frameMaterial);post.position.set(x,1.25,-0.06);root.add(post);}
    return {root,d,home:root.position.clone(),id:p.id,n:+(/\d+$/.exec(p.id)?.[0]||0),canvas:c,texture,material,key:''};
  });
  const drawSign=(g,sign,words)=>{
    const lines=sign?[sign.name||`${words.hall||''} ${g.n||''}`.trim(),...(sign.offsite?[sign.speaker,words.offsite]:sign.ready?[sign.speaker,sign.lang]:[words.preparing])].filter(Boolean):[`${words.hall||''} ${g.n||''}`.trim()];
    const key=lines.join('|');if(key===g.key)return;g.key=key;
    const x=g.canvas.getContext('2d');x.fillStyle='#3a2a1c';x.fillRect(0,0,512,256);x.strokeStyle='#b8955a';x.lineWidth=6;x.strokeRect(10,10,492,236);
    x.fillStyle='#ead39a';x.textAlign='center';x.textBaseline='middle';
    const ys=lines.length===1?[128]:lines.length===2?[96,170]:[78,146,200];
    lines.forEach((t,i)=>{x.font=i===0?'bold 58px serif':(sign&&(!sign.ready||sign.offsite)&&i===lines.length-1?'40px serif':'34px serif');x.fillText(t,256,ys[i],470);});
    g.texture.needsUpdate=true;
  };
  let texture=null,video=null,lastText='',lastLabel='',lastFrame={active:false};
  const setLabel=(text='')=>{
    if(text===lastLabel)return;lastLabel=text;
    const x=labelCanvas.getContext('2d');x.fillStyle='#e8dfc8';x.fillRect(0,0,512,256);
    x.fillStyle='#4d3b22';x.textAlign='center';x.textBaseline='middle';x.font='bold 120px serif';x.fillText(text,256,132,460);label.needsUpdate=true;
  };
  const setText=(label,episode)=>{
    const value=[label,episode?.speaker,episode?.title].filter(Boolean).join('\n');if(value===lastText)return;lastText=value;
    context.fillStyle='#e8dfc8';context.fillRect(0,0,1024,512);context.fillStyle='#4d3b22';context.textAlign='center';
    const lines=value.split('\n');for(let i=0;i<lines.length;i++){context.font=i===0?'bold 96px serif':'46px serif';context.fillText(lines[i],512,i?240+i*100:230,930);}poster.needsUpdate=true;
  };
  return {
    places,
    // 新院落（temple-front#143）：前两间讲堂的牌匾缩小、挂到门楣上，不立柱子；关掉就放回原来的位置
    hangPlaques(on){
      for(const {root,d,home,id} of signs){
        if(id!=='lecture1'&&id!=='lecture2')continue
        root.visible=true
        root.position.copy(home)
        root.scale.setScalar(on ? .71 : 1)
        if(on)root.position.set(d.x+d.nx*1.94,2.185,d.z)
        for(const post of root.children.slice(2))post.visible=!on
      }
    },
    setBuddhaLight(day){buddhaDay=day;statue?.setLight?.(day);hallLight();},
    setFrame(f){lastFrame=f;
      const halls=new Map((f.halls||[]).map(h=>[h.id,h]));
      for(const g of signs)drawSign(g,halls.get(g.id),f.words||{});
      // 哪一处有节目在播就画哪一处的讲经人物；访客在听的那一处（没有位置的照主堂）才有海报、视频
      const here=(s)=>f.place?s.id===f.place:s.main;
      let any=false;for(const s of stages){s.root.visible=!!halls.get(s.id)?.playing;any||=s.root.visible;}
      group.visible=any;if(!any)return;
      setLabel(f.label);if(f.active)setText(f.label,f.episode);
      const showVideo=f.episode?.kind==='video';
      if(showVideo&&f.media!==video){texture?.dispose();video=f.media;texture=new THREE.VideoTexture(video);texture.colorSpace=THREE.SRGBColorSpace;}
      const ready=showVideo&&f.listening&&video?.videoWidth>0;
      const map=ready?texture:poster;if(posterMaterial.map!==map){posterMaterial.map=map;posterMaterial.needsUpdate=true;}
      for(const s of stages){const cur=!!f.active&&here(s),screen=cur&&showVideo&&s.screen;s.frame.visible=s.cloth.visible=s.image.visible=screen;s.figure.visible=!screen;s.plaque.visible=s.back.visible=!screen;s.plaque.material=cur?posterMaterial:labelMaterial;s.platform.visible=!screen&&!s.builtInPlatform;s.rollers.forEach(m=>m.visible=screen);
        if(ready){const a=video.videoWidth/video.videoHeight,box=6.7/3.77;s.image.scale.set(a>box?6.7:3.77*a,a>box?6.7/a:3.77,1);}else{s.image.scale.set(6.7,3.77,1);}}
    },
    update(t){if(!group.visible)return;for(const s of stages)s.figure.rotation.x=lastFrame.episode?.kind==='audio'?Math.sin(t/900)*0.018:0;},
    volumeAt: (position) => lectureGain(position, places),
    // 离得最近（收听程度最大）的那一处；都听不到就是 null
    placeAt(position){let best=null,g=0;for(const p of places){const v=lectureGain(position,[p]);if(v>g){g=v;best=p;}}return best;},
    signs:()=>signs.map(g=>({id:g.id,text:g.key})),
    debug:()=>({visible:group.visible,shown:stages.filter(s=>s.root.visible).map(s=>s.id),signs:signs.map(g=>g.key),kind:lastFrame.episode?.kind,places:places.length,videoReady:!!video?.videoWidth,buddhaState,
      hallBuddha:hallMesh?{x:hallRoot.position.x,y:hallRoot.position.y,z:hallRoot.position.z,height:HALL_BUDDHA_HEIGHT,sharesGeometry:hallMesh.geometry===statue?.mesh.geometry,sharesMap:hallMesh.material.map===statue?.mesh.material.map,sharesReflection:hallMesh.material.envMap===statue?.mesh.material.envMap,reflection:+hallMesh.material.envMapIntensity.toFixed(3)}:null}),
    dispose(){if(disposed)return;disposed=true;scene.remove(statueRoot);scene.remove(hallRoot);hallMesh?.material.dispose();hallMesh=null;statue?.dispose();statue=null;scene.remove(group);scene.remove(signGroup);for(const g of signs){g.texture.dispose();g.material.dispose();}signGeometry.dispose();postGeometry.dispose();boardGeometry.dispose();texture?.dispose();poster.dispose();label.dispose();geometry.dispose();figureGeometry.dispose();rollerGeometry.dispose();platformGeometry.dispose();for(const m of [posterMaterial,labelMaterial,clothMaterial,frameMaterial,figureMaterial])m.dispose();},
  };
}
