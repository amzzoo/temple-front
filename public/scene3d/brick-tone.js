// 砖墙的色图对比和大范围自然色差（amzzoo/temple#74 墙面 Three.js V1 的 B，维护者 2026-12-04 17:48 UTC 验收）。
// 只用在远处的整面砖墙（brick）和近处立体砖（brickDetail）；屋顶、石、木、地面不受影响（它们的着色器没有这一段，cache key 也分开）。
// - 色图对比 0.88：颜色贴图取样（线性颜色）往 0.55 拉近 mix(vec3(.55),c,.88)，再 clamp。近处立体砖没有颜色贴图，这一步不起作用。
// - 大范围自然色差：世界坐标的二维平滑 value noise，尺度 2.5 米。沿墙的坐标用 x+z（和墙脚风化同一种写法）：
//   东西向、南北向的墙效果一样，4.2 米分块的接缝、墙角都连续，近处立体砖和远处整面墙在同一点取到同一个值。
//   wn=.7*noise(q)+.3*noise(q*.33+9.1)，颜色乘 1+(wn-.5)*2*强度；强度跟着前台「色差」一项走（默认 0.18 → 0.12，关掉色差就是 0），只改 uniform。
// 噪声、世界坐标沿用墙脚风化（weathering.js）的 jsWeatherNoise、vJsWeather，所以要先 patchWeathering。
export const BRICK_CONTRAST = 0.88, BRICK_PIVOT = 0.55, MACRO_SCALE = 2.5, MACRO_PER_VARIATION = 0.12 / 0.18;
// 砖墙法线强度 0.25（实验原值）。前台「法线」一项默认 0.35，砖墙照比例缩，其他材质照旧 0.35。
export const BRICK_NORMAL_RATIO = 0.25 / 0.35;
// textures/brick-color.webp 的线性平均亮度（灰阶图，512²；2026-12-04 用 Pillow 量的）。换了这张图要重量。
export const PHOTO_BRICK_MEAN = 0.582;

export const contrasted = mean => Math.min(1, Math.max(0, BRICK_PIVOT + (mean - BRICK_PIVOT) * BRICK_CONTRAST));
const toLinear = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
// sRGB 的 RGBA 像素（Uint8Array）的线性平均亮度：程序砖纹贴图用。
export function linearMean(pixels) {
  let sum = 0;
  for (let i = 0; i < pixels.length; i += 4) sum += toLinear(pixels[i] / 255);
  return sum / (pixels.length / 4);
}

export function brickToneUniforms(options) {
  const u = { jsBrickMacro: { value: 0 } };
  if (options) configureBrickTone(u, options);
  return u;
}

export function configureBrickTone(u, options) {
  const v = options?.variation;
  u.jsBrickMacro.value = v?.on ? Math.max(0, v.strength) * MACRO_PER_VARIATION : 0;
}

const GLSL = `
uniform float jsBrickMacro;
void jsBrickTone(inout vec3 color){
  if(jsBrickMacro<=0.)return;
  vec2 q=vec2(vJsWeather.x+vJsWeather.z,vJsWeather.y)/${MACRO_SCALE.toFixed(2)};
  float wn=.7*jsWeatherNoise(q)+.3*jsWeatherNoise(q*.33+9.1);
  color*=1.+(wn-.5)*2.*jsBrickMacro;
}
`;

// chunks 是 THREE.ShaderChunk（测试时也传真的）。替换点不见了就报错，不悄悄失效。
export function patchBrickTone(shader, chunks) {
  const f = shader.fragmentShader, sample = 'diffuseColor *= sampledDiffuseColor;';
  const need = ['#include <map_fragment>', '#include <color_fragment>', 'void main() {', 'jsWeatherNoise', 'vJsWeather'];
  for (const token of need) if (!f.includes(token)) throw new Error('brick tone: missing ' + token);
  if (!chunks.map_fragment.includes(sample)) throw new Error('brick tone: missing ' + sample);
  const map = chunks.map_fragment.replace(sample,
    `sampledDiffuseColor.rgb=clamp(mix(vec3(${BRICK_PIVOT.toFixed(2)}),sampledDiffuseColor.rgb,${BRICK_CONTRAST.toFixed(2)}),0.,1.);\n\t${sample}`);
  // 在风化之前（color_fragment 后面紧接着），这样墙脚风化照旧压在色差上面。
  shader.fragmentShader = f
    .replace('#include <map_fragment>', map)
    .replace('void main() {', GLSL + 'void main() {')
    .replace('#include <color_fragment>', '#include <color_fragment>\njsBrickTone(diffuseColor.rgb);');
}
