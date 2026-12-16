// 静山寺 · 人物低模（#168：维护者决定默认用 Tripo 1000 Mesh，1,818 个三角形；GPU 顶点动画 VAT + Instancing）
// - 资源在 public/models/（README 有格式和授权）。保留 V6 的行走、合掌鞠躬（人际鞠躬，#168 11 号）和静坐，追加 V33 的待机、供奉和起身，V34 的一拜（礼拜改用它）。
// - 只是画法：画谁、在哪里、做什么动作，照旧由 people.js 决定（只画服务器确认过的人；看不到大家时不画别人，诚实原则 2）。
//   people.js 的每个人还留着原来的模型当"替身"（看不见，但选人、名牌、姿势都照旧用它），这里每帧照替身的位置、朝向、姿势画出来。
// - 近景保留正式站的雾及投影，人物表面用 V6 的柔光，与远景的烘焙图集相配。
// - 载入失败（网络、浏览器不支持）就照旧画原来的程序模型。
import * as THREE from '../vendor/three.module.min.js';
import {MONK_FRAMES,patchMonkFade} from './monk-lod.js';

export function monkSceneLight(palette, direction, weather='clear'){
 const g=Math.max(0,Math.min(1,palette.glow));
 const weatherScale=({clear:1,overcast:.94,rain:.88,fog:.92})[weather]??1;
 const c=palette.hemiSky;
 const tint=[(c>>16)&255,(c>>8)&255,c&255].map(v=>.82+.18*v/255);
 const n=Math.hypot(direction.x,direction.y,direction.z)||1;
 return {brightness:(.82-.27*g-.0825*g*g)*weatherScale,tint,direction:[direction.x/n,direction.y/n,direction.z/n],strength:.18*(1-.5*g)*weatherScale};
}
export const MONK_TONE_GLSL="uniform vec3 monkTintColor;\nvec3 monkTone(vec3 c) { return mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.86) * monkTintColor; }\n";
const clips=MONK_FRAMES.vat.clips;
export const VAT = Object.freeze({ width: 1024, rows: 3*clips.reduce((n,c)=>n+c.frames,0), verts: 1189, tris: 1818, scale: 1.3 });
// [起始帧, 帧数, 一圈多少毫秒]
export const CLIPS=Object.freeze(Object.fromEntries(clips.map(c=>[c.name,[c.start,c.frames,c.ms]])));
// 由 VAT 自己播的动作（规则表的动作名）：片段名就是动作名，只有礼拜用的是 V34 那段（worshipV34，#246）
const bodyActions=new Set(clips.filter(c=>c.oneShot&&c.name!=='rise').map(c=>c.name==='worshipV34'?'worship':c.name));
// 相对这个模块（#301）：网站根目录和 GitHub Pages 的子路径都对
const modelURL = (name) => new URL('../models/' + name, import.meta.url).href;
export const FILES = Object.freeze({ vat: modelURL('monk-vat.bin'), uv: modelURL('monk-uv.bin'), index: modelURL('monk-index.bin'), color: modelURL('monk-color.jpg') });
export const BYTES = Object.freeze({ vat: VAT.width * VAT.rows * 8, uv: VAT.verts * 8, index: VAT.tris * 6 });

// 每个人这一刻用哪一段、在第几帧（纯函数，测试直接用）。回传 [起始帧, 帧数, 帧的位置 0..帧数)
// - 服务端动作从确认的 t0 开始，长度照规则表的 dur。
// - 起身跟随服务端确认的出定状态；静坐和走路按相位循环。
export function vatClip(p, pnow, moving, phase = 0) {
  const a = p.anim;
  if (vatOwnsPose(a) && a.dur > 0) {
    const k = (pnow - a.t0) / a.dur;
    if (k >= 0 && k < 1) {
      if (a.type === 'worship') { const [s, n] = CLIPS.worshipV34; return [s, n, worshipBow(a, pnow).phase * n]; }
      const [s, n] = CLIPS[a.type]; return [s, n, k * n];
    }
  }
  const k=(pnow-p.riseAt)/CLIPS.rise[2];
  if(!p.sitting&&!moving&&k>=0&&k<1)return [CLIPS.rise[0],CLIPS.rise[1],k*CLIPS.rise[1]];
  const [s, n, ms] = p.sitting ? CLIPS.sit : moving ? CLIPS.walk : CLIPS.idle;
  if(n===1)return [s,n,0];
  const f = (((pnow / ms + phase) % 1) + 1) % 1;
  return [s, n, f * n];
}
// 礼拜（amzzoo/temple#246）：V34 的一段是一拜（6 秒）。从服务器的 t0 起算第几拜（0 起）、这一拜到哪里（0..1）；
// 拜几次由规则表的 dur 决定（dur 一到 vatClip 就回到待机 / 行走）。提前结束不用另外处理：服务器确认动作结束、
// anim 拿掉（或 dur 改短）就是同一条"动作结束"的路，近景、远景、V4.1 都跟着回去。
export function worshipBow(anim, pnow) {
  const ms = CLIPS.worshipV34[2], e = Math.max(0, pnow - anim.t0), bow = Math.floor(e / ms);
  return { bow, phase: (e - bow * ms) / ms };
}
// 这个动作由 VAT 自己播（不用替身的整个人前倾）：鞠躬、礼拜、上香、敲钟、点灯
export const vatOwnsPose = (anim) => bodyActions.has(anim?.type);
// id → 0..1 的固定相位
export function phaseOf(id) { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; }

// 换掉 three.js 着色器里顶点的来源：位置、法线从 VAT 贴图取（照这个实例的 aAnim 在两帧之间内插）
function vatHead(format){return `
uniform highp sampler2D vatTex;
uniform float vatScale;
attribute vec3 aAnim;
attribute vec3 aFade;${format.look?'\nattribute vec2 aLook;':''}
varying vec2 vMonkFade;
varying float vMonkTint;
vec3 vatAt(int frame, int id) { return texelFetch(vatTex, ivec2(id % ${format.width}, frame * ${format.rowsPerFrame??3} + id / ${format.width}), 0).xyz; }
`;}
// 帧的位置在 main() 一开头算一次，法线、位置两段共用（深度着色器里的法线段可能被 #ifdef 拿掉）
function vatFrame(layout){const oneShot=layout.filter(c=>c.oneShot).map(c=>`vatS == ${c.start}`).join(' || ');return `int vatId = gl_VertexID * 2;
 int vatN = int(aAnim.y + .5), vatS = int(aAnim.x + .5);
 int vatA = int(floor(aAnim.z)) % vatN;
 int vatB = ${oneShot} ? min(vatA + 1, vatN - 1) : (vatA + 1) % vatN;
 float vatF = fract(aAnim.z);`;}
// 转头、点头（format.look = { neck: 脖子存在第几个「顶点」, soft: 上下几米内慢慢跟着动 }）：aLook 是往左右转多少、低下多少（弧度），脖子以上跟着动。
// 脖子的位置、往上的方向每一帧不一样（扫地时身体前倾），存在顶点后面空着的格子里
const lookHead = (look) => (look ? `
 vec3 neckAt = mix(vatAt(vatS + vatA, ${look.neck * 2}), vatAt(vatS + vatB, ${look.neck * 2}), vatF) * vatScale, neckUp = mix(vatAt(vatS + vatA, ${look.neck * 2 + 1}), vatAt(vatS + vatB, ${look.neck * 2 + 1}), vatF);
 vec2 lookA = aLook == vec2(0.) ? vec2(0.) : aLook * smoothstep(-${look.soft.toFixed(3)}, ${look.soft.toFixed(3)}, dot(mix(vatAt(vatS + vatA, vatId), vatAt(vatS + vatB, vatId), vatF) * vatScale - neckAt, neckUp));
 mat2 lookM = mat2(cos(lookA.x), -sin(lookA.x), sin(lookA.x), cos(lookA.x)), nodM = mat2(cos(lookA.y), sin(lookA.y), -sin(lookA.y), cos(lookA.y));` : '');
export function patchVertex(src, format=VAT, layout=clips) {
  return src
    .replace('void main() {', `${vatHead(format)}\nvoid main() {\n vMonkFade = aFade.xy; vMonkTint = aFade.z;\n ${vatFrame(layout)}${lookHead(format.look)}`)
    .replace('#include <beginnormal_vertex>', `vec3 objectNormal = normalize(mix(vatAt(vatS + vatA, vatId + 1), vatAt(vatS + vatB, vatId + 1), vatF));${format.look?'\n objectNormal.yz = nodM * objectNormal.yz; objectNormal.xz = lookM * objectNormal.xz;':''}\n#ifdef USE_TANGENT\n vec3 objectTangent = vec3(tangent.xyz);\n#endif`)
    .replace('#include <begin_vertex>', `vec3 transformed = mix(vatAt(vatS + vatA, vatId), vatAt(vatS + vatB, vatId), vatF) * vatScale;${format.look?'\n transformed.yz = nodM * (transformed.yz - neckAt.yz) + neckAt.yz;\n transformed.xz = lookM * (transformed.xz - neckAt.xz) + neckAt.xz;':''}\n#ifdef USE_ALPHAHASH\n vPosition = vec3(position);\n#endif`);
}
// 半透明：照画面上的像素抖动镂空（不用排序，人多也一样快）
export function patchFragment(src, softLight=false) {
  const faded=patchMonkFade(src,true);
  if(!softLight)return faded;
  return faded.replace('void main() {',MONK_TONE_GLSL+'uniform float monkBrightness;\nuniform vec3 monkLightDirection;\nuniform float monkLightStrength;\nvarying float vMonkTint;\nvoid main() {')
    .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',
      'vec3 worldN = inverseTransformDirection(normal,viewMatrix);\n float softLight = .90 + .10 * max(worldN.y,0.) + monkLightStrength * (max(dot(worldN,monkLightDirection),0.)-.35);\n vec3 outgoingLight = monkTone(diffuseColor.rgb) * (softLight * vMonkTint * monkBrightness);');
}

export function createMonkVat(scene, { fetchBytes = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(`${u} ${r.status}`); return r.arrayBuffer(); }), loadImage = (u) => new THREE.TextureLoader().loadAsync(u), onState = () => {}, onDraw, variant } = {}) {
  const format=variant?.vat??VAT, layout=variant?.vat.clips??clips;
  const files=variant?Object.fromEntries(Object.entries({vat:"vat.bin",uv:"uv.bin",index:"index.bin",color:"color.jpg"}).map(([k,v])=>[k,modelURL(variant.prefix+"-"+v)])):FILES;
  const bytes={vat:format.width*format.rows*8,uv:format.verts*8,index:format.tris*6};
  let state = 'idle', mesh = null, cap = 0, n = 0, geo = null, mat = null, depth = null, vatTex = null, colorTex = null, enabled = true;
  const uniforms = { vatTex: { value: null }, vatScale: { value: format.scale }, monkBrightness:{value:1}, monkTintColor:{value:new THREE.Vector3(1,1,1)}, monkLightDirection:{value:new THREE.Vector3(0,1,0)}, monkLightStrength:{value:0} };
  const patch = (m) => { m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, uniforms); sh.vertexShader = patchVertex(sh.vertexShader,format,layout); sh.fragmentShader = patchFragment(sh.fragmentShader,m.isMeshLambertMaterial); }; m.customProgramCacheKey = () => 'monk-vat-lod-env2-'+(variant?.prefix??'original'); return m; };
  let anim = null, fade = null, look = null; // look：只有会转头、点头的那一种（format.look）才有
  function grow(k) {
    if (k <= cap) return;
    const old = mesh, oldAnim = anim, oldFade = fade, oldLook = look; // 这一帧已经加进去的人照抄过去（不够是在一帧中间发现的）
    if (old) { scene.remove(old); old.dispose(); }
    cap = Math.max(64, 1 << Math.ceil(Math.log2(k)));
    anim = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); anim.setUsage(THREE.DynamicDrawUsage);
    fade = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); fade.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aAnim', anim); geo.setAttribute('aFade', fade);
    if (format.look) { look = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2); look.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aLook', look); if (oldLook) look.array.set(oldLook.array); }
    mesh = new THREE.InstancedMesh(geo, mat, cap); mesh.customDepthMaterial = depth; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (old) { mesh.instanceMatrix.array.set(old.instanceMatrix.array); anim.array.set(oldAnim.array); fade.array.set(oldFade.array); }
    mesh.frustumCulled = false; mesh.castShadow = true; mesh.userData.dynamicCaster = true; mesh.count = 0; mesh.name = variant?variant.prefix+'-vat':'monk-vat';
    if(onDraw)mesh.onAfterRender=()=>onDraw(mesh.count);
    scene.add(mesh);
  }
  async function load() {
    if (state !== 'idle') return; state = 'loading'; onState(state);
    try {
      const [vat, uv, index, color] = await Promise.all([fetchBytes(files.vat), fetchBytes(files.uv), fetchBytes(files.index), loadImage(files.color)]);
      if (state === 'disposed') return; // 载入中被拆掉了（#414 换地图）：不建贴图、不挂进旧的场景
      if (vat.byteLength !== bytes.vat || uv.byteLength !== bytes.uv || index.byteLength !== bytes.index) throw new Error('人物低模的资料大小不对');
      vatTex = new THREE.DataTexture(new Uint16Array(vat), format.width, format.rows, THREE.RGBAFormat, THREE.HalfFloatType);
      vatTex.minFilter = vatTex.magFilter = THREE.NearestFilter; vatTex.generateMipmaps = false; vatTex.flipY = false; vatTex.needsUpdate = true;
      uniforms.vatTex.value = vatTex;
      colorTex = color; colorTex.flipY = false; colorTex.colorSpace = THREE.SRGBColorSpace; colorTex.needsUpdate = true;
      geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(format.verts * 3), 3)); // 真的位置在 VAT 里；这个只占位
      geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(format.verts * 3), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
      geo.setIndex(new THREE.BufferAttribute(new Uint16Array(index), 1));
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.65, 0), 1);
      mat = patch(new THREE.MeshLambertMaterial({ map: colorTex, side:THREE.DoubleSide, toneMapped:false }));
      depth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
      grow(1); state = 'ready';
    } catch (e) { state = 'failed'; console.warn('人物低模载入失败，照旧用原来的模型：', e); }
    onState(state);
  }
  return {
    get ready() { return state === 'ready' && enabled; },
    get state() { return state; },
    get count() { return n; },
    // on：前台设定（monkModel）。第一次打开才下载
    configure(on) { enabled = on; if (on) load(); if (mesh) mesh.visible = this.ready; },
    // 手上的东西（扫帚、经卷）存在第 v 个「顶点」：这一刻的位置（米，人自己的坐标）和方向；和着色器一样在两帧之间内插
    anchor([start, frames, at], v, pos, dir) {
      const data = vatTex.image.data, row = (format.rowsPerFrame ?? 3) * format.width * 4, half = THREE.DataUtils.fromHalfFloat, one = layout.find((c) => c.start === start)?.oneShot;
      const a = Math.floor(at) % frames, b = one ? Math.min(a + 1, frames - 1) : (a + 1) % frames, q = at - Math.floor(at);
      const m = (k) => half(data[(start + a) * row + v * 8 + k]) * (1 - q) + half(data[(start + b) * row + v * 8 + k]) * q;
      pos.set(m(0), m(1), m(2)).multiplyScalar(format.scale); dir.set(m(4), m(5), m(6)).normalize();
    },
    begin(brightness=1,light) { n = 0; uniforms.monkBrightness.value=brightness; uniforms.monkTintColor.value.fromArray(light?.tint??[1,1,1]); uniforms.monkLightDirection.value.fromArray(light?.direction??[0,1,0]); uniforms.monkLightStrength.value=light?.strength??0; },
    // matrix：替身的 matrixWorld；clip：vatClip 的结果；f：不透明度 0..1
    add(matrix, clip, f, coverage=1, tint=1, turn=0, nod=0) { // turn、nod：头转多少、低下多少（弧度）
      if (!this.ready || f <= 0.01 || coverage<=0) return;
      grow(n + 1);
      mesh.setMatrixAt(n, matrix); anim.setXYZ(n, clip[0], clip[1], clip[2]); fade.setXYZ(n, Math.min(1, f),coverage,tint); look?.setXY(n, turn, nod); n++;
    },
    end() {
      if (!mesh) return;
      mesh.count = this.ready ? n : 0; mesh.visible = this.ready;
      if (n) for(const attribute of [mesh.instanceMatrix,anim,fade,...(look?[look]:[])]){
        attribute.clearUpdateRanges();attribute.addUpdateRange(0,n*attribute.itemSize);attribute.needsUpdate=true;
      }
    },
    dispose() { state = 'disposed'; if (mesh) { scene.remove(mesh); mesh.dispose(); } geo?.dispose(); mat?.dispose(); depth?.dispose(); vatTex?.dispose(); colorTex?.dispose(); },
  };
}
