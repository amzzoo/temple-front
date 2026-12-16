// 访客的形象一律是小和尚，成年人和绛红色的袈裟只给寺里的人（维护者 temple-front#146 的 7772858238「只要是成年人都是npc」）。
// 僧人头上不挂牌子，全靠身形和衣服分得出来。加新的访客造型时这里不过，就是造型不合规矩，不要放宽数字。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import './_browser-paths.js';
const { VAT, CLIPS } = await import('../public/scene3d/monk-vat.js');
const { MONK2 } = await import('../public/scene3d/monk-variants.js');
const { MONK3 } = await import('../public/scene3d/temple-monks.js');
const { MONK } = await import('../public/scene3d/people.js');

const at = (name) => readFileSync(new URL('../public/models/' + name, import.meta.url));
const half = (x) => { const s = x >> 15 ? -1 : 1, e = (x >> 10) & 31, f = x & 1023; return s * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * f / 1024); };

// 颜色图（baseline JPEG）只读每个 8×8 格子的平均色：够看出穿什么颜色，不用另外装解码的套件。回传 (u, v) → [r, g, b]
function averageColors(b) {
  const quant = [], huff = {}, comps = []; let i = 2, width = 0, height = 0, scan = 0;
  while (!scan) {
    const mark = b[i + 1], end = i + 2 + b.readUInt16BE(i + 2); let p = i + 4; i = end;
    if (mark === 0xdb) while (p < end) { const t = b[p++]; quant[t & 15] = t >> 4 ? b.readUInt16BE(p) : b[p]; p += t >> 4 ? 128 : 64; }
    else if (mark === 0xc4) while (p < end) {
      const table = huff[b[p++]] = new Map(), counts = b.subarray(p, p += 16); let code = 0;
      counts.forEach((n, len) => { while (n--) table.set((1 << (len + 1)) | code++, b[p++]); code <<= 1; });
    }
    else if (mark === 0xc0) { height = b.readUInt16BE(p + 1); width = b.readUInt16BE(p + 3); for (let k = 0; k < b[p + 5]; k++) { const q = p + 6 + k * 3; comps.push({ h: b[q + 1] >> 4, v: b[q + 1] & 15, q: b[q + 2] }); } }
    else if (mark === 0xda) { comps.forEach((c, k) => { c.dc = huff[b[p + 2 + k * 2] >> 4]; c.ac = huff[16 | (b[p + 2 + k * 2] & 15)]; }); scan = end; }
    else if (mark > 0xc0 && mark < 0xd0 || mark === 0xdd) throw new Error('颜色图请存成普通的 baseline JPEG');
  }
  let buf = 0, n = 0;
  const bit = () => { if (!n) { buf = b[scan++]; if (buf === 255) scan++; n = 8; } return (buf >> --n) & 1; };
  const bits = (k) => { let v = 0; while (k--) v = v * 2 + bit(); return v; };
  const symbol = (table) => { let code = 1; do code = code * 2 + bit(); while (!table.has(code)); return table.get(code); };
  const H = Math.max(...comps.map((c) => c.h)), W = Math.max(...comps.map((c) => c.v)), mx = Math.ceil(width / 8 / H), my = Math.ceil(height / 8 / W);
  for (const c of comps) { c.last = 0; c.row = mx * c.h; c.mean = new Float32Array(c.row * my * c.v); }
  for (let y = 0; y < my; y++) for (let x = 0; x < mx; x++) for (const c of comps) for (let v = 0; v < c.v; v++) for (let h = 0; h < c.h; h++) {
    const size = symbol(c.dc), d = bits(size); c.last += size && d < 2 ** (size - 1) ? d - 2 ** size + 1 : d;
    c.mean[(y * c.v + v) * c.row + x * c.h + h] = c.last * quant[c.q] / 8 + 128;
    for (let k = 1; k < 64; k++) { const s = symbol(c.ac); if (s & 15) { k += s >> 4; bits(s & 15); } else if (s === 0xf0) k += 15; else break; }
  }
  return (u, v) => {
    const [Y, B, R] = comps.map((c) => c.mean[Math.min(my * c.v - 1, Math.floor(v * height * c.v / W / 8)) * c.row + Math.min(c.row - 1, Math.floor(u * width * c.h / H / 8))]);
    return [Y + 1.402 * (R - 128), Y - 0.344 * (B - 128) - 0.714 * (R - 128), Y + 1.772 * (B - 128)].map((x) => Math.max(0, Math.min(255, x)));
  };
}

// 量人物低模：多高、头占几分之几、身上有多少是绛红色。prefix：monk、monk2、monk3；vat：这个模型的格式；frame：站姿是第几帧
function measure(prefix, vat, frame) {
  const raw = at(prefix + '-vat.bin'), uv = at(prefix + '-uv.bin'), index = at(prefix + '-index.bin'), color = averageColors(at(prefix + '-color.jpg'));
  const pos = Array.from({ length: vat.verts }, (_, v) => [0, 1, 2].map((c) => half(raw.readUInt16LE(((frame * (vat.rowsPerFrame ?? 3) * vat.width + 2 * v) * 4 + c) * 2)) * vat.scale));
  const ys = pos.map((p) => p[1]), low = Math.min(...ys), height = Math.max(...ys) - low;
  // 脖子 = 上半身最细的那一圈；头 = 脖子以上
  const ring = (k) => { const xs = pos.filter((p) => Math.abs((p[1] - low) / height - k) < 0.02).map((p) => Math.abs(p[0])); return xs.length ? Math.max(...xs) : 9; };
  let neck = 0.6; for (let k = 0.6; k < 0.95; k += 0.005) if (ring(k) < ring(neck)) neck = k;
  let all = 0, crimson = 0;
  for (let t = 0; t < index.length; t += 6) {
    const ids = [0, 2, 4].map((o) => index.readUInt16LE(t + o)), [a, b, c] = ids.map((v) => pos[v]), e = b.map((x, k) => x - a[k]), f = c.map((x, k) => x - a[k]);
    const area = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]);
    const [r, g, bl] = color(...[0, 4].map((o) => ids.reduce((s, v) => s + uv.readFloatLE(v * 8 + o), 0) / 3));
    all += area; if (r > 40 && r < 200 && Math.max(g, bl) < r * 0.5 && Math.abs(g - bl) < r * 0.2) crimson += area;
  }
  return { height, head: 1 - neck, crimson: crimson / all };
}

const standing = (vat) => vat.clips.find((c) => c.name === 'idle').start;
const VISITORS = { monk: [VAT, CLIPS.idle[0]], monk2: [MONK2.vat, standing(MONK2.vat)] }, TEMPLE = { monk3: [MONK3.vat, standing(MONK3.vat)] };

test('每一款人物都归好了类：是访客，还是寺里的人；访客的画法没有用到寺里的人', () => {
  const found = readdirSync(new URL('../public/models/', import.meta.url)).filter((f) => f.endsWith('-vat.bin')).map((f) => f.slice(0, -8));
  assert.deepEqual(found.sort(), [...Object.keys(VISITORS), ...Object.keys(TEMPLE)].sort(), '新加的人物要写进 VISITORS 或 TEMPLE');
  const dir = new URL('../public/scene3d/', import.meta.url);
  const users = readdirSync(dir).filter((f) => f.endsWith('.js') && /\bMONK3\b|monk3/.test(readFileSync(new URL(f, dir), 'utf8')));
  assert.deepEqual(users, ['temple-monks.js']);
});

test('访客：小个子、大头，身上没有绛红色；寺里的人：成年人的身高和比例，穿绛红色的袈裟', () => {
  for (const [name, [vat, frame]] of Object.entries(VISITORS)) {
    const m = measure(name, vat, frame), say = `${name} 高 ${m.height.toFixed(2)} 米、头占 ${m.head.toFixed(2)}、绛红 ${m.crimson.toFixed(3)}`;
    assert.ok(m.height < 1.45 && m.head > 0.2 && m.crimson < 0.02, say);
  }
  for (const [name, [vat, frame]] of Object.entries(TEMPLE)) {
    const m = measure(name, vat, frame), say = `${name} 高 ${m.height.toFixed(2)} 米、头占 ${m.head.toFixed(2)}、绛红 ${m.crimson.toFixed(3)}`;
    assert.ok(m.height > 1.6 && m.head < 0.17 && m.crimson > 0.4, say);
  }
});

test('低模没载到时画的程序模型，衣服也不是绛红色', () => {
  for (const c of [MONK.robe, MONK.robeDark]) { const [r, g, b] = [c >> 16, (c >> 8) & 255, c & 255]; assert.ok(g > r * 0.5 && g > b, c.toString(16)); }
});
