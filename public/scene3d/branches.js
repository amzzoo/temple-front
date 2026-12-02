// 分叉树干（amzzoo/temple#74，V6.7.18 原型的"分叉树干"一项）：独立的画面模块，访客在前台自己开关。
// 菩提树原来只有一根直的圆柱，树冠（叶片卡或低模的团块）浮在上面；叶片卡之间有空隙，看得见树冠里是空的。
// 这里从树干上段分出几根往各团树冠伸去的主枝，主枝末端再分两根小枝，全部合成一个 Mesh（一次 draw）。
// 只是画面：不碰规则、不碰障碍（树的占地照旧），没有菩提树的地图（竹林精舍）就不画。
import * as THREE from '../vendor/three.module.min.js';
import { BODHI_CROWNS } from './foliage.js';
import { worldUV } from './materials.js';
import { part, merge } from './build.js';

const TRUNK_TOP = 3.2;   // temple.js 的树干高度
const SIDES = 6;
const WOOD = 0x6a4a2e;    // 和 temple.js 的 STONE.wood（树干）同色

// 一根枝：从 a 到 b 的锥形圆柱（a 端粗 r0、b 端细 r1）
function limb(a, b, r0, r1) {
  const dir = new THREE.Vector3().subVectors(b, a), len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, SIDES, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return part(g, WOOD);
}


// 以树干中心为原点的枝（纯函数，测试也用）：每团树冠一根主枝，主枝末端两根小枝
export function branchSegments(crowns = BODHI_CROWNS) {
  const segs = [];
  crowns.forEach(([x, y, z, r], i) => {
    const side = Math.hypot(x, z);
    const fork = new THREE.Vector3(0, side < 0.3 ? TRUNK_TOP - 0.2 : 2.5 + 0.12 * i, 0);
    // 主枝伸到树冠中心再往里一点，末端藏在叶子里
    const tip = new THREE.Vector3(x * 0.85, y - 0.25 * r, z * 0.85);
    segs.push([fork, tip, side < 0.3 ? 0.3 : 0.2, 0.09]);
    const a = Math.atan2(z, x) + i * 0.9;
    for (const s of [-1, 1]) {
      const twig = new THREE.Vector3(tip.x + Math.cos(a + s * 1.1) * r * 0.55, tip.y + r * 0.35, tip.z + Math.sin(a + s * 1.1) * r * 0.55);
      segs.push([tip, twig, 0.08, 0.03]);
    }
  });
  return segs;
}

export function createBranches(scene, world, material) {
  const poly = world.blocks?.bodhi;
  if (!poly) return { mesh: null, configure() {}, dispose() {} };
  const c = world.objects?.bodhi || { x: poly.reduce((s, p) => s + p[0], 0) / poly.length, z: poly.reduce((s, p) => s + p[1], 0) / poly.length };
  const geometry = merge(branchSegments().map(([a, b, r0, r1]) => limb(a, b, r0, r1)));
  geometry.translate(c.x, 0, c.z);
  worldUV(geometry);
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.userData.branches = true;
  mesh.visible = false;
  scene.add(mesh);
  return {
    mesh,
    configure(on) { mesh.visible = Boolean(on); },
    dispose() { scene.remove(mesh); geometry.dispose(); },
  };
}
