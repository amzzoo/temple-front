// 雨线共用一个网格，切换天气不会重新建立 GPU 资源。
import * as THREE from '../vendor/three.module.min.js';

export function createRain(scene, lowPower = false) {
  const count = lowPower ? 140 : 360, span = 28, height = 18;
  const seeds = new Float32Array(count * 3), positions = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    seeds[i * 3] = (Math.random() - 0.5) * span;
    seeds[i * 3 + 1] = Math.random() * height;
    seeds[i * 3 + 2] = (Math.random() - 0.5) * span;
  }
  const geometry = new THREE.BufferGeometry();
  const attribute = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', attribute);
  const material = new THREE.LineBasicMaterial({ color: 0xb9d1e2, transparent: true, opacity: 0.35, depthWrite: false });
  const mesh = new THREE.LineSegments(geometry, material);
  mesh.visible = false; mesh.frustumCulled = false; scene.add(mesh);
  return {
    get visible() { return mesh.visible; },
    mesh, count,
    update(time, focus, opacity) {
      mesh.visible = opacity > 0;
      if (!mesh.visible) return;
      mesh.position.set(focus.x, 0, focus.z); material.opacity = opacity;
      for (let i = 0; i < count; i++) {
        const j = i * 3, p = i * 6, y = height - (seeds[j + 1] + time * 0.011) % height;
        const x = seeds[j] + y * 0.12, z = seeds[j + 2];
        positions[p] = x; positions[p + 1] = y; positions[p + 2] = z;
        positions[p + 3] = x - 0.07; positions[p + 4] = Math.max(0, y - 0.6); positions[p + 5] = z;
      }
      attribute.needsUpdate = true;
    },
    dispose() { scene.remove(mesh); geometry.dispose(); material.dispose(); },
  };
}
