// 连线的生命周期（public/conn.js）：用模拟的 WebSocket 和可控的时钟（#46、#47）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js'; // conn.js 用 './shared/wire.js'（浏览器的网址），这里对应到 shared/
const { createConn, restartFailUi } = await import('../public/conn.js');

function harness({ bye, ...opts } = {}) {
  let now = 0, nextId = 1;
  const timers = new Map(); // id -> { at, f }
  const t = {
    set: (f, ms) => { const id = nextId++; timers.set(id, { at: now + ms, f }); return id; },
    clear: (id) => { timers.delete(id); },
  };
  const advance = (ms) => {
    const end = now + ms;
    for (;;) {
      let best = null;
      for (const [id, x] of timers) if (x.at <= end && (!best || x.at < best[1].at)) best = [id, x];
      if (!best) break;
      timers.delete(best[0]); now = best[1].at; best[1].f();
    }
    now = end;
  };
  const socks = [], log = [];
  let live = false, stopped = false;
  const conn = createConn({
    open: () => { const s = { readyState: 0, sent: [], closed: 0, send(x) { this.sent.push(x); }, close() { this.closed++; } }; socks.push(s); log.push(`open@${now}`); return s; },
    onOpen: (s) => s.send('hello'),
    onMessage: (m) => log.push(`msg:${m.t}`),
    onBye: bye || ((reason) => {
      log.push(`bye:${reason}`);
      if (reason === 'restart') conn.retry(800);
      else if (reason === 'full') conn.retry(30000);
      else if (reason === 'busy') conn.retry(60000);
      else if (reason === 'version') { stopped = true; conn.stop(); }
    }),
    ui: { connecting: (again) => log.push(again ? 'ui:reconnecting' : 'ui:connecting'), offline: () => log.push('ui:offline') },
    isLive: () => live,
    isStopped: () => stopped,
    timers: t,
    random: () => 0.5,
    now: () => now,
    ...opts,
  });
  const msg = (s, m) => s.onmessage({ data: JSON.stringify(m) });
  return { conn, socks, log, advance, msg, setLive: (v) => { live = v; }, opens: () => log.filter((x) => x.startsWith('open@')) };
}

test('#46：旧连线晚到的关闭，不会取消新连线的"15 秒没快照就重来"', () => {
  const h = harness();
  h.conn.connect();
  const A = h.socks[0];
  A.readyState = 1; A.onopen(); h.msg(A, { t: 'snapshot' }); h.setLive(true); h.conn.live();
  h.msg(A, { t: 'bye', reason: 'restart' }); h.setLive(false);
  h.advance(800); // 重连：B 建好了，A 的关闭还没到
  const B = h.socks[1];
  assert.ok(B, '重连了');
  A.onclose(); // A 的关闭这时才到
  B.readyState = 1; B.onopen(); // 快照计时从打开才开始（#332）
  h.advance(15000);
  assert.equal(B.closed, 1, 'B 15 秒内没收到快照，照样被关掉重来');
  assert.equal(A.closed, 0);
});

test('#47：满员 / 繁忙时，随后的关闭不会把等 30 / 60 秒换成普通重连，横幅也不会被盖成断线', () => {
  for (const [reason, wait] of [['full', 30000], ['busy', 60000]]) {
    const h = harness();
    h.conn.connect();
    const A = h.socks[0]; A.readyState = 1; A.onopen();
    h.msg(A, { t: 'bye', reason });
    A.onclose();
    assert.equal(h.log.includes('ui:offline'), false, `${reason}：横幅保持服务器的原因`);
    h.advance(wait - 1);
    assert.equal(h.opens().length, 1, `${reason}：${wait} 毫秒内不重连`);
    h.advance(1);
    assert.equal(h.opens().length, 2, `${reason}：${wait} 毫秒后重连`);
  }
});

test('不是 bye 的断线：显示断线，照退避时间重连；收到快照后退避从头算', () => {
  const h = harness();
  h.conn.connect();
  h.socks[0].onclose();
  assert.ok(h.log.includes('ui:offline'));
  h.advance(999); assert.equal(h.opens().length, 1);
  h.advance(1); assert.equal(h.opens().length, 2, '第一次退避 1000 × (0.5 + 0.5) = 1 秒');
  h.socks[1].onclose();
  h.advance(1999); assert.equal(h.opens().length, 2);
  h.advance(1); assert.equal(h.opens().length, 3, '第二次 2 秒');
  h.conn.live();
  h.socks[2].onclose();
  h.advance(1000); assert.equal(h.opens().length, 4, '收到快照后又从 1 秒算');
});

test('请刷新（版本不对）：停下，不再重连；旧连线的消息不理', () => {
  const h = harness();
  h.conn.connect();
  const A = h.socks[0]; A.readyState = 1;
  h.msg(A, { t: 'bye', reason: 'version' });
  A.onclose();
  h.advance(120000);
  assert.equal(h.opens().length, 1, '不再重连');
  // 换了新连线之后，旧连线送来的消息不理
  const g = harness();
  g.conn.connect(); const X = g.socks[0];
  X.onclose(); g.advance(1000);
  const Y = g.socks[1]; Y.readyState = 1;
  g.msg(X, { t: 'snapshot' });
  assert.equal(g.log.includes('msg:snapshot'), false, '旧连线的快照不理');
  g.msg(Y, { t: 'snapshot' });
  assert.ok(g.log.includes('msg:snapshot'));
  assert.equal(g.conn.send('x'), true); assert.deepEqual(Y.sent, ['x']);
});

test('#116：在山门外排队时，每收到一次 queue 就重新计时，不会 15 秒就重连（重连就排到最后了）', () => {
  const h = harness();
  h.conn.connect();
  const A = h.socks[0];
  A.readyState = 1; A.onopen();
  for (let i = 0; i < 5; i++) { h.advance(10000); h.msg(A, { t: 'queue', pos: 5 - i }); } // 排了 50 秒
  assert.equal(A.closed, 0, '还在排队，没有关掉');
  assert.equal(h.opens().length, 1);
  assert.ok(h.log.includes('msg:queue'), '排队的位置照样交给画面');
  h.advance(15000); // 服务器不再说话：照样 15 秒后关掉重来
  assert.equal(A.closed, 1);
});

test('#212 入寺的快照：本地的静坐和服务器记的不一样，照本地改；一样就不送', async () => {
  const { sitResync } = await import('../public/conn.js');
  assert.equal(sitResync(false, true), false, '断线时出定、或刷新丢了计时：服务器还以为在静坐，送 sitting:false');
  assert.equal(sitResync(true, false), true, '本地还在静坐（计时没结束就重连上）、服务器以为没有：送 sitting:true');
  assert.equal(sitResync(true, true), null, '一样：不送');
  assert.equal(sitResync(false, false), null);
  assert.equal(sitResync(false, undefined), null, '快照里找不到自己（不该发生）：当成没在静坐');
  assert.equal(sitResync(true, undefined), true);
});

test('amzzoo/temple#330 接续失败、成了新人物（Fable 7414650555）：本地静坐跟着结束，不替新人物坐下', async () => {
  const { medOnSnapshot } = await import('../public/conn.js');
  // 线上 B 分页的情形：isspbiuz 在竹林坐着，断线超过宽限期，回来成了 nvg2q7wv（在入口、没在坐），本地 Med.on 还是 true
  assert.deepEqual(medOnSnapshot(true, 'isspbiuz', 'nvg2q7wv', false), { end: true, send: null }, '换了人物：结束本地静坐，不送 sitting:true');
  assert.deepEqual(medOnSnapshot(true, 'isspbiuz', 'nvg2q7wv', true), { end: true, send: false }, '新人物（不该发生）却在坐：结束，也请服务器起身');
  assert.deepEqual(medOnSnapshot(true, 'isspbiuz', null, undefined), { end: true, send: null }, '回来只能观礼（满了）：没有自己的小人，静坐结束');
  // 接上了（宽限期内回来，同一个人物）：照旧 #212，本地说了算
  assert.deepEqual(medOnSnapshot(true, 'isspbiuz', 'isspbiuz', false), { end: false, send: true });
  assert.deepEqual(medOnSnapshot(true, 'isspbiuz', 'isspbiuz', true), { end: false, send: null });
  assert.deepEqual(medOnSnapshot(false, null, 'isspbiuz', true), { end: false, send: false });
  assert.deepEqual(medOnSnapshot(false, 'isspbiuz', 'nvg2q7wv', false), { end: false, send: null }, '本地没在坐：换了人物也没事');
  // 旧版页面存的静坐没有 id（升级重载前开始坐的）：不知道是谁坐的，照 #212 当成接上了
  assert.deepEqual(medOnSnapshot(true, null, 'nvg2q7wv', false), { end: false, send: true });
  assert.deepEqual(medOnSnapshot(true, null, null, undefined), { end: false, send: null }, '观礼：不送');
});

test('amzzoo/temple#332：握手慢、12 秒才打开，不会被 15 秒的快照计时关掉；打开后照样 15 秒没快照才重来', () => {
  const h = harness();
  h.conn.connect();
  const A = h.socks[0];
  h.advance(12000);
  assert.equal(A.closed, 0, '还在握手，没有关掉');
  A.readyState = 1; A.onopen();
  assert.deepEqual(A.sent, ['hello'], '打开了才送 hello');
  h.advance(14999);
  assert.equal(A.closed, 0, '打开后 15 秒内不关（原来第 15 秒、打开后 3 秒就关了）');
  assert.equal(h.opens().length, 1, '没有多余的重连');
  h.msg(A, { t: 'snapshot' }); h.setLive(true); h.conn.live();
  h.advance(60000);
  assert.equal(A.closed, 0, '收到快照就一直留着');
  assert.equal(h.opens().length, 1);
});

test('amzzoo/temple#332：打开了但一直没快照：打开后 15 秒关掉，关闭后照退避重连一次', () => {
  const h = harness();
  h.conn.connect();
  const A = h.socks[0];
  h.advance(5000); A.readyState = 1; A.onopen();
  h.advance(14999); assert.equal(A.closed, 0);
  h.advance(1); assert.equal(A.closed, 1, '打开后第 15 秒关掉');
  assert.equal(h.opens().length, 1, '等关闭事件才重连');
  A.onclose();
  h.advance(1000);
  assert.equal(h.opens().length, 2, '退避 1 秒后重连一次');
});

test('amzzoo/temple#332：永远打不开的连线：到连线上限就关掉、照退避重试，没有重连风暴', () => {
  const h = harness();
  h.conn.connect();
  const A = h.socks[0];
  h.advance(19999);
  assert.equal(A.closed, 0, '上限（20 秒）内照样等');
  h.advance(1);
  assert.equal(A.closed, 1, '到上限关掉');
  assert.ok(h.log.includes('ui:offline'), '如实显示断线');
  assert.equal(h.opens().length, 1, '退避时间还没到');
  A.onclose();                  // 放掉的那条晚到的关闭：不再另外重连
  A.readyState = 1; A.onopen(); // 晚到的打开也不理
  assert.deepEqual(A.sent, [], '放掉的连线不送 hello');
  h.advance(999); assert.equal(h.opens().length, 1);
  h.advance(1); assert.equal(h.opens().length, 2, '第一次退避 1 秒');
  // 一直打不开：每条等满上限再照退避重来（1、2、4 秒……），不会连珠炮
  const B = h.socks[1];
  h.advance(20000); assert.equal(B.closed, 1);
  h.advance(1999); assert.equal(h.opens().length, 2);
  h.advance(1); assert.equal(h.opens().length, 3, '第二次退避 2 秒');
  h.advance(20000 + 3999); assert.equal(h.opens().length, 3);
  h.advance(1); assert.equal(h.opens().length, 4, '第三次退避 4 秒');
  assert.equal(h.log.filter((x) => x === 'ui:reconnecting').length, 3);
});

test('amzzoo/temple#332：connectMs / snapMs 可以从外面传；打开后连线上限不再起作用', () => {
  const h = harness({ connectMs: 3000, snapMs: 5000 });
  h.conn.connect();
  const A = h.socks[0];
  h.advance(2999); A.readyState = 1; A.onopen();
  h.advance(4999); assert.equal(A.closed, 0, '打开后连线上限的计时已经清掉');
  h.advance(1); assert.equal(A.closed, 1, '打开后 snapMs 关掉');
  A.onclose(); h.advance(1000);
  const B = h.socks[1];
  h.advance(2999); assert.equal(B.closed, 0);
  h.advance(1); assert.equal(B.closed, 1, 'connectMs 到了还没打开就关掉');
});

// amzzoo/temple#588（Fable 7416763664）：后台存设定的重启约停 3–4 秒（systemd RestartSec=3）。以前 0.8–3.8 秒就重连，撞上停机的 502，横幅变成「连不上」
const uis = (h) => h.log.filter((x) => x.startsWith('ui:'));
function restartHarness() {
  let h = null;
  h = harness({ bye: (reason) => { h.log.push(`bye:${reason}`); if (reason === 'restart') h.conn.restarted(); } });
  h.conn.connect();
  const A = h.socks[0]; A.readyState = 1; A.onopen(); h.msg(A, { t: 'snapshot' }); h.setLive(true); h.conn.live();
  h.log.length = 0;
  h.msg(A, { t: 'bye', reason: 'restart' }); h.setLive(false); A.onclose(); // 时刻 0 收到 restart
  return h;
}

test('amzzoo/temple#588：收到 restart 后 20 秒内的失败说 connecting，过了说 offline；没收过 restart 照旧 offline', () => {
  assert.equal(restartFailUi(0, 5000), 'connecting', 'restart 后 5 秒');
  assert.equal(restartFailUi(0, 19999), 'connecting');
  assert.equal(restartFailUi(0, 20000), 'offline');
  assert.equal(restartFailUi(0, 25000), 'offline', 'restart 后 25 秒');
  assert.equal(restartFailUi(null, 5000), 'offline', '没收过 restart');
});

test('amzzoo/temple#588：restart 后 4–7 秒才连；20 秒内连不上照样「正在入寺」、每 1–3 秒再试；过了才说连不上、走一般的退避', () => {
  const h = restartHarness();
  h.advance(5499); assert.equal(h.socks.length, 1, '4000 + 3000 × 0.5 = 5.5 秒才重连');
  h.advance(1); assert.equal(h.socks.length, 2);
  for (let i = 1; i <= 8; i++) {                       // 5.5、7.5 … 19.5 秒：还在停机，Nginx 回 502
    h.socks[i].onclose();
    h.advance(2000); assert.equal(h.socks.length, i + 2, '1000 + 2000 × 0.5 = 2 秒再试，不加倍');
  }
  assert.deepEqual(uis(h).slice(0, 8), Array(8).fill('ui:connecting'), '20 秒内都说「正在入寺」');
  assert.equal(h.log.includes('ui:offline'), false);
  assert.equal(uis(h).at(-1), 'ui:reconnecting', '21.5 秒那次：过了 20 秒，如实说连不上、正在重试');
  h.socks[9].onclose(); assert.equal(uis(h).at(-1), 'ui:offline');
  h.advance(999); assert.equal(h.socks.length, 10);
  h.advance(1); assert.equal(h.socks.length, 11, '一般的退避从 1 秒算');
  h.socks[10].onclose(); h.advance(2000); assert.equal(h.socks.length, 12, '接着加倍（2 秒）');
});

test('amzzoo/temple#588：restart 后接上了（快照来了）：那几秒结束，之后普通的断线照样马上说连不上', () => {
  const h = restartHarness();
  h.advance(5500);
  const B = h.socks[1]; B.readyState = 1; B.onopen(); h.msg(B, { t: 'snapshot' }); h.setLive(true); h.conn.live();
  h.setLive(false); B.onclose();                         // 5.5 秒：还在原本的 20 秒里，但已经接上过
  assert.equal(uis(h).at(-1), 'ui:offline', '不是重启：照实说');
  h.advance(1000); assert.equal(h.socks.length, 3, '退避从头算（1 秒）');
});

test('amzzoo/temple#588：没收过 restart 的 retry 照旧（满员 30 秒之后的重连照样说连不上）', () => {
  const h = harness();
  h.conn.connect();
  const A = h.socks[0]; A.readyState = 1; A.onopen();
  h.msg(A, { t: 'bye', reason: 'full' }); A.onclose();
  h.advance(30000);
  assert.equal(uis(h).at(-1), 'ui:reconnecting');
  h.socks[1].onclose();
  assert.equal(uis(h).at(-1), 'ui:offline');
});
