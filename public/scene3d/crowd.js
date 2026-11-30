// 静山寺 · 远处人群（#116 第 3 项，ARCHITECTURE 6.1）：名单外的真人画成简化的人群（一个实例化网格）。
// - 人数照服务器的格子（S.crowd），减掉已经一个一个画出来的人（S.people 和自己），不会多画；位置是格子里固定的大概位置。
// - 在礼拜、鞠躬的那几个慢慢前倾，远处看得出大家一起礼拜。
// - 诚实原则 2：看不到大家时（连接中、断线）不画；在殿、讲堂里看不到外面，也不画。前台开关（画面效果"远处人群"）。
// - 渲染测试（?render-test&crowd=N，amzzoo/temple#333 第 1 步）：只画 renderTest.crowd 那一份模拟的格子（整行模拟横幅），
//   不读 S.crowd、不减 S.people（模拟的格子里没有他们）；真实连线时 renderTest 是 undefined，照旧。
// 这个文件只依赖 shared/ 和 vendor/。
import * as THREE from '../vendor/three.module.min.js';
import { posAt, regionAt, walkable } from '../shared/room.js';
import { crowdLeft, crowdSpot, crowdBudget, cellOf } from '../shared/crowd.js';
import { monkGeometry } from './people.js';

export function createCrowd(scene, S, relief = () => ({ key: '', at: () => 0 }), renderTest) {
  const geo = monkGeometry(false, 0), mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.82 });
  let cap = 0, mesh = null;
  const grow = (n) => {
    if (n <= cap) return;
    if (mesh) { scene.remove(mesh); mesh.dispose(); }
    cap = Math.max(256, 1 << Math.ceil(Math.log2(n)));
    mesh = new THREE.InstancedMesh(geo, mat, cap); mesh.frustumCulled = false; mesh.count = 0; mesh.name = 'crowd';
    scene.add(mesh);
  };
  grow(1);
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
  let drawnCount = 0;
  const ground = (x, z) => relief().at(x, z); // 地势起伏（#73）：站在地面上
  // 排列只在变了的时候重算（#158 评审：每帧重算 800 个实例在服务器的一个核上要 0.84 毫秒，低端手机慢几倍）：
  // 格子（S.crowd 换了或 v 变了）、格子大小、能画几个、单独画的人各在哪一格，有一样变了才重排；平常每帧只动在礼拜、鞠躬的那几个
  let sig = null, crowdObj = null, actingIdx = [];
  function layout(left, s) {
    let n = 0; for (const c of left) n += c[2];
    grow(n);
    let k = 0; actingIdx = [];
    for (const [cx, cz, cnt, acting] of left) {
      for (let i = 0; i < cnt; i++) {
        const q = spot(cx, cz, i, s); if (!q) continue;
        if (i < acting) actingIdx.push([k, q, cx * 1.3 + cz * 0.7]);
        eul.set(0, q.yaw, 0); rot.setFromEuler(eul); pos.set(q.x, ground(q.x, q.z), q.z);
        mesh.setMatrixAt(k++, m4.compose(pos, rot, one));
      }
    }
    mesh.count = k; drawnCount = k;
    upload();
  }
  // 渲染测试的读数（不改画法）：这一帧有没有把 instanceMatrix 标成要上传。没设 updateRanges，three.js 传的是整个缓冲（含没用到的容量）
  let uploaded = false;
  const upload = () => { mesh.instanceMatrix.needsUpdate = true; uploaded = true; };
  return {
    get count() { return drawnCount; },
    get uploadBytes() { return uploaded ? mesh.instanceMatrix.array.byteLength : 0; }, // 最近一次 update 标了要上传的字节数
    update(now, pnow, on) {
      uploaded = false;
      const test = renderTest?.crowd ?? null, src = test || (renderTest ? null : S.crowd);
      const live = renderTest ? S.status === 'demo' : S.status === 'live' || S.status === 'watch';
      const me = S.people.get(S.me), mc = me ? posAt(me, now) : null;
      const cells = src?.cells;
      if (!on || !live || !cells?.size || (mc && regionAt(mc.x, mc.z))) { mesh.count = 0; drawnCount = 0; sig = null; return; }
      const s = src.s || 2, drawn = [];
      let dk = '';
      if (!test) for (const p of S.people.values()) {
        if (p.leaving) continue;
        const q = posAt(p, now); if (regionAt(q.x, q.z)) continue; // 殿、讲堂里的人不在格子里
        drawn.push(q); const [cx, cz] = cellOf(q.x, q.z, s); dk += cx + ',' + cz + ';';
      }
      const budget = test ? test.n : crowdBudget(S.count, S.rc, drawn.length); // 不超过此刻的真实人数（#158）；测试时就是模拟的人数
      const next = `${src.v | 0}|${s}|${budget}|${relief().key}|${dk}`; // 地势起伏改了也重排（#73）
      if (crowdObj !== src || sig !== next) { crowdObj = src; sig = next; layout(crowdLeft(cells, drawn, s, budget), s); }
      if (!actingIdx.length) return;
      for (const [k, q, ph] of actingIdx) {
        const tilt = 0.55 * (0.5 - 0.5 * Math.cos(pnow / 700 + ph)); // 礼拜、鞠躬：慢慢前倾
        eul.set(tilt, q.yaw, 0); rot.setFromEuler(eul); pos.set(q.x, ground(q.x, q.z), q.z);
        mesh.setMatrixAt(k, m4.compose(pos, rot, one));
      }
      upload(); // 有人在礼拜、鞠躬就每帧整块上传（审计 R1 / #333 补正；第 3 步图集改成共享时间 + 相位，这一步只量不改）
    },
  };
}
