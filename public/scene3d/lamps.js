// 古印度石柱油灯（amzzoo/temple#73 第 3 步，原型 V6.7.18 的「24 盏石柱油灯：靠院墙、入口、说法场，不是现代路灯」）。
// 只是画面：不能点、不算进灯台、跟谁点了灯无关（和大殿门前「点灯」的灯台分得出来，诚实原则 3、4）。天黑了才亮，和原来的石灯笼一样。
// 不改 WORLD、不改协议：
// - 大道两旁原来的石灯笼（WORLD.blocks 的 lantern*）改画成站在地上的石柱油灯（temple.js 的 MODELS）。
// - 另外加的都放在既有障碍的占地上，没有一盏站在走得到的地方：院门两侧的墙顶、大殿门两侧的墙顶、说法场石栏的柱头。
// 纯函数：照 WORLD 算位置，画面（temple.js、lighting.js）和测试共用。
export const LAMP = {
  flameY: 1.62,   // 站在地上的石柱油灯：火焰离地多高
  topFlame: 0.34, // 墙顶、栏柱上的油灯：火焰离墙顶多高
  court: 2.8,     // 院墙高（和 temple.js 的 brickWall(2.8) 一样）
  hall: 4.4,      // 大殿的墙高
  rail: 1.1,      // 石栏柱头的高度
  inset: 0.3,     // 离墙端（门洞边）多远
};

const bounds = (poly) => {
  const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
};
// 一项灯光设定（{on, strength}）乘上后台的倍数；1 就原样交回，不另做一份
export const brighter = (o, k) => (k === 1 ? o : { ...o, strength: o.strength * k });
const r2 = (v) => Math.round(v * 100) / 100;

// 一道有门洞的墙（同一个名字的几段：name、name_1…）：门洞两侧的墙端各一盏
function doorEnds(world, name, y) {
  const parts = Object.entries(world.blocks).filter(([k]) => k === name || k.startsWith(name + '_')).map(([, p]) => bounds(p));
  if (parts.length < 2) return [];
  const alongX = parts[0].x1 - parts[0].x0 >= parts[0].z1 - parts[0].z0;
  parts.sort((a, b) => (alongX ? a.x0 - b.x0 : a.z0 - b.z0));
  const out = [];
  for (let i = 0; i + 1 < parts.length; i++) {
    const a = parts[i], b = parts[i + 1];
    if (alongX) { const z = (a.z0 + a.z1) / 2; out.push({ x: r2(a.x1 - LAMP.inset), z: r2(z), y }, { x: r2(b.x0 + LAMP.inset), z: r2(z), y }); }
    else { const x = (a.x0 + a.x1) / 2; out.push({ x: r2(x), z: r2(a.z1 - LAMP.inset), y }, { x: r2(x), z: r2(b.z0 + LAMP.inset), y }); }
  }
  return out;
}

// 墙顶、栏柱上的油灯：{x, z, y}（y 是灯座的高度）
export function lampTops(world) {
  const out = [];
  for (const k of Object.keys(world.blocks)) if (/^court\d+Gate$/.test(k)) out.push(...doorEnds(world, k, LAMP.court)); // 院门（朝大道）两侧
  out.push(...doorEnds(world, 'hallS', LAMP.hall));                                                                      // 大殿门两侧
  for (const k of ['railW', 'railE']) {                                                                                  // 说法场北边的石栏：四分之一、一半、四分之三处的栏柱（#415 以后大道变短，大道两旁少两盏；每边石栏三盏，默认刚好 24 盏）
    const p = world.blocks[k]; if (!p) continue;
    const b = bounds(p), len = b.x1 - b.x0, n = Math.max(1, Math.round(len / 1.6)), z = (b.z0 + b.z1) / 2;
    for (const f of [1 / 4, 1 / 2, 3 / 4]) { const i = Math.round(n * f); out.push({ x: r2(b.x0 + (len * i) / n), z: r2(z), y: LAMP.rail }); }
  }
  return out;
}

// 站在地上的石柱油灯（原来石灯笼的位置）
export function lampPosts(world) {
  return Object.entries(world.blocks).filter(([k]) => k.startsWith('lantern')).map(([, p]) => {
    const b = bounds(p); return { x: r2((b.x0 + b.x1) / 2), z: r2((b.z0 + b.z1) / 2), y: 0 };
  });
}

// 新院落钉在外墙上的壁灯（temple-front#146，维护者 2026-12-16：「大殿外墙面也有灯 有光影，左右大殿也加多点灯」）：
// 大殿东、西两面外墙每 5.6 米一盏，正面窗与窗之间 6 盏；左右两座讲堂正面的壁柱上各 6 盏。都钉在墙上、比访客高，不挡路。
// {x, z 钉在墙面哪里, nx, nz 墙面朝哪边, y 灯盘多高, wash 光斑离墙面多远（要在窗框前面）, of 哪座殿（world.regions 的那一项）}
export const SCONCE = { out: 0.34, flame: 0.19 }; // 灯盘离墙面多远、火焰比灯盘高多少
export function wallLamps(world) {
  const hall = world.regions?.hall, w = world.blocks.hallW, e = world.blocks.hallE, s = world.blocks.hallS;
  if (!hall || !w || !e || !s || !world.objects?.burner || !world.objects?.bell) return []; // 和 courtyard-art.js 的 createCourtyards 一样：只有那烂陀寺有新院落
  const out = [], west = bounds(w), east = bounds(e), front = bounds(s).z1, step = 5.6;
  for (let z = west.z0 + step / 2; z < west.z1; z += step) {
    out.push({ x: west.x0, z: r2(z), nx: -1, nz: 0, y: 2.45, wash: 0.05, of: hall }, { x: east.x1, z: r2(z), nx: 1, nz: 0, y: 2.45, wash: 0.05, of: hall });
  }
  for (const x of [9.49, 13.93, 18.37]) for (const t of [-1, 1]) out.push({ x: t * x, z: front, nx: 0, nz: 1, y: 2.35, wash: 0.21, of: hall });
  for (const key of ['lecture1', 'lecture2']) {
    const of = world.regions[key]; if (!of) continue;
    const { x, z, nx } = of.door;
    for (const u of [5.37, 7.84, 10.31]) for (const t of [-1, 1]) out.push({ x: r2(x + nx * 0.58), z: r2(z + t * u), nx, nz: 0, y: 2.05, wash: 0.08, of });
  }
  return out;
}

// 每一盏的火焰在哪里（灯光、火焰画在这里）
export function lampFlames(world) {
  return [...lampPosts(world).map((p) => ({ x: p.x, z: p.z, y: LAMP.flameY })), ...lampTops(world).map((p) => ({ x: p.x, z: p.z, y: p.y + LAMP.topFlame }))];
}
