// 静山寺 · 3D 画面用的纯函数（不碰 three.js、不碰 DOM：测试可以直接用）
// 座标和 rules.WORLD 一样：x 向东，z 向山门（南），大殿在 z 负方向；3D 里 y 朝上。
import { WORLD } from '../shared/rules.js';
import { reliefHit } from './height.js';

// 按下到放开，移动不超过这么多像素才算"点一下"（走过去）；超过就是拖动（转视角）
export const TAP_PX = 6;

// 第三人称视角：绕着自己转。yaw = 0 时镜头在自己的南边（山门那一侧），看向大殿
export const CAM = { dist: 9, min: 3, max: 28, pitch: 0.5, pitchMin: -0.85, pitchMax: 1.35, height: 1.2 };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// 镜头位置：在 target 周围，水平方向 yaw，仰角 pitch，距离 dist
export function orbit(target, yaw, pitch, dist) {
  const h = Math.cos(pitch) * dist;
  return { x: target.x + Math.sin(yaw) * h, y: target.y + Math.sin(pitch) * dist, z: target.z + Math.cos(yaw) * h };
}
// 人物朝向（three.js 的 rotation.y）：面向 (dx, dz)
export const facing = (dx, dz) => Math.atan2(dx, dz);
// 镜头看出去的方向对应的人物朝向（右键拖动时人物跟着转身）
export const cameraFacing = (yaw) => yaw + Math.PI;

// 视线和地面（y = 0）的交点；朝上看、或几乎平行就没有交点
// heightAt：地势起伏（#73）打开时，照起伏的地面算（height.js 的 reliefHit）；没有就是 y = 0 的平面
// max、box：起伏的高度范围和有起伏的地方（createRelief 的 max、box）
export function groundHit(o, d, heightAt = null, max = 2, box = null) {
  if (heightAt) return reliefHit(o, d, heightAt, max, 0.25, box);
  if (!(d.y < -1e-6)) return null;
  const t = -o.y / d.y;
  return { x: o.x + d.x * t, z: o.z + d.z * t };
}

// 一次按下到放开：是不是"点一下"
// p：{ moved（离按下的位置最远多少像素）, button（0 左键；触控也是 0）, pinched（中途用过双指） }
export const isTap = (p) => p.button === 0 && !p.pinched && p.moved <= TAP_PX;

// 障碍画多高（米）；没写的用 DEFAULT_H。物件（香炉、钟、灯台）在第 2 个 PR 换成真的模型
const HEIGHT = { burner: 1.0, bell: 3.2, lampstand: 1.3, pagoda: 3.6, pool: 0.12, gateL: 3.4, gateR: 3.4 };
const DEFAULT_H = 1.2;
// WORLD.blocks → 要画的障碍：多边形、高度、种类（object 物件 / water 水 / stone 其他）
export function blockList(world = WORLD) {
  return Object.entries(world.blocks).map(([key, poly]) => ({
    key, poly, h: HEIGHT[key] ?? DEFAULT_H,
    kind: key in world.objects ? 'object' : key === 'pool' ? 'water' : 'stone',
  }));
}
