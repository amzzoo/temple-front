// 静山寺 · 3D 画面（#30）。
// - 地面、可走范围、障碍都从 rules.WORLD 生成，和服务器检查的是同一份。
// - 人（people.js）：Q 版僧人，大家同一种颜色；自己站在服务器确认过的位置（posAt），脚下有一圈淡淡的光；
//   点地面用 walk.js 一段一段走过去，服务器确认了才动。点一个人（拖动镜头不算）：app.js 打开名牌，可以向他鞠躬。
// - 寺院（temple.js）：佛陀时代的样子，每个障碍都画在它的占地上；香炉、钟、灯台点一下就过去做（拖动镜头不算）。
// - 时辰（sky.js）：天色、光线、灯笼、星星跟着访客当地的钟点变（预览用 ?hour= 或时辰面板）。不做季节。
// - 动作（anim.js）：鞠躬、三拜、合掌、敲木鱼、上香、点灯、敲钟都有姿势；鞠躬时转向对象。打开名牌的人脚下有一圈金色的目标框。
// 给 app.js 的接口：FX、hit、seat、ring、flare、arc、invalidate、width。这个文件夹只依赖 shared/ 和 vendor/。
import * as THREE from '../vendor/three.module.min.js';
import { WORLD, ACTIONS } from '../shared/rules.js';
import { posAt } from '../shared/room.js';
import { cushionAt, matAt } from '../shared/cushions.js';
import { CAM, clamp, orbit, facing, cameraFacing, groundHit, isTap, blockList, armLength, circuitYaw } from './geom.js';
import { createPeople, HEAD_Y, applyPose } from './people.js';
import {monkSceneLight} from './monk-vat.js';
import { createCrowd } from './crowd.js';
import { MODELS, createBricks, stupaBoxes } from './temple.js';
import { createEffects } from './effects.js';
import { sunDir, mix } from './sky.js';
import { DISTANT_MIST, MIST_OFF, MIST_AMOUNT, environmentAt, mistAt } from './environment.js';
import { createRain } from './weather.js';
import { createClouds } from './clouds.js';
import { createLampGlow } from './lamp-glow.js';
import { brighter } from './lamps.js';
import { createOfferings } from './offerings.js';
import { createLectureStage } from './lecture.js';
import { createBackgroundBuddha } from './background-buddha.js';
import { createGarden } from './garden.js';
import { createCarry } from './carry.js';
import { createSweep } from './sweep.js';
import { createCircuitMarker, stupaCenter } from './circuit.js';
import { createBirds, dayNight, bellSpots, bellNear } from './birds.js';
import { createLotus } from './lotus.js';
import { createSunShadows, createTempleLights, busyNear } from './lighting.js';
import { trackShadowDepth, resetShadowDepth } from './shadow-depth.js';
import { ringFitter } from './support.js';
import { createCourtyards } from './courtyard-art.js';
import { createMotion } from './ritual-motion.js';
import { createTempleMonks } from './temple-monks.js';
import { roomCamera } from './room-camera.js';
trackShadowDepth(THREE.Object3D); // 换地图时共用的影子深度材质别再上传旧贴图（#74，见 shadow-depth.js）

// 浏览器能不能用 WebGL 2（three.js 0.185 只用 WebGL 2；不能就请访客换浏览器）
export function webglOK() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

// 不支持 WebGL 时用：同样的接口，什么都不画（app.js 会请访客换浏览器，不进寺）
export function createInert() {
  return { FX: { entered: false, veil: 0, meLabelUntil: 0 }, hit: () => null, palette: () => null, seat: () => ({ x: -999, y: -999, r: 16 }), monks: () => [], monkBow() {}, invalidate() {}, ring() {}, flare() {}, arc() {}, width: 0, camYaw: () => 0 };
}

const COL = {
  sky: 0xa9b8c6, outside: 0x4a5640, court: 0x8b8374, stone: 0x6f665b, object: 0x9a7a4c, water: 0x46606c,
  meRing: 0xf3e3b5, marker: 0xf3e3b5, arc: 0xf6e7b8, target: 0xf2c14e,
};

export function createScene3D(cv, opts) {
  const initAt = performance.now();
  // 拆掉（dispose，#414 换地图）：所有事件都挂在 life 上，abort 一次全部拿掉；disposed 以后画面回圈不再排下一帧
  const life = new AbortController(); let disposed = false, raf = 0;
  const on = (target, type, fn, opt) => target.addEventListener(type, fn, { ...(typeof opt === 'object' ? opt : {}), signal: life.signal });
  const timings = [], intervals=[], rafIntervals=[], submissions=[];
  let longTasks=null;
  if(globalThis.PerformanceObserver?.supportedEntryTypes?.includes('longtask')){
    longTasks=0;
    const longObserver=new PerformanceObserver(list=>{longTasks+=list.getEntries().length;});longObserver.observe({type:'longtask'});life.signal.addEventListener('abort',()=>longObserver.disconnect());
  }
  const { S, fps, lowPower, walkTo, tapPerson, tapObject, tapCushion, tapMat, hour, weather = () => 'clear', selected,
    onFirstFrame, onLoad, renderTest } = opts;
  const FX = { entered: false, veil: 0, meLabelUntil: 0 };
  let W = 1, H = 1;

  // opts.renderer：沿用上一个画面的（#414 换地图）。renderer 自己的占位、查表贴图要 WebGL context 消失才会放，所以不要每次新建
  const ownRenderer = !opts.renderer;
  const renderer = opts.renderer || new THREE.WebGLRenderer({ canvas: cv, antialias: !lowPower, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lowPower ? 1 : 1.5));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COL.sky);
  scene.fog = new THREE.Fog(COL.sky, ...DISTANT_MIST);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, DISTANT_MIST[1] + 20);
  const viewProjection=new THREE.Matrix4();
  const wallView={frustum:new THREE.Frustum(),fov:camera.fov,screenH:1};
  const hemi = new THREE.HemisphereLight(0xeef2f6, 0x5b5346, 1.6); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dc, 1.4); sun.position.set(-12, 20, 10); scene.add(sun);
  const mobile = lowPower || matchMedia('(pointer: coarse)').matches;
  const sunShadows = createSunShadows(scene, sun, WORLD);
  const templeLights = createTempleLights(scene, WORLD, mobile ? 1 : 2);
  // 近灯投影（#168 7445228091）：投影范围里有人在走、在做动作（鞠躬、礼拜、上香……）、刚起身，影子要每帧跟上
  const shadowBusy = (x, z, r) => (S.status === 'live' || S.status === 'demo') && (templeMonks.busy(x, z, r) || busyNear(S.people.values(), x, z, r, Date.now(), performance.now(), posAt));
  // 星星：天上一圈点，晚上才看得到（不受雾影响）
  const starPos = new Float32Array(300 * 3);
  for (let i = 0; i < 300; i++) {
    const a = Math.random() * Math.PI * 2, e = 0.15 + Math.random() * 1.3, R = 85;
    starPos[i * 3] = Math.cos(a) * Math.cos(e) * R; starPos[i * 3 + 1] = Math.sin(e) * R; starPos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * R;
  }
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xf4f0e2, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  scene.add(stars);

  // ---------- 地图：从 WORLD 生成 ----------
  // 多边形 (x, z) → 平放在地上的形状。Shape 在 xy 平面，转 -90° 后 (x, -z) 落到 (x, 0, z)，挤出的厚度朝上
  const shapeOf = (poly) => new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  const flat = (poly, y, color) => {
    const g = new THREE.ShapeGeometry(shapeOf(poly)); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color })); m.position.y = y; return m;
  };
  // 外围地面延伸到雾的尽头。纯色平面随镜头移动，可覆盖不同院落数的地图。
  const outsideSize = (MIST_OFF[1] + 20) * 2.5; // 雾的档位（#74）调远或关掉时镜头看得更远，平面也要够大
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(outsideSize, outsideSize), new THREE.MeshLambertMaterial({ color: COL.outside }));
  outside.rotation.x = -Math.PI / 2; outside.position.y = -0.02; scene.add(outside);
  // 最先画、不写深度：地势起伏（#73）的地面低于 0 的地方不会被它盖住（外围的地形都在它上面）
  outside.material.depthWrite = false; outside.renderOrder = -1;
  const ground = flat(WORLD.walk, 0, COL.court);ground.receiveShadow=true;scene.add(ground); // 可走的庭院
  const lectureStage = createLectureStage(scene, WORLD, {renderer,onBuddhaReady:()=>sunShadows.invalidate()});
  const backgroundBuddha = createBackgroundBuddha(scene, WORLD);
  let earAt = 0;
  let loadKey=''; // 静态投影：载入完一件（几何、树叶、贴图）才重画，载入进度的其他回报不算
  const effects = createEffects(scene, WORLD, mobile,
    ground, renderer.capabilities.getMaxAnisotropy(),COL.outside,(p)=>{const key=p.done+'/'+p.total;if(key!==loadKey){loadKey=key;sunShadows.invalidate();}onLoad?.(p);},texture=>renderer.initTexture(texture),{persist:!renderTest}); // 每个障碍画在它的占地上
  const configureEffects=effects.configure;effects.configure=(patch)=>{sunShadows.invalidate();return configureEffects(patch);}; // 开关树枝、树叶卡这类会投影的东西：静态投影要重画
  const clouds = createClouds(scene);
  const lampGlow = createLampGlow(scene, WORLD); // 远处灯火柔光（#74）：夜里每盏油灯一团光晕，一次 draw
  const offerings = createOfferings(scene, WORLD); // 供灯的火焰、香炉里的香和香烟（#74）：照服务器确认过的 S.offerings 画
  // 时辰：照访客当地的钟点换天色、光线、灯笼、星星
  const rain = createRain(scene, lowPower);
  let lastSkyH = -1, lastWeather = null, lastMist = null, lastAmount = null, palette, monkLight;
  function applySky(h) {
    const w = weather();
    const mist = effects.mist, amount = S.mistAmount ?? MIST_AMOUNT; // 后台 scene.mist
    if (Math.abs(h - lastSkyH) < 0.002 && w === lastWeather && mist === lastMist && amount === lastAmount) return;
    lastSkyH = h; lastWeather = w; lastMist = mist; lastAmount = amount; // 时间约 7 秒变一次，切换天气、雾的档位立即生效
    const k = palette = environmentAt(h, w), d = sunDir(h);
    k.sunVector=d;
    monkLight=monkSceneLight(k,d,w);
    scene.background.setHex(k.sky); scene.fog.color.setHex(k.fog);
    [scene.fog.near, scene.fog.far] = mistAt(k, w, mist, amount);
    if (camera.far !== scene.fog.far + 20) { camera.far = scene.fog.far + 20; camera.updateProjectionMatrix(); } // 雾的尽头再远一点才裁掉，看不到切口
    hemi.color.setHex(k.hemiSky); hemi.groundColor.setHex(k.hemiGround); hemi.intensity = k.hemi;
    lectureStage.setBuddhaLight(k.weatherDay); // #102: local gold reflection follows daylight, not an emissive statue
    sun.color.setHex(k.sun); sun.intensity = k.sunI; sunShadows.setDirection(d.x,d.y,d.z);
    if(restyled && w==='clear'){ // 新院落的晴天：暖白的天、淡雾、柔和的光（#143）
      const f=Math.min(1,k.weatherDay*1.23)
      scene.background.lerp(new THREE.Color(0xffefce),.97*f)
      scene.fog.color.lerp(new THREE.Color(0xffefce),.95*f)
      if(mist?.on&&amount>0)scene.fog.near+=(9-scene.fog.near)*f // 远端照淡雾档位（mistAt），不另外拉近：拉到 158 m 时从山门看大殿七成是雾（amzzoo/temple#638）
      hemi.color.lerp(new THREE.Color(0xfff4dd),.85*f)
      hemi.groundColor.lerp(new THREE.Color(0xffddbd),.85*f)
      hemi.intensity+=(1.68-hemi.intensity)*f
      sun.color.lerp(new THREE.Color(0xffedcd),.78*f)
      sun.intensity+=(2.49-sun.intensity)*f
    }
    effects.temple.glow.color.setHex(mix(0x8a6a3c, 0xffd884, k.glow)); // 白天是灯罩的颜色，晚上亮起来
    stars.material.opacity = k.stars; stars.visible = k.stars > 0.01;
  }
  // 新院落（temple-front#143）：第一帧以后一帧建一件，建好才换上；restyled = 建好而且开着
  const courtyards = createCourtyards(scene, WORLD, effects);
  let restyled = false;
  for (const b of blockList()) {
    if (b.kind === 'water') { scene.add(flat(b.poly, 0.03, COL.water)); continue; }
    if (MODELS[b.key] || (courtyards && b.key.startsWith('shadeTree'))) continue; // 有样子的就不画方块（林荫树在 courtyard-art.js；没有样子的新障碍照样画出来，不会看不见）
    const g = new THREE.ExtrudeGeometry(shapeOf(b.poly), { depth: b.h, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
    scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: b.kind === 'object' ? COL.object : COL.stone })));
  }

  // ---------- 人 ----------
  const gy = effects.heightAt; // 地势起伏（#73）：脚下地面的高度（关掉是 0）
  // 这几个都要用 gy（地面高度）：一定要建在 gy 之后（#360 的绕塔石板建立时就量高度，放在前面会在 gy 定义前读到它、整个 3D 画面建不起来）
  const garden = createGarden(scene, WORLD, (x, z) => gy(x, z));
  const carry = createCarry(scene, S, (x, z) => gy(x, z));
  const bricks = createBricks(scene, S, WORLD, (x, z) => gy(x, z)); // 搬砖（#367）：工地上叠的砖、抱着的砖
  const sweepPiles = createSweep(scene, WORLD, (x, z) => gy(x, z)); // 要打扫的落叶（#368）：只画服务器确认过的堆数 // 挑水的扁担和水桶（#369）：只画服务器说挑着水的人 // 菜园的菜和水面（#366）：只画服务器确认过的状态
  const circuitMark = createCircuitMarker(scene, WORLD, (x, z) => gy(x, z)); // 绕塔的起点（#360）：佛塔本身不能点，点这块石板
  const birds = createBirds(scene, WORLD); // 鸟（#382）：画面的装饰，不是访客
  const bells = bellSpots(WORLD); // 风铃（#382）：只有声音，佛塔、亭子旁边才听得见
  const lotus = createLotus(scene, WORLD, (x, z) => gy(x, z)); // 莲池的莲叶、莲花（#382）：画面的装饰，只在有池子的地图
  const people = createPeople(scene,S,effects.monkAppearance,undefined,gy,renderTest); // 别人（人物低模用默认选项）
  const templeMonks = createTempleMonks(scene, WORLD, { heightAt: gy, groundAt: effects.groundAt }); // 寺里的僧人（#146）：不是访客，不在 S.people 里
  const crowd = createCrowd(scene, S, () => effects.relief, renderTest); // 远处人群（#116）：名单外的真人，格子人数，大概位置；渲染测试只画模拟的格子（#333）
  if (effects.crowdOn && effects.crowdLook.atlas) crowd.preload(effects.monkAtlasScale); // R5（#333 第 3 步）：图集先载，人群出现时已经在了（和远景人物共用一份，只下载一次）
  // 自己：和大家一样的僧人，脚下一圈淡淡的光（认得出哪一个是自己）
  const me = new THREE.Group();
  const meBody = new THREE.Mesh(people.geo.selfStand,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:people.flatShading}));
  meBody.castShadow=true;meBody.userData.dynamicCaster=true; // 静态投影重画时不把自己画进去（#74）
  meBody.userData.id = null; me.add(meBody);
  const meRing = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 32), new THREE.MeshBasicMaterial({ color: COL.meRing, transparent: true, opacity: 0.45, depthWrite: false }));
  meRing.rotation.x = -Math.PI / 2; me.add(meRing);
  // 三个光圈贴着脚下真的地面（地形、石板、夯土）、再抬一点点，坡上、石板边不埋进去（#74 7445207104；support.js）
  const fitMeRing = ringFitter(meRing.geometry, 0.015);
  // 目标框：打开名牌（选中）的那个人脚下一圈金色的光
  const selRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 32), new THREE.MeshBasicMaterial({ color: COL.target, transparent: true, opacity: 0.85, depthWrite: false }));
  selRing.rotation.x = -Math.PI / 2; selRing.visible = false; scene.add(selRing);
  const fitSelRing = ringFitter(selRing.geometry, 0.02);
  me.visible = false; scene.add(me);
  let faceYaw = Math.PI; // 一开始面向大殿（z 负方向）

  // 点地面时的落点记号
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.4, 24), new THREE.MeshBasicMaterial({ color: COL.marker, transparent: true, opacity: 0 }));
  marker.rotation.x = -Math.PI / 2; scene.add(marker);
  const fitMarker = ringFitter(marker.geometry, 0.025);
  let markerT = 0;

  // ---------- 视角 ----------
  const cam = { yaw: 0, pitch: CAM.pitch, dist: CAM.dist };
  const motion = createMotion(scene, WORLD, gy); // 扫地、上香的新动作（#143）
  const focus = new THREE.Vector3(WORLD.spawn.x, CAM.height, WORLD.spawn.z);
  let testAnchor=null;
  function setTestView(name){
    const preset=renderTest.setView(name);
    if(!preset)return;
    testAnchor=preset;
    const {x,z,yaw,pitch,dist}=testAnchor;
    focus.set(x,CAM.height+gy(x,z),z);
    Object.assign(cam,{yaw,pitch,dist});
    resetTestSample();
  }
  function resetTestSample(){
    intervals.length=0;rafIntervals.length=0;submissions.length=0;
    people.resetLOD();
    last=performance.now();lastRAF=0;
  }
  // 镜头不钻进塔（#360 实景反馈）：照阶梯砖塔一层一层的框把镜头往里收；碰到就马上收，离开以后慢慢放回原来的距离（滚轮照旧马上变）
  let arm = CAM.dist, armPulled = false, camFor = null, camBoxes = [], followAt = 0;
  function placeCamera() {
    if (camFor !== WORLD.blocks) { camFor = WORLD.blocks; camBoxes = stupaBoxes(WORLD).map((b) => { const g = gy((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); return { ...b, y0: b.y0 + g, y1: b.y1 + g }; }); }
    // 往上看（仰角低于 0.12）：镜头位置照 0.12 放、画面再往上转（#111 自由镜头），收镜头照同一个角度算
    const pitch = Math.max(cam.pitch, 0.12);
    let dist = cam.dist;
    if (!testAnchor && camBoxes.length) {
      const lim = Math.min(cam.dist, armLength(focus, cam.yaw, pitch, cam.dist, camBoxes));
      if (lim < arm || !armPulled) arm = lim; else arm += (lim - arm) * 0.12;
      armPulled = arm < cam.dist - 0.01; dist = arm;
    }
    const c = orbit(focus, cam.yaw, pitch, dist);
    if(restyled&&!testAnchor)roomCamera(c,focus,WORLD.regions); // 新的大殿、讲堂不剖开屋顶：镜头收在屋里
    camera.position.set(c.x, c.y, c.z); camera.lookAt(focus);
    if (cam.pitch < 0.12) camera.rotateX(0.12 - cam.pitch);
    outside.position.x = c.x;
    outside.position.z = c.z;
  }

  // ---------- 操作：左键拖动转视角、点一下走过去；右键拖动转视角并转身；滚轮 / 双指缩放 ----------
  const ptrs = new Map(); let pinch = null,lastInput=-Infinity,lastMove=-Infinity,lastDrag=-Infinity; // lastDrag：访客自己转镜头、缩放的时刻（绕塔时镜头跟着转，访客转过就先不跟）
  for(const type of ['pointerdown','pointermove','wheel']){
    on(cv,type,event=>{
      if(type!=='pointermove'||event.buttons||event.pointerType==='touch')lastInput=performance.now();
    },{passive:true});
  }
  const spread = () => { const [a, b] = [...ptrs.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  on(cv, 'pointerdown', (e) => {
    if (!FX.entered) return;
    try { cv.setPointerCapture(e.pointerId); } catch { /* 合成事件 */ }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, button: e.button, moved: 0, pinched: false });
    if (ptrs.size === 2) { for (const p of ptrs.values()) p.pinched = true; pinch = { d0: spread(), dist0: cam.dist }; }
  });
  on(cv, 'pointermove', (e) => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY; p.moved = Math.max(p.moved, Math.hypot(p.x - p.x0, p.y - p.y0));
    if (pinch && ptrs.size === 2) { lastDrag = performance.now(); cam.dist = clamp(pinch.dist0 * (pinch.d0 / spread()), CAM.min, CAM.max); return; }
    if (!isTap(p) || p.button === 2) { // 拖动
      lastDrag = performance.now();
      cam.yaw -= dx * 0.006; cam.pitch = clamp(cam.pitch + dy * 0.004, CAM.pitchMin, CAM.pitchMax);
      if (p.button === 2) faceYaw = cameraFacing(cam.yaw);
    }
  });
  const up = (e) => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null;
    if (e.type === 'pointerup' && isTap(p)) tapAt(e.clientX, e.clientY);
  };
  on(cv, 'pointerup', up); on(cv, 'pointercancel', up);
  on(cv, 'contextmenu', (e) => e.preventDefault());
  on(cv, 'wheel', (e) => { e.preventDefault(); cam.dist = clamp(cam.dist * Math.exp(e.deltaY * 0.0012), CAM.min, CAM.max); }, { passive: false });

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function aim(x, y) {
    const r = cv.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
  }
  // 光线碰到的人（别人、自己、寺里的僧人），离镜头近的优先。僧人不在 S.people 里，回 { id: 'monk0', monk: true }；隔着墙、屋顶点不到（#146）
  function personAt(x, y) {
    if (S.status !== 'live' && S.status !== 'demo') return null;
    aim(x, y);
    const h = ray.intersectObjects([...people.meshes(), ...(me.visible && S.people.get(S.me)?.sitting ? [meBody] : [])], false)[0]; // 自己只在坐着时点得到（「这是你的蒲团」）；站着点到自己当没点到，点的是后面的东西（#360：绕完站在柱子前面再点一次）
    const m = templeMonks.pick(ray.ray);
    if (m && !(h && h.distance < m.distance) && !occludedBefore(m.distance)) return { id: m.id, monk: true };
    if (!h) return null;
    return h.object === meBody ? S.people.get(S.me) || null : S.people.get(h.object.userData.id) || null;
  }
  // 光线碰到的物件（香炉、钟、灯台）→ 对应的动作（规则表里 near 是这个物件的那个）；菜园的土畦、水缸（#366）不在动作表，回物件的名字，app.js 的 tapObject 照名字处理
  const actionOf = (key) => Object.entries(ACTIONS).find(([, r]) => r.near === key)?.[0] || (/^plot\d+$|^tank$|^well$|^brickpile$|^bricksite$/.test(key) ? key : null) || (WORLD.objects[key]?.to ? key : null); // 带 to 的是往别张地图的入口（#414）
  function objectAt(x, y) {
    if (S.status !== 'live' && S.status !== 'demo') return null;
    aim(x, y);
    const h = ray.intersectObjects(Object.values(effects.temple.objects), false)[0];
    return h ? actionOf(h.object.userData.object) : null;
  }
  // 光线碰到的蒲团（#344）：InstancedMesh 的 instanceId 就是这个房间 points 的第几个；人比蒲团优先（tapAt 先看人）
  // 画面上看得到的蒲团都点得到（维护者 2026-12-01 09:38），不论自己在不在那座殿里；之后照真实寻路走过去（app.js tapCushion）。
  // 不隔墙误选：打到蒲团之后，同一条光线在蒲团前面先碰到现在显示着的墙、柱、屋顶（temple.occluders）就不算。只在点击、滑鼠指到时算，不是每帧
  const cushionHits = { n: 0, raw: 0, ok: 0, ms: 0, max: 0 }; // 读数：算了几次、打到蒲团几次、没被挡住几次、最近一次和最长花多少毫秒（debug.cushionHits）
  // 礼拜垫（amzzoo/temple#359）照蒲团同一套：看得到就点得到，被墙挡住不算
  function matHit(x, y) {
    if (S.status !== 'live' && S.status !== 'demo') return null;
    const mesh = effects.temple.cushions?.mats; if (!mesh) return null;
    aim(x, y);
    const h = ray.intersectObject(mesh, false)[0];
    const m = h && Number.isInteger(h.instanceId) ? mesh.userData.mats?.[h.instanceId] ?? null : null;
    if (!m) return null;
    const far = ray.far; ray.far = Math.max(0, h.distance - 0.05); const blocked = ray.intersectObjects(effects.temple.occluders(), false).length > 0; ray.far = far;
    return blocked ? null : m;
  }
  // 光线碰到的落叶堆（#368）：回第几处，没碰到是 null。点一下（tapAt）和滑鼠指到（hit，变手指）用同一个，只在这两时算、不是每帧
  // 隔着殿墙、屋顶（temple.occluders）不算，和蒲团一样（#368 维护者 2026-12-03 23:11：遮挡时恢复普通指针，提示和点得到的范围一致）
  function leafAt(x, y) {
    if (S.status !== 'live' && S.status !== 'demo') return null;
    aim(x, y);
    const h = sweepPiles.count() ? ray.intersectObject(sweepPiles.mesh, false)[0] : null;
    const pile = h && Number.isInteger(h.instanceId) ? sweepPiles.mesh.userData.spots[h.instanceId] ?? null : null;
    const site = pile === null ? sweepPiles.siteHit(ray) : null; // 扫把、木桩、石头（#368 实景反馈）：扫干净了也点得到，由 app.js 说扫干净了
    if (pile === null && !site) return null;
    return occludedBefore(pile !== null ? h.distance : site.d) ? null : pile ?? site.n;
  }
  // 光线在 d 米以内有没有被殿墙、屋顶挡住（aim 之后用）
  function occludedBefore(d) { const far = ray.far; ray.far = Math.max(0, d - 0.05); const b = ray.intersectObjects(effects.temple.occluders(), false).length > 0; ray.far = far; return b; }
  function cushionHit(x, y) {
    if (S.status !== 'live' && S.status !== 'demo') return null;
    const meshes = effects.temple.cushions?.meshes; if (!meshes?.length) return null;
    const t0 = performance.now();
    aim(x, y);
    const h = ray.intersectObjects(meshes, false)[0];
    const c = h && Number.isInteger(h.instanceId) ? h.object.userData.cushions?.[h.instanceId] ?? null : null;
    let blocked = false;
    if (c) { const far = ray.far; ray.far = Math.max(0, h.distance - 0.05); blocked = ray.intersectObjects(effects.temple.occluders(), false).length > 0; ray.far = far; }
    cushionHits.n++; if (c) cushionHits.raw++; if (c && !blocked) cushionHits.ok++; cushionHits.ms = performance.now() - t0; cushionHits.max = Math.max(cushionHits.max, cushionHits.ms);
    return c && !blocked ? c : null;
  }
  // 这一点能点的是什么：滑鼠指到（hit，变手指）和点一下（tapAt）都只用这一份（amzzoo/temple#368 #360 维护者 2026-12-04：两份清单漏过绕塔）。
  // 照这个顺序，第一个碰到的算：人 → 物件（香炉、钟、灯台、菜畦、水缸、水井、砖堆、工地、地图入口）→ 绕塔 → 落叶 / 扫把 / 木桩 / 石圈 → 蒲团 → 拜垫；
  // 都没有是 null（地上走路、佛像、装饰、被墙挡住的不算能点，普通指针）。只在滑鼠事件、点一下时算，不是每帧。
  function targetAt(x, y) {
    if (S.status !== 'live' && S.status !== 'demo') return null;
    const p = personAt(x, y); if (p) return { kind: 'person', p };
    const a = objectAt(x, y); if (a) return { kind: 'object', key: a };
    if (circuitMark) { aim(x, y); const d = circuitMark.hit(ray); if (d !== null && !occludedBefore(d)) return { kind: 'object', key: 'circuit' }; } // 绕塔的柱子、石板、幡（#360）
    const l = leafAt(x, y); if (l !== null) return { kind: 'object', key: 'leaf' + l }; // 落叶堆和扫把、木桩、石头（#368）：交给 app.js 照物件的名字处理
    const c = tapCushion && cushionHit(x, y); if (c) return { kind: 'cushion', c };
    const m = tapMat && matHit(x, y); if (m) return { kind: 'mat', m };
    return null;
  }
  let tapProbe = null; // 只给测试用（debug.tapProbe）：设了就把点到的东西交给它、不真的去做，冒烟测试拿来对"手指"和"点一下"是不是同一个
  // 点一下：点到人就交给 app.js（打开名牌）；点到物件就去做那个动作；不然算出地面上的点，交给 walk.js 走过去（走不到由 app.js 提示）
  function tapAt(x, y) {
    if (S.status !== 'live' && S.status !== 'demo') return;
    const t = targetAt(x, y);
    if (tapProbe) { tapProbe(t); return; }
    if (t?.kind === 'person') { tapPerson?.(t.p); return; }
    if (t?.kind === 'object') { tapObject?.(t.key); return; }
    if (t?.kind === 'cushion') { tapCushion(t.c); return; }
    if (t?.kind === 'mat') { tapMat(t.m); return; }
    aim(x, y);
    const h = groundHit(ray.ray.origin, ray.ray.direction, effects.relief.on ? gy : null, effects.relief.max, effects.relief.box); if (!h) return;
    const g = { x: Math.round(h.x * 100) / 100, z: Math.round(h.z * 100) / 100 }; // 和协议一样到公分
    { const b = gy(g.x, g.z); marker.position.set(g.x, b, g.z); fitMarker(g.x, g.z, b, effects.groundAt, effects.supportVersion); } markerT = performance.now();
    walkTo?.(g);
  }

  // ---------- 每一帧 ----------
  function update(tms) {
    const selectedDpr=effects.pixelRatio;
    const nativeDpr=devicePixelRatio||1;
    const dpr=selectedDpr===0?nativeDpr:selectedDpr??Math.min(nativeDpr,lowPower?1:1.5);
    if(dpr!==renderer.getPixelRatio())renderer.setPixelRatio(dpr);
    people.configure(effects.monkAppearance, effects.monkModelOn,effects.monkLod,effects.monkAtlasScale);
    if(meBody.material.flatShading!==people.flatShading){
      meBody.material.flatShading=people.flatShading;
      meBody.material.needsUpdate=true;
    }
    const p = S.people.get(S.me);
    const g=p?.sitting?people.geo.selfSit:people.geo.selfStand;
    if(meBody.geometry!==g)meBody.geometry=g;
    if (p) {
      const c = posAt(p, Date.now()), ex = p.dx - c.x, ez = p.dz - c.z;
      if(Math.hypot(ex,ez)>0.02){
        lastMove=tms;faceYaw=facing(ex,ez); // 走路不算操作：渐进载入照常做，不然一进寺就走，大殿、树木反而更晚出来（amzzoo/temple#638）
        if(testAnchor){testAnchor=null;renderTest.manualView();}
      } else { const cz = p.sitting ? cushionAt(WORLD, c.x, c.z) : matAt(WORLD, c.x, c.z); if (cz) faceYaw = cz.yaw; } // 坐在蒲团上：面向佛座 / 讲坛（#344）；站在礼拜垫上：面向佛像（#359）
      const ground = gy(c.x, c.z); me.visible = true; me.position.set(c.x, ground, c.z);
      const face = applyPose(meBody, p, tms, S, Date.now()); if (face !== null) faceYaw = face; // 动作的姿势；鞠躬时转向对象
      let d = faceYaw - me.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); me.rotation.y += d * 0.25;
      meRing.rotation.z = -me.rotation.y; fitMeRing(c.x, c.z, ground, effects.groundAt, effects.supportVersion); // 光圈不跟着人转（顶点高度照世界的方向算好了）
      if(!testAnchor){
        // 照时间跟（#360：60 帧时每帧收两成，和原来一样；画面慢的机器镜头也不会落在人后面好几米）
        const dt = Math.min(0.5, Math.max(0, tms - followAt) / 1000), kf = 1 - Math.exp(-dt / 0.075);
        focus.x += (c.x - focus.x) * kf; focus.z += (c.z - focus.z) * kf;
        focus.y += (CAM.height + ground - focus.y) * kf;
        // 绕塔（#360 实景反馈）：镜头跟着人绕，在人的后面、稍微偏外（看得到前面的路，佛塔在右边）
        // 照时间转（每 0.6 秒收掉六成多的差），画面慢的机器也跟得上；访客 3 秒内自己转过镜头就先不跟
        if (opts.circling?.() && !ptrs.size && performance.now() - lastDrag > 3000) {
          const sc = stupaCenter(WORLD), yw = sc ? circuitYaw(sc, c) : null;
          if (yw !== null) { let dy = yw - cam.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); cam.yaw += dy * (1 - Math.exp(-dt / 0.6)); }
        }
      }
      followAt = tms;
    } else me.visible = false;
    crowd.update(Date.now(), tms, effects.crowdOn, { ...effects.crowdLook, brightness: monkLight?.brightness ?? 1, light: monkLight }); // 画法、淡一点、此刻的光线（和远景人物同一种亮度）
    lectureStage.update(tms);
    lotus.update(tms, effects.lotus);
    { const near = birds.update(tms, effects.birds, focus); if (tms - earAt > 1000) { earAt = tms; opts.birdsNear?.(near, hour ? dayNight(hour()) : null, bellNear(bells, focus)); } } // 一秒告诉声音一次：最近的鸟多近、现在白天还是夜里、离风铃多近
    garden.update(S.status === 'live' || S.status === 'demo' ? S.garden : null, Date.now() + (S.offset || 0), tms);
    carry.update(Date.now()); bricks.update(Date.now());
    { const live = S.status === 'live' || S.status === 'demo', p = live ? S.people.get(S.me) : null; // 自己走近扫把闪两下（#368）：只在本机算
      sweepPiles.update(live ? S.leaves : null, Date.now() + (S.offset || 0), tms, p ? posAt(p, Date.now()) : null); }
    // 目标框跟着选中的人（他离开、或看不到大家时就收起来）
    const sp = selected?.(), live = S.status === 'live' || S.status === 'demo';
    const sq = sp && live && !sp.leaving ? S.people.get(sp.id) ?? templeMonks.at(sp.id) : null;
    if (sq) { const c2 = S.people.has(sp.id) ? posAt(sq, Date.now()) : sq, b2 = gy(c2.x, c2.z); selRing.position.set(c2.x, b2, c2.z); fitSelRing(c2.x, c2.z, b2, effects.groundAt, effects.supportVersion); selRing.material.opacity = 0.6 + 0.25 * Math.sin(tms / 300); }
    selRing.visible = !!sq;
    if(courtyards&&!firstFrame)courtyards.step();
    const look=effects.courtyard,styled=!!courtyards?.ready&&look.on;
    if(styled!==restyled){restyled=styled;lectureStage.hangPlaques(styled);lastSkyH=-1;sunShadows.invalidate();}
    if (hour) applySky(hour());
    // 后台 scene.lamps（temple-front#146）：大家一起的灯光亮度，乘在访客自己的「画面设定」上；供灯、上香的光也一起
    const lampK=S.lampAmount??1,lampOptions=brighter(effects.lampOptions,lampK),lampLight=brighter(effects.lampLight,lampK),lampHalo=brighter(effects.lampGlow,lampK);
    if(palette)courtyards?.update(focus,{dir:palette.sunVector,day:palette.weatherDay,clear:lastWeather==='clear',glow:palette.glow,power:lampK,halo:lampHalo,lampLight,focal:wallView.screenH/(2*Math.tan(camera.fov*Math.PI/360)),tms},look);
    focus.keepRoof=restyled; // 新屋顶盖在原来的位置上：原来的大殿、东讲堂屋顶收起来，走进去也不剖开
    sunShadows.update(focus,effects.sunShadows,Boolean(palette && palette.glow<0.25),effects.shadowResolution,effects.staticShadows,tms);
    { const glow = palette?.glow ?? 0, lit = live ? S.offerings?.lamp?.length ?? 0 : 0, incense = live ? S.offerings?.incense?.length ?? 0 : 0;
      templeLights.update(focus,glow,lit,lampOptions,effects.lampShadows,incense,tms,shadowBusy,restyled);
      effects.lampLightMap.update(lampLight,glow,lit,incense,templeLights.near(),restyled); // 远处灯火照明（#74）：近处有真灯光的那一两盏扣掉烘焙的那一份
      effects.temple.glow.visible = glow > 0.04; } // 石柱油灯白天不点（lamps.js：天黑了才亮），不是白天也挂着一朵火
    rain.update(tms, focus, palette?.rainOpacity || 0);
    const age = (tms - markerT) / 900; marker.material.opacity = age < 1 ? 0.8 * (1 - age) : 0;
    for (const a of [...arcs]) { // 鞠躬的弧线：慢慢淡掉
      const k = (tms - a.t0) / ARC_MS;
      if (k >= 1) { scene.remove(a.line); a.line.geometry.dispose(); a.line.material.dispose(); arcs.delete(a); continue; }
      a.line.material.opacity = 0.9 * (1 - k);
    }
    if(testAnchor&&(cam.pitch!==testAnchor.pitch||cam.yaw!==testAnchor.yaw||cam.dist!==testAnchor.dist))renderTest.manualView();
    placeCamera();
    clouds.update(effects.clouds,palette,camera.position,lastWeather);
    camera.updateMatrixWorld();
    wallView.screenH=H*renderer.getPixelRatio();
    lampGlow.update(palette?.glow??0,lampHalo,wallView.screenH/(2*Math.tan(camera.fov*Math.PI/360)),tms);
    offerings.update(live ? S.offerings : null,palette?.glow??0,tms,Date.now()+(S.offset||0),lampHalo,wallView.screenH/(2*Math.tan(camera.fov*Math.PI/360)));
    wallView.sunShadows=sunShadows.active();
    wallView.frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    people.update(Date.now(),tms,{p:S.people.get(S.me),group:me,body:meBody},{
      camera,frustum:wallView.frustum,focal:wallView.screenH/(2*Math.tan(camera.fov*Math.PI/360)),
      brightness:monkLight?.brightness??1, monkLight, motion,ritualMotion:effects.ritualMotion,
    });
    templeMonks.update(S,effects.templeMonks&&!renderTest,Date.now()+(S.offset||0),{frustum:wallView.frustum,brightness:monkLight?.brightness??1,monkLight});
    const shadowPositions=[];
    if(effects.contactShadows){
      const now=Date.now();
      if(mobile){
        const own=S.people.get(S.me);
        if(live&&own&&!own.leaving&&!own.away)shadowPositions.push(posAt(own,now));
        const max=shadowPositions.length+60;
        const addNear=p=>{if(shadowPositions.length<max&&(p.x-focus.x)**2+(p.z-focus.z)**2<=144)shadowPositions.push(p);};
        if(live)for(const [id,p] of S.people){if(shadowPositions.length>=max)break;if(id!==S.me&&!p.leaving&&!p.away)addNear(posAt(p,now));}
        if(renderTest)for(const p of people.testPositions()){if(shadowPositions.length>=max)break;addNear(p);}
        templeMonks.positions().forEach(addNear);
      }else{
        if(live)for(const p of S.people.values())if(!p.leaving&&!p.away)shadowPositions.push(posAt(p,now));
        if(renderTest)shadowPositions.push(...people.testPositions());
        shadowPositions.push(...templeMonks.positions());
      }
    }
    if(effects.update(camera.position,shadowPositions,focus,wallView))sunShadows.invalidate(); // 关着室内遮光、走进殿里：屋顶不再投影，静态投影要重画
  }
  let last = 0, lastRAF=0,firstFrame=true;
  function frame(tms) {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    const frameGap=tms-lastRAF;
    if(lastRAF&&!document.hidden&&frameGap<1000){rafIntervals.push(frameGap);if(rafIntervals.length>60)rafIntervals.shift();}
    lastRAF=tms;
    if (tms - last < 1000 / fps() - 2) return;
    const interval=tms-last;
    last = tms; const started = performance.now(); update(tms);
    const submitStart=performance.now();const restoreCasters=sunShadows.beforeRender(scene);renderer.render(scene, camera);restoreCasters?.();
    submissions.push(performance.now()-submitStart);if(submissions.length>60)submissions.shift();
    timings.push(performance.now()-started);if(timings.length>240)timings.shift();
    if(firstFrame){firstFrame=false;onFirstFrame?.();}
    else if(!document.hidden){
      if(renderTest||interval<1000){intervals.push(interval);if(intervals.length>60)intervals.shift();}
      if(effects.loadingPending)effects.tickLoading(tms,frameGap,lastInput,{
        player:me.visible?me.position:focus,
        eye:camera.position,target:focus,
        direction:{x:-Math.sin(cam.yaw),z:-Math.cos(cam.yaw)},moving:tms-lastMove<1500,
      });
    }
  }
  function resize() { W = innerWidth; H = innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); }
  on(globalThis, 'resize', resize);
  if(renderTest){
    setTestView('entrance');
    on(document,'visibilitychange',resetTestSample);
  }
  resize(); placeCamera();
  const initMs = performance.now()-initAt;
  raf = requestAnimationFrame(frame);

  // 人物在画面上的位置（选人的小框用）；在镜头后面就放到画面外
  const v3 = new THREE.Vector3();
  const headY = (p) => (p.sitting ? HEAD_Y.sit : HEAD_Y.stand);
  // 一个人的头顶在哪里（世界坐标，再高 up 米）：访客照服务器的位置，僧人照画出来的那一位；没画出来的僧人是 null
  function headAt(p, up, out = new THREE.Vector3()) {
    const m = p.monk ? templeMonks.at(p.id) : null; if (p.monk && !m) return null;
    const c = m ?? posAt(p, Date.now());
    return out.set(c.x, (m?.y ?? gy(c.x, c.z)) + (m ? m.height : headY(p)) + up, c.z);
  }
  function seat(p) {
    if (!headAt(p, 0.45, v3) || v3.project(camera).z > 1) return { x: -999, y: -999, r: 16 };
    return { x: ((v3.x + 1) / 2) * W, y: ((1 - v3.y) / 2) * H, r: 16 };
  }

  // 鞠躬：两个人的头之间画一道弧线，1.6 秒淡掉（两个人都要在画面上；对象也可以是僧人）
  const ARC_MS = 1600, arcs = new Set();
  function arc(byId, toId) {
    const a = S.people.get(byId), b = S.people.get(toId) ?? { id: toId, monk: true }; if (!a) return;
    const A = headAt(a, 0.2), B = headAt(b, 0.2); if (!B) return;
    const mid = A.clone().add(B).multiplyScalar(0.5); mid.y += 0.4 + A.distanceTo(B) * 0.2;
    const pts = new THREE.QuadraticBezierCurve3(A, mid, B).getPoints(24);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: COL.arc, transparent: true, opacity: 0.9 }));
    scene.add(line); arcs.add({ line, t0: performance.now() });
  }

  return {
    FX, three: true, effects,
    prewarm:()=>renderer.compileAsync(scene,camera),
    performance(){
      if(!intervals.length)return null;
      const sorted=[...intervals].sort((a,b)=>a-b);
      return {
        frames:sorted.length,
        fps:1000*sorted.length/sorted.reduce((a,b)=>a+b,0),
        raf:rafIntervals.length?1000*rafIntervals.length/rafIntervals.reduce((a,b)=>a+b,0):0,
        cpu:submissions.reduce((a,b)=>a+b,0)/submissions.length,
        p95:sorted[Math.ceil(sorted.length*.95)-1],
        max:sorted.at(-1),
        calls:renderer.info.render.calls,
        triangles:renderer.info.render.triangles,
        geometries:renderer.info.memory.geometries,
        textures:renderer.info.memory.textures,
        longTasks,
        shadowRedraws:sunShadows.redraws(),
      };
    },
    renderTest:renderTest?{
      setCount(count){renderTest.setCount(count);resetTestSample();},
      setLOD(on){renderTest.setLOD(on);resetTestSample();},
      setView:setTestView,
      clear(){renderTest.clear();resetTestSample();},
      stats:()=>({count:renderTest.count,lod:renderTest.lod,view:renderTest.view,dpr:renderer.getPixelRatio(),...people.testStats(),
        crowd:renderTest.crowd?.n??0,crowdDrawn:crowd.count,crowdKB:(crowd.uploadBytes/1024).toFixed(1),crowdMode:crowd.mode,crowdLayouts:crowd.layouts}),
    }:null,
    setLecture: (frame) => lectureStage.setFrame(frame),
    lectureVolume: (position) => lectureStage.volumeAt(position),
    lecturePlace: (position) => lectureStage.placeAt(position), lecturePlaces: lectureStage.places, // 分堂（#76 P2）
    // 滑鼠指到的地方能不能点（变不变手指）：和点一下（tapAt）是同一个 targetAt，两边不会再各漏各的（#368 #360）
    hit: targetAt,
    palette: () => null,
    seat,
    monks: templeMonks.ids, monkBow: templeMonks.bow, // 寺里的僧人（#146）：画面上有的那几位的 id；服务器确认了有人向他鞠躬
    invalidate() {}, ring() {}, flare() {}, arc,
    get width() { return W; },
    camYaw: () => cam.yaw, // WASD 走路用：前后左右照镜头的方向
    // 整个拆掉（#414 换地图）：停回圈、拿掉事件、各模块自己的 dispose，最后把场景里剩下的几何、材质、贴图都放掉。
    // 之后晚到的非同步载入（贴图、人物资料）就算挂进这个场景也不会再画、不会上传到 GPU（renderer 已经 dispose）。可以重复呼叫
    get disposed() { return disposed; },
    get renderer() { return renderer; },
    dispose() {
      if (disposed) return; disposed = true;
      cancelAnimationFrame(raf); life.abort();
      // 先把场景里现在挂着的都放掉（几何、材质、贴图、灯的阴影），再叫各模块自己的 dispose（会把自己的 mesh 拿出场景，
      // 放掉不在场景里的东西：worker、快取、还在载入的）。顺序反过来的话，被模块先拿出去的 mesh 上的贴图就漏掉了
      const seen = new Set();
      scene.traverse((o) => {
        if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
        for (const m of [].concat(o.material || [])) if (!seen.has(m)) {
          seen.add(m);
          for (const v of [...Object.values(m), ...Object.values(m.uniforms || {}).map((u) => u && u.value)]) if (v && v.isTexture && !seen.has(v)) { seen.add(v); v.dispose(); } // 人物 VAT 之类的贴图在 uniforms 里
          m.dispose();
        }
        if (o.isInstancedMesh) o.dispose();
        if (o.isLight) o.dispose?.(); // 灯的阴影贴图（shadow.map）不在任何材质上，要灯自己放
      });
      for (const t of [scene.background, scene.environment]) if (t && t.isTexture) t.dispose();
      for (const m of [effects, motion, offerings, people, templeMonks, crowd, garden, carry, bricks, sweepPiles, circuitMark, birds, lotus, lectureStage, backgroundBuddha, clouds, rain, templeLights, sunShadows]) try { m?.dispose?.(); } catch (e) { console.warn('[3d] dispose', e); }
      scene.clear();
      renderer.renderLists.dispose(); if (ownRenderer) renderer.dispose(); // 借来的 renderer 留给下一个画面
      else resetShadowDepth(renderer); // 它的影子深度材质还指着刚放掉的贴图：标成要重选程式，下一个画面不会把旧贴图传回 GPU（#74）
    },
    debug: { motion:()=>motion.debug(), templeMonks:()=>templeMonks.debug(), courtyards:()=>({restyled,...courtyards?.debug()}), cushionHits: () => ({ ...cushionHits }), offerings: () => offerings.debug(), lampLight: () => ({ mix: effects.lampLightMap.mix(), bake: effects.lampLightMap.bake, near: templeLights.near(), shadowRedraws: templeLights.shadowRedraws(), shadow: templeLights.shadowActive() }), sweep: () => sweepPiles.debug(), backgroundBuddha: () => backgroundBuddha.debug(), circuit: () => ({ post: circuitMark?.post ?? null, start: circuitMark?.start ?? null, arm, dist: cam.dist, yaw: cam.yaw, circling: !!opts.circling?.(), cam: { x: camera.position.x, y: camera.position.y, z: camera.position.z } }), stats: () => ({rain:rain.visible,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,dpr:renderer.getPixelRatio(),initMs,timings:[...timings],clouds:clouds.count(),sunShadow:sunShadows.active(),shadowResolution:sunShadows.resolution(),lampShadow:templeLights.shadowActive()}), lecture: () => lectureStage.debug(), cam, me: () => ({ x: me.position.x, z: me.position.z, ry: me.rotation.y, visible: me.visible }), tapAt, objectAt, targetAt, tapProbe: (fn) => { tapProbe = typeof fn === 'function' ? fn : null; }, target: () => selRing.visible, sky: () => ({ h: lastSkyH, weather: lastWeather, ...palette, monkLight, rainVisible: rain.mesh.visible, rainCount: rain.count }), people: () => people.count(), crowd: () => crowd.count, monkLod: () => people.monkCounts(), seatOf: (id) => { const p = S.people.get(id); return p ? seat(p) : null; }, screenOf: (key) => { const o = typeof key === 'string' ? WORLD.objects[key] : key; if (!o) return null; v3.set(o.x, o.y ?? 1.0, o.z).project(camera); return { x: ((v3.x + 1) / 2) * W, y: ((1 - v3.y) / 2) * H }; } },
  };
}
