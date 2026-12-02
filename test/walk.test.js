import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import * as nodeModule from 'node:module';

// 浏览器里 public/*.js 用 './shared/…' 取共享规则；测试里照样对应到 shared/
const toShared = (s, parentURL) => (s.startsWith('./shared/') && parentURL?.includes('/public/') ? new URL('../shared/' + s.slice(9), parentURL).href : s);
if (nodeModule.registerHooks) nodeModule.registerHooks({ resolve: (s, c, next) => next(toShared(s, c.parentURL), c) });
else nodeModule.register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, next) {
  if (s.startsWith('./shared/') && c.parentURL && c.parentURL.includes('/public/')) return next(new URL('../shared/' + s.slice(9), c.parentURL).href, c);
  return next(s, c);
}`));

// 假的"自己"和服务器：服务器确认每一段移动（ev:move），自己的位置照常更新
function setup() {
  const me = { x: 0, z: 14, dx: 0, dz: 14, mt: Date.now() };
  const sent = [];
  return { me, sent };
}
function confirm(walker, me, m) { const c = { x: me.dx, z: me.dz }; Object.assign(me, { x: c.x, z: c.z, dx: m.x, dz: m.z, mt: Date.now() }); walker.onMove(m); }

test('追人走到一半取消（Esc / 点地面）：停下，到了也不会再鞠躬；别的走路不受影响', async () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.UTC(2026, 10, 25, 12) });
  try {
    const { createWalker } = await import('../public/walk.js');
    const { me, sent } = setup();
    const walker = createWalker({ send: (m) => { sent.push(m); return true; }, me: () => me });
    let bowed = 0;
    walker.to({ x: 0, z: 10 }, () => { bowed++; }, null, { tag: 'bow:7' });
    assert.equal(sent.length, 1);
    confirm(walker, me, sent[0]);
    mock.timers.tick(500);
    assert.equal(walker.drop('bow:8'), false, '别人的记号不能取消这次追人');
    assert.equal(walker.drop('bow:7'), true);
    assert.equal(sent.length, 2, '取消时告诉服务器停在此刻的位置');
    assert.ok(sent[1].z < 14 && sent[1].z > 10);
    mock.timers.tick(10_000);
    assert.equal(bowed, 0, '取消之后不能再走到对方旁边鞠躬');
    assert.equal(walker.busy(), false);

    // 去上香（没有记号）：取消追人不会把它停下
    let lit = 0;
    walker.to({ x: 0, z: 12 }, () => { lit++; });
    assert.equal(walker.drop('bow:7'), false);
    confirm(walker, me, sent.at(-1));
    mock.timers.tick(10_000);
    assert.equal(lit, 1);
  } finally { mock.timers.reset(); }
});

test('服务器拒绝某一步（no:move）：只改此刻的位置，目的地不动，接着走向原来的目的地（#70 评审）', async () => {
  const { afterReject } = await import('../public/walk.js');
  const { posAt } = await import('../shared/room.js');
  const p = { x: 0, z: 10, dx: 0, dz: 0, mt: 1000 };
  afterReject(p, { t: 'no', a: 'move', reason: 'rate', x: 0, z: 8 }, 2000);
  assert.deepEqual([p.x, p.z, p.dx, p.dz, p.mt], [0, 8, 0, 0, 2000], '位置改成服务器认为的，目的地照旧');
  assert.ok(posAt(p, 2500).z < 8, '之后照样往原来的目的地走');
  const q = { x: 1, z: 1, dx: 2, dz: 2, mt: 5 };
  afterReject(q, { t: 'no', a: 'move', reason: 'blocked' }, 9); // 没带位置就不动
  assert.deepEqual([q.x, q.z, q.mt], [1, 1, 5]);
  afterReject(null, { x: 1, z: 1 }, 0); // 没有这个人也不出错
});

// 可中断的三拜（amzzoo/temple#246、#491，PROTOCOL 35）：礼拜中送的第一段 move 带 interruptWorship: true，后面几段不带
test('礼拜中走路：只有第一段带 interruptWorship；没要求就不带', async () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.UTC(2026, 11, 2, 12) });
  try {
    const { createWalker } = await import('../public/walk.js');
    const { me, sent } = setup();
    const walker = createWalker({ send: (m) => { sent.push(m); return true; }, me: () => me });
    walker.to({ x: -8, z: 16 }, null, null, { interruptWorship: true }); // 要绕路：至少两段
    assert.equal(sent.length, 1);
    assert.equal(sent[0].interruptWorship, true, '第一段带旗标');
    confirm(walker, me, sent[0]);
    mock.timers.tick(20_000);
    assert.ok(sent.length >= 2, '走完第一段接着送第二段');
    for (const m of sent.slice(1)) assert.equal('interruptWorship' in m, false, '后面几段不带旗标（礼拜已经结束了）');

    const before = sent.length;
    walker.to({ x: 0, z: 12 }, null, null);
    assert.equal('interruptWorship' in sent[before], false, '没要求中断就不带');
    walker.to({ x: 0, z: 12 }, null, null, { tag: 'bow:3' });
    assert.equal('interruptWorship' in sent.at(-1), false);
    assert.equal(walker.tag(), 'bow:3', '选项物件里的 tag 照样是记号');
  } finally { mock.timers.reset(); }
});

test('stop(true)：Esc 中断礼拜 = 在此刻的位置送一个带旗标的 move；stop() 不带', async () => {
  const { createWalker } = await import('../public/walk.js');
  const me = { x: 3.456, z: 7.891, dx: 3.456, dz: 7.891, mt: Date.now() };
  const sent = [];
  const walker = createWalker({ send: (m) => { sent.push(m); return true; }, me: () => me });
  walker.stop(true);
  assert.deepEqual(sent, [{ t: 'move', x: 3.46, z: 7.89, interruptWorship: true }]);
  walker.stop();
  assert.deepEqual(sent[1], { t: 'move', x: 3.46, z: 7.89 });
});
