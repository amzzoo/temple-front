import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Room, walkable, clearPath, findPath, approachPoint, approachPerson, nearObject } from '../shared/room.js';
import { SEATS, GRACE_MS, ACTIONS, WORLD, WALK_SPEED, MOVE_PER_SEC, NAME_ADJ, NAME_NOUN, TOLERANCE_MS, WORSHIP_BOW_MS, WORSHIP_BOWS, worshipBow } from '../shared/rules.js';

function setup(start = Date.UTC(2026, 10, 24, 10, 0, 0)) {
  const clock = { t: start };
  let seed = 1;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const room = new Room({ now: () => clock.t, rand });
  const tok = (i) => ('token' + String(i).padStart(4, '0') + 'xxxxxxxxxx');
  return { room, clock, tok };
}

// 真的走过去：按寻路拆成直线段，一段一段 move，时钟跟着走路时间前进
function walkTo(room, clock, id, target) {
  const path = findPath(room.where(id), target);
  assert.ok(path, `走不到 ${JSON.stringify(target)}`);
  for (const leg of path) {
    const from = room.where(id);
    const r = room.move(id, leg.x, leg.z);
    assert.equal(r.events.at(-1)?.a, 'move', `这一段被拒绝：${JSON.stringify(r.reply)}`);
    clock.t += Math.ceil((Math.hypot(leg.x - from.x, leg.z - from.z) / WALK_SPEED) * 1000) + 300;
  }
}
const goNear = (room, clock, id, key) => walkTo(room, clock, id, approachPoint(key, room.where(id)));

test('入座、满员、无效 token', () => {
  const { room, tok } = setup();
  assert.equal(room.join('bad').error, 'hello');
  const seats = new Set();
  for (let i = 0; i < SEATS; i++) { const r = room.join(tok(i)); assert.ok(r.person); seats.add(r.person.seat); }
  assert.equal(seats.size, SEATS);
  assert.equal(room.join(tok(SEATS + 1)).error, 'full');
});

test('宽限期内重连：同一个座位、静坐状态保留；过期才离开', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person;
  room.setState(a.id, { sitting: true });
  const ev = room.disconnect(a.id).events[0];
  assert.deepEqual([ev.a, ev.away], ['state', true]);
  assert.equal(room.presentCount(), 0);
  clock.t += GRACE_MS - 1000;
  assert.equal(room.tick().events.filter((e) => e.a === 'leave').length, 0);
  const r = room.join(tok(1));
  assert.ok(r.resumed);
  assert.equal(r.person.seat, a.seat);
  assert.equal(r.person.sitting, true);
  room.disconnect(a.id);
  clock.t += GRACE_MS;
  assert.deepEqual(room.tick().events.find((e) => e.a === 'leave'), { t: 'ev', a: 'leave', id: a.id });
  assert.equal(room.people.size, 0);
});

test('状态不变就不广播', () => {
  const { room, tok } = setup();
  const a = room.join(tok(1)).person;
  assert.equal(room.setState(a.id, { sitting: false }).events.length, 0);
  assert.equal(room.setState(a.id, { sitting: true }).events.length, 1);
  assert.equal(room.setState(a.id, { sitting: true }).events.length, 0);
});

test('冷却有 1 秒容差', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person;
  assert.equal(room.act(a.id, 'worship').events.length, 1);
  const at = room.where(a.id);
  assert.equal(room.move(a.id, at.x, at.z, true).events[0]?.a, 'move'); // 三拜（18 秒）比冷却长：先中断，才看得到冷却（#246）
  clock.t += ACTIONS.worship.cooldown - 1500;
  assert.equal(room.act(a.id, 'worship').reply[0].reason, 'cooldown');
  clock.t += 600; // 冷却前 0.9 秒
  assert.equal(room.act(a.id, 'worship').events.length, 1);
});

test('全寺只有一口钟：别人刚敲过，要等', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person, b = room.join(tok(2)).person;
  goNear(room, clock, a.id, 'bell'); goNear(room, clock, b.id, 'bell');
  assert.equal(room.act(a.id, 'bell').events[0].a, 'bell');
  assert.equal(room.act(b.id, 'bell').reply[0].reason, 'room');
  clock.t += ACTIONS.bell.roomCooldown;
  assert.equal(room.act(b.id, 'bell').events.length, 1);
});

test('供奉物：每人同时一份，到时间熄灭，满了如实拒绝', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person;
  goNear(room, clock, a.id, 'lampstand');
  const e = room.act(a.id, 'lamp').events[0];
  assert.equal(e.a, 'lamp');
  clock.t += ACTIONS.lamp.cooldown;
  assert.equal(room.act(a.id, 'lamp').reply[0].reason, 'mine');
  clock.t += ACTIONS.lamp.ttl;
  assert.ok(room.tick().events.some((x) => x.a === 'expire' && x.id === e.item.id));
  assert.equal(room.act(a.id, 'lamp').events.length, 1);
  // 灯位全满
  room.offerings.lamp = Array.from({ length: ACTIONS.lamp.slots }, (_, s) => ({ id: 'x' + s, slot: s, at: clock.t, by: 'other' }));
  const b = room.join(tok(2)).person;
  goNear(room, clock, b.id, 'lampstand');
  assert.equal(room.act(b.id, 'lamp').reply[0].reason, 'full');
});

test('鞠躬：同一对人 60 秒一次；回礼由服务器判断，不能伪造', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person, b = room.join(tok(2)).person;
  assert.equal(room.act(a.id, 'bow', { to: a.id }).reply[0].reason, 'target');
  assert.equal(room.act(b.id, 'bow', { to: a.id, back: true }).events[0].back, false); // 没人鞠过躬，不是回礼
  clock.t += 5000;
  const e1 = room.act(a.id, 'bow', { to: b.id }).events[0];
  assert.equal(e1.back, true); // b 先鞠躬，a 才是回礼
  clock.t += 5000;
  assert.equal(room.act(a.id, 'bow', { to: b.id }).reply[0].reason, 'pair');
  clock.t += ACTIONS.bow.pairCooldown;
  const e2 = room.act(b.id, 'bow', { to: a.id }).events[0];
  assert.equal(e2.back, false); // a 的回礼不再要求回礼
});

test('念珠已取消（#211）：beads 当成不存在的动作，快照、存档、定时都没有念珠；旧存档里的念珠照样读得进来', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person;
  assert.equal(ACTIONS.beads, undefined);
  assert.deepEqual(room.act(a.id, 'beads', { n: 10 }), { events: [], reply: [] });
  assert.ok(!('beads' in room.snapshot(a.id)) && !('beads' in room.toJSON()));
  clock.t += 60_000;
  assert.ok(!room.tick().events.some((e) => e.t === 'total'));
  const r = new Room({ now: () => clock.t });
  r.restore({ v: 2, people: [{ id: 'cccc3333', token: tok(3), seat: 5, color: 1, n: 3, sitting: false, x: 0, z: 0 }], offerings: {}, beads: { day: '2026-11-29', total: 5 } });
  assert.equal(r.join(tok(3)).person.seat, 5);
});

test('不存在的动作、离线的人、原型链上的名字都被忽略', () => {
  const { room, tok } = setup();
  const a = room.join(tok(1)).person;
  for (const name of ['toString', '__proto__', 'constructor', 'fly']) assert.deepEqual(room.act(a.id, name), { events: [], reply: [] });
  room.disconnect(a.id);
  assert.deepEqual(room.act(a.id, 'bell'), { events: [], reply: [] });
});

test('存档与重启：所有人先算暂离，宽限期内能回原座位', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person;
  goNear(room, clock, a.id, 'burner');
  const spot = room.where(a.id);
  room.setState(a.id, { sitting: true });
  assert.equal(room.act(a.id, 'incense').events[0].a, 'incense');
  const saved = JSON.parse(JSON.stringify(room.toJSON()));
  const r2 = new Room({ now: () => clock.t + 5000 });
  r2.restore(saved);
  assert.equal(r2.presentCount(), 0);
  assert.equal(r2.offerings.incense.length, 1);
  const back = r2.join(tok(1));
  assert.ok(back.resumed);
  assert.equal(back.person.seat, a.seat);
  assert.equal(back.person.sitting, true);
  assert.deepEqual(r2.where(a.id), spot); // 位置和名字也保留
  assert.equal(back.person.n, a.n);
});

// ---------- 位置、移动、可走范围 ----------

test('入寺：在山门内侧出现；名字编号在寺中不重复；快照里有位置和目的地', () => {
  const { room, tok } = setup();
  const names = new Set();
  for (let i = 0; i < SEATS; i++) {
    const p = room.join(tok(i)).person;
    assert.ok(walkable(p.x, p.z));
    assert.ok(Math.hypot(p.x - WORLD.spawn.x, p.z - WORLD.spawn.z) <= WORLD.spawn.r * Math.SQRT2 + 0.01);
    assert.ok(Number.isInteger(p.n) && p.n >= 0 && p.n < NAME_ADJ * NAME_NOUN);
    names.add(p.n);
  }
  assert.equal(names.size, SEATS);
  const me = room.snapshot('x').people[0];
  for (const k of ['x', 'z', 'dx', 'dz', 'n']) assert.equal(typeof me[k], 'number', k);
});

test('移动：只广播目的地；位置由服务器按速度补出来；到了就停', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person;
  const from = room.where(a.id), to = { x: from.x, z: Math.round((from.z - 4.8) * 100) / 100 };
  const r = room.move(a.id, to.x, to.z);
  assert.deepEqual(r.events, [{ t: 'ev', a: 'move', id: a.id, x: to.x, z: to.z }]);
  clock.t += 1000; // 走了 WALK_SPEED 米
  const mid = room.where(a.id);
  assert.ok(Math.abs(mid.z - (from.z - WALK_SPEED)) < 1e-9 && Math.abs(mid.x - from.x) < 1e-9);
  const pub = room.snapshot(a.id).people[0];
  assert.deepEqual([pub.dx, pub.dz], [to.x, to.z]);
  clock.t += 10_000;
  assert.deepEqual(room.where(a.id), to);
  // 中途改方向：从此刻的位置出发
  room.move(a.id, to.x + 3, to.z);
  clock.t += 500;
  assert.ok(Math.abs(room.where(a.id).x - (to.x + WALK_SPEED / 2)) < 1e-9);
});

test('可走范围：墙外、建筑、水池里去不了；直线穿过建筑会被拒，并告诉你实际位置', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person;
  const here = room.where(a.id);
  const xs = WORLD.walk.map((p) => p[0]), zs = WORLD.walk.map((p) => p[1]);
  const mid = (poly) => [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];
  const bad = [[0, Math.min(...zs) - 2], [Math.max(...xs) + 5, 0], [0, Math.max(...zs) + 5],
    ...['bell', 'burner', 'lampstand', 'stupa', 'dais', 'hallW', 'court1Out'].filter((k) => WORLD.blocks[k]).map((k) => mid(WORLD.blocks[k])),
    [NaN, 0], ['1', 2], [Infinity, 1]];
  for (const [x, z] of bad) {
    const r = room.move(a.id, x, z);
    assert.equal(r.events.length, 0, `${x},${z}`);
    assert.deepEqual(r.reply[0], { t: 'no', a: 'move', reason: 'blocked', x: here.x, z: here.z });
    clock.t += 300;
  }
  // 从香炉南边直线走到北边会穿过香炉：要绕
  const B = WORLD.objects.burner, south = { x: B.x, z: B.z + 3 }, north = { x: B.x, z: B.z - 3 };
  walkTo(room, clock, a.id, south);
  assert.equal(room.move(a.id, north.x, north.z).reply[0]?.reason, 'blocked');
  const path = findPath(room.where(a.id), north);
  assert.ok(path.length >= 2);
  walkTo(room, clock, a.id, north);
  assert.deepEqual(room.where(a.id), north);
});

test('寻路：寺里任意两个能站的点都走得到，而且每一段服务器都会接受', () => {
  let seed = 7; const R = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const xs = WORLD.walk.map((p) => p[0]), zs = WORLD.walk.map((p) => p[1]);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)], [z0, z1] = [Math.min(...zs), Math.max(...zs)];
  let n = 0;
  while (n < 150) {
    const a = { x: x0 + R() * (x1 - x0), z: z0 + R() * (z1 - z0) }, b = { x: x0 + R() * (x1 - x0), z: z0 + R() * (z1 - z0) };
    if (!walkable(a.x, a.z) || !walkable(b.x, b.z)) continue;
    n++;
    const path = findPath(a, b);
    assert.ok(path, `${JSON.stringify(a)} → ${JSON.stringify(b)}`);
    let prev = a; for (const q of path) { assert.ok(clearPath(prev, q)); prev = q; }
    assert.deepEqual(path.at(-1), b);
  }
  const bell = WORLD.objects.bell;
  assert.equal(findPath({ x: WORLD.spawn.x, z: WORLD.spawn.z }, { x: bell.x, z: bell.z }), null); // 钟楼里面站不了
  // 从入寺的位置走得到大殿里、每一间讲堂里（#73）
  for (const [k, r] of Object.entries(WORLD.regions)) {
    const rx = r.poly.map((p) => p[0]), rz = r.poly.map((p) => p[1]);
    const c = { x: r.door.x - r.door.nx * 2, z: r.door.z - r.door.nz * 2 }; // 门里面 2 米
    assert.ok(c.x > Math.min(...rx) && c.x < Math.max(...rx) && c.z > Math.min(...rz) && c.z < Math.max(...rz), `${k} 的门朝外`);
    assert.ok(findPath({ x: WORLD.spawn.x, z: WORLD.spawn.z }, c), `走得到 ${k}`);
  }
});

test('移动消息：任意 1 秒内最多 4 次', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person;
  const s = WORLD.spawn;
  const go = (i) => room.move(a.id, s.x + (i % 2 ? 0.5 : -0.5), s.z);
  for (let i = 0; i < MOVE_PER_SEC; i++) { assert.equal(go(i).events.length, 1); clock.t += 100; }
  const no = go(9).reply[0];
  assert.equal(no.reason, 'rate');
  assert.ok(no.wait > 0 && no.wait <= 1000);
  clock.t += no.wait;
  assert.equal(go(10).events.length, 1);
});

test('上香、敲钟、点灯：要走到物件旁边，由服务器检查距离', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person;
  for (const a2 of ['incense', 'bell', 'lamp']) assert.equal(room.act(a.id, a2).reply[0].reason, 'far', a2);
  for (const [act, key] of [['incense', 'burner'], ['bell', 'bell'], ['lamp', 'lampstand']]) {
    goNear(room, clock, a.id, key);
    assert.ok(nearObject(key, room.where(a.id)));
    assert.equal(room.act(a.id, act).events[0]?.a, act, act);
  }
  // 还没走到（服务器补出的位置还在半路）就不行
  const b = room.join(tok(2)).person;
  const path = findPath(room.where(b.id), approachPoint('burner', room.where(b.id)));
  room.move(b.id, path[0].x, path[0].z);
  clock.t += 200;
  assert.equal(room.act(b.id, 'incense').reply[0].reason, 'far');
  // 礼拜不检查距离，先停下来再做。在原地就能合掌或敲木鱼。
  assert.deepEqual(room.act(b.id, 'worship').events.map((ev) => ev.a), ['move', 'worship']);
  for (const g of ['gassho', 'muyu']) assert.equal(room.act(b.id, g).events[0]?.a, g);
});

test('鞠躬：离对方超过 reach 米，服务器回 far；走到旁边就可以', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person, b = room.join(tok(2)).person;
  walkTo(room, clock, b.id, { x: -10, z: -6 }); // b 走到大殿前的角落
  const far = room.act(a.id, 'bow', { to: b.id });
  assert.deepEqual([far.events.length, far.reply[0].reason], [0, 'far']);
  assert.equal(room.bows.size, 0); // 被拒绝的鞠躬不算数，之后的回礼判断不受影响
  const spot = approachPerson(room.where(b.id), room.where(a.id));
  assert.ok(spot && walkable(spot.x, spot.z));
  walkTo(room, clock, a.id, spot);
  const d = Math.hypot(room.where(a.id).x - room.where(b.id).x, room.where(a.id).z - room.where(b.id).z);
  assert.ok(d <= ACTIONS.bow.reach, `站在 ${d.toFixed(2)} 米外`);
  assert.equal(room.act(a.id, 'bow', { to: b.id }).events[0].a, 'bow');
  // 对方走远了就不行（回礼也一样要在旁边）
  walkTo(room, clock, b.id, { x: -2, z: -6 });
  assert.equal(room.act(b.id, 'bow', { to: a.id }).reply[0].reason, 'far');
});

test('快照和 join 带上进行中的动作 act{a, t0}：后进来的人从正确的进度开始', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person, b = room.join(tok(2)).person;
  const t0 = clock.t;
  room.act(a.id, 'worship');
  clock.t += 8500; // 三拜拜到第二下（每拜 6 秒，#246）
  const c = room.join(tok(3));
  const snapA = room.snapshot(c.person.id).people.find((p) => p.id === a.id);
  assert.deepEqual(snapA.act, { a: 'worship', t0 });
  assert.equal(room.snapshot('x').now - snapA.act.t0, 8500);
  assert.deepEqual(worshipBow(room.snapshot('x').now - snapA.act.t0), { bow: 1, into: 2500 });
  assert.equal(room.snapshot('x').people.find((p) => p.id === b.id).act, undefined); // 没在做动作的人没有 act
  // 鞠躬带上对象
  room.act(b.id, 'bow', { to: a.id });
  assert.deepEqual(room.snapshot('x').people.find((p) => p.id === b.id).act, { a: 'bow', t0: clock.t, to: a.id });
  // 动画结束就没有了（时间只往前走）
  clock.t = t0 + ACTIONS.worship.dur;
  assert.equal(room.snapshot('x').people.find((p) => p.id === a.id).act, undefined);
  // join 事件里也有：断线重连回来的人还在敲木鱼
  const d = room.join(tok(4));
  room.act(d.person.id, 'muyu');
  room.disconnect(d.person.id);
  const back = room.join(tok(4));
  assert.equal(back.resumed, true);
  assert.equal(room.pub(back.person).act.a, 'muyu');
  const e = room.join(tok(5));
  assert.ok(!('act' in e.events[0].p));
});

test('快照只放看得到的人（兴趣范围）：自己一定在、人数是全寺的、看得到的人带着 act（对象不在名单上也照样带）', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person, b = room.join(tok(2)).person, c = room.join(tok(3)).person, me = room.join(tok(4)).person;
  room.act(a.id, 'worship');
  clock.t += 1000;
  room.act(b.id, 'bow', { to: c.id }); // b 向 c 鞠躬，c 不在我的名单上
  clock.t += 400;
  const s = room.snapshot(me.id, new Set([b.id]));
  assert.deepEqual(s.people.map((p) => p.id).sort(), [b.id, me.id].sort());
  assert.equal(s.count, 4);
  assert.deepEqual(s.people.find((p) => p.id === b.id).act, { a: 'bow', t0: clock.t - 400, to: c.id });
  assert.equal(s.now - s.people.find((p) => p.id === b.id).act.t0, 400);
  // 不给 visible：所有人都在（演示模式和测试用）
  assert.equal(room.snapshot(me.id).people.length, 4);
});

test('进行中的动作：供奉物也算；一走动就结束；被拒绝的动作、不存在的动作不产生 act', () => {
  const { room, clock, tok } = setup();
  const c = room.join(tok(1)).person, b = room.join(tok(2)).person;
  walkTo(room, clock, c.id, approachPoint('burner', room.where(c.id)));
  room.act(c.id, 'incense');
  assert.equal(room.snapshot('x').people.find((p) => p.id === c.id).act.a, 'incense');
  room.act(b.id, 'gassho');
  room.move(b.id, room.where(b.id).x, room.where(b.id).z - 1);
  assert.equal(room.snapshot('x').people.find((p) => p.id === b.id).act, undefined);
  assert.equal(room.act(b.id, 'bell').reply[0].reason, 'far');
  room.act(b.id, 'beads', { n: 3 });
  assert.equal(room.snapshot('x').people.find((p) => p.id === b.id).act, undefined);
});

test('每人同一时间只有一个进行中的动作：三拜到一半就合掌，快照里是合掌；事件带服务器时间 t0', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person, b = room.join(tok(2)).person;
  const w = room.act(a.id, 'worship');
  assert.equal(w.events[0].t0, clock.t); // 实时事件和快照用同一个时间基准
  clock.t += 1000;
  const g = room.act(a.id, 'gassho');
  assert.equal(g.events[0].t0, clock.t);
  assert.deepEqual(room.snapshot('x').people.find((p) => p.id === a.id).act, { a: 'gassho', t0: clock.t });
  const bw = room.act(b.id, 'bow', { to: a.id });
  assert.equal(bw.events[0].t0, clock.t);
});

test('合掌、木鱼：是 gesture，广播给大家，有冷却', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person;
  for (const g of ['gassho', 'muyu']) {
    assert.equal(ACTIONS[g].kind, 'gesture');
    assert.deepEqual(room.act(a.id, g).events, [{ t: 'ev', a: g, by: a.id, t0: clock.t }]);
    assert.equal(room.act(a.id, g).reply[0].reason, 'cooldown');
  }
  clock.t += Math.max(ACTIONS.gassho.cooldown, ACTIONS.muyu.cooldown);
  assert.equal(room.act(a.id, 'muyu').events.length, 1);
});

test('静坐：坐下就停在原地；静坐中移动 = 起身', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person;
  const from = room.where(a.id);
  room.move(a.id, from.x, from.z - 4);
  clock.t += 500;
  const ev = room.setState(a.id, { sitting: true }).events;
  assert.deepEqual(ev.map((e) => e.a), ['move', 'state']);
  assert.ok(Math.abs(ev[0].z - (from.z - WALK_SPEED / 2)) < 0.01);
  clock.t += 5000;
  assert.deepEqual(room.where(a.id), { x: ev[0].x, z: ev[0].z }); // 没有继续往前走
  const up = room.move(a.id, from.x, from.z).events;
  assert.deepEqual(up.map((e) => e.a), ['state', 'move']);
  assert.equal(up[0].sitting, false);
});

test('礼拜开始时停在当前位置，做完后可以再走', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person;
  const from = room.where(a.id);
  const target = { x: from.x, z: Math.round((from.z - 4) * 100) / 100 }; // 服务器的座标取到公分（r2）：直接算会有浮点尾数（和私有仓库的那份一样，amzzoo/temple#415）
  assert.equal(room.move(a.id, target.x, target.z).events[0]?.a, 'move');
  clock.t += 500;
  const t0 = clock.t;

  const { events } = room.act(a.id, 'worship');
  const stop = { x: from.x, z: Math.round((from.z - WALK_SPEED / 2) * 100) / 100 };
  assert.deepEqual(events, [
    { t: 'ev', a: 'move', id: a.id, ...stop },
    { t: 'ev', a: 'worship', by: a.id, t0 },
  ]);
  clock.t = t0 + ACTIONS.worship.dur - 1;
  assert.deepEqual(room.where(a.id), stop);
  assert.deepEqual(room.move(a.id, target.x, target.z), {
    events: [], reply: [{ t: 'no', a: 'move', reason: 'worship', ...stop }],
  });
  assert.deepEqual(room.pub(a).act, { a: 'worship', t0 });
  assert.deepEqual(room.act(a.id, 'worship').reply[0], { t: 'no', a: 'worship', reason: 'worship', wait: 1 }, '冷却已过，仍不能重开当前的三拜');

  clock.t += 1;
  assert.equal(room.move(a.id, target.x, target.z).events[0]?.a, 'move');
  assert.equal(room.pub(a).dz, target.z);
  assert.equal(room.act(a.id, 'worship').events.at(-1)?.a, 'worship', '拜完了、冷却也过了：可以再拜');
});

// ---------- 可中断的三拜（V34，#246 维护者决定 2026-11-28） ----------
test('礼拜是三拜：每拜 6 秒、共 18 秒；worshipBow 照 now − t0 算第几拜', () => {
  assert.equal(WORSHIP_BOW_MS, 6000);
  assert.equal(WORSHIP_BOWS, 3);
  assert.equal(ACTIONS.worship.dur, 18_000);
  assert.equal(ACTIONS.worship.cooldown, 10_000, '冷却照旧 10 秒');
  assert.deepEqual(worshipBow(0), { bow: 0, into: 0 });
  assert.deepEqual(worshipBow(5999), { bow: 0, into: 5999 });
  assert.deepEqual(worshipBow(6000), { bow: 1, into: 0 });
  assert.deepEqual(worshipBow(13_000), { bow: 2, into: 1000 });
  assert.equal(worshipBow(18_000), null);
  assert.equal(worshipBow(-1), null);
  assert.equal(worshipBow(NaN), null);
});

test('三拜的第一、二、三拜都能中断：没带 interrupt 的移动照旧拒绝；带了、走得通才结束，被拒绝的照样继续拜', () => {
  for (const [elapsed, bow] of [[1000, 0], [7000, 1], [13_000, 2]]) {
    const { room, clock, tok } = setup();
    const a = room.join(tok(1)).person;
    const at = room.where(a.id), t0 = clock.t;
    assert.equal(room.act(a.id, 'worship').events.at(-1)?.a, 'worship');
    clock.t += elapsed;
    assert.equal(worshipBow(clock.t - room.pub(a).act.t0).bow, bow, `第 ${bow + 1} 拜`);
    // 走到一半的路线还在送（没有中断的意思）：照旧拒绝
    assert.deepEqual(room.move(a.id, at.x, at.z - 1), { events: [], reply: [{ t: 'no', a: 'move', reason: 'worship', ...at }] });
    // 想中断，但目的地走不到：拒绝，礼拜不受影响
    assert.deepEqual(room.move(a.id, 1000, 1000, true), { events: [], reply: [{ t: 'no', a: 'move', reason: 'blocked', ...at }] });
    assert.deepEqual(room.pub(a).act, { a: 'worship', t0 });
    assert.equal(room.act(a.id, 'worship').reply[0]?.reason, 'worship', '还在拜');
    // 只有 true 算：别的值（字串、1）不算中断
    assert.equal(room.move(a.id, at.x, at.z - 1, 'yes').reply[0]?.reason, 'worship');
    assert.equal(room.move(a.id, at.x, at.z - 1, 1).reply[0]?.reason, 'worship');
    // 中断：照一般的移动发 ev:move（看得到起拜的人都收到，画面据此结束礼拜、取消余下的磬声）
    const to = { x: at.x, z: Math.round((at.z - 1) * 100) / 100 };
    assert.deepEqual(room.move(a.id, to.x, to.z, true), { events: [{ t: 'ev', a: 'move', id: a.id, ...to }], reply: [] });
    assert.equal(room.pub(a).act, undefined);
    assert.equal(room.snapshot(a.id).people.find((p) => p.id === a.id).act, undefined, '后进来的人也看不到已经中断的礼拜');
    // 中断以后是一般的走路：再走不用带 interrupt
    clock.t += 1100;
    assert.equal(room.move(a.id, at.x, at.z).events[0]?.a, 'move');
  }
});

test('Esc = 走到原地：经服务器确认后原地结束三拜', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person;
  const at = room.where(a.id);
  room.act(a.id, 'worship');
  clock.t += 4000;
  assert.deepEqual(room.move(a.id, at.x, at.z, true), { events: [{ t: 'ev', a: 'move', id: a.id, ...at }], reply: [] });
  assert.equal(room.pub(a).act, undefined);
  assert.deepEqual(room.where(a.id), at, '人没有动');
});

test('中断被限流（rate）拒绝：礼拜照样继续', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person;
  const at = room.where(a.id);
  for (let i = 0; i < MOVE_PER_SEC; i++) assert.equal(room.move(a.id, at.x, at.z).events[0]?.a, 'move');
  const t0 = clock.t;
  room.act(a.id, 'worship');
  clock.t += 100;
  const r = room.move(a.id, at.x, at.z, true);
  assert.equal(r.reply[0]?.reason, 'rate');
  assert.equal(r.events.length, 0);
  assert.deepEqual(room.pub(a).act, { a: 'worship', t0 });
  clock.t += 1000;
  assert.equal(room.move(a.id, at.x, at.z, true).events[0]?.a, 'move', '限流过了再按就中断');
});

test('冷却照旧从起拜算 10 秒：中断后照冷却；没中断、冷却过了也不能重开（回 no:worship 和还剩几毫秒）', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person;
  const at = room.where(a.id);
  room.act(a.id, 'worship');
  clock.t += 12_000; // 冷却已过，还在第三拜
  assert.deepEqual(room.act(a.id, 'worship').reply, [{ t: 'no', a: 'worship', reason: 'worship', wait: 6000 }]);
  // 第二次：中断在冷却之内
  const b = room.join(tok(2)).person;
  room.act(b.id, 'worship');
  clock.t += 2000;
  const bt = room.where(b.id);
  assert.equal(room.move(b.id, bt.x, bt.z, true).events[0]?.a, 'move');
  clock.t += 6500; // 起拜后 8.5 秒
  assert.deepEqual(room.act(b.id, 'worship').reply, [{ t: 'no', a: 'worship', reason: 'cooldown', wait: 1500 }]);
  clock.t += 600;  // 起拜后 9.1 秒：在 1 秒容差里
  assert.equal(room.act(b.id, 'worship').events.at(-1)?.a, 'worship');
  assert.deepEqual(room.where(a.id), at, '没中断的人一直在原地拜');
});

test('三拜到一半断线重连：快照里自己和别人都照服务器时间恢复到同一拜，之后照样能中断', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person, b = room.join(tok(2)).person;
  const t0 = clock.t;
  room.act(a.id, 'worship');
  clock.t += 7500;
  room.disconnect(a.id);
  clock.t += 1500; // 起拜后 9 秒：第二拜
  const back = room.join(tok(1));
  assert.equal(back.resumed, true);
  const snap = room.snapshot(a.id);
  const me = snap.people.find((p) => p.id === a.id);
  assert.deepEqual(me.act, { a: 'worship', t0 });
  assert.deepEqual(worshipBow(snap.now - me.act.t0), { bow: 1, into: 3000 });
  assert.deepEqual(room.snapshot(b.id).people.find((p) => p.id === a.id).act, { a: 'worship', t0 }, '别人也看到同一个进度');
  assert.deepEqual(back.events.map((e) => e.a), ['state'], '重连只发 state（别人那里的礼拜照旧在播），不重新起拜');
  const at = room.where(a.id);
  assert.equal(room.move(a.id, at.x, at.z - 1).reply[0]?.reason, 'worship');
  assert.equal(room.move(a.id, at.x, at.z, true).events[0]?.a, 'move');
  assert.equal(room.pub(a).act, undefined);
});

test('礼拜以外的动作不变：走动照旧直接结束动作，不用带 interrupt；新的动作照旧取代进行中的三拜', () => {
  const { room, clock, tok } = setup();
  const a = room.join(tok(1)).person;
  const at = room.where(a.id);
  for (const [k, dur] of [['gassho', 2500], ['muyu', 4000], ['bow', 1900], ['bell', 2000], ['incense', 3000], ['lamp', 2500]]) assert.equal(ACTIONS[k].dur, dur, k);
  for (const k of ['gassho', 'muyu']) {
    assert.equal(room.act(a.id, k).events.at(-1)?.a, k);
    clock.t += 500;
    assert.equal(room.move(a.id, at.x, at.z).events[0]?.a, 'move', k + ' 中走动');
    assert.equal(room.pub(a).act, undefined);
    clock.t += 1100;
  }
  clock.t += 10_000;
  const t0 = clock.t;
  room.act(a.id, 'worship');
  clock.t += 3000;
  assert.equal(room.act(a.id, 'gassho').events.at(-1)?.a, 'gassho');
  assert.equal(room.pub(a).act.a, 'gassho', '每人同一时间只有一个进行中的动作，新的取代旧的（照旧）');
  assert.ok(room.pub(a).act.t0 > t0);
  clock.t += 100;
  assert.equal(room.move(a.id, at.x, at.z).events[0]?.a, 'move', '三拜已经被合掌取代：走动不用带 interrupt');
});

test('旧存档（v1，没有位置和名字）也能读；坏位置放回山门内', () => {
  const { room, clock, tok } = setup();
  const r = new Room({ now: () => clock.t });
  r.restore({ v: 1, people: [{ id: 'aaaa1111', token: tok(1), seat: 3, color: 2, sitting: true }], offerings: {} });
  room.restore({ v: 2, people: [{ id: 'bbbb2222', token: tok(2), seat: 4, color: 1, n: 7, sitting: false, x: 9, z: 7 }] });
  const p = r.join(tok(1)).person;
  assert.equal(p.seat, 3);
  assert.ok(walkable(p.x, p.z) && Number.isInteger(p.n));
  const q = room.join(tok(2)).person;
  assert.equal(q.n, 7);
  assert.ok(walkable(q.x, q.z)); // (9, 7) 在钟楼里，被放回山门内
});

// #72：presentCount 是缓存的计数，每一步都要和全扫一遍（oracle）一样
const scan = (room) => { let n = 0; for (const p of room.people.values()) if (p.online) n++; return n; };
test('在场人数的缓存（#72）：入寺、重复 hello、断线、宽限内重连、到期离开、踢出、存档恢复，每一步都等于全扫', () => {
  const { room, clock, tok } = setup();
  const eq = (n, why) => { assert.equal(room.presentCount(), n, why); assert.equal(scan(room), n, why + '（全扫）'); };
  eq(0, '一开始 0');
  const a = room.join(tok(1)).person; eq(1, '新来 +1');
  assert.ok(room.join(tok(1)).resumed); eq(1, '已经在线的同一个 token 再 hello：不变');
  const b = room.join(tok(2)).person; eq(2, '第二个人');
  room.disconnect(a.id); eq(1, '断线 -1');
  room.disconnect(a.id); eq(1, '重复断线：不变');
  room.disconnect('nobody'); eq(1, '不存在的人：不变');
  clock.t += GRACE_MS - 1000; room.tick(); eq(1, '宽限期内：还没离开');
  assert.ok(room.join(tok(1)).resumed); eq(2, '宽限期内重连 +1');
  room.disconnect(b.id); clock.t += GRACE_MS; assert.equal(room.tick().events.filter((e) => e.a === 'leave').length, 1); eq(1, '到期离开：原本就离线，不再减');
  assert.ok(!room.people.has(b.id));
  const c = room.join(tok(3)).person; eq(2, '');
  room.remove(c.id); eq(1, '在线的人被踢 -1');
  room.disconnect(a.id); eq(0, '');
  room.remove(a.id); eq(0, '离线的人被踢：不变');
  room.remove(a.id); eq(0, '重复踢：不变');
  room.join(tok(4)); room.join(tok(5)); room.disconnect([...room.people.keys()][0]);
  const saved = JSON.parse(JSON.stringify(room.toJSON()));
  const r2 = new Room({ now: () => clock.t });
  r2.restore(saved);
  assert.equal(r2.people.size, 2); assert.equal(r2.presentCount(), 0); assert.equal(scan(r2), 0, '恢复的人都先算离线');
  assert.ok(r2.join(tok(5)).resumed); assert.equal(r2.presentCount(), 1); assert.equal(scan(r2), 1, '恢复后连回来 +1');
});

test('在场人数的缓存（#72）：随机的入寺 / 重复 hello / 断线 / 踢出 / 时间流逝，每一步都等于全扫', () => {
  for (let round = 0; round < 20; round++) {
    const { room, clock, tok } = setup();
    let seed = 7 + round; const r = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
    const ids = () => [...room.people.keys()];
    for (let step = 0; step < 600; step++) {
      const k = r();
      if (k < 0.35) room.join(tok(Math.floor(r() * 40))); // 40 个 token：会碰到已经在线、宽限内、已经离开的
      else if (k < 0.6) { const l = ids(); if (l.length) room.disconnect(l[Math.floor(r() * l.length)]); }
      else if (k < 0.7) { const l = ids(); if (l.length) room.remove(l[Math.floor(r() * l.length)]); }
      else if (k < 0.75) room.disconnect('nobody');
      else { clock.t += Math.floor(r() * GRACE_MS * 0.4); room.tick(); }
      assert.equal(room.presentCount(), scan(room), `第 ${round} 轮第 ${step} 步`);
      assert.ok(room.presentCount() >= 0 && room.presentCount() <= room.people.size);
    }
  }
});
