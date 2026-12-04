// 静山寺 · 连线的生命周期（纯逻辑）：开连线、等快照、断线重连、服务器说 bye 时怎么等。
// 服务器把同一个连接的消息合并成一条二进制消息发出（#72，格式在 shared/wire.js），按顺序处理；bye 是文字。
// WebSocket、计时器、随机数、画面都从外面传进来，测试可以换成模拟的（#46、#47）。
//
// 规则：
// - 每条连线有自己的"15 秒内没收到快照就关掉重来"计时器；旧连线关掉时只清自己的，不会动到新连线的（#46）。
//   这 15 秒从 WebSocket 打开（onopen）才开始算（amzzoo/temple#332，#270 做法 D）：山门外突发时 TCP / TLS 握手慢，不吃掉等快照的时间。
//   在山门外排队时（queue{pos}，#116）每收到一次就重新计时：服务器至少每 5 秒说一次位置。
// - 连线本身另有上限 connectMs（20 秒）：到时还没打开就放掉这条（关掉、之后的事件不理），照退避重连，不会卡在"连接中"。
// - 旧连线的消息和关闭一律不理（已经换成新连线了）。
// - 服务器送了 bye，就由 onBye 决定怎么办（等 30 秒、60 秒、请刷新…）；随后的关闭不再另外安排重连，
//   不会把满员 / 繁忙的等待时间和横幅盖掉（#47）。
// - 服务器说要重启（bye:restart，onBye 叫 restarted()）：4–7 秒后才连（随机错开）。收到 restart 后 20 秒内的失败不说「连不上」，
//   横幅照样「正在入寺」，每 1–3 秒（随机）再试，不走一般的退避；过了 20 秒还没接上才如实说、走一般的退避（amzzoo/temple#588 Fable 7416763664：
//   后台存座位 / 院落 / 排播的重启要停 3–4 秒，以前 0.8–3.8 秒就连，撞上停机的 502）。状态照旧不是 live：不画别人、不显示人数。
import { decode } from './shared/wire.js';

// 入寺的快照来了，静坐要不要改服务器的（#212 ChatGPT）：服务器照 token 留着你的 sitting（断线宽限期内回来，shared/room.js），
// 本地却可能不一样：断线时出定（state:false 送不出去）、刷新丢了计时。本地说了算：不一样就回传要送的 sitting，一样回 null。
// 只看入寺的快照（观礼没有自己的小人）；之后的 ev:state 不用来结束本地静坐（可能是更早请求的回音，#54）
export const sitResync = (localOn, serverSitting) => (!!localOn === !!serverSitting ? null : !!localOn);

// 接续失败（断线超过宽限期、服务器给了新人物，或回来只能观礼；amzzoo/temple#330 Fable 7414650555）：本地这一座是旧人物坐的，跟着结束，
// 不替新人物坐下（新人物在入口、不在原来的蒲团上；诚实原则 3：只画服务器确认过的）。接上了（同一个人物）照旧 sitResync。
// medId：开始静坐时自己的 id（升级重载后从 sessionStorage 拿；旧版存的没有 id，不知道是谁坐的，当成接上了）；you：快照里自己的 id，观礼是 null
// 回传 { end：本地要不要结束, send：要送的 sitting，不送是 null }
export function medOnSnapshot(localOn, medId, you, serverSitting) {
  if (localOn && medId && medId !== you) return { end: true, send: you && serverSitting ? false : null };
  return { end: false, send: you ? sitResync(localOn, serverSitting) : null };
}

// 收到 restart 后的失败要怎么说（amzzoo/temple#588）：restartAt 是收到 restart 的时刻（没收过是 null），
// quietMs 之内是重启的那几秒，横幅照样 connecting；之后、或没收过 restart，照旧 offline
export const RESTART_QUIET_MS = 20000;
export const restartFailUi = (restartAt, now, quietMs = RESTART_QUIET_MS) =>
  restartAt != null && now - restartAt < quietMs ? 'connecting' : 'offline';

export function createConn({
  open,              // () => WebSocket（可能丢出例外）
  onOpen,            // (sock) => void：连上了，送 hello
  onMessage,         // (msg) => void：这条连线是现在的连线时才会叫
  onBye,             // (reason) => void：决定怎么办（可以叫 retry / 什么都不做）
  ui,                // { connecting(again: boolean), offline() }
  isLive,            // () => boolean：已经收到快照
  isStopped,         // () => boolean：已经决定不再重连（例如版本不对）
  timers = { set: (f, ms) => setTimeout(f, ms), clear: (id) => clearTimeout(id) },
  random = Math.random,
  snapMs = 15000,    // 打开之后多久没快照就重来
  connectMs = 20000, // 多久还没打开就放弃这条、退避重连（要比握手慢的情况长，例如 12 秒才打开的不能被关掉）
  now = () => Date.now(),
}) {
  let ws = null, reconnects = 0, retryTimer = 0, restartAt = null; // restartAt：收到 restart 的时刻，接上了（live）就清掉
  const quiet = () => restartFailUi(restartAt, now()) === 'connecting';

  function retry(ms) {
    timers.clear(retryTimer);
    if (quiet()) { retryTimer = timers.set(connect, ms ?? 1000 + 2000 * random()); return; } // 重启的那几秒：每 1–3 秒，不加退避
    retryTimer = timers.set(connect, ms ?? Math.min(20000, 1000 * 2 ** reconnects) * (0.5 + random()));
    reconnects++;
  }
  function stop() { timers.clear(retryTimer); }
  function restarted() { restartAt = now(); retry(4000 + 3000 * random()); } // 服务器要重启：4–7 秒后才连
  function failed() { if (!quiet()) ui.offline(); retry(); } // 重启的那几秒连不上是预期的：横幅照样「正在入寺」

  function connect() {
    timers.clear(retryTimer);
    ui.connecting((reconnects > 0 || restartAt != null) && !quiet());
    let sock;
    try { sock = open(); } catch { return retry(); }
    ws = sock;
    try { sock.binaryType = 'arraybuffer'; } catch { /* 模拟的 WebSocket */ }
    let byeSeen = false;
    const arm = () => timers.set(() => { if (ws === sock && !isLive()) { try { sock.close(); } catch { /* ignore */ } } }, snapMs);
    let snap = 0;
    // 连线上限：还没打开就放掉。先把 ws 拿掉，之后这条的 onopen / onclose 都当旧连线不理，只重连一次
    let opening = timers.set(() => {
      opening = 0;
      if (ws !== sock) return;
      ws = null;
      try { sock.close(); } catch { /* ignore */ }
      if (isStopped()) return;
      failed();
    }, connectMs);
    sock.onopen = () => {
      timers.clear(opening); opening = 0;
      if (ws !== sock) return;
      timers.clear(snap); snap = arm(); // 打开了才开始等快照（#332）
      onOpen(sock);
    };
    sock.onmessage = (e) => {
      if (ws !== sock) return;
      for (const m of decode(e.data)) {
        if (ws !== sock) return;         // 处理到一半换了连线（例如版本不对、已经关掉）
        if (m.t === 'bye') { byeSeen = true; onBye(m.reason); return; }
        if (m.t === 'queue') { timers.clear(snap); snap = arm(); } // 在山门外排队（#116）：服务器还在，重新计时，不重连（重连就排到最后了）
        onMessage(m);
      }
    };
    sock.onclose = () => {
      timers.clear(snap);              // 只清自己的计时器
      timers.clear(opening);
      if (ws !== sock) return;         // 旧连线：不理
      ws = null;
      if (byeSeen || isStopped()) return; // bye 已经决定过了
      failed();
    };
  }

  return {
    connect, retry, stop, restarted,
    live() { reconnects = 0; restartAt = null; }, // 收到快照：下次断线从头算退避时间，重启的那几秒也结束了
    send(text) { if (ws && ws.readyState === 1) { ws.send(text); return true; } return false; },
    get socket() { return ws; },
    get reconnects() { return reconnects; },
  };
}

// 入寺各阶段的时间（amzzoo/temple#588 Fable 7416763664）：「正在入寺」很久时，截 Console 那一行就看得出卡在哪一段。
// 只在这个浏览器、只印在 Console，不送服务器。时间是 performance.now()（页面开始载入 = 0），毫秒。
// mark(name)：第一次到这一段（app 模组开始跑、cfg 拿到设定、stage1–3 载入画面、enter 入寺、snap 拿到快照）；
// sock(ws)：每条 WebSocket 记 c 建立 / o 打开 / x 关闭和关闭代码（没有就是 -）。enter 之后 limitMs 还没拿到快照就印一行 slow，
// 之后接上了再印一行 live 说总共多久。只看这一次入寺：拿到快照以后的断线重连不再记。
export const ENTRY_STAGES = ['app', 'cfg', 'stage1', 'stage2', 'stage3', 'enter', 'snap'];
export function createEntryTiming({
  now = () => performance.now(),
  print = (s) => console.warn(s),
  timers = { set: (f, ms) => setTimeout(f, ms), clear: (id) => clearTimeout(id) },
  env = () => ({}),  // 印的时候顺便记的（网络在不在、分页在不在前景、页面版本、状态…）
  limitMs = 15000,
  maxSocks = 20,
} = {}) {
  const at = {}, socks = [];
  let timer = 0, printed = false, over = false;
  const r = (x) => (x == null ? '-' : Math.round(x));
  function line(kind) {
    const st = ENTRY_STAGES.map((k) => `${k}=${r(at[k])}`).join(' ');
    const ws = socks.length ? socks.map((s, i) => `ws${i + 1}=c${r(s.c)}/o${r(s.o)}/x${r(s.x)}${s.code != null ? `/${s.code}` : ''}`).join(' ') : 'ws=none';
    let extra = '';
    try { extra = Object.entries(env()).map(([k, v]) => `${k}=${v}`).join(' '); } catch { /* 记不到就不记 */ }
    return `[jingshan entry ${kind}] now=${r(now())} ${st} ${ws}${extra ? ' ' + extra : ''}`;
  }
  return {
    mark(name) {
      if (over || at[name] != null) return;
      at[name] = now();
      if (name === 'enter') timer = timers.set(() => { timer = 0; if (!over) { printed = true; print(line('slow')); } }, limitMs);
      if (name === 'snap') { over = true; timers.clear(timer); if (printed) print(line('live')); }
    },
    sock(ws) {
      if (over || socks.length >= maxSocks) return ws;
      const s = { c: now() };
      socks.push(s);
      try {
        ws.addEventListener('open', () => { s.o = now(); });
        ws.addEventListener('close', (e) => { s.x = now(); s.code = e?.code; });
      } catch { /* 模拟的 WebSocket */ }
      return ws;
    },
    line,
  };
}
