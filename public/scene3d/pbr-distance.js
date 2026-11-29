// V6.7.18: 在 .55 × 距离到上限之间渐退，范围外跳过附加贴图的采样。
export function patchPbrDistance(shader, chunks, tiled) {
  const normalSample=tiled
    ? 'jsTexGrad( normalMap, vNormalMapUv, jsNormalDx, jsNormalDy )'
    : 'textureGrad( normalMap, vNormalMapUv, jsNormalDx, jsNormalDy )';
  const normal=chunks.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv )',normalSample);
  const ao=chunks.aomap_fragment.replaceAll('texture2D( aoMap, vAoMapUv )','textureGrad( aoMap, vAoMapUv, jsAoDx, jsAoDy )');
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>',`#include <common>
uniform float jsPbrRange;
float jsPbrWeight(){
  return jsPbrRange<=0.?1.:1.-smoothstep(.55*jsPbrRange,jsPbrRange,length(vViewPosition));
}`)
    .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;
float jsPbr=jsPbrWeight();
#ifdef USE_ROUGHNESSMAP
  vec2 jsRoughDx=dFdx(vRoughnessMapUv),jsRoughDy=dFdy(vRoughnessMapUv);
  if(jsPbr>.001){
    float sampleRoughness=textureGrad(roughnessMap,vRoughnessMapUv,jsRoughDx,jsRoughDy).g;
    roughnessFactor=mix(roughness,roughness*sampleRoughness,jsPbr);
  }
#endif`)
    .replace('#include <normal_fragment_maps>',`#ifdef USE_NORMALMAP
  vec2 jsNormalDx=dFdx(vNormalMapUv),jsNormalDy=dFdy(vNormalMapUv);
#endif
#if defined(USE_NORMALMAP) || defined(USE_BUMPMAP)
  if(jsPbr>.001){
    vec3 baseNormal=normal;
    ${normal}
    normal=normalize(mix(baseNormal,normal,jsPbr));
  }
#endif`)
    .replace('#include <aomap_fragment>',`#ifdef USE_AOMAP
  vec2 jsAoDx=dFdx(vAoMapUv),jsAoDy=dFdy(vAoMapUv);
  if(jsPbr>.001){
    vec3 baseDiffuse=reflectedLight.indirectDiffuse,baseSpecular=reflectedLight.indirectSpecular;
    ${ao}
    reflectedLight.indirectDiffuse=mix(baseDiffuse,reflectedLight.indirectDiffuse,jsPbr);
    reflectedLight.indirectSpecular=mix(baseSpecular,reflectedLight.indirectSpecular,jsPbr);
  }
#endif`);
}
