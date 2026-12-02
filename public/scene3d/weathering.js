// 墙脚风化、青苔（amzzoo/temple#74，V6.7.18 原型的"墙脚风化 / 青苔"一项）：独立的画面模块，访客在前台自己开关、调强度。
// 只改画法：砖、石、木、铺装的立面靠近地面那一段（约 0.45–1 m，上缘照位置参差）颜色变暗、带一点青绿的苔斑；
// 水平面（台面、地面、屋顶）不受影响。开关、强度只改 uniform，不重新编译。
// 位置用世界坐标（含 InstancedMesh、BatchedMesh 的矩阵）；面的朝向用世界坐标的导数算（几何面，不受法线贴图影响）。
// 建筑、墙脚的地面是压平的（height.js：WORLD.blocks 周围高度 0），所以高度直接用世界 y。
export const WEATHER_TOP = 1.0; // 风化最高到几米（噪声决定每一段的上缘，在 WEATHER_TOP 的 45%–100% 之间）

export function weatheringUniforms(options) {
  const u = { jsWeather: { value: 0 } };
  if (options) configureWeathering(u, options);
  return u;
}

export function configureWeathering(u, options) {
  const w = options?.weathering;
  u.jsWeather.value = w?.on ? Math.max(0, w.strength) : 0;
}

export const WEATHER_GLSL = `
uniform float jsWeather;
varying vec3 vJsWeather;
float jsWeatherHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float jsWeatherNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(jsWeatherHash(i),jsWeatherHash(i+vec2(1,0)),f.x),mix(jsWeatherHash(i+vec2(0,1)),jsWeatherHash(i+vec2(1,1)),f.x),f.y);
}
void jsWeathering(inout vec3 color){
  if(jsWeather<=0.)return;
  vec3 n=normalize(cross(dFdx(vJsWeather),dFdy(vJsWeather)));
  float side=1.-smoothstep(.35,.75,abs(n.y));
  if(side<=0.)return;
  float along=vJsWeather.x+vJsWeather.z; // 沿着墙面的坐标（东西向、南北向的墙都会变）
  float h=vJsWeather.y;
  float edge=${WEATHER_TOP.toFixed(2)}*(.45+.55*jsWeatherNoise(vec2(along*1.3,7.1)));
  float foot=1.-smoothstep(edge*.15,edge,h);foot*=foot*(3.-2.*foot);
  float mossNoise=.6*jsWeatherNoise(vec2(along,h)*3.2)+.4*jsWeatherNoise(vec2(along,h)*9.7+3.3);
  float moss=smoothstep(.45,.7,mossNoise)*(1.-smoothstep(0.,edge*.7,h));
  float w=clamp(jsWeather*side*foot,0.,1.);
  vec3 damp=color*(.5+.16*jsWeatherNoise(vec2(along,h)*13.));
  vec3 mossy=mix(color*.45,vec3(.16,.22,.10),.55);
  color=mix(color,mix(damp,mossy,moss*.9),w);
}`;

const WORLD_POS = `vec4 jsWeatherPos=vec4(transformed,1.);
#ifdef USE_BATCHING
  jsWeatherPos=batchingMatrix*jsWeatherPos;
#endif
#ifdef USE_INSTANCING
  jsWeatherPos=instanceMatrix*jsWeatherPos;
#endif
vJsWeather=(modelMatrix*jsWeatherPos).xyz;`;

// 在 three 的 MeshStandardMaterial 着色器里加进风化：颜色贴图、顶点色乘完之后（color_fragment），光照之前。
export function patchWeathering(shader) {
  const need = [[shader.vertexShader, '#include <common>'], [shader.vertexShader, '#include <project_vertex>'],
    [shader.fragmentShader, '#include <common>'], [shader.fragmentShader, '#include <color_fragment>']];
  for (const [text, token] of need) if (!text.includes(token)) throw new Error('weathering: missing ' + token);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vJsWeather;')
    .replace('#include <project_vertex>', '#include <project_vertex>\n' + WORLD_POS);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>' + WEATHER_GLSL)
    .replace('#include <color_fragment>', '#include <color_fragment>\njsWeathering(diffuseColor.rgb);');
}
