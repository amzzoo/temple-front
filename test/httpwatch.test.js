import test from 'node:test';
import assert from 'node:assert/strict';
import { nextDelay, isStale, toSnapshot, HTTP_BACKOFF_MAX, fetchTimeout, snapshotAge, leaseDelay } from '../public/httpwatch.js';

test('普通观礼：一次拿最多等 max(10 秒, 2 个周期)；这份多旧照服务器的 Date 算（Codex 在 #237）', () => {
  assert.equal(fetchTimeout(5000), 10000);
  assert.equal(fetchTimeout(20000), 40000);
  assert.equal(fetchTimeout(undefined), 10000);
  assert.equal(snapshotAge(1000, 21000), 20000);
  assert.equal(snapshotAge(1500, 1000), 0, 'Date 只到秒：比生成时间早就当 0');
  assert.equal(snapshotAge(1000, NaN), 0, '没有 Date');
  assert.ok(isStale(snapshotAge(0, 16000), 5000), '一到就太旧的不能当成新的');
  assert.equal(snapshotAge(1000, 1000, 10000), 10000, '路上卡了 10 秒：Date 看不出来，要加上去（Codex 在 #239）');
  assert.ok(isStale(snapshotAge(1000, 1000, 10000), 1000));
  assert.equal(snapshotAge(1000, NaN, 300), 300);
});

test('普通观礼（#200 第 4 部分）：照服务器的周期加减 20% 错峰去拿；拿不到加倍退避、最长 60 秒', () => {
  assert.equal(nextDelay(5000, 0, () => 0), 4000);
  assert.equal(nextDelay(5000, 0, () => 1), 6000);
  assert.equal(nextDelay(5000, 0, () => 0.5), 5000);
  assert.equal(nextDelay(5000, 1, () => 0.5), 10000);
  assert.equal(nextDelay(5000, 2, () => 0.5), 20000);
  assert.equal(nextDelay(5000, 50, () => 0.5), HTTP_BACKOFF_MAX, '不会无限加倍');
  assert.ok(nextDelay(5000, 50, () => 1) <= HTTP_BACKOFF_MAX * 1.2);
  assert.equal(nextDelay(undefined, 0, () => 0.5), 5000, '格式不对用 5 秒');
  assert.equal(nextDelay(10, 0, () => 0.5), 5000, '小于 100 ms 不算');
});

test('普通观礼：超过 3 个周期没有新的一份就算太旧（如实说更新暂停、不画别人）', () => {
  assert.equal(isStale(15000, 5000), false);
  assert.equal(isStale(15001, 5000), true);
  assert.equal(isStale(3001, 1000), true);
});

test('普通观礼：共享快照换成和 WebSocket 观礼一样的快照消息；格式不对就不用', () => {
  const j = { v: 21, t: 1000, seq: 3, every: 5000, count: 7, seats: 10, free: 3, wait: 0, rc: { hall: 2 }, crowd: null, offerings: { lamp: [] }, cfg: { seats: 10 }, day: { n: 1, med: 2, since: 3 }, live: 0, people: [{ id: 'a', l: 1 }] };
  const m = toSnapshot(j, 1800);
  assert.deepEqual(m, { t: 'snapshot', watch: true, http: true, you: null, now: 1800, count: 7, free: 3, people: j.people, rc: j.rc, crowd: null, offerings: j.offerings, cfg: j.cfg, day: j.day });
  assert.ok(!('day' in toSnapshot({ ...j, day: undefined }, 1800)), '旧的服务器没有 day：不多一个空栏位（私有仓库的测试也这样比）');
  const wm = { week: { n: 5, med: 6, since: 2, cc: [['CN', 3]] }, month: { n: 9, med: 7, since: 1 } };
  assert.deepEqual(toSnapshot({ ...j, ...wm }, 1800), { ...m, ...wm }, '每周、每月（temple-front#158）照转');
  assert.ok(!('week' in m) && !('month' in m), '没有就不多栏位');
  assert.equal(toSnapshot(j, 500).now, 1000, 'Date 比生成时间早（只到秒）：用生成时间');
  assert.equal(toSnapshot(j).now, 1000);
  assert.equal(toSnapshot({ ...j, people: null }), null);
  assert.equal(toSnapshot({ ...j, t: '1' }), null);
  assert.equal(toSnapshot(null), null);
});

test('入寺候补的租约照服务器说的 next 加减 10% 续；不对就 30 秒', () => {
  assert.equal(leaseDelay(2000, () => 0.5), 2000);
  assert.equal(leaseDelay(2000, () => 0), 1800);
  assert.equal(leaseDelay(30000, () => 1), 33000);
  assert.equal(leaseDelay(undefined, () => 0.5), 30000);
  assert.equal(leaseDelay(10, () => 0.5), 30000);
});

test('amzzoo/temple#326 第三段：租约的回应分得清；轮到了没来、不认得了都不自动重新拿', async () => {
  const { leaseKind, leaseCancel } = await import('../public/httpwatch.js');
  assert.equal(leaseKind(200, { go: true, pos: 0 }, false), 'go', '有空位又没人在等：直接入寺');
  assert.equal(leaseKind(200, { id: 'x', pos: 4, next: 30000 }, false), 'ticket');
  assert.equal(leaseKind(200, { id: 'x', pos: 1, hold: 20000 }, true), 'ticket');
  assert.equal(leaseKind(404, { reason: 'timeout' }, true), 'timeout');
  assert.equal(leaseKind(404, {}, true), 'gone');
  assert.equal(leaseKind(502, {}, true), 'retry', '带着票暂时失败：票留着、过一会再续');
  assert.equal(leaseKind(429, {}, true), 'retry');
  assert.equal(leaseKind(429, {}, false), 'busy', '新拿被拒：同一个网络太多');
  assert.equal(leaseKind(503, {}, false), 'full', '候补满了');
  assert.deepEqual(leaseCancel('abc'), { id: 'abc', cancel: true }, '取消不是 leave（leave 只是现在不在）');
});
