// 预生成几何（public/scene-data，amzzoo/temple#133）的版本：配方档的内容合起来算一个 SHA-256。
// 和私有仓库 server/geometry-archive.js 的 geometryVersion() 一模一样（同样的档、同样的算法）：
// 服务器照它比对 manifest.json 的 version，对不上就整份不用、访客在浏览器里现做（amzzoo/temple#407）。
// 配方档改了（temple.js、build.js……，或者私有同步过来的 shared/world.js）就要重做：node scripts/prebuild-scene-geometry.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

export const RECIPE = [
  'public/scene3d/temple.js', 'public/scene3d/build.js', 'public/scene3d/bevel.js',
  'public/scene3d/materials.js', 'public/scene3d/foliage.js', 'public/scene3d/geometry-data.js',
  'public/vendor/three.core.min.js', 'shared/world.js',
];
export const digest = (buffer) => createHash('sha256').update(buffer).digest('hex');

export function geometryVersion(root) {
  const signature = RECIPE.map((file) => [file, digest(fs.readFileSync(path.join(root, file)))]);
  return digest(JSON.stringify(signature));
}
