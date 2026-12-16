// 远处灯火柔光（amzzoo/temple#74，V6.7.18 原型的"远处灯火柔光"一项）：独立的画面模块，访客在前台自己开关、调强度。
// 真的点光源只有离镜头最近的一两盏（lighting.js，8 m 内）；其余的石柱油灯只剩火焰小锥，夜里远看是几个小点。
// 这里给每一盏火焰加一团柔和的光晕：全部合成一个 Points（一次 draw），加法混合、不写深度（被墙挡住照样挡住）。
// 光晕的大小是世界尺寸（RADIUS 米），离得近的淡掉（那里有真的灯光照着），白天看不见。只是画面，不碰规则。
import * as THREE from '../vendor/three.module.min.js';
import { lampFlames } from './lamps.js';

export const RADIUS = 0.9;              // 光晕半径（米）
export const NEAR_FADE = [2.5, 7];      // 镜头距离在这一段里从 0 淡入到满
export const MAX_POINT = 160;           // 光晕最大几像素宽（显卡的上限常是 256 以上；再大也没有意义）

// 这一帧的不透明度（纯函数）：夜里的亮度 glow × 访客设定的强度；关掉、白天是 0
export function glowOpacity(glow, opts) {
  if (!opts?.on || !(opts.strength > 0) || !(glow > 0.02)) return 0;
  return Math.min(1.5, glow * opts.strength);
}

const VERTEX = `
uniform float uFocal;
uniform float uTime;
attribute float seed;
varying float vFade;
void main(){
  vec4 mv=modelViewMatrix*vec4(position,1.);
  float d=-mv.z;
  float flicker=.92+.08*sin(uTime*(5.+seed*3.)+seed*40.);
  vFade=smoothstep(${NEAR_FADE[0].toFixed(2)},${NEAR_FADE[1].toFixed(2)},d)*flicker;
  gl_PointSize=min(${MAX_POINT.toFixed(1)},2.*${RADIUS.toFixed(2)}*uFocal/max(d,.1));
  gl_Position=projectionMatrix*mv;
}`;
const FRAGMENT = `
uniform vec3 uColor;
uniform float uOpacity;
varying float vFade;
void main(){
  float r=length(gl_PointCoord-.5)*2.;
  float a=pow(max(0.,1.-r),2.4);
  gl_FragColor=vec4(uColor*a*uOpacity*vFade,1.);
}`;

export function createLampGlow(scene, world) { return createGlowPoints(scene, lampFlames(world)); }

// flames：[{x, y, z}]，照 parent 的座标
export function createGlowPoints(scene, flames) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(flames.flatMap((f) => [f.x, f.y, f.z]), 3));
  geometry.setAttribute('seed', new THREE.Float32BufferAttribute(flames.map((_, i) => (i * 0.618034) % 1), 1));
  geometry.computeBoundingSphere();
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT,
    uniforms: { uFocal: { value: 500 }, uTime: { value: 0 }, uColor: { value: new THREE.Color(0xffb46a) }, uOpacity: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = flames.length > 0;
  points.renderOrder = 2;
  points.visible = false;
  points.userData.lampGlow = flames.length;
  scene.add(points);
  return {
    count: flames.length,
    // glow：天色给的夜里亮度（0 白天 – 1 深夜）；focal：画面高度（像素）/ (2 tan(fov/2))，把米换成像素
    update(glow, opts, focal, tms) {
      const opacity = glowOpacity(glow, opts);
      points.visible = opacity > 0 && flames.length > 0;
      if (!points.visible) return;
      material.uniforms.uOpacity.value = opacity;
      material.uniforms.uFocal.value = focal;
      material.uniforms.uTime.value = tms / 1000;
    },
    visible: () => points.visible,
    dispose() { scene.remove(points); geometry.dispose(); material.dispose(); },
  };
}
