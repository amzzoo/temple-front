// amzzoo/temple#330：协议升级时错峰、限次自己重载，静坐接着坐
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planReload, saveMed, loadMed, RELOAD_GAP_MS, RELOAD_SPREAD_MS } from '../public/reload-mark.js';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
const broken = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } };

test('#330 错开 0–20 秒；10 分钟内只自动重载一次（防循环）', () => {
  const s = mem(), t0 = 1_000_000;
  const d = planReload(s, t0, () => 0.5);
  assert.equal(d, RELOAD_SPREAD_MS / 2);
  assert.equal(planReload(s, t0 + 5000, () => 0.5), null, '刚重载过：不再自动重载，照旧请访客刷新');
  assert.equal(planReload(s, t0 + RELOAD_GAP_MS - 1, () => 0), null);
  assert.ok(planReload(s, t0 + RELOAD_GAP_MS, () => 0) !== null, '过了 10 分钟：下一次升版可以再自动重载');
  for (const r of [0, 0.3, 0.999999, 1, -1]) { const x = planReload(mem(), t0, () => r); assert.ok(x >= 0 && x < RELOAD_SPREAD_MS, String(r)); }
});

test('#330 存储用不了：不自动重载（不会一直重载）', () => {
  assert.equal(planReload(broken, 1), null);
  saveMed(broken, { end: 2, mins: 1 }); // 不出错
  assert.equal(loadMed(broken, 1), null);
});

test('#330 静坐的结束时间存起来，重载后接着坐；坐完了、坏掉的不接', () => {
  const s = mem(), now = 5_000_000;
  saveMed(s, { end: now + 10 * 60_000, mins: 15, on: true, timer: 3 });
  assert.deepEqual(JSON.parse(s.getItem('jingshan.med')), { end: now + 10 * 60_000, mins: 15 }, '只存结束时间和时长');
  assert.deepEqual(loadMed(s, now), { end: now + 10 * 60_000, mins: 15 });
  assert.equal(loadMed(s, now + 10 * 60_000), null, '坐完了');
  assert.equal(s.getItem('jingshan.med'), null, '坐完的清掉');
  s.setItem('jingshan.med', '{坏'); assert.equal(loadMed(s, now), null);
  s.setItem('jingshan.med', JSON.stringify({ end: now + 99 * 60_000, mins: 15 })); assert.equal(loadMed(s, now), null, '剩下的比时长还长：不对，不接');
  saveMed(s, { end: now + 60_000, mins: 5 }); saveMed(s, null); assert.equal(loadMed(s, now), null, '自己结束了就清掉');
});

test('amzzoo/temple#330 静坐记着是哪个人物坐的：重载后接续失败、成了新人物，第一份快照才能结束它', () => {
  const s = mem(), now = 5_000_000;
  saveMed(s, { end: now + 10 * 60_000, mins: 15, id: 'isspbiuz', on: true });
  assert.deepEqual(JSON.parse(s.getItem('jingshan.med')), { end: now + 10 * 60_000, mins: 15, id: 'isspbiuz' });
  assert.deepEqual(loadMed(s, now), { end: now + 10 * 60_000, mins: 15, id: 'isspbiuz' });
  s.setItem('jingshan.med', JSON.stringify({ end: now + 60_000, mins: 5, id: 7 })); assert.deepEqual(loadMed(s, now), { end: now + 60_000, mins: 5 }, 'id 不是字串：不用，照旧接着坐');
  saveMed(s, { end: now + 60_000, mins: 5, id: null }); assert.deepEqual(JSON.parse(s.getItem('jingshan.med')), { end: now + 60_000, mins: 5 }, '还不知道自己是谁（不该发生）：不存 id');
});
