// 地面多材质（amzzoo/temple#74，V6.7.18 原型的"世界坐标多材质采样"一项）：独立的画面模块，访客在前台自己开关、调强度。
// 只改画法：庭院地面照世界坐标分成几种成片的地表——压实的黄土（原来的颜色）、林地落叶、碎石、苔藓，
// 片和片之间是不规则的过渡，不随镜头动、不随贴图重复。开关、强度只改 uniform，不重新编译。
// 颜色是乘在原来的颜色（程序纹理或照片贴图）上的，贴图的细节照旧看得到。
export const PATCH_SIZE = 14; // 一片地表大约几米

// 几种地表的颜色倍数（乘在黄土上）：林地落叶偏暗偏褐，碎石偏灰偏亮，苔藓偏绿偏暗
export const SURFACES = {
  litter: [0.62, 0.55, 0.42],
  gravel: [1.06, 1.04, 1.02],
  moss: [0.58, 0.72, 0.42],
};

export function groundMixUniforms(options) {
  const u = { jsGroundMix: { value: 0 } };
  if (options) configureGroundMix(u, options);
  return u;
}

export function configureGroundMix(u, options) {
  const g = options?.groundMix;
  u.jsGroundMix.value = g?.on ? Math.max(0, g.strength) : 0;
}

const vec3 = ([r, g, b]) => `vec3(${r.toFixed(3)},${g.toFixed(3)},${b.toFixed(3)})`;

export const GROUND_MIX_GLSL = `
uniform float jsGroundMix;
varying vec3 vJsGround;
float jsGroundHash(vec2 p){return fract(sin(dot(p,vec2(269.5,183.3)))*43758.5453);}
float jsGroundNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(jsGroundHash(i),jsGroundHash(i+vec2(1,0)),f.x),mix(jsGroundHash(i+vec2(0,1)),jsGroundHash(i+vec2(1,1)),f.x),f.y);
}
float jsGroundFbm(vec2 p){return .55*jsGroundNoise(p)+.3*jsGroundNoise(p*2.3+5.1)+.15*jsGroundNoise(p*5.7+1.7);}
void jsGroundMixing(inout vec3 color){
  if(jsGroundMix<=0.)return;
  vec2 p=vJsGround.xz/${PATCH_SIZE.toFixed(1)};
  // 每种地表一张独立的低频噪声，过渡带用高频噪声扰动，边缘就不是平滑的圆
  float wobble=.18*(jsGroundNoise(vJsGround.xz*.9)-.5);
  float litter=smoothstep(.56,.68,jsGroundFbm(p+vec2(3.7,1.9))+wobble);
  float gravel=smoothstep(.60,.70,jsGroundFbm(p*1.4+vec2(-8.2,4.4))+wobble);
  float moss=smoothstep(.62,.72,jsGroundFbm(p*.8+vec2(11.3,-6.1))+wobble);
  vec3 tint=vec3(1.);
  tint=mix(tint,${vec3(SURFACES.litter)},litter);
  // 碎石：灰一点，带细小的亮暗颗粒
  float grain=jsGroundHash(floor(vJsGround.xz*9.));
  tint=mix(tint,${vec3(SURFACES.gravel)}*(.82+.36*grain)*vec3(.92,.94,1.),gravel);
  tint=mix(tint,${vec3(SURFACES.moss)},moss*(1.-gravel));
  color*=mix(vec3(1.),tint,clamp(jsGroundMix,0.,1.));
}`;

// 只给地面（平的，不是 InstancedMesh），世界坐标直接用 modelMatrix
const WORLD_POS = 'vJsGround=(modelMatrix*vec4(transformed,1.)).xyz;';

// 在 three 的 MeshStandardMaterial 着色器里加进地面多材质：颜色贴图乘完之后（color_fragment），光照之前。
export function patchGroundMix(shader) {
  const need = [[shader.vertexShader, '#include <common>'], [shader.vertexShader, '#include <project_vertex>'],
    [shader.fragmentShader, '#include <common>'], [shader.fragmentShader, '#include <color_fragment>']];
  for (const [text, token] of need) if (!text.includes(token)) throw new Error('ground mix: missing ' + token);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vJsGround;')
    .replace('#include <project_vertex>', '#include <project_vertex>\n' + WORLD_POS);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>' + GROUND_MIX_GLSL)
    .replace('#include <color_fragment>', '#include <color_fragment>\njsGroundMixing(diffuseColor.rgb);');
}
