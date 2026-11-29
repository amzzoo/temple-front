// 静山寺 · 3D 的小工具：把几个简单的几何体（零件）涂上颜色、摆好，合成一个几何体（顶点颜色，一次绘制）。
// 人（people.js）和寺院（temple.js）都用它。不用模型文件、不用贴图。
import * as THREE from '../vendor/three.module.min.js';

// 一个零件：几何体转成不共用顶点的三角形，套上位置 / 旋转 / 缩放，涂一种颜色
export function part(geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  g.applyMatrix4(m);
  const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}

// 几个零件合成一个几何体
export function merge(parts) {
  const total = parts.reduce((s, g) => s + g.attributes.position.count, 0);
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) {
    const arr = new Float32Array(total * 3); let o = 0;
    for (const g of parts) { arr.set(g.attributes[k].array, o); o += g.attributes[k].array.length; }
    out.setAttribute(k, new THREE.BufferAttribute(arr, 3));
  }
  out.computeBoundingSphere();
  return out;
}

// 共用的材质：顶点颜色 + 平面着色（低多边形的样子）
export const flatMaterial = () => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
