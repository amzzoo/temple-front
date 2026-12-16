// 远处灯火照明（amzzoo/temple#74，维护者 2026-12-05 12:43：「晚上光影效果……默认都打开，不是靠近才有光」）。
// 真的点光源（lighting.js）只有离镜头最近的一两盏；其余的油灯以前只有火焰、光晕（lamp-glow.js），照不到地面、墙壁。
// 这里换成低成本的近似：开场时照 WORLD 把每盏灯照到地面的暖光预先算进一张小图（每格 TEXEL 米），被高墙挡住的地方算成暗的
// （不穿墙）；砖、石、地面这些材质的着色器取这张图加一点暖光，不另外加光源、不加阴影 pass、每帧只改几个 uniform。
// 四个通道：R 石柱油灯（只在夜里），G 灯台（有人供灯才亮），B 香炉（有人上香才亮），A 新院落外墙的壁灯（只在夜里；关掉新院落就没有这些灯，也没有光）；
// 灯台、香炉的亮度照服务器确认过的供奉数。
// 近处那一两盏有真的点光源时，着色器把那盏灯烘焙的那一份按同样的衰减扣掉（lighting.js 的 near()），实时光照、烘焙光照平滑交接，不重复加亮。
// 只是画面：不碰规则、不碰服务器。
import { lampPosts, lampTops, wallLamps, LAMP, SCONCE } from './lamps.js';

export const TEXEL = 0.35;          // 每格几米
export const MARGIN = 8;            // 可走范围外再多算几米
export const RADIUS = { post: 5, top: 5.5, stand: 4, burner: 3.5, wall: 4.5 }; // 每种灯照多远（米），到这里刚好是 0
export const COLOR = [1, 0.6, 0.3]; // 暖光的颜色（线性）
export const PEAK = { lanterns: 0.55, stand: 0.42, burner: 0.3, wall: 0.5 };   // 满强度、深夜时灯脚下加几成亮

// 各种障碍有多高（米）：比灯高的才挡光。和 temple.js 的 SHAPES、MODELS 一样；没列到的当作不挡（宁可漏一点光，也不要黑洞）
export function blockHeight(name) {
  if (/^hall[WES]/.test(name)) return 4.4;
  if (/^court\d+/.test(name)) return 2.8;
  if (/^lecture\d+Wall/.test(name)) return 3.2;
  if (/^gate[LR]$/.test(name)) return 8.2;
  if (/^stupa$/.test(name)) return 6;
  return 0;
}

// 衰减（纯函数，着色器里是同一条式子）：d = 0 是 1，d >= r 是 0
export const falloff = (d, r) => { const k = Math.max(0, 1 - (d * d) / (r * r)); return k * k; };

const bounds = (poly) => {
  const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
};
function inside(x, z, poly) {
  let yes = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[i], [c, d] = poly[j];
    if ((b > z) !== (d > z) && x < ((c - a) * (z - b)) / (d - b) + a) yes = !yes;
  }
  return yes;
}
// 线段 p→q 和 a→b 相交（不含端点刚好碰到）
function cross(px, pz, qx, qz, ax, az, bx, bz) {
  const d = (qx - px) * (bz - az) - (qz - pz) * (bx - ax);
  if (Math.abs(d) < 1e-12) return false;
  const t = ((ax - px) * (bz - az) - (az - pz) * (bx - ax)) / d, u = ((ax - px) * (qz - pz) - (az - pz) * (qx - px)) / d;
  return t > 1e-6 && t < 1 - 1e-6 && u >= 0 && u <= 1;
}

// 所有灯（纯函数）：{x, z, y, ox, oz, r, ch, hall}；(ox, oz) 是算遮挡的起点。
// 壁灯另有：(lx, lz) 真的点光源放哪里（离墙远一点，墙上才不会只亮一小块）；near 距离当成几倍来算（排得密，只给很近的开真灯，换灯时看不出跳）；
// share 有真灯光时烘焙的那一份扣掉几成（真灯离地高，地上全扣会变暗）。
// 大殿门两侧墙顶的灯：大殿有屋顶，殿里照不到，起点挪到墙外 0.6 m，大殿的墙一律当作挡光。
export function lampSources(world) {
  const out = [];
  for (const p of lampPosts(world)) out.push({ x: p.x, z: p.z, y: LAMP.flameY, r: RADIUS.post, ch: 0 });
  const hall = world.blocks.hallS ? Object.entries(world.blocks).filter(([k]) => /^hall[WES]/.test(k)).map(([, p]) => bounds(p)) : [];
  const hc = hall.length ? { x: (Math.min(...hall.map((b) => b.x0)) + Math.max(...hall.map((b) => b.x1))) / 2, z: (Math.min(...hall.map((b) => b.z0)) + Math.max(...hall.map((b) => b.z1))) / 2 } : null;
  for (const t of lampTops(world)) {
    const y = t.y + LAMP.topFlame, s = { x: t.x, z: t.z, y, r: RADIUS.top, ch: 0 };
    if (hc && t.y >= LAMP.hall - 0.01) { // 大殿门两侧
      const dz = Math.sign(t.z - hc.z) || 1;
      s.oz = t.z + dz * 0.6; s.hall = true;
    }
    out.push(s);
  }
  const stand = world.objects?.lampstand, burner = world.objects?.burner;
  if (stand) out.push({ x: stand.x, z: stand.z, y: 1.0, r: RADIUS.stand, ch: 1 });
  if (burner) out.push({ x: burner.x, z: burner.z, y: 1.3, r: RADIUS.burner, ch: 2 });
  for (const l of wallLamps(world)) out.push({ x: l.x + l.nx * SCONCE.out, z: l.z + l.nz * SCONCE.out, y: l.y + SCONCE.flame, r: RADIUS.wall, ch: 3, lx: l.x + l.nx * 1.05, lz: l.z + l.nz * 1.05, near: 1.6, share: 0.5 });
  for (const s of out) { s.ox ??= s.x; s.oz ??= s.z; }
  return out;
}

// 烘焙（纯函数）：回传 RGBA 的 Uint8Array，以及这张图盖住的范围
export function bakeLampLight(world, texel = TEXEL) {
  const wb = bounds(world.walk);
  const x0 = wb.x0 - MARGIN, z0 = wb.z0 - MARGIN;
  const w = Math.ceil((wb.x1 - wb.x0 + 2 * MARGIN) / texel), h = Math.ceil((wb.z1 - wb.z0 + 2 * MARGIN) / texel);
  const sum = new Float32Array(w * h * 4), data = new Uint8Array(w * h * 4);
  const blocks = Object.entries(world.blocks).map(([name, poly]) => ({ name, poly, b: bounds(poly), height: blockHeight(name) }));
  const sources = lampSources(world);
  for (const s of sources) {
    const lo = { x0: s.x - s.r, x1: s.x + s.r, z0: s.z - s.r, z1: s.z + s.r };
    const occ = blocks.filter((k) => (s.hall && /^hall[WES]/.test(k.name)) || (k.height > s.y && !inside(s.ox, s.oz, k.poly)))
      .filter((k) => k.b.x1 >= Math.min(lo.x0, s.ox) && k.b.x0 <= Math.max(lo.x1, s.ox) && k.b.z1 >= Math.min(lo.z0, s.oz) && k.b.z0 <= Math.max(lo.z1, s.oz));
    const i0 = Math.max(0, Math.floor((lo.x0 - x0) / texel)), i1 = Math.min(w - 1, Math.ceil((lo.x1 - x0) / texel));
    const j0 = Math.max(0, Math.floor((lo.z0 - z0) / texel)), j1 = Math.min(h - 1, Math.ceil((lo.z1 - z0) / texel));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = x0 + (i + 0.5) * texel, pz = z0 + (j + 0.5) * texel;
      const f = falloff(Math.hypot(px - s.x, pz - s.z), s.r);
      if (f <= 0) continue;
      let blocked = false;
      for (const k of occ) {
        const p = k.poly;
        for (let a = 0, b = p.length - 1; a < p.length && !blocked; b = a++) blocked = cross(s.ox, s.oz, px, pz, p[b][0], p[b][1], p[a][0], p[a][1]);
        if (blocked) break;
      }
      if (!blocked) sum[(j * w + i) * 4 + s.ch] += f;
    }
  }
  for (let i = 0; i < data.length; i++) data[i] = Math.round(255 * Math.min(1, sum[i]));
  return { data, width: w, height: h, x0, z0, texel, sources: sources.length };
}

// 每一帧的强度（纯函数）。glow：天色给的夜里亮度（0 白天 – 1 深夜）；lamps、incense：服务器确认过的供灯、上香数（看不到大家时是 0）；walls：新院落开着（有壁灯）
export function lampMix(opts, glow, lamps, incense, walls = false) {
  if (!opts?.on || !(opts.strength > 0)) return [0, 0, 0, 0];
  const s = opts.strength, day = 0.15 + 0.85 * Math.max(0, Math.min(1, glow));
  return [
    glow > 0.02 ? PEAK.lanterns * glow * s : 0,
    lamps > 0 ? PEAK.stand * Math.min(1, 0.35 + lamps * 0.05) * day * s : 0,
    incense > 0 ? PEAK.burner * Math.min(1, 0.3 + incense * 0.05) * day * s : 0,
    walls && glow > 0.02 ? PEAK.wall * glow * s : 0,
  ];
}

export function lampLightUniforms() {
  return {
    jsLampMap: { value: null },
    jsLampBox: { value: [0, 0, 1, 1] },
    jsLampMix: { value: [0, 0, 0, 0] },
    jsLampNear: { value: [[0, 0, 1, 0], [0, 0, 1, 0]] },
    jsLampColor: { value: COLOR },
  };
}

const GLSL = `
uniform sampler2D jsLampMap;
uniform vec4 jsLampBox;
uniform vec4 jsLampMix;
uniform vec4 jsLampNear[2];
uniform vec3 jsLampColor;
varying vec3 vJsLamp;
float jsLampFall(float d,float r){float k=clamp(1.-d*d/(r*r),0.,1.);return k*k;}
vec3 jsLampLight(vec3 albedo){
  if(jsLampMix.x+jsLampMix.y+jsLampMix.z+jsLampMix.w<=0.)return vec3(0.);
  vec3 n=normalize(cross(dFdx(vJsLamp),dFdy(vJsLamp)));
  if(dot(n,cameraPosition-vJsLamp)<0.)n=-n; // 看得到的那一面
  vec2 p=vJsLamp.xz+n.xz*.35;                // 墙面取墙前面那一格（墙里面那一格算成被挡住）
  float a=dot(texture2D(jsLampMap,(p-jsLampBox.xy)*jsLampBox.zw),jsLampMix);
  for(int i=0;i<2;i++)a-=jsLampNear[i].w*jsLampFall(distance(p,jsLampNear[i].xy),jsLampNear[i].z);
  a=max(a,0.)*(1.-smoothstep(3.2,5.6,vJsLamp.y));
  float face=n.y<-.3?.55:.75+.25*max(n.y,0.);
  return albedo*jsLampColor*a*face;
}`;
const WORLD_POS = `vec4 jsLampPos=vec4(transformed,1.);
#ifdef USE_BATCHING
  jsLampPos=batchingMatrix*jsLampPos;
#endif
#ifdef USE_INSTANCING
  jsLampPos=instanceMatrix*jsLampPos;
#endif
vJsLamp=(modelMatrix*jsLampPos).xyz;`;

// 加进 three 的 MeshStandardMaterial：光照算完、输出之前（opaque_fragment），雾在后面照样盖上
export function patchLampLight(shader, uniforms) {
  const need = [[shader.vertexShader, '#include <common>'], [shader.vertexShader, '#include <project_vertex>'],
    [shader.fragmentShader, '#include <common>'], [shader.fragmentShader, '#include <opaque_fragment>']];
  for (const [text, token] of need) if (!text.includes(token)) throw new Error('lamp light: missing ' + token);
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vJsLamp;')
    .replace('#include <project_vertex>', '#include <project_vertex>\n' + WORLD_POS);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>' + GLSL)
    .replace('#include <opaque_fragment>', 'outgoingLight+=jsLampLight(diffuseColor.rgb);\n#include <opaque_fragment>');
}

// 建这张图（three 的 DataTexture）；换地图时放掉
export function createLampLight(THREE, world) {
  const bake = bakeLampLight(world);
  const texture = new THREE.DataTexture(bake.data, bake.width, bake.height);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  const uniforms = lampLightUniforms();
  uniforms.jsLampMap.value = texture;
  uniforms.jsLampBox.value = new THREE.Vector4(bake.x0, bake.z0, 1 / (bake.width * bake.texel), 1 / (bake.height * bake.texel));
  uniforms.jsLampMix.value = new THREE.Vector4();
  uniforms.jsLampNear.value = [new THREE.Vector4(0, 0, 1, 0), new THREE.Vector4(0, 0, 1, 0)];
  uniforms.jsLampColor.value = new THREE.Color().setRGB(...COLOR);
  const empty = bake.sources === 0;
  let mix = [0, 0, 0, 0];
  return {
    uniforms, empty, bake: { width: bake.width, height: bake.height, sources: bake.sources },
    // near：有真的点光源的那一两盏 {x, z, ch, fade}（lighting.js），烘焙里那一份按 fade 扣掉
    update(opts, glow, lamps, incense, near = [], walls = false) {
      mix = empty ? [0, 0, 0, 0] : lampMix(opts, glow, lamps, incense, walls);
      uniforms.jsLampMix.value.set(...mix);
      for (let i = 0; i < 2; i++) {
        const n = near[i], v = uniforms.jsLampNear.value[i];
        if (!n) { v.w = 0; continue; }
        v.set(n.x, n.z, n.r, (mix[n.ch] || 0) * n.fade * (n.share ?? 1));
      }
    },
    mix: () => mix.slice(),
    dispose() { texture.dispose(); },
  };
}
