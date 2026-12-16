// 前端开发使用 ?demo；本模块与正式站共用，规则由根目录 shared/ 提供。
// 静山寺 · 演示模式：在浏览器里运行和服务器同一份 Room 规则，再加几位模拟访客。
// 只在网址带 ?demo，或页面被嵌入预览（例如 Claude 里的预览）时使用。界面上会一直显示"演示"横幅。
// 模拟访客也守同样的规则：要走到香炉、钟楼、灯台旁边才能做，走路也一段一段发 move。
import { Room, findPath, approachPoint, approachPerson, walkable } from './shared/room.js';
import { WALK_SPEED, WORLD } from './shared/rules.js';

const rnd = (n) => Array.from({ length: n }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[(Math.random() * 36) | 0]).join('');
// 模拟访客在入寺的位置附近（说法场）走动，访客一进来就看得到他们（#73 寺院放大以后，全寺随机会散到看不见）
// 用到的时候才看 WORLD（院落数可能在载入之后才换，#73）
const zone = () => WORLD.zones?.assembly || (() => { const xs = WORLD.walk.map((p) => p[0]), zs = WORLD.walk.map((p) => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) - 6 }; })();
function randomSpot() {
  const ZONE = zone();
  for (;;) { const x = ZONE.x0 + Math.random() * (ZONE.x1 - ZONE.x0), z = ZONE.z0 + Math.random() * (ZONE.z1 - ZONE.z0); if (walkable(x, z)) return { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 }; }
}

export function startDemo(onMessage,{solo=false,arrival=null}={}) {
  const room = new Room();
  let stopped=false;
  const emit = (m) => setTimeout(() => {if(!stopped)onMessage(m);}, 40);
  const send = (list) => list.forEach(emit);
  const bots = new Map(); // id -> token
  const walking = new Map(); // id -> timer
  let me = null;
  const t0 = Date.now();
  let bowedMe = false;

  // 模拟访客走路：和真人一样一段一段 move，每段走完才发下一段
  function botGo(id, target, then) {
    clearTimeout(walking.get(id));
    const legs = target && findPath(room.where(id), target);
    if (!legs) return;
    let i = 0;
    const step = () => {
      if (!room.people.get(id)?.online) return walking.delete(id);
      const from = room.where(id), leg = legs[i++];
      const r = room.move(id, leg.x, leg.z);
      if (!r.events.length) return walking.delete(id);
      send(r.events);
      const ms = (Math.hypot(leg.x - from.x, leg.z - from.z) / WALK_SPEED) * 1000 + 300;
      walking.set(id, setTimeout(() => { if (i < legs.length) step(); else { walking.delete(id); then?.(); } }, ms));
    };
    step();
  }
  const botNear = (id, key, then) => botGo(id, approachPoint(key, room.where(id)), then);
  // 开场布置：直接把模拟访客放在庭院里（只在演示开始前做一次）
  function place(id, pt) { const p = room.people.get(id); if (p && pt) { p.x = p.dx = pt.x; p.z = p.dz = pt.z; } }

  function addBot() {
    const r = room.join(rnd(24));
    if (r.person) { bots.set(r.person.id, r.person.token); if (Math.random() < 0.25) room.setState(r.person.id, { sitting: true }); }
    return r;
  }
  const online = () => [...bots.keys()].filter((id) => room.people.get(id)?.online);
  const pick = () => { const l = online(); return l[(Math.random() * l.length) | 0]; };

  // 开场：已经有人在、香和灯有新有旧
  if(!solo)for (let i = 0, n = 7 + ((Math.random() * 7) | 0); i < n; i++) addBot();
  for (const id of online()) {
    if (Math.random() < 0.5) { place(id, approachPoint('burner', randomSpot())); room.act(id, 'incense'); }
    if (Math.random() < 0.6) { place(id, approachPoint('lampstand', randomSpot())); room.act(id, 'lamp'); }
    place(id, randomSpot());
  }
  for (const it of room.offerings.incense) it.at -= Math.random() * 8 * 60_000;
  for (const it of room.offerings.lamp) it.at -= Math.random() * 50 * 60_000;
  room.roomLast = {};

  const timer=setInterval(() => {
    const R = Math.random, now = Date.now();
    send(room.tick().events);
    if(solo)return;
    if (online().length < 15 && R() < 0.03) send(addBot().events || []);
    if (online().length > 6 && R() < 0.02) { const id = pick(); clearTimeout(walking.get(id)); send(room.disconnect(id).events); }
    const id = pick(); if (!id) return;
    const idle = !walking.has(id);
    const sitting = room.people.get(id).sitting;
    if (idle && !sitting && R() < 0.06) botGo(id, randomSpot());
    if (idle && R() < 0.02) botNear(id, 'burner', () => send(room.act(id, 'incense').events));
    if (idle && R() < 0.008) botNear(id, 'bell', () => send(room.act(id, 'bell').events));
    if (idle && R() < 0.01) botNear(id, 'lampstand', () => send(room.act(id, 'lamp').events));
    if (idle && R() < 0.03) send(room.act(id, 'worship').events);
    if (idle && R() < 0.02) send(room.act(id, 'gassho').events);
    if (idle && R() < 0.015) send(room.act(id, 'muyu').events);
    if (idle && R() < 0.03) send(room.setState(id, { sitting: !sitting }).events);
    // 鞠躬也要先走到对方旁边（服务器检查 4 米）
    const bowAfterWalk = (from, to, then) => botGo(from, approachPerson(room.where(to), room.where(from)), () => { const r = room.act(from, 'bow', { to }); send(r.events); if (r.events.length) then?.(); });
    if (idle && R() < 0.02) {
      const other = pick();
      if (other && other !== id) bowAfterWalk(id, other, () => setTimeout(() => send(room.act(other, 'bow', { to: id }).events), 2500 + R() * 2000));
    }
    if (me && !bowedMe && now - t0 > 25_000 && room.people.get(me)?.online) { bowedMe = true; bowAfterWalk(id, me); }
  }, 1000);

  return {
    send(m) {
      if(stopped)return;
      if (m.t === 'hello') {
        const r = room.join(m.token);
        if (r.error) return emit({ t: 'bye', reason: r.error });
        me = r.person.id;
        const here=arrival;
        if(here&&walkable(here.x,here.z)){
          place(me,here);
          // join() captured the default spawn before this demo-only placement.
          for(const e of r.events)if(e.a==='join')e.p=room.pub(r.person);
        }
        emit(room.snapshot(me)); send(r.events);
      } else if (m.t === 'move' && me) {
        const r = room.move(me, m.x, m.z, m.interruptWorship === true); // 礼拜中带旗标才中断（#246），和服务器一样
        r.reply.forEach(emit); send(r.events);
      } else if (m.t === 'do' && me) {
        const r = room.act(me, m.a, m);
        r.reply.forEach(emit); send(r.events);
        if (m.a === 'bow' && r.events.length && bots.has(m.to)) setTimeout(() => send(room.act(m.to, 'bow', { to: me }).events), 2200 + Math.random() * 1800);
      } else if (m.t === 'state' && me) { const r = room.setState(me, m); r.reply.forEach(emit); send(r.events); } // 要坐下回 ok / no:taken，和服务器一样（#344）
    },
    stop(){
      stopped=true;clearInterval(timer);
      for(const walkTimer of walking.values())clearTimeout(walkTimer);
      walking.clear();
    },
  };
}
