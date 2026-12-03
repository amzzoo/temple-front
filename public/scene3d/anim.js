// 静山寺 · 3D 里的动作姿势（#30：动作动画）。纯函数：给进行中的动作和此刻的时间，回传身子往前倾多少、往下低多少。
// 不碰 three.js、不碰 DOM：测试可以直接用。动作的长度（dur）照规则表 ACTIONS；开始时间是服务器的 t0（后进来的人从正确的进度开始）。
// 人是一整个低多边形的模型（没有骨架），所以动作是整个人以脚为轴往前倾、往下蹲。

const swell = (k) => Math.sin(Math.PI * Math.min(1, Math.max(0, k))); // 0 → 1 → 0

// anim：{ type（动作名）, t0（本地 performance 时间）, dur（毫秒）, to?（对象的 id） }
// 回传 { tilt（往前倾的弧度）, drop（往下低多少米） }；没有动作或已经结束就是 null
export function poseAt(anim, now) {
  if (!anim || !(anim.dur > 0)) return null;
  const k = (now - anim.t0) / anim.dur;
  if (k < 0 || k >= 1) return null;
  switch (anim.type) {
    case 'bow': return { tilt: 0.6 * swell(k), drop: 0 };                                  // 鞠躬：一次，深深一躬（只给程序模型；低模播合掌鞠躬，不用这个前倾）
    case 'worship': { const p = (k * 3) % 1; return { tilt: 1.15 * swell(p), drop: 0.32 * swell(p) }; } // 三拜：跪下、俯身，三次
    case 'gassho': return { tilt: 0.18 * swell(k), drop: 0 };                              // 合掌：轻轻点头
    case 'muyu': return { tilt: 0.06 + 0.06 * Math.abs(Math.sin(k * Math.PI * 10)), drop: 0 }; // 敲木鱼：一下一下的节奏
    case 'incense': return { tilt: 0.4 * swell(k), drop: 0.05 * swell(k) };                // 上香：持香一拜
    case 'lamp': return { tilt: 0.32 * swell(k), drop: 0.04 * swell(k) };                  // 点灯：俯身
    case 'garden': return { tilt: 0.85 * swell(k), drop: 0.18 * swell(k) };              // 菜园劳动（#366）：弯腰播种、浇水、收菜
    case 'sweep': return { tilt: 0.35 + 0.1 * Math.sin(k * Math.PI * 6), drop: 0.03 };   // 扫地（#368）：微微弯腰，慢慢扫几下
    case 'bell': return { tilt: 0.12 * Math.sin(k * Math.PI * 2), drop: 0 };               // 敲钟：撞钟时前后一摆
    default: return null;
  }
}
