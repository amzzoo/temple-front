// 供奉的样子（amzzoo/temple#74，维护者 2026-12-05 12:43：「上香后灯要亮」「供灯……不能只是数字或走近才亮」）。
// 照服务器确认过的 S.offerings 画（诚实原则 3）：看不到大家时（连接中、断线）传 null，什么都不画；到期（expire）的那一项服务器拿掉，这里跟着拿掉。
// - 灯台：每一盏供灯点在它的位置（slot）那个陶灯上：火焰白天也看得见，夜里加一团暖光。不会被别人挤掉，满了服务器如实拒绝（诚实原则 4）。
// - 香炉：每一炷香插在炉口一圈（slot 决定位置），照供上的时间慢慢烧短（ttl 到了服务器拿掉）；香头一点红光；有香就有一缕香烟。
//   这是香炉自己的火光，不是一盏供灯：不算进灯台、不改「一盏灯亮一小时」的规则。
// 一共最多 5 次 draw（火焰、香、香头、香烟、光晕），都是一个 InstancedMesh / Points；名单变了才重排，香每 BURN_MS 重算一次长短，平常每帧只改几个 uniform。
import * as THREE from '../vendor/three.module.min.js';
import { LAMPSTAND, lampstandCup } from './temple.js';
import { ACTIONS } from '../shared/rules.js';

export const INCENSE = { r0: 0.52, r1: 0.66, y: 1.12, length: 0.27, burn: 0.7, lean: 0.12 }; // 炉口一圈（盖子外、炉沿内）；烧到最后剩 30%
export const BURN_MS = 2000;
export const FLAME_Y = LAMPSTAND.top + LAMPSTAND.cup + 0.035;
const NONE = Object.freeze([]); // 没有供奉：同一个空名单，不会每帧都当作名单变了
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const frac = (v) => v - Math.floor(v);

// 第 slot 盏供灯的火焰在哪里（以灯台中心为原点）。后台把位置数调到超过 60 时，第 61 盏起叠在同一个陶灯旁边一点，照样一盏一朵火
export function lampSpot(slot) {
  const n = LAMPSTAND.cols * LAMPSTAND.rows, layer = Math.floor(slot / n), c = lampstandCup(slot);
  return { x: c.x + layer * 0.05, z: c.z + layer * 0.04, y: FLAME_Y };
}
// 第 slot 炷香插在哪里（以香炉中心为原点）：黄金角排开，位置数多少都散得开；lean 是往哪边歪、歪多少（弧度）
export function incenseSpot(slot) {
  const t = frac(slot * 0.6180339887 + 0.31), r = Math.sqrt(INCENSE.r0 ** 2 + (INCENSE.r1 ** 2 - INCENSE.r0 ** 2) * t), a = slot * GOLDEN;
  return { x: Math.cos(a) * r, z: Math.sin(a) * r, dir: frac(slot * 0.7548776662) * Math.PI * 2, lean: INCENSE.lean * frac(slot * 0.5698402910) };
}
// 香还剩多长（纯函数）：刚供上是 length，到 ttl 剩 (1 - burn)
export function incenseLength(at, ttl, now) {
  const k = ttl > 0 ? Math.min(1, Math.max(0, (now - at) / ttl)) : 0;
  return INCENSE.length * (1 - INCENSE.burn * k);
}
// 香烟浓淡（纯函数）：没有香就没有烟；多几炷浓一点，有上限
export const smokeDensity = (n) => (n > 0 ? Math.min(1, 0.35 + n * 0.05) : 0);

const SMOKE_VERT = `
attribute float seed;
uniform float uTime;
uniform float uFocal;
uniform float uDensity;
varying float vA;
void main(){
  float ph=fract(uTime*.085+seed);
  vec3 p=position;
  float a=seed*6.2832;
  p.x+=cos(a)*.45*(1.-ph)+sin(uTime*.35+seed*9.)*.16*ph+ph*ph*.35;
  p.z+=sin(a)*.45*(1.-ph)+cos(uTime*.29+seed*7.)*.13*ph;
  p.y+=ph*1.9;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  float d=max(-mv.z,.1);
  vA=uDensity*smoothstep(0.,.15,ph)*(1.-smoothstep(.5,1.,ph));
  gl_PointSize=min(256.,(.1+.6*ph)*uFocal/d);
  gl_Position=projectionMatrix*mv;
}`;
const SMOKE_FRAG = `
uniform vec3 uColor;
varying float vA;
void main(){
  float r=length(gl_PointCoord-.5)*2.;
  float a=pow(max(0.,1.-r),2.)*vA*.32;
  if(a<.004)discard;
  gl_FragColor=vec4(uColor,a);
}`;
const HALO_VERT = `
attribute float size;
attribute vec3 tint;
uniform float uFocal;
uniform float uTime;
varying vec3 vTint;
void main(){
  vec4 mv=modelViewMatrix*vec4(position,1.);
  float d=max(-mv.z,.1);
  vTint=tint*(.9+.1*sin(uTime*6.+position.x*13.+position.z*7.));
  gl_PointSize=min(160.,2.*size*uFocal/d);
  gl_Position=projectionMatrix*mv;
}`;
const HALO_FRAG = `
uniform float uOpacity;
varying vec3 vTint;
void main(){
  float r=length(gl_PointCoord-.5)*2.;
  gl_FragColor=vec4(vTint*pow(max(0.,1.-r),2.4)*uOpacity,1.);
}`;

export function createOfferings(scene, world) {
  const stand = world.objects?.lampstand, burner = world.objects?.burner;
  const group = new THREE.Group(); group.name = 'offerings'; scene.add(group);
  const time = { value: 0 };
  // 供灯的火焰：着色器里按 instance 编号轻轻跳动
  const flameGeo = new THREE.ConeGeometry(0.026, 0.085, 6);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffc46a });
  flameMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat jsF=float(gl_InstanceID);transformed.y*=1.+.14*sin(uTime*9.+jsF*1.7)+.06*sin(uTime*23.+jsF*3.1);');
  };
  flameMat.customProgramCacheKey = () => 'offering-flame';
  const stickGeo = new THREE.BoxGeometry(0.007, 1, 0.007); stickGeo.translate(0, 0.5, 0);
  const stickMat = new THREE.MeshLambertMaterial({ color: 0x7a3b24 });
  const tipGeo = new THREE.SphereGeometry(1, 6, 4);
  const tipMat = new THREE.MeshBasicMaterial({ color: 0xff5a24 });
  const smokeGeo = new THREE.BufferGeometry();
  const SMOKE = 36;
  smokeGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Array(SMOKE * 3).fill(0), 3));
  smokeGeo.setAttribute('seed', new THREE.Float32BufferAttribute(Array.from({ length: SMOKE }, (_, i) => frac(i * 0.618034)), 1));
  const smokeMat = new THREE.ShaderMaterial({
    vertexShader: SMOKE_VERT, fragmentShader: SMOKE_FRAG,
    uniforms: { uTime: time, uFocal: { value: 500 }, uDensity: { value: 0 }, uColor: { value: new THREE.Color(0xd4cfc6) } },
    transparent: true, depthWrite: false,
  });
  const smoke = new THREE.Points(smokeGeo, smokeMat); smoke.frustumCulled = false; smoke.visible = false; smoke.renderOrder = 3;
  if (burner) { smoke.position.set(burner.x, 1.32, burner.z); group.add(smoke); }
  const haloGeo = new THREE.BufferGeometry();
  const haloMat = new THREE.ShaderMaterial({
    vertexShader: HALO_VERT, fragmentShader: HALO_FRAG,
    uniforms: { uFocal: { value: 500 }, uTime: time, uOpacity: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Points(haloGeo, haloMat); halo.frustumCulled = false; halo.visible = false; halo.renderOrder = 2; group.add(halo);
  let flames = null, sticks = null, tips = null, lampList = null, incenseList = null, burnAt = -Infinity;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), up = new THREE.Vector3(), sc = new THREE.Vector3();
  // 容量不够才重建（InstancedMesh 的数量是建的时候定的）
  function ensure(mesh, geo, mat, n, shadow) {
    if (mesh && mesh.instanceMatrix.count >= n) return mesh;
    if (mesh) { group.remove(mesh); mesh.dispose(); }
    const cap = Math.max(16, 2 ** Math.ceil(Math.log2(Math.max(1, n))));
    const next = new THREE.InstancedMesh(geo, mat, cap); next.count = 0; next.castShadow = shadow; next.frustumCulled = false;
    group.add(next); return next;
  }
  function placeLamps(list) {
    flames = ensure(flames, flameGeo, flameMat, list.length, false);
    list.forEach((o, i) => { const p = lampSpot(o.slot); m.makeTranslation(stand.x + p.x, p.y, stand.z + p.z); flames.setMatrixAt(i, m); });
    flames.count = list.length; flames.instanceMatrix.needsUpdate = true;
  }
  function placeIncense(list, now) {
    sticks = ensure(sticks, stickGeo, stickMat, list.length, false);
    tips = ensure(tips, tipGeo, tipMat, list.length, false);
    list.forEach((o, i) => {
      const p = incenseSpot(o.slot), len = incenseLength(o.at, o.ttl ?? ACTIONS.incense.ttl, now);
      q.setFromEuler(e.set(Math.cos(p.dir) * p.lean, 0, Math.sin(p.dir) * p.lean));
      v.set(burner.x + p.x, INCENSE.y, burner.z + p.z);
      sticks.setMatrixAt(i, m.compose(v, q, sc.set(1, len, 1)));
      v.add(up.set(0, len, 0).applyQuaternion(q));
      tips.setMatrixAt(i, m.compose(v, q, sc.setScalar(0.0075)));
    });
    sticks.count = tips.count = list.length;
    sticks.instanceMatrix.needsUpdate = tips.instanceMatrix.needsUpdate = true;
  }
  function placeHalos(lamps, incense) {
    const pos = [], size = [], tint = [];
    for (const o of lamps) { const p = lampSpot(o.slot); pos.push(stand.x + p.x, p.y + 0.02, stand.z + p.z); size.push(0.2); tint.push(0.6, 0.37, 0.18); }
    if (incense.length) { pos.push(burner.x, INCENSE.y + 0.15, burner.z); size.push(0.3 + 0.35 * Math.min(1, incense.length / 12)); tint.push(0.85, 0.27, 0.1); }
    haloGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    haloGeo.setAttribute('size', new THREE.Float32BufferAttribute(size, 1));
    haloGeo.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 3));
    haloGeo.setDrawRange(0, size.length);
  }
  return {
    // offerings：服务器确认过的 {incense: [...], lamp: [...]}，看不到大家时 null；glow 夜里亮度；glowOpts 前台「远处灯火柔光」（光晕跟它开关、调强度）
    update(offerings, glow, tms, now, glowOpts, focal) {
      const lamps = stand && offerings?.lamp ? offerings.lamp : NONE, incense = burner && offerings?.incense ? offerings.incense : NONE;
      if (lamps !== lampList) { lampList = lamps; if (stand) placeLamps(lamps); placeHalos(lamps, incense); }
      if (incense !== incenseList || (incense.length && tms - burnAt >= BURN_MS)) {
        if (incense !== incenseList) placeHalos(lamps, incense);
        incenseList = incense; burnAt = tms; if (burner) placeIncense(incense, now);
      }
      time.value = tms / 1000;
      smokeMat.uniforms.uDensity.value = smokeDensity(incense.length);
      smoke.visible = incense.length > 0;
      smokeMat.uniforms.uColor.value.setRGB(0.83 - 0.45 * glow, 0.81 - 0.45 * glow, 0.78 - 0.44 * glow);
      smokeMat.uniforms.uFocal.value = haloMat.uniforms.uFocal.value = focal;
      const opacity = glowOpts?.on && glowOpts.strength > 0 ? glowOpts.strength * (0.15 + 0.85 * glow) : 0;
      haloMat.uniforms.uOpacity.value = opacity;
      halo.visible = opacity > 0 && lamps.length + incense.length > 0;
    },
    debug: () => ({ flames: flames?.count ?? 0, sticks: sticks?.count ?? 0, smoke: smoke.visible, halos: halo.visible ? haloGeo.drawRange.count : 0 }),
    dispose() {
      scene.remove(group);
      for (const mesh of [flames, sticks, tips]) mesh?.dispose();
      for (const g of [flameGeo, stickGeo, tipGeo, smokeGeo, haloGeo]) g.dispose();
      for (const mt of [flameMat, stickMat, tipMat, smokeMat, haloMat]) mt.dispose();
    },
  };
}
