// 静山寺 · 服务器 → 浏览器的线上格式（PROTOCOL 8 起；13 加了记录 4 动作，#72）。服务器、浏览器、压测程序、测试共用这一份。
//
// 一条 WebSocket 消息：
//   - 文字：一个 JSON 对象。只有 bye 这样发（版本不对的旧页面也看得懂 bye:version，会请访客刷新）。
//   - 二进制：好几笔记录接在一起（服务器每 100 ms 合并一次，server/outbox.js），按顺序拆开。每笔开头一个类型码：
//       0 JSON   u32 长度 + UTF-8 的 JSON 对象（和以前一样的消息）
//       1 move   id + i32 x + i32 z                              → {t:'ev', a:'move', id, x, z}
//       2 join   id + u16 seat + u8 color + u16 n + u8 旗标（1 静坐、2 暂离、4 / 8 = 层 1 / 2、16 / 32 = 标识测试 / 维护）+ i32 x, z, dx, dz → {t:'ev', a:'join', p:{…}[, l]}
//                标识（#579，PROTOCOL 40）：p.tg 1 测试、2 维护；普通访客不写，字节和以前一样
//                l：名单外的哪一层（#137，PROTOCOL 15：1 远处、2 更远；近处不写）
//       3 leave  id                                                → {t:'ev', a:'leave', id}
//       4 动作   动作名（u8 长度 + ASCII）+ by（id）+ f64 t0 + u8 旗标（1 有 to、2 back）+ [to（id）]
//                → {t:'ev', a, by, t0} 或 {t:'ev', a, by, t0, to, back}（合掌、鞠躬、礼拜……，#72 第十一次：1,000 人同时鞠躬那一秒约 7 万笔）
//       5 tier   id + u8 层                                       → {t:'ev', a:'tier', id, l}（看得到的人换了层，#137）
//       6 crowd  u16 格子大小（公分）+ u8 旗标（1 full、2 小格式）+ u16 几格 + 每格（小格式 i8 cx、i8 cz、u8 n、u8 a；否则 i16、i16、u16、u16）
//                → {t:'crowd', s, c: [[cx, cz, n, a], …][, full: true]}（远处人群 #116，PROTOCOL 19：原来每格 JSON 约 13 字节，小格式 4 字节）
//     id = u8 长度 + ASCII；坐标是公分（规则本来就只到公分：room.js 的 r2），所以拆开后和 JSON 的数字完全一样。
//     放不进紧凑格式的（例如 join 带着进行中的动作 act、数字超出范围、多了别的栏位）就用 0 JSON，意思不变。
// 为什么：1,000 人时 join、leave、move 占了下行的八成（docs/loadtest.md 第六次）。一条 move 的 JSON 约 58 字节，这里 18 字节。
export const REC = { JSON: 0, MOVE: 1, JOIN: 2, LEAVE: 3, ACT: 4, TIER: 5, CROWD: 6 };
const enc = new TextEncoder(), dec = new TextDecoder();
const I32 = 2 ** 31 - 1;
const cm = (v) => (typeof v === 'number' && Number.isFinite(v) && Math.round(v * 100) / 100 === v && Math.abs(v * 100) <= I32 ? Math.round(v * 100) : null);
// id 只收 ASCII（一个字一个字节）。不用 TextEncoder / TextDecoder：每笔记录只有 8 个字，它们的固定开销比字本身还大
// 编码时不另外新建 id 的位元组、DataView、键的阵列，直接写进那一笔记录（#72 第二十次：主线程每秒分配约 118 MB，record 占 17%、idBytes 4%、keysAre 2%）
const idLen = (id) => { // 可以放进紧凑记录的 id：回传长度，不行回传 -1
  if (typeof id !== 'string' || id.length > 64) return -1;
  for (let i = 0; i < id.length; i++) if (id.charCodeAt(i) > 127) return -1;
  return id.length;
};
const putId = (r, at, id) => { for (let i = 0; i < id.length; i++) r[at + i] = id.charCodeAt(i); return at + id.length; };
const put16 = (r, at, v) => { r[at] = (v >>> 8) & 255; r[at + 1] = v & 255; }; // 大端，和 DataView 的预设一样
const put32 = (r, at, v) => { r[at] = (v >>> 24) & 255; r[at + 1] = (v >>> 16) & 255; r[at + 2] = (v >>> 8) & 255; r[at + 3] = v & 255; };
const f64 = new DataView(new ArrayBuffer(8)), f64b = new Uint8Array(f64.buffer);
const put64f = (r, at, v) => { f64.setFloat64(0, v); r.set(f64b, at); };
const ascii = (b, from, to) => { let s = ''; for (let i = from; i < to; i++) s += String.fromCharCode(b[i]); return s; };
// o 自己的键刚好是 keys（顺序不管）。不用 Object.keys（每次新建阵列）
const keysAre = (o, keys) => {
  let n = 0;
  for (const k in o) { if (!Object.hasOwn(o, k)) return false; n++; }
  if (n !== keys.length) return false;
  for (let i = 0; i < keys.length; i++) if (!Object.hasOwn(o, keys[i])) return false;
  return true;
};
const u = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;

export function jsonRecord(text) {
  const b = enc.encode(text), out = new Uint8Array(5 + b.length);
  out[0] = REC.JSON; new DataView(out.buffer).setUint32(1, b.length); out.set(b, 5);
  return out;
}

// 一个消息对象 → 一笔记录（能紧凑就紧凑，否则 JSON）。text：已经序列化好的 JSON（有的话就不用再 stringify）
// 远处人群（#116）：每格 [cx, cz, n, a] 都是整数；都放得进 i8 / u8 就用小格式
function crowdRecord(o) {
  if (!(keysAre(o, CROWD_KEYS) || (keysAre(o, CROWD_FULL_KEYS) && o.full === true)) || !Array.isArray(o.c) || o.c.length > 65535) return null;
  const s = cm(o.s); if (s === null || s < 1 || s > 65535) return null;
  const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  let small = true;
  for (const c of o.c) {
    if (!Array.isArray(c) || c.length !== 4 || !int(c[0], -32768, 32767) || !int(c[1], -32768, 32767) || !int(c[2], 0, 65535) || !int(c[3], 0, 65535)) return null;
    if (!(int(c[0], -128, 127) && int(c[1], -128, 127) && c[2] <= 255 && c[3] <= 255)) small = false;
  }
  const per = small ? 4 : 8, r = new Uint8Array(6 + per * o.c.length), v = new DataView(r.buffer);
  r[0] = REC.CROWD; v.setUint16(1, s); r[3] = (o.full ? 1 : 0) | (small ? 2 : 0); v.setUint16(4, o.c.length);
  let at = 6;
  for (const c of o.c) {
    if (small) { v.setInt8(at, c[0]); v.setInt8(at + 1, c[1]); r[at + 2] = c[2]; r[at + 3] = c[3]; }
    else { v.setInt16(at, c[0]); v.setInt16(at + 2, c[1]); v.setUint16(at + 4, c[2]); v.setUint16(at + 6, c[3]); }
    at += per;
  }
  return r;
}

const MOVE_KEYS = ['t', 'a', 'id', 'x', 'z'], ACT_KEYS = ['t', 'a', 'by', 't0'], ACT_TO_KEYS = ['t', 'a', 'by', 't0', 'to', 'back'], LEAVE_KEYS = ['t', 'a', 'id'], TIER_KEYS = ['t', 'a', 'id', 'l'];
const JOIN_KEYS = ['t', 'a', 'p'], JOIN_L_KEYS = ['t', 'a', 'p', 'l'], PUB_KEYS = ['id', 'seat', 'color', 'n', 'sitting', 'away', 'x', 'z', 'dx', 'dz'], PUB_TG_KEYS = [...PUB_KEYS, 'tg'];
const CROWD_KEYS = ['t', 's', 'c'], CROWD_FULL_KEYS = ['t', 's', 'c', 'full'];

export function record(o, text) {
  if (o && o.t === 'crowd') { const r = crowdRecord(o); if (r) return r; }
  if (o && o.t === 'ev') {
    if (o.a === 'move' && keysAre(o, MOVE_KEYS)) {
      const n = idLen(o.id), x = cm(o.x), z = cm(o.z);
      if (n >= 0 && x !== null && z !== null) { const r = new Uint8Array(2 + n + 8); r[0] = REC.MOVE; r[1] = n; putId(r, 2, o.id); put32(r, 2 + n, x); put32(r, 6 + n, z); return r; }
    } else if (typeof o.a === 'string' && typeof o.by === 'string' && Number.isSafeInteger(o.t0) && o.t0 >= 0 && (keysAre(o, ACT_KEYS) || (keysAre(o, ACT_TO_KEYS) && typeof o.to === 'string' && typeof o.back === 'boolean'))) {
      const na = idLen(o.a), nb = idLen(o.by), nt = o.to !== undefined ? idLen(o.to) : -1;
      if (na >= 0 && nb >= 0 && (o.to === undefined || nt >= 0)) {
        const to = o.to !== undefined, r = new Uint8Array(1 + 1 + na + 1 + nb + 8 + 1 + (to ? 1 + nt : 0));
        let at = 0; r[at++] = REC.ACT;
        r[at++] = na; at = putId(r, at, o.a);
        r[at++] = nb; at = putId(r, at, o.by);
        put64f(r, at, o.t0); at += 8;
        r[at++] = (to ? 1 : 0) | (o.back ? 2 : 0);
        if (to) { r[at++] = nt; putId(r, at, o.to); }
        return r;
      }
    } else if (o.a === 'leave' && keysAre(o, LEAVE_KEYS)) {
      const n = idLen(o.id);
      if (n >= 0) { const r = new Uint8Array(2 + n); r[0] = REC.LEAVE; r[1] = n; putId(r, 2, o.id); return r; }
    } else if (o.a === 'tier' && keysAre(o, TIER_KEYS) && (o.l === 0 || o.l === 1 || o.l === 2)) {
      const n = idLen(o.id);
      if (n >= 0) { const r = new Uint8Array(3 + n); r[0] = REC.TIER; r[1] = n; putId(r, 2, o.id); r[2 + n] = o.l; return r; }
    } else if (o.a === 'join' && (keysAre(o, JOIN_KEYS) || (keysAre(o, JOIN_L_KEYS) && (o.l === 1 || o.l === 2))) && o.p && (keysAre(o.p, PUB_KEYS) || (keysAre(o.p, PUB_TG_KEYS) && (o.p.tg === 1 || o.p.tg === 2)))) {
      const p = o.p, n = idLen(p.id), x = cm(p.x), z = cm(p.z), dx = cm(p.dx), dz = cm(p.dz);
      if (n >= 0 && x !== null && z !== null && dx !== null && dz !== null && u(p.seat, 65535) && u(p.color, 255) && u(p.n, 65535) && typeof p.sitting === 'boolean' && typeof p.away === 'boolean') {
        const at = 2 + n, r = new Uint8Array(at + 6 + 16);
        r[0] = REC.JOIN; r[1] = n; putId(r, 2, p.id);
        put16(r, at, p.seat); r[at + 2] = p.color; put16(r, at + 3, p.n); r[at + 5] = (p.sitting ? 1 : 0) | (p.away ? 2 : 0) | ((o.l || 0) << 2) | ((p.tg || 0) << 4);
        put32(r, at + 6, x); put32(r, at + 10, z); put32(r, at + 14, dx); put32(r, at + 18, dz);
        return r;
      }
    }
  }
  return jsonRecord(text ?? JSON.stringify(o));
}

// 几笔记录 → 一条二进制消息
export function concat(records) {
  if (records.length === 1) return records[0];
  let n = 0; for (const r of records) n += r.length;
  const out = new Uint8Array(n); let at = 0;
  for (const r of records) { out.set(r, at); at += r.length; }
  return out;
}

// 一条 WebSocket 消息 → 消息对象的列表。binary：是不是二进制消息（浏览器：typeof data !== 'string'；Node 的 ws：isBinary）。
// 坏掉的部分丢掉：JSON 不是对象就略过；二进制拆到一半对不上，就停在那里（前面拆好的照样回传）。
export function decode(data, binary = typeof data !== 'string') {
  if (!binary) {
    let m; try { m = JSON.parse(typeof data === 'string' ? data : dec.decode(data)); } catch { return []; }
    return (Array.isArray(m) ? m : [m]).filter((x) => x && typeof x === 'object' && !Array.isArray(x));
  }
  const b = data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = [];
  let at = 0;
  const id = () => { const n = b[at + 1]; if (at + 2 + n > b.length) throw 0; const s = ascii(b, at + 2, at + 2 + n); at += 2 + n; return s; };
  try {
    while (at < b.length) {
      const t = b[at];
      if (t === REC.JSON) {
        if (at + 5 > b.length) break;
        const n = v.getUint32(at + 1); if (at + 5 + n > b.length) break;
        let m; try { m = JSON.parse(dec.decode(b.subarray(at + 5, at + 5 + n))); } catch { m = null; }
        at += 5 + n;
        if (m && typeof m === 'object' && !Array.isArray(m)) out.push(m);
      } else if (t === REC.MOVE) {
        const i = id(); if (at + 8 > b.length) break;
        out.push({ t: 'ev', a: 'move', id: i, x: v.getInt32(at) / 100, z: v.getInt32(at + 4) / 100 }); at += 8;
      } else if (t === REC.LEAVE) {
        out.push({ t: 'ev', a: 'leave', id: id() });
      } else if (t === REC.ACT) {
        let p = at + 1;
        const str = () => { if (p >= b.length) throw 0; const n = b[p]; if (p + 1 + n > b.length) throw 0; const s = ascii(b, p + 1, p + 1 + n); p += 1 + n; return s; };
        const a = str(), by = str();
        if (p + 9 > b.length) break;
        const t0 = v.getFloat64(p), f = b[p + 8]; p += 9;
        const ev = { t: 'ev', a, by, t0 };
        if (f & 1) { ev.to = str(); ev.back = !!(f & 2); }
        out.push(ev); at = p;
      } else if (t === REC.JOIN) {
        const i = id(); if (at + 22 > b.length) break;
        const f = b[at + 5], c = (k) => v.getInt32(at + 6 + 4 * k) / 100;
        const ev = { t: 'ev', a: 'join', p: { id: i, seat: v.getUint16(at), color: b[at + 2], n: v.getUint16(at + 3), sitting: !!(f & 1), away: !!(f & 2), x: c(0), z: c(1), dx: c(2), dz: c(3) } };
        if ((f >> 4) & 3) ev.p.tg = (f >> 4) & 3;
        if ((f >> 2) & 3) ev.l = (f >> 2) & 3;
        out.push(ev); at += 22;
      } else if (t === REC.CROWD) {
        if (at + 6 > b.length) break;
        const f = b[at + 3], n = v.getUint16(at + 4), small = !!(f & 2), per = small ? 4 : 8;
        if (at + 6 + per * n > b.length) break;
        const c = new Array(n); let p = at + 6;
        for (let i = 0; i < n; i++, p += per) c[i] = small ? [v.getInt8(p), v.getInt8(p + 1), b[p + 2], b[p + 3]] : [v.getInt16(p), v.getInt16(p + 2), v.getUint16(p + 4), v.getUint16(p + 6)];
        const m = { t: 'crowd', s: v.getUint16(at + 1) / 100, c }; if (f & 1) m.full = true;
        out.push(m); at = p;
      } else if (t === REC.TIER) {
        const i = id(); if (at + 1 > b.length) break;
        out.push({ t: 'ev', a: 'tier', id: i, l: b[at] }); at += 1;
      } else break; // 不认得的类型：后面没法对齐，停下
    }
  } catch { /* 拆到一半对不上：前面拆好的照样回传 */ }
  return out;
}
