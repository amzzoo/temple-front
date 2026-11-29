import {Vector2} from '../vendor/three.module.min.js';
// 地面防重复（#74）：独立模块，前台可开关、调强度。照片地面和程序地面都有效（换的是采样方式，不是换图）。
// 1. 近景：按世界坐标的噪声选两组随机偏移各采样一次，用噪声权重混合（V6.7.18 surfaceShader 的做法，
//    参考 Inigo Quilez "texture repetition" 第 3 种）。textureGrad 沿用原来的导数，偏移处没有 mip 接缝。
//    颜色和法线用同一组偏移、同一个混合权重（只看世界坐标的噪声，不看采样出来的颜色，#147 ChatGPT P2），凹凸和颜色对得上。强度 0 时偏移为 0，等于原样。
// 2. 宏观色差：两级低频噪声 + 旋转 + 域扭曲，不对齐任何格子；照片模式也有。
// 3. 远处（tilingFar，独立开关，不依赖上面两项；#147 ChatGPT P2）：near → near × 3.2 米把会被认出来的纹理细节往这张图的平均色淡（最多六成），宏观色差放大一些留着，
//    远处不是一片平色，也不是靠模糊或浓雾遮。
// 开关只改 uniform，不重新编译着色器。
export const FAR_RATIO=3.2,FAR_FADE=.6; // 远处最多淡掉六成细节，留四成，不是一片平色
export const TILING_GLSL=`
varying vec3 jsWorld;
uniform float jsTile,jsTileStrength,jsTileFarOn,jsMipBias;
uniform vec2 jsTileFar;
float jsHash(vec2 p){return fract(sin(dot(p,vec2(23.17,87.32)))*43758.5453);}
float jsNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(jsHash(i),jsHash(i+vec2(1.,0.)),f.x),mix(jsHash(i+vec2(0.,1.)),jsHash(i+vec2(1.)),f.x),f.y);}
float jsLandscape(vec2 p){vec2 q=mat2(.819,.574,-.574,.819)*p;
 vec2 warp=vec2(jsNoise(q*.028+vec2(5.,9.)),jsNoise(q*.033+vec2(17.,3.)))-.5;q+=warp*8.;
 return .62*jsNoise(q*.048+vec2(3.,7.))+.38*jsNoise(mat2(.64,.77,-.77,.64)*q*.115+vec2(9.,2.));}
vec4 jsTexGrad(sampler2D t,vec2 uv,vec2 dx,vec2 dy){
 float biasScale=exp2(min(jsMipBias,0.));
 dx*=biasScale;dy*=biasScale;
 if(jsTile<.5)return jsMipBias>90.?textureLod(t,uv,0.):textureGrad(t,uv,dx,dy);
 float k=jsNoise(jsWorld.xz*.19)*8.,i=floor(k),f=fract(k);
 vec2 oa=sin(vec2(3.,7.)*i)*jsTileStrength,ob=sin(vec2(3.,7.)*(i+1.))*jsTileStrength;
 vec4 a=jsMipBias>90.?textureLod(t,uv+oa,0.):textureGrad(t,uv+oa,dx,dy);
 vec4 b=jsMipBias>90.?textureLod(t,uv+ob,0.):textureGrad(t,uv+ob,dx,dy);
 return mix(a,b,smoothstep(.2,.8,f)); // 权重只看位置：颜色、法线两次调用算出同一个权重
}
vec4 jsTex(sampler2D t,vec2 uv){return jsTexGrad(t,uv,dFdx(uv),dFdy(uv));}`;
export const TILING_MAP=`#ifdef USE_MAP
 vec4 sampledDiffuseColor=jsTex(map,vMapUv);
 float jsFar=jsTileFarOn*smoothstep(jsTileFar.x,jsTileFar.y,length(vViewPosition));
 if(jsFar>.001)sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,textureLod(map,vec2(.5),16.).rgb,jsFar*${FAR_FADE.toFixed(2)}); // 远处淡化：自己的开关
 if(jsTile>.5){
  float jsAmp=(.13+.12*jsFar)*jsTileStrength;
  sampledDiffuseColor.rgb*=mix(1.-jsAmp,1.+jsAmp,jsLandscape(jsWorld.xz)); // 宏观色差：跟着防重复的开关和强度
 }
 diffuseColor*=sampledDiffuseColor;
#endif`;

// 纯函数：改着色器文字（测试直接用 three 的原始着色器检查替换点都还在）。
export function patchTiling(shader,normalChunk){
  const v=shader.vertexShader,f=shader.fragmentShader;
  const need=[[v,'#include <common>'],[v,'#include <project_vertex>'],[f,'#include <common>'],[f,'#include <map_fragment>'],[f,'#include <normal_fragment_maps>']];
  for(const [text,token] of need)if(!text.includes(token))throw new Error('ground tiling: missing '+token);
  shader.vertexShader=v.replace('#include <common>','#include <common>\nvarying vec3 jsWorld;')
    .replace('#include <project_vertex>','#include <project_vertex>\n jsWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader=f.replace('#include <common>','#include <common>\n'+TILING_GLSL)
    .replace('#include <map_fragment>',TILING_MAP)
    .replace('#include <normal_fragment_maps>',normalChunk.replaceAll('texture2D( normalMap, vNormalMapUv )','jsTex( normalMap, vNormalMapUv )'));
  return shader;
}

export function tilingUniforms(options){
  const u={jsTile:{value:0},jsTileStrength:{value:0},jsTileFarOn:{value:0},jsTileFar:{value:new Vector2(16,16*FAR_RATIO)},jsMipBias:{value:0}};
  if(options)configureTiling(u,options);
  return u;
}
export function configureTiling(u,options){
  const {tiling,tilingFar,mipmap}=options;
  u.jsTile.value=tiling.on&&tiling.strength>0?1:0;
  u.jsTileStrength.value=tiling.strength;
  u.jsTileFarOn.value=tilingFar.on?1:0;
  u.jsTileFar.value.set(tilingFar.distance,tilingFar.distance*FAR_RATIO);
  u.jsMipBias.value=mipmap?.on?mipmap.bias:0;
}
