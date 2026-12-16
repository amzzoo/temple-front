// 静山寺 · 3D 里的人（#30：人物）。
// - Q 版僧人：程序几何与顶点色。站姿、坐姿共享几何，画面面板可选择曲面法线。
// - 只画服务器确认过的人（S.people），位置用 posAt（和服务器、走路同一套算法）。
// - 诚实原则 2：看不到大家时不画别人；暂离及跨区域门口的 VAT/图集人物用完整轮廓的弱色表示；离开的人淡出。
// 这个文件只依赖 shared/ 和 vendor/。
import * as THREE from '../vendor/three.module.min.js';
import { posAt, regionAt } from '../shared/room.js';
import { WORLD } from '../shared/rules.js';
import { cushionAt, matAt } from '../shared/cushions.js';
import { facing } from './geom.js';
import { part, merge } from './build.js';
import { poseAt } from './anim.js';
import { createMonkVat, vatClip, vatOwnsPose, phaseOf, VAT } from './monk-vat.js';
import {createMonkLOD,MONK_FRAMES} from './monk-lod.js';
import {MONK2,monkVariantOf,variantClip} from './monk-variants.js';
import {createMonkImpostors} from './monk-impostors.js';

export const MONK = {
  robe: 0xc8873a,      // 僧袍（大家都一样）
  robeDark: 0x8e5626,  // 袈裟斜披的那一条、腰带
  skin: 0xe6bf98,      // 脸、手
  base: 0x6b5a44,      // 静坐时的蒲团
};
export const HEAD_Y = { stand: 1.08, sit: 0.74 }; // 头的中心有多高（名牌、弧线、选人用）
// V6.7.24 人物实验室的 smooth 曲面细节档。
const SMOOTH_DETAIL = [[10,7],[20,14],[28,20]];

// Q 版僧人：头大（约身高的 4 成）、圆身子、斜披的袈裟、合在胸前的手。面向 +z。
export function monkGeometry(sitting = false, detail = 0, closeHead = false) {
  const quality=SMOOTH_DETAIL[detail-1];
  const [segments,rings]=quality??[8,0];
  const head=quality
    ? new THREE.SphereGeometry(.27,closeHead?Math.max(32,segments):segments,closeHead?Math.max(24,rings):rings)
    : new THREE.IcosahedronGeometry(.27,1);
  if (!sitting) {
    return merge([
      part(new THREE.CylinderGeometry(0.2, 0.36, 0.8, segments), MONK.robe, { y: 0.4 }),                // 身子（僧袍）
      part(new THREE.BoxGeometry(0.1, 0.86, 0.06), MONK.robeDark, { y: 0.42, z: 0.2, rz: 0.5, rx: -0.2 }), // 斜披的袈裟
      part(new THREE.CylinderGeometry(0.36, 0.37, 0.06, segments), MONK.robeDark, { y: 0.03 }),         // 下摆
      part(new THREE.BoxGeometry(0.16, 0.16, 0.12), MONK.skin, { y: 0.6, z: 0.26 }),                     // 合在胸前的手
      part(head, MONK.skin, { y: HEAD_Y.stand }),                                                        // 光头
    ]);
  }
  return merge([
    part(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 10), MONK.base, { y: 0.05 }),                         // 蒲团
    part(new THREE.CylinderGeometry(0.46, 0.46, 0.16, segments), MONK.robe, { y: 0.18, sz: 0.8 }),        // 盘着的腿
    part(new THREE.CylinderGeometry(0.2, 0.32, 0.44, segments), MONK.robe, { y: 0.46 }),                  // 身子
    part(new THREE.BoxGeometry(0.1, 0.5, 0.06), MONK.robeDark, { y: 0.46, z: 0.18, rz: 0.5, rx: -0.25 }),
    part(new THREE.BoxGeometry(0.2, 0.08, 0.14), MONK.skin, { y: 0.3, z: 0.3 }),                         // 手放在腿上（定印）
    part(head, MONK.skin, { y: HEAD_Y.sit }),
  ]);
}

// 持续状态不使用镂空淡变，避免远处人物长期只剩散点。保留真正离开的淡出和 LOD 互补遮罩。
export function monkStatusStyle(away, crossRegion, leaving, now) {
  const opacity=leaving?Math.max(0,1-(now-leaving)/1500):1;
  return {opacity,tint:(away?.55:1)*(crossRegion?.65:1)};
}
const FADE_MS = 1500; // 离开时淡出多久（和 app.js 删掉这个人的时间一样）

// 动作的姿势（anim.js）：以脚为轴往前倾、往下低。先转身（y）再前倾（x），所以旋转顺序是 YXZ。
// 鞠躬时转向对象：回传要面向的角度（不鞠躬、或对象不在画面上就是 null）
export function applyPose(mesh, p, pnow, S, now, base = 0) {
  mesh.rotation.order = 'YXZ';
  const pose = poseAt(p.anim, pnow);
  mesh.rotation.x = pose ? pose.tilt : 0;
  mesh.position.y = base - (pose ? pose.drop : 0); // base：脚下地面的高度（地势起伏 #73）
  if (pose && p.anim.type === 'bow' && (p.anim.to || p.anim.at)) { // at：对象是寺里的僧人，不在 S.people 里（#146）
    const q = S.people.get(p.anim.to);
    if (q || p.anim.at) { const a = posAt(p, now), b = q ? posAt(q, now) : p.anim.at; if (Math.hypot(b.x - a.x, b.z - a.z) > 0.05) return facing(b.x - a.x, b.z - a.z); }
  }
  return null;
}

// 低模的位置矩阵：照替身的位置、朝向、姿势（前倾、下蹲）；鞠躬、礼拜等由 VAT 自己播，只取位置和朝向（不再叠加替身的前倾，#168）
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1);
export function vatMatrix(body, group, anim, out = new THREE.Matrix4(), baseY = 0) { // baseY：脚下地面的高度（地势起伏 #73）
  const own = vatOwnsPose(anim);
  if (group) { // 自己：group 是位置和朝向，body 是姿势
    group.updateMatrix();
    if (own) return out.copy(group.matrix);
    body.updateMatrix(); return out.multiplyMatrices(group.matrix, body.matrix);
  }
  if (!own) { body.updateMatrix(); return out.copy(body.matrix); }
  _e.set(0, body.rotation.y, 0, 'YXZ'); _q.setFromEuler(_e); _p.set(body.position.x, baseY, body.position.z);
  return out.compose(_p, _q, _one);
}

// 管理画面上的每一个人（不含自己：自己在 index.js 里，因为镜头和右键转身要跟着自己）
export function createPeople(scene, S, appearance={on:false,detail:1}, vatOptions, heightAt=()=>0, renderTest) {
  const drawn={vat:0,atlas:0,calls:0,triangles:0,textures:0,geometries:0};
  let testVisible=[],testSelf=false,testSelfVat=false;
  function record(kind,count,faces,textures){
    if(!count)return;
    drawn[kind]+=count;drawn.calls++;drawn.triangles+=count*faces;drawn.geometries++;drawn.textures+=textures;
  }
  const onDraw=renderTest?count=>record('vat',count,VAT.tris,2):undefined;
  const vat=createMonkVat(scene,{...vatOptions,onDraw});
  const impostors=createMonkImpostors(scene,vatOptions?.loadAtlas,renderTest?count=>record('atlas',count,2,1):undefined);
  // Existing tests/benchmarks can opt into both models explicitly. Live visitors create both, but use the second only when the admin setting says 2 (#168).
  const variants=vatOptions?.variants??(!vatOptions&&!renderTest);
  const vat2=variants?createMonkVat(scene,{...vatOptions,variant:MONK2,onDraw:renderTest?count=>record("vat",count,MONK2.vat.tris,2):undefined}):null;
  const atlas2=variants?createMonkImpostors(scene,vatOptions?.loadAtlas,renderTest?count=>record("atlas",count,2,1):undefined,MONK2):null;
  // #481：第二种僧人的低模（约 1.6 MB）画面上真的有这种僧人才下载，远景图集（约 1.4 MB）远处真的有这种僧人才下载；
  // 没下载好之前照旧画成第一种；画面上只有一种僧人时，另一种不下载。
  let monkOn=false,want2=false;
  const need2=()=>{if(vat2&&monkOn&&!want2){want2=true;vat2.configure(true);}};
  // #168 维护者 2026-12-04：后台的 avatars 选 2 才用第二款（按 id，所有客户端一样）；选 1、或没有这个设定（旧服务器）都只用第一款，第二款也不下载
  const two=()=>S.avatars===2;
  const choose=id=>two()&&!!vat2?.ready&&monkVariantOf(id)===1;
  const lod=createMonkLOD(),sphere=new THREE.Sphere(new THREE.Vector3(),1.15),viewCenter=new THREE.Vector3();
  const testMatrix=new THREE.Matrix4();
  let lodOptions={on:true,nearLimit:60};
  const level=options=>options.on ? Math.round(options.detail) : 0;
  const make=detail=>{
    const stand=monkGeometry(false,detail),sit=monkGeometry(true,detail);
    return {stand,sit,selfStand:detail?monkGeometry(false,detail,true):stand,selfSit:detail?monkGeometry(true,detail,true):sit};
  };
  let detail=level(appearance),geo=make(detail);
  const solid = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: detail===0 });
  const shown = new Map(); // id -> { mesh, yaw, mat }

  function meshFor(id) {
    let e = shown.get(id);
    if (!e) {
      const mat = solid.clone(); // 每人一份，才能各自半透明、淡出
      const mesh = new THREE.Mesh(geo.stand, mat);
      mesh.userData.id = id;
      scene.add(mesh);
      e = { mesh, mat, yaw: Math.PI, phase:phaseOf(String(id)), matrix:new THREE.Matrix4() };
      shown.set(id, e);
    }
    return e;
  }
  function drop(id) { const e = shown.get(id); if (!e) return; scene.remove(e.mesh); e.mat.dispose(); shown.delete(id); }
  function configure(next){
    const desired=level(next);
    if(desired===detail)return;
    const previous=geo;
    detail=desired;
    geo=make(detail);
    solid.flatShading=detail===0;
    for(const [id,e] of shown){
      e.mesh.geometry=S.people.get(id)?.sitting?geo.sit:geo.stand;
      if(e.mat.flatShading===solid.flatShading)continue;
      e.mat.flatShading=solid.flatShading;
      e.mat.needsUpdate=true;
    }
    for(const geometry of new Set(Object.values(previous)))geometry.dispose();
  }

  // 每一帧：now 是 Date.now()（位置），pnow 是 performance.now()（淡出）
  function projected(actor,view){
    sphere.center.set(actor.x,actor.y+.64,actor.z);
    if(!view.frustum.intersectsSphere(sphere))return false;
    viewCenter.copy(sphere.center).applyMatrix4(view.camera.matrixWorldInverse);
    actor.px=1.3*view.focal/Math.max(.1,-viewCenter.z);
    return true;
  }
  function update(now, pnow, view) {
    const actors=[];
    const visible = S.status === 'live' || S.status === 'demo' || S.status === 'watch'; // 看不到大家时不画别人（诚实原则 2）；观礼看得到山门附近真的人（#116）
    for (const id of [...shown.keys()]) if (!visible || id === S.me || !S.people.has(id)) drop(id);
    if (!visible) return actors;
    // 区域（#75）：和我不在同一个区域的人（只有在门口才看得到）画得淡一点，"若隐若现"
    const mp = S.people.get(S.me), mc = mp ? posAt(mp, now) : null, myRegion = mc ? regionAt(mc.x, mc.z) : null;
    for (const [id, p] of S.people) {
      if (id === S.me) continue;
      const e = meshFor(id);
      const c = posAt(p, now), ex = p.dx - c.x, ez = p.dz - c.z;
      if (Math.hypot(ex, ez) > 0.02) e.yaw = facing(ex, ez); // 走路时面向前方
      else { const cz = p.sitting ? cushionAt(WORLD, c.x, c.z) : matAt(WORLD, c.x, c.z); if (cz) e.yaw = cz.yaw; } // 站在礼拜垫上：面向佛像（#359）； // 坐在蒲团上：面向佛座 / 讲坛（#344，照公分坐标查，不用另外广播朝向）
      const gy = heightAt(c.x, c.z); e.mesh.position.set(c.x, gy, c.z);
      const face = applyPose(e.mesh, p, pnow, S, now, gy); // 动作的姿势；鞠躬时转向对象
      if (face !== null) e.yaw = face;
      let d = e.yaw - e.mesh.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); e.mesh.rotation.y += d * 0.25;
      const g = p.sitting ? geo.sit : geo.stand; if (e.mesh.geometry !== g) e.mesh.geometry = g;
      // 暂离：半透明；离开：淡出
      let op = p.away ? 0.35 : 1;
      if (p.leaving) op *= Math.max(0, 1 - (pnow - p.leaving) / FADE_MS);
      const crossRegion=!!mc&&regionAt(c.x,c.z)!==myRegion;
      if (crossRegion) op *= 0.45;
      const status=monkStatusStyle(p.away,crossRegion,p.leaving,pnow);
      const t = op < 1; if (e.mat.transparent !== t) { e.mat.transparent = t; e.mat.needsUpdate = true; }
      e.mat.opacity = op; e.shown = op > 0.01; e.mesh.visible = e.shown && !vat.ready;
      if(!vat.ready||!e.shown)continue;
      const actor={
        id:String(id),px:0,x:e.mesh.position.x,y:vatOwnsPose(p.anim)?gy:e.mesh.position.y,z:e.mesh.position.z,yaw:e.mesh.rotation.y,
        clip:vatClip(p,pnow,Math.hypot(ex,ez)>.02,e.phase),opacity:status.opacity,tint:(.91+.09*e.phase)*status.tint,
        proxy:e.mesh,
      };
      if(view&&!projected(actor,view))continue;
      actor.matrix=vatMatrix(e.mesh,null,p.anim,e.matrix,gy);
      actors.push(actor);
    }
    return actors;
  }
  // 低模每帧：begin → 别人（update）→ 自己（self）→ end
  function addActor(actor,coverage=1){
    const matrix=actor.matrix??testMatrix.makeRotationY(actor.heading).setPosition(actor.x,actor.y,actor.z);
    (actor.variant?vat2:vat).add(matrix,actor.clip,actor.opacity,coverage,actor.tint);
  }
  function frame(now, pnow, self, view) {
    const useLod=vat.ready&&(renderTest?.lod??lodOptions.on)&&view;
    const brightness=view?.brightness??1;
    vat.begin(brightness,view?.monkLight);vat2?.begin(brightness,view?.monkLight);
    let actors;
    if(renderTest){
      for(const key of Object.keys(drawn))drawn[key]=0;
      actors=vat.ready&&S.status==='demo'&&view?renderTest.actors(pnow).filter(actor=>{
        actor.y=heightAt(actor.x,actor.z);
        return projected(actor,view);
      }):[];
      testVisible=actors;
    }else actors=update(now,pnow,useLod?view:null);
    const animated=view?.motion?.frame(view.ritualMotion&&monkOn,S,self.group,actors,pnow,id=>!choose(id)); // 扫地、上香的新动作（temple-front#143）：画了的人从这里拿掉
    if(vat2&&monkOn&&!want2&&two()&&(monkVariantOf(S.me)===1&&self?.p||actors.some(a=>monkVariantOf(a.id)===1)))need2();
    for(const actor of actors){actor.variant=choose(actor.id);if(actor.variant)actor.clip=variantClip(actor.clip,MONK_FRAMES.vat.clips);}
    if(useLod){
      const tiers=lod.update(actors,pnow,{nearLimit:Math.round(lodOptions.nearLimit)});
      if(tiers.far.some(e=>!e.actor.variant))impostors.load();
      if(tiers.far.some(e=>e.actor.variant))atlas2?.load();
      impostors.draw(tiers.far.filter(e=>!e.actor.variant),view.camera.position,brightness,view.monkLight);
      atlas2?.draw(tiers.far.filter(e=>e.actor.variant),view.camera.position,brightness,view.monkLight);
      for(const {actor,coverage} of tiers.near){
        addActor(actor,(actor.variant?atlas2:impostors).ready?coverage:1);
      }
      for(const {actor,coverage} of tiers.far){
        if(!(actor.variant?atlas2:impostors).ready&&actor.proxy)actor.proxy.visible=coverage===-1;
      }
    }else{
      lod.reset();impostors.draw([],null,brightness);atlas2?.draw([],null,brightness);
      for(const actor of actors)addActor(actor);
    }
    if (self) {
      const p = self.p, on = vat.ready && !!p && self.group.visible;
      if(renderTest){testSelf=!!p&&self.group.visible;testSelfVat=on;}
      self.body.visible = !on&&!animated;
      if (on&&!animated) {
        const c = posAt(p, now);
        const variant=choose(S.me),clip=vatClip(p,pnow,Math.hypot(p.dx-c.x,p.dz-c.z)>.02,phaseOf(String(S.me)));
        (variant?vat2:vat).add(vatMatrix(self.body,self.group,p.anim),variant?variantClip(clip,MONK_FRAMES.vat.clips):clip,1,1,monkStatusStyle(p.away,false,0,pnow).tint);
      }
    }
    vat.end();vat2?.end();
  }

  // 可以选的人（画面上看得到、不是正在离开的），给镜头的光线用
  const meshes = () => [...shown.values()].filter((e) => e.shown && !S.people.get(e.mesh.userData.id)?.leaving).map((e) => e.mesh);

  // atlasScale：远景人物图集的解析度（前台画质选项 monkAtlas，#481）：1 完整、0.5 一半；换了就放掉旧的、远处有人时再载新的
  return {update:frame,meshes,configure(next,monkModel=false,nextLod=lodOptions,atlasScale=impostors.scale){
    configure(next);lodOptions=nextLod;monkOn=monkModel;impostors.setScale(atlasScale);atlas2?.setScale(atlasScale);vat.configure(monkModel);if(!monkModel){want2=false;vat2?.configure(false);}else if(want2)vat2?.configure(true);
  },resetLOD:()=>lod.reset(),testPositions:()=>testVisible,
  testStats:()=>renderTest&&({visible:testVisible.length,culled:Math.max(0,renderTest.count-testVisible.length),
    vatState:vat.ready?'ready':vat.state==='ready'?'off':vat.state,atlasState:impostors.state,...drawn,
    self:Number(testSelf),vatOther:Math.max(0,drawn.vat-Number(testSelfVat))}),
  vat,impostors,vat2,atlas2,monkCounts:()=>({vat:vat.count+(vat2?.count??0),atlas:impostors.count+(atlas2?.count??0),atlasState:impostors.state,variant2Vat:vat2?.count??0,variant2Atlas:atlas2?.count??0}),count:()=>shown.size,
  dispose(){for(const id of [...shown.keys()])drop(id);for(const m of [vat,impostors,vat2,atlas2])m?.dispose?.();}, // #414 换地图：两套 VAT、两份远景图集、每个人的材质都放掉
  get geo(){return geo;},get flatShading(){return solid.flatShading;}};
}
