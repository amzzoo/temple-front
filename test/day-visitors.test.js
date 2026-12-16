import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LANGS, I18N, dayText } from '../public/i18n.js';

const text = (...a) => dayText(...a).join(' · ');
const DAY = 86_400_000, now = Date.UTC(2026, 11, 17, 14, 0), full = now - DAY;

test('temple-front#158：记满 24 小时才说「近 24 小时」，没记满写从几点起', () => {
  assert.equal(text('zh', { n: 38, med: 6 * 60_000, since: full }, now), '近 24 小时来过 38 位访客 · 每次停留约 6 分钟（中位数）');
  assert.match(text('zh', { n: 38, med: 6 * 60_000, since: full + 3600_000 }, now), /^从 \d+\/\d+ \d\d?:\d\d 起来过 38 位访客 · /);
  for (const l of LANGS) {
    const a = text(l, { n: 1234, med: 400_000, since: full }, now), b = text(l, { n: 1234, med: 400_000, since: full + 3600_000 }, now);
    assert.match(a, /24/, l); assert.match(a, /1[,.]?234/, `${l}：数字用 0–9`);
    assert.doesNotMatch(b, /24 ?(小时|小時|h|ชม|giờ|時間|시간|နာရီ|ម៉ោង|घंट)|පැය 24/, `${l}：没记满不说 24 小时`);
    assert.doesNotMatch(a + b + I18N[l].day_note, /[{}]/, l);
  }
});

test('temple-front#158：没有的不显示，不写 0', () => {
  assert.equal(text('zh', undefined, now), '', '旧的服务器、演示模式');
  assert.equal(text('zh', { n: 0, med: null, since: full }, now), '', '还没有人来过');
  assert.equal(text('zh', { n: 1, med: null, since: full }, now), '近 24 小时来过 1 位访客');
  assert.equal(text('zh', { n: 1, med: 3, since: full }, now), '近 24 小时来过 1 位访客', '第一位访客刚进来');
});

test('temple-front#158：停留多久照长短换单位', () => {
  const d = (med) => text('en', { n: 2, med, since: full }, now).split('median stay ')[1];
  assert.equal(d(42_000), '42 seconds');
  assert.equal(d(59_700), '1 minute');
  assert.equal(d(89 * 60_000), '89 minutes');
  assert.equal(d(2.5 * 3600_000), '2.5 hours');
});

test('temple-front#158：断线时不写', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /S\.status === 'live' \|\| S\.status === 'watch'\) \? dayText\(LANG, S\.day, S\.dayAt\) : \[\]/);
});
