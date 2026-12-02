// 可中断的三拜（amzzoo/temple#246、#491，PROTOCOL 35）：磬声一拜一声、重连不重播、中断就停；演示模式照服务器一样能中断
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './_browser-paths.js';

const { Sound } = await import('../public/audio.js');
const { WORSHIP_BOW_MS, WORSHIP_BOWS, ACTIONS } = await import('../shared/rules.js');
const { startDemo } = await import('../public/demo.js');

function fakeSound() {
  const notes = [];
  const saved = { ctx: Sound.ctx, qing: Sound.qing };
  Sound.ctx = { state: 'running' };
  Sound.qing = () => { const n = { stopped: 0, stop() { this.stopped++; } }; notes.push(n); return [n]; };
  return { notes, restore() { Sound.ctx = saved.ctx; Sound.qing = saved.qing; } };
}

test('三拜的数字：18 秒 = 3 × 6 秒（动画长度照规则表，不另外写死）', () => {
  assert.equal(WORSHIP_BOWS, 3);
  assert.equal(ACTIONS.worship.dur, WORSHIP_BOW_MS * WORSHIP_BOWS);
});

test('Sound.worship：一拜一声磬，共三声（每拜开始后 0.6 秒）', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const f = fakeSound();
  try {
    Sound.worship(0, WORSHIP_BOW_MS, WORSHIP_BOWS);
    mock.timers.tick(599); assert.equal(f.notes.length, 0);
    mock.timers.tick(1); assert.equal(f.notes.length, 1);
    mock.timers.tick(WORSHIP_BOW_MS); assert.equal(f.notes.length, 2);
    mock.timers.tick(WORSHIP_BOW_MS); assert.equal(f.notes.length, 3);
    mock.timers.tick(60_000); assert.equal(f.notes.length, 3);
  } finally { f.restore(); mock.timers.reset(); }
});

test('Sound.worship：重连到第二拜（elapsed = 7 秒）不重播已敲的磬，只排第三拜那一声', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const f = fakeSound();
  try {
    Sound.worship(7000, WORSHIP_BOW_MS, WORSHIP_BOWS);
    mock.timers.tick(2 * WORSHIP_BOW_MS + 600 - 7000 - 1); assert.equal(f.notes.length, 0);
    mock.timers.tick(1); assert.equal(f.notes.length, 1);
    mock.timers.tick(60_000); assert.equal(f.notes.length, 1);
  } finally { f.restore(); mock.timers.reset(); }
});

test('Sound.worship 回传的停止函数：清掉余下的磬，正在响的也停', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const f = fakeSound();
  try {
    const stop = Sound.worship(0, WORSHIP_BOW_MS, WORSHIP_BOWS);
    assert.equal(typeof stop, 'function');
    mock.timers.tick(600); assert.equal(f.notes.length, 1);
    stop();
    assert.equal(f.notes[0].stopped, 1, '正在响的那一声停下');
    mock.timers.tick(60_000); assert.equal(f.notes.length, 1, '余下两声不再敲');
  } finally { f.restore(); mock.timers.reset(); }
});

test('Sound.qing 回传它的几个音（中断时才停得下来）；没开声音回空的', () => {
  const saved = Sound.ctx; Sound.ctx = null;
  try { assert.deepEqual(Sound.qing(), []); } finally { Sound.ctx = saved; }
});

// 演示模式：同一份 shared/room.js，带旗标的 move 中断礼拜，没带的照旧拒绝
test('演示模式：礼拜中带 interruptWorship 的 move 才中断（ev:move）；没带的回 no:worship', async () => {
  const got = [];
  let demo;
  const snap = new Promise((resolve) => { demo = startDemo((m) => { got.push(m); if (m.t === 'snapshot') resolve(m); }, { solo: true }); });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    demo.send({ t: 'hello', token: 'tok-worship-demo' });
    const s = await snap, me = s.you, p = s.people.find((q) => q.id === me);
    demo.send({ t: 'do', a: 'worship' });
    await wait(120);
    assert.ok(got.some((m) => m.t === 'ev' && m.a === 'worship' && m.by === me), '开始礼拜');
    got.length = 0;
    demo.send({ t: 'move', x: p.x, z: p.z });
    await wait(120);
    assert.ok(got.some((m) => m.t === 'no' && m.a === 'move' && m.reason === 'worship'), '没带旗标：照旧拒绝');
    assert.ok(!got.some((m) => m.t === 'ev' && m.a === 'move'));
    got.length = 0;
    demo.send({ t: 'do', a: 'worship' });
    await wait(120);
    assert.ok(got.some((m) => m.t === 'no' && m.a === 'worship' && m.reason === 'worship' && m.wait > 0), '还在三拜：不能重开');
    got.length = 0;
    demo.send({ t: 'move', x: p.x, z: p.z, interruptWorship: true }); // Esc：走到原地
    await wait(120);
    assert.ok(got.some((m) => m.t === 'ev' && m.a === 'move' && m.id === me), '带了旗标：中断，发 ev:move');
  } finally { demo.stop(); }
});

test('app.js 接上了：Esc、方向键、点地面中断；收到自己的 move 停磬声；远处层结束动作；重开礼拜有提示', () => {
  const code = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8').split(/\r?\n/).map((l) => l.replace(/\/\/.*$/, '')).join('\n');
  assert.match(code, /walker\.stop\(true\)/, 'Esc 中断礼拜');
  assert.equal((code.match(/interruptWorship: isWorshiping\(/g) || []).length, 2, '方向键、点地面都带旗标');
  assert.match(code, /Sound\.worship\(/);
  assert.doesNotMatch(code, /Sound\.qing\(0\.8\)/, '旧的 6 秒三声磬拿掉了');
  assert.match(code, /worship: \(\) => 'slow_worship'/, 'no:worship 有提示词');
  assert.match(code, /case 'tier':[^\n]*anim = null/, '换到远处层：结束进行中的动作');
});
