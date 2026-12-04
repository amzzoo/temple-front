// 入寺各阶段的时间（public/conn.js createEntryTiming，amzzoo/temple#588 Fable 7416763664）：只印在 Console、不送服务器
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './_browser-paths.js';
const { createEntryTiming, ENTRY_STAGES } = await import('../public/conn.js');

function harness(opts = {}) {
  let now = 0, nextId = 1;
  const timers = new Map();
  const t = { set: (f, ms) => { const id = nextId++; timers.set(id, { at: now + ms, f }); return id; }, clear: (id) => { timers.delete(id); } };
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
  const out = [];
  const timing = createEntryTiming({ now: () => now, print: (s) => out.push(s), timers: t, env: () => ({ online: true, status: 'connecting' }), ...opts });
  const sock = () => { const h = {}; const ws = { addEventListener: (k, f) => { h[k] = f; } }; timing.sock(ws); return h; };
  return { timing, out, advance, sock, at: (ms) => { now = ms; } };
}

test('#588：入寺 15 秒还没拿到快照：印一行，写着每一段和每条连线的时间；接上了再印一行', () => {
  const h = harness();
  h.at(40); h.timing.mark('app'); h.at(300); h.timing.mark('cfg'); h.at(320); h.timing.mark('stage1');
  h.at(900); h.timing.mark('stage2'); h.at(2400); h.timing.mark('stage3'); h.at(3100); h.timing.mark('enter');
  const a = h.sock();                         // 3100：开了第一条，一直没打开
  h.advance(14999); assert.deepEqual(h.out, [], '15 秒内不印');
  h.advance(1);
  assert.equal(h.out.length, 1);
  assert.equal(h.out[0], '[jingshan entry slow] now=18100 app=40 cfg=300 stage1=320 stage2=900 stage3=2400 enter=3100 snap=- ws1=c3100/o-/x- online=true status=connecting');
  h.advance(5000); a.close({ code: 1006 });   // 23100：20 秒上限关掉
  h.advance(1000); const b = h.sock();        // 24100：第二条
  h.advance(80); b.open(); h.advance(20); h.timing.mark('snap');
  assert.equal(h.out.length, 2);
  assert.match(h.out[1], /^\[jingshan entry live\] now=24200 .* enter=3100 snap=24200 ws1=c3100\/o-\/x23100\/1006 ws2=c24100\/o24180\/x- /);
});

test('#588：15 秒内拿到快照：什么都不印；之后的断线重连、再一次快照都不再记', () => {
  const h = harness();
  h.timing.mark('enter'); const a = h.sock();
  h.advance(60); a.open(); h.advance(20); h.timing.mark('snap');
  h.advance(60000); assert.deepEqual(h.out, []);
  h.sock(); h.timing.mark('enter'); h.advance(60000);
  assert.deepEqual(h.out, [], '只看第一次入寺');
  assert.match(h.timing.line('x'), / ws1=c0\/o60\/x- /, '拿到快照以后开的连线不记');
});

test('#588：没按入寺（还在载入画面）不印；env 出错照样印；连线最多记 20 条', () => {
  const h = harness({ env: () => { throw new Error('x'); } });
  h.timing.mark('stage1'); h.advance(60000); assert.deepEqual(h.out, [], '没按入寺不计时');
  h.timing.mark('enter');
  for (let i = 0; i < 25; i++) h.sock();
  h.advance(15000);
  assert.equal(h.out.length, 1);
  assert.match(h.out[0], / ws20=/); assert.doesNotMatch(h.out[0], / ws21=/);
  assert.ok(!h.out[0].endsWith(' '), 'env 拿不到就不加');
  assert.deepEqual(ENTRY_STAGES, ['app', 'cfg', 'stage1', 'stage2', 'stage3', 'enter', 'snap']);
});

test('#588：app.js 接上了：每一段都记、WebSocket 交给 sock、只印在 Console 不送服务器', () => {
  const src = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  for (const k of ENTRY_STAGES) assert.ok(src.includes(`entryTiming.mark('${k}')`), k);
  assert.match(src, /open: \(\) => entryTiming\.sock\(new WebSocket\(/);
  const conn = readFileSync(new URL('../public/conn.js', import.meta.url), 'utf8');
  const body = conn.slice(conn.indexOf('export function createEntryTiming'));
  assert.doesNotMatch(body, /fetch\(|sendBeacon|\.send\(/, '计时不送出去');
});
