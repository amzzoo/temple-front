// 脚下的光圈贴地（amzzoo/temple#74 7445207104，维护者 2026-12-05 20:53：「人物脚下光圈有时埋进地下」）。
// 光圈原来是水平的一片，只抬到圈中心那一点的地势高度上面 3–5 cm；坡上、石板上（石板顶面比地势高 1.4–2.1 cm、
// 整块随坡转）圈的一边会埋进去。Node 量过（预设起伏 0.6）：石板路上约三成的位置埋进去，最深 3 cm；起伏开到最大 15–20 cm。
// 这里照真的承托面——地形网格、中轴石板的顶面、夯土带——取光圈每个顶点脚下最高的那一点，再抬一点点。
// 三角形照 CELL 米的格子分桶，第一次用到才建；地势、石板设定改了由 effects.js 丢掉重建。
// 光圈只改既有顶点的高度，位置（或承托面）变了才重算，不新建几何、不做全场景 raycast。
export const CELL = 1;

// geometries：世界坐标的 BufferGeometry（地面、石板路、夯土带都没有另外的位移旋转）
// 只收朝上的三角形（石板的侧面不收：顶面在边上就是最高的）
export function createSupport(geometries) {
  const kept = [];
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const g of geometries) {
    const p = g?.attributes?.position; if (!p) continue;
    const idx = g.index, n = idx ? idx.count : p.count;
    for (let t = 0; t + 2 < n; t += 3) {
      const a = idx ? idx.getX(t) : t, b = idx ? idx.getX(t + 1) : t + 1, c = idx ? idx.getX(t + 2) : t + 2;
      const ax = p.getX(a), ay = p.getY(a), az = p.getZ(a), bx = p.getX(b), by = p.getY(b), bz = p.getZ(b), cx = p.getX(c), cy = p.getY(c), cz = p.getZ(c);
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (Math.abs(ny) < 0.5 * Math.hypot(nx, ny, nz)) continue; // 比 60° 还陡：侧面，不是踩的面
      kept.push(ax, ay, az, bx, by, bz, cx, cy, cz);
      x0 = Math.min(x0, ax, bx, cx); x1 = Math.max(x1, ax, bx, cx); z0 = Math.min(z0, az, bz, cz); z1 = Math.max(z1, az, bz, cz);
    }
  }
  const tri = new Float32Array(kept), count = tri.length / 9;
  if (!count) return { at: () => null, triangles: 0, dispose() {} };
  const gx = Math.floor(x0 / CELL), gz = Math.floor(z0 / CELL), nx = Math.floor(x1 / CELL) - gx + 1, nz = Math.floor(z1 / CELL) - gz + 1;
  const cells = (t, f) => {
    const o = t * 9, i0 = Math.floor(Math.min(tri[o], tri[o + 3], tri[o + 6]) / CELL) - gx, i1 = Math.floor(Math.max(tri[o], tri[o + 3], tri[o + 6]) / CELL) - gx;
    const j0 = Math.floor(Math.min(tri[o + 2], tri[o + 5], tri[o + 8]) / CELL) - gz, j1 = Math.floor(Math.max(tri[o + 2], tri[o + 5], tri[o + 8]) / CELL) - gz;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * nx + i);
  };
  const start = new Int32Array(nx * nz + 1);
  for (let t = 0; t < count; t++) cells(t, (k) => { start[k + 1]++; });
  for (let k = 0; k < nx * nz; k++) start[k + 1] += start[k];
  const fill = start.slice(0, nx * nz), list = new Int32Array(start[nx * nz]);
  for (let t = 0; t < count; t++) cells(t, (k) => { list[fill[k]++] = t; });
  return {
    triangles: count,
    // (x, z) 脚下最高的那一面的高度；不在任何三角形上（可走范围外）回传 null
    at(x, z) {
      const i = Math.floor(x / CELL) - gx, j = Math.floor(z / CELL) - gz;
      if (i < 0 || j < 0 || i >= nx || j >= nz) return null;
      let best = -Infinity;
      for (let s = start[j * nx + i], e = start[j * nx + i + 1]; s < e; s++) {
        const o = list[s] * 9, ax = tri[o], az = tri[o + 2], bx = tri[o + 3], bz = tri[o + 5], cx = tri[o + 6], cz = tri[o + 8];
        const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-12) continue;
        const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, l3 = 1 - l1 - l2;
        if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
        const y = l1 * tri[o + 1] + l2 * tri[o + 4] + l3 * tri[o + 7]; if (y > best) best = y;
      }
      return best === -Infinity ? null : best;
    },
    dispose() {},
  };
}

// 光圈（three 的 RingGeometry，xy 平面、mesh.rotation.x = -π/2 转平）：顶点 (x, y) 落在世界的 (cx + x, cz - y)，
// 本地 z 就是往上。每个顶点的 z 改成「那里承托面的高度 − base + lift」，base 是光圈（或它的父物体）所在的高度。
// at(x, z)：承托面的高度（effects.groundAt）。挂在人身上的光圈要先把人的转向抵掉（rotation.z = -人的 rotation.y）。
// 每个顶点取它周围 SPREAD 米（约半个顶点间距）内 9 个点最高的那一个：两个顶点都落在石板缝里（缝里是低一截的夯土）时，
// 中间那段跨上较高的石板角也不会埋进去（只取顶点本身时 Node 量到石板路上 15% 的位置埋进去 1 cm 左右）
export const SPREAD = 0.065;
const AROUND = [[0, 0], ...Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4) * SPREAD, Math.sin(k * Math.PI / 4) * SPREAD])];
export function fitRing(geometry, cx, cz, base, at, lift) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = cx + p.getX(i), z = cz - p.getY(i);
    let top = -Infinity; for (const [dx, dz] of AROUND) top = Math.max(top, at(x + dx, z + dz));
    p.setZ(i, top - base + lift);
  }
  p.needsUpdate = true; geometry.computeBoundingSphere();
}

// 同一个光圈：位置、高度、承托面的版本都没变就不重算（站着不动、每帧都叫也只算一次）
export function ringFitter(geometry, lift) {
  let lx = NaN, lz = NaN, lb = NaN, lv = -1;
  return (cx, cz, base, at, version = 0) => {
    if (Math.abs(cx - lx) < 1e-4 && Math.abs(cz - lz) < 1e-4 && Math.abs(base - lb) < 1e-5 && version === lv) return false;
    fitRing(geometry, cx, cz, base, at, lift); lx = cx; lz = cz; lb = base; lv = version;
    return true;
  };
}
