// 静山寺 · 远处人群（#116 第 3 项，ARCHITECTURE 6.1）：名单外的真人画成简化的人群（一个实例化网格）。
// - 人数照服务器的格子（S.crowd），减掉已经一个一个画出来的人（S.people 和自己），不会多画；位置是格子里固定的大概位置。
// - 在礼拜、鞠躬的那几个慢慢礼拜，远处看得出大家一起礼拜。
// - 诚实原则 2：看不到大家时（连接中、断线）不画；在殿、讲堂里看不到外面，也不画。前台开关（画面效果"远处人群"）。
// - 渲染测试（?render-test&crowd=N，amzzoo/temple#333 第 1 步）：只画 renderTest.crowd 那一份模拟的格子（整行模拟横幅），
//   不读 S.crowd、不减 S.people（模拟的格子里没有他们）；真实连线时 renderTest 是 undefined，照旧。
// - 两种画法（amzzoo/temple#333 第 3 步，前台"远处人群用图集"）：
//   图集：和远景人物同一张图集（monk-impostors.js），每人一张 2 个三角形的小方片、镂空不混合；
//     用哪一格（方位、俯角、动作帧）在显卡上照镜头位置、共享时间 + 每人相位算，排好之后每帧不上传任何东西（礼拜也一样，#315 更正 8）。
//   简化小人：原来的程序小人（图集载入失败、还没载完、或访客关掉图集时用）；礼拜时每帧整块上传，照旧。
//   "淡一点"（faint）：图集是按像素抽掉这个比例（镂空、不排序），简化小人是透明度 1 − faint。分得出是大概的位置，不是一个一个的人。
// 这个文件只依赖 shared/ 和 vendor/（和同一个文件夹里的人物模块）。
import * as THREE from '../vendor/three.module.min.js';
import { posAt, regionAt, walkable } from '../shared/room.js';
import { crowdLeft, crowdSpot, crowdBudget } from '../shared/crowd.js';
import { monkGeometry } from './people.js';
import { VAT, MONK_TONE_GLSL } from './monk-vat.js';
import { MONK_ATLAS, MONK_FRAMES } from './monk-lod.js';
import { loadMonkAtlas, atlasFormat } from './monk-impostors.js';

const clipOf = (name) => MONK_FRAMES.vat.clips.find((c) => c.name === name);
export const CROWD_CLIPS = Object.freeze({ idle: clipOf('idleV6'), act: clipOf('bow') }); // 平常：待机；礼拜、鞠躬：合掌鞠躬（循环；同一段帧，以前叫 worship）
const ELEVATIONS = MONK_ATLAS.elevation_degrees ?? [10, 40], AZ_STEP = 2 * Math.PI / MONK_ATLAS.azimuths;

// 每人的相位：照格子和第几个人固定（同一格里的人不会一起动），0–1
export const crowdPhase = (cx, cz, i) => { const h = Math.sin(cx * 12.9898 + cz * 78.233 + i * 37.719) * 43758.5453; return h - Math.floor(h); };

// 和着色器里一模一样的算法（测试拿它对照 sampleMonkAnimation）：此刻这个人用图集的哪一格
export function crowdCell(yaw, phase, acting, dx, dy, dz, clock) {
  const az = ((Math.floor((Math.atan2(dx, dz) - yaw) / AZ_STEP + 0.5) % MONK_ATLAS.azimuths) + MONK_ATLAS.azimuths) % MONK_ATLAS.azimuths;
  const el = Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI;
  const angle = (Math.abs(el - ELEVATIONS[1]) < Math.abs(el - ELEVATIONS[0]) ? MONK_ATLAS.azimuths : 0) + az;
  const c = acting ? CROWD_CLIPS.act : CROWD_CLIPS.idle, t = acting ? clock[1] : clock[0];
  const p = ((t + phase) % 1 + 1) % 1, s = Math.min(c.atlasFrames - 1, Math.floor(p * c.atlasFrames));
  if (c.legacy) return { col: c.offset + s, row: angle, p };
  const index = c.offset + angle * c.atlasFrames + s;
  return { col: index % MONK_ATLAS.columns, row: Math.floor(index / MONK_ATLAS.columns), p };
}
// 共享时间：每个动作循环到哪里（0–1），每帧只改这两个 uniform
export const crowdClock = (pnow) => [CROWD_CLIPS.idle, CROWD_CLIPS.act].map((c) => { const x = pnow / c.ms; return x - Math.floor(x); });

const f = (x) => (Number.isInteger(x) ? x + '.' : String(x));
const glClip = (name, c) => `const float ${name}Frames = ${f(c.atlasFrames)}, ${name}Offset = ${f(c.offset)}; const bool ${name}Legacy = ${c.legacy};`;
// format：完整或一半解析度的图集（#481，atlasFormat）。格子的排法一样；画在画面上的大小照完整那张的格子（sizeCell）
export function patchCrowdAtlas(vertex, fragment, format = MONK_ATLAS) {
  const { cell, width, height, columns, azimuths } = format, sizeCell = format.sizeCell ?? cell;
  vertex = vertex.replace('void main() {', `
attribute vec3 aCrowd; // yaw、相位、在不在礼拜
uniform vec2 crowdClock;
${glClip('crowdIdle', CROWD_CLIPS.idle)}
${glClip('crowdAct', CROWD_CLIPS.act)}
vec2 crowdCellOf(float angle, float p, bool acting) {
  float frames = acting ? crowdActFrames : crowdIdleFrames, offset = acting ? crowdActOffset : crowdIdleOffset;
  float s = min(frames - 1., floor(p * frames));
  if (acting ? crowdActLegacy : crowdIdleLegacy) return vec2(offset + s, angle);
  float index = offset + angle * frames + s;
  return vec2(mod(index, ${f(columns)}), floor(index / ${f(columns)}));
}
void main() {
`).replace('#include <uv_vertex>', `#include <uv_vertex>
  vec3 crowdEye = cameraPosition - instanceMatrix[3].xyz;
  float crowdAz = mod(floor((atan(crowdEye.x, crowdEye.z) - aCrowd.x) / ${AZ_STEP} + .5), ${f(azimuths)});
  float crowdEl = degrees(atan(crowdEye.y, length(crowdEye.xz)));
  float crowdAngle = (abs(crowdEl - ${f(ELEVATIONS[1])}) < abs(crowdEl - ${f(ELEVATIONS[0])}) ? ${f(azimuths)} : 0.) + crowdAz;
  bool crowdActing = aCrowd.z > .5;
  float crowdP = fract((crowdActing ? crowdClock.y : crowdClock.x) + aCrowd.y);
  vec2 crowdCorner = vec2(position.x + .5, .5 - position.y);
  vMapUv = (crowdCellOf(crowdAngle, crowdP, crowdActing) * ${f(cell)} + .5 + crowdCorner * ${f(cell - 1)}) / vec2(${f(width)}, ${f(height)});
`).replace('#include <project_vertex>', `
  vec4 mvPosition = modelViewMatrix * instanceMatrix[3];
  mvPosition.xy += vec2(position.x, position.y + .375) * ${VAT.scale * sizeCell / 75};
  gl_Position = projectionMatrix * mvPosition;
`);
  fragment = fragment.replace('void main() {', `${MONK_TONE_GLSL}uniform float crowdFaint;
float crowdHash(vec2 pixel) { return fract(sin(dot(floor(pixel), vec2(41.27, 289.13))) * 15731.743); }
void main() {
  if (crowdFaint > 0. && crowdHash(gl_FragCoord.xy) < crowdFaint) discard;
`).replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb = monkTone(diffuseColor.rgb);');
  return { vertex, fragment };
}

export function createCrowd(scene, S, relief = () => ({ key: '', at: () => 0 }), renderTest, { loadAtlas } = {}) {
  // 简化小人
  const geo = monkGeometry(false, 0), mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.82 });
  let cap = 0, mesh = null;
  const grow = (n) => {
    if (n <= cap) return mesh;
    if (mesh) { scene.remove(mesh); mesh.dispose(); }
    cap = Math.max(256, 1 << Math.ceil(Math.log2(n)));
    mesh = new THREE.InstancedMesh(geo, mat, cap); mesh.frustumCulled = false; mesh.count = 0; mesh.name = 'crowd';
    scene.add(mesh);
    return mesh;
  };
  grow(1);
  // 图集：载入成功才用；失败就一直用简化小人
  // atlasScale：和远景人物同一个前台选项（monkAtlas，#481）：1 完整、0.5 一半
  let atlasState = 'idle', aMat = null, aMesh = null, aCap = 0, atlasScale = 1, atlasEpoch = 0;
  const clockU = { value: new THREE.Vector2() }, faintU = { value: 0 }, toneU = { value: new THREE.Vector3(1, 1, 1) };
  // 换解析度：旧的网格、材质、贴图在 GPU 上的那份放掉（下载的快取留着），回到简化小人，等新的那张载好
  function releaseAtlas() {
    if (aMesh) { scene.remove(aMesh); aMesh.geometry.dispose(); aMesh.dispose(); aMesh = null; aCap = 0; }
    if (aMat) { aMat.map?.dispose(); aMat.dispose(); aMat = null; }
  }
  function preload(scale = atlasScale) {
    if (scale !== atlasScale) { atlasScale = scale; atlasEpoch++; releaseAtlas(); atlasState = 'idle'; }
    if (atlasState !== 'idle') return;
    atlasState = 'loading';
    const mine = atlasEpoch, format = atlasFormat(MONK_ATLAS, scale);
    loadMonkAtlas(loadAtlas, undefined, scale).then((tex) => {
      if (mine !== atlasEpoch) return; // 载入中换了解析度：这一份不用
      aMat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.4, toneMapped: false });
      aMat.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, { crowdClock: clockU, crowdFaint: faintU, monkTintColor: toneU });
        const { vertex, fragment } = patchCrowdAtlas(shader.vertexShader, shader.fragmentShader, format);
        shader.vertexShader = vertex; shader.fragmentShader = fragment;
      };
      aMat.customProgramCacheKey = () => 'crowd-atlas-v1-' + format.cell; // 格子大小写死在着色器里
      atlasState = 'ready';
    }, (error) => { if (mine !== atlasEpoch) return; atlasState = 'failed'; console.warn('远处人群图集载入失败，照旧画简化小人', error); });
  }
  const growAtlas = (n) => {
    if (n <= aCap && aMesh) return aMesh; // 还没建过（例如格子里的人都已经一个一个画出来、一个都不剩）也要建一个空的，不能回 null
    if (aMesh) { scene.remove(aMesh); aMesh.geometry.dispose(); aMesh.dispose(); }
    aCap = Math.max(256, 1 << Math.ceil(Math.log2(n)));
    const g = new THREE.PlaneGeometry(1, 1);
    g.setAttribute('aCrowd', new THREE.InstancedBufferAttribute(new Float32Array(aCap * 3), 3));
    aMesh = new THREE.InstancedMesh(g, aMat, aCap); aMesh.frustumCulled = false; aMesh.count = 0; aMesh.name = 'crowd-atlas';
    scene.add(aMesh);
    return aMesh;
  };
  // 格子里第 i 个人站哪里：固定的伪随机；落在墙、殿、物件上就换一个（最多试 6 次），都不行就不画（宁可少画，不画在墙里）
  const spots = new Map();
  function spot(cx, cz, i, s) {
    const k = `${s}|${cx},${cz},${i}`;
    let q = spots.get(k);
    if (q === undefined) {
      q = null;
      for (let j = 0; j < 6 && !q; j++) { const c = crowdSpot(cx, cz, i + j * 97, s); if (walkable(c.x, c.z) && !regionAt(c.x, c.z)) q = c; }
      if (spots.size > 20000) spots.clear();
      spots.set(k, q);
    }
    return q;
  }
  const m4 = new THREE.Matrix4(), pos = new THREE.Vector3(), rot = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1, 1, 1);
  let drawnCount = 0, mode = 'simple', active = mesh;
  const ground = (x, z) => relief().at(x, z); // 地势起伏（#73）：站在地面上
  // 排列只在变了的时候重算（#158 评审：每帧重算 800 个实例在服务器的一个核上要 0.84 毫秒，低端手机慢几倍）：
  // R1（amzzoo/temple#333 第 2 步）：单独画的人在哪一格不算进签名（原来任何一个人跨过 2 米的格线就整个重排，近乎每帧一次）。
  // 马上重排：新的格子（S.crowd 换了、v 变了）、格子大小、地势、画法。单独画的人的名单变了、能画的人数变多：最多每秒重排一次。
  // 诚实原则（#158）：能画几个每帧照算，比排好的少就直接把 count 调小，单独画的 + 人群任何一帧都不超过真实人数
  let sig = null, soft = null, laidAt = -Infinity, laidN = 0, layouts = 0, crowdObj = null, actingIdx = [];
  const RELAYOUT_MS = 1000;
  let uploaded = 0; // 这一帧标了要上传的字节数（渲染测试的读数）
  function layout(left, s) {
    let n = 0; for (const c of left) n += c[2];
    const atlas = mode === 'atlas', m = atlas ? growAtlas(n) : grow(n);
    const other = atlas ? mesh : aMesh; if (other) other.count = 0;
    const attr = atlas ? m.geometry.getAttribute('aCrowd') : null;
    let k = 0; actingIdx = [];
    for (const [cx, cz, cnt, acting] of left) {
      for (let i = 0; i < cnt; i++) {
        const q = spot(cx, cz, i, s); if (!q) continue;
        const y = ground(q.x, q.z);
        if (atlas) {
          attr.setXYZ(k, q.yaw, crowdPhase(cx, cz, i), i < acting ? 1 : 0);
          m.setMatrixAt(k++, m4.makeTranslation(q.x, y, q.z));
          continue;
        }
        if (i < acting) actingIdx.push([k, q, cx * 1.3 + cz * 0.7]);
        eul.set(0, q.yaw, 0); rot.setFromEuler(eul); pos.set(q.x, y, q.z);
        m.setMatrixAt(k++, m4.compose(pos, rot, one));
      }
    }
    m.count = k; drawnCount = k; laidN = k; layouts++; active = m;
    if (atlas) {
      for (const a of [m.instanceMatrix, attr]) { a.clearUpdateRanges(); a.addUpdateRange(0, k * a.itemSize); a.needsUpdate = true; uploaded += k * a.itemSize * 4; }
    } else upload();
  }
  // 简化小人：没设 updateRanges，three.js 传的是整个缓冲（含没用到的容量）
  const upload = () => { mesh.instanceMatrix.needsUpdate = true; uploaded += mesh.instanceMatrix.array.byteLength; };
  const hide = () => { mesh.count = 0; if (aMesh) aMesh.count = 0; drawnCount = 0; sig = null; soft = null; };
  return {
    preload, // R5：先载图集，人群出现时已经在了
    get count() { return drawnCount; },
    get layouts() { return layouts; }, // 重排了几次（测试、render-test 读数用）
    get mode() { return mode; }, // 'atlas' | 'simple'
    get atlasState() { return atlasState; },
    get atlasScale() { return atlasScale; },
    get uploadBytes() { return uploaded; }, // 最近一次 update 标了要上传的字节数
    // look：{ atlas, atlasScale, faint, brightness, light }（前台画面选项和此刻的光线；不传就是原来的简化小人）
    update(now, pnow, on, look = {}) {
      uploaded = 0;
      const test = renderTest?.crowd ?? null, src = test || (renderTest ? null : S.crowd);
      const live = renderTest ? S.status === 'demo' : S.status === 'live' || S.status === 'watch';
      const me = S.people.get(S.me), mc = me ? posAt(me, now) : null;
      const cells = src?.cells;
      if (look.atlas && on) preload(look.atlasScale ?? 1);
      if (!on || !live || !cells?.size || (mc && regionAt(mc.x, mc.z))) { hide(); return; }
      mode = look.atlas && atlasState === 'ready' ? 'atlas' : 'simple';
      const s = src.s || 2, drawn = [];
      let ids = '', plain = 0; // plain：单独画在殿外的普通访客（不带 tg）
      if (!test) for (const p of S.people.values()) {
        if (p.leaving) continue;
        const q = posAt(p, now); if (regionAt(q.x, q.z)) continue; // 殿、讲堂里的人不在格子里
        drawn.push(q); ids += p.id + ';'; if (!p.tg) plain++; // 只记名单，不记在哪一格（R1）；带测试 / 维护标识的人不在公开人数里（#579），不从人群扣
      }
      const budget = test ? test.n : crowdBudget(S.count, S.rc, plain); // 不超过此刻的真实人数（#158）；测试时就是模拟的人数
      const hard = `${src.v | 0}|${s}|${relief().key}|${mode}|${atlasScale}`, next = `${ids}|${budget}`; // 地势起伏、画法改了也马上重排（#73）
      if (crowdObj !== src || sig !== hard || (soft !== next && pnow - laidAt >= RELAYOUT_MS)) {
        crowdObj = src; sig = hard; soft = next; laidAt = pnow; layout(crowdLeft(cells, drawn, s, budget), s);
      }
      const shown = Math.max(0, Math.min(laidN, budget)); // 还没重排时能画的变少了（有人离开、单独画的人变多）：先少画几个，不超过真实人数
      if (active.count !== shown) { active.count = shown; drawnCount = shown; }
      const faint = Number.isFinite(look.faint) ? Math.min(0.95, Math.max(0, look.faint)) : null;
      if (mode === 'atlas') { // 每帧只改几个 uniform，不上传
        const [a, b] = crowdClock(pnow); clockU.value.set(a, b);
        faintU.value = faint ?? 0.18;
        toneU.value.fromArray(look.light?.tint ?? [1, 1, 1]);
        aMat.color.setScalar(look.brightness ?? 1);
        return;
      }
      if (faint !== null && Math.abs(mat.opacity - (1 - faint)) > 1e-6) mat.opacity = 1 - faint;
      if (!actingIdx.length) return;
      for (const [k, q, ph] of actingIdx) {
        const tilt = 0.55 * (0.5 - 0.5 * Math.cos(pnow / 700 + ph)); // 礼拜、鞠躬：慢慢前倾
        eul.set(tilt, q.yaw, 0); rot.setFromEuler(eul); pos.set(q.x, ground(q.x, q.z), q.z);
        mesh.setMatrixAt(k, m4.compose(pos, rot, one));
      }
      upload(); // 简化小人有人在礼拜、鞠躬就每帧整块上传（图集画法不上传）
    },
  };
}
