import {ShaderChunk} from '../vendor/three.module.min.js';
// #74 实验分支（experiment/74-mipmap-bias，不合并）：石板路的颜色、法线贴图也吃同一个「地面 mipmap」bias。
// 做法和 ground-tiling.js 一样：把导数乘 2^bias 再 textureGrad（等于把 LOD 往细的方向挪 |bias| 级）；99 = 永远用第 0 级。
export const pavingBias={value:0};
export function setPavingBias(options){pavingBias.value=options.mipmap?.on?options.mipmap.bias:0;}
export function patchPavingBias(material){
  const prev=material.onBeforeCompile;
  material.onBeforeCompile=(shader,renderer)=>{
    prev.call(material,shader,renderer);
    shader.uniforms.jsPavBias=pavingBias;
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nuniform float jsPavBias;\nvec4 jsBiasTex(sampler2D t,vec2 uv,vec2 dx,vec2 dy){float k=exp2(min(jsPavBias,0.));return jsPavBias>90.?textureLod(t,uv,0.):textureGrad(t,uv,dx*k,dy*k);}')
      .replace('#include <map_fragment>',ShaderChunk.map_fragment.replaceAll('texture2D( map, vMapUv )','jsBiasTex( map, vMapUv, dFdx(vMapUv), dFdy(vMapUv) )'))
      .replaceAll('textureGrad( normalMap, vNormalMapUv, jsNormalDx, jsNormalDy )','jsBiasTex( normalMap, vNormalMapUv, jsNormalDx, jsNormalDy )');
    if(!shader.fragmentShader.includes('jsBiasTex( map'))throw new Error('paving bias patch: map_fragment not found');
  };
  material.customProgramCacheKey=()=>'temple-paving-bias';
  return material;
}
