import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LANGS, I18N, dayRows, stayText, glueNumbers } from '../public/i18n.js';

const DAY = 86_400_000, now = Date.UTC(2026, 11, 17, 14, 0);
const line = (r) => (r.cc ? [r.span, r.cc] : [r.span, r.n, r.stay]).filter(Boolean).join(' · ');
const text = (lang, st) => dayRows(lang, st, now).map(line).join(' | ');
const full = (len, x) => ({ ...x, since: now - len });

test('temple-front#158：每天、每周、每月记满了才说近几天，没记满写从几点起', () => {
  const st = { day: full(DAY, { n: 22, med: 65_000 }), week: full(7 * DAY, { n: 80, med: 190_000 }), month: full(30 * DAY, { n: 200, med: 300_000 }) };
  assert.equal(text('zh', st), '近 24 小时 · 22 位访客 · 停留 1 分钟 5 秒钟 | 近 7 天 · 80 位访客 · 停留 3 分钟 | 近 30 天 · 200 位访客 · 停留 5 分钟');
  assert.equal(text('en', st), 'Last 24 h · 22 visitors · stay 1 minute 5 seconds | Last 7 days · 80 visitors · stay 3 minutes | Last 30 days · 200 visitors · stay 5 minutes');
  const since = now - 3 * DAY, part = { ...st, week: { n: 80, med: 190_000, since }, month: { n: 80, med: 190_000, since } };
  assert.match(text('zh', part), /^近 24 小时 · [^|]+ \| 从 \d+\/\d+ \d\d?:\d\d 起 · 80 位访客 · 停留 3 分钟$/, '每周、每月都从同一刻起：同一批人，只写一行');
  for (const l of LANGS) {
    const a = text(l, st), b = text(l, { day: { n: 1234, med: 2e5, since: now - 3600_000 }, week: { n: 1234, med: 2e5, since: now - 3600_000 } });
    assert.match(a, /24/, l); assert.match(a, /\b7\b/, l); assert.match(a, /30/, l); assert.match(b, /1[,.]?234/, `${l}：数字用 0–9`);
    assert.equal(dayRows(l, { day: { n: 1234, med: 4e5, since: now - 3600_000 } }, now).length, 1, l);
    assert.doesNotMatch(b, /24 ?(小时|小時|h|ชม|giờ|時間|시간|နာရီ|ម៉ោង|घंट)|පැය 24|\b7\b/, `${l}：没记满不说近几天`);
    assert.doesNotMatch(a + b + I18N[l].day_note, /[{}]|中位|median/i, l);
  }
});

test('temple-front#158：没有的不显示，不写 0', () => {
  assert.equal(text('zh', undefined), '', '旧的服务器、演示模式');
  assert.equal(text('zh', { day: full(DAY, { n: 0, med: null }) }), '', '还没有人来过');
  assert.equal(text('zh', { day: full(DAY, { n: 1, med: null }) }), '近 24 小时 · 1 位访客');
  assert.equal(text('zh', { day: full(DAY, { n: 1, med: 3 }) }), '近 24 小时 · 1 位访客', '第一位访客刚进来');
  assert.equal(text('en', { day: full(DAY, { n: 1, med: null }) }), 'Last 24 h · 1 visitor');
  assert.equal(text('zh', { week: full(7 * DAY, { n: 3, med: null }) }), '近 7 天 · 3 位访客', '只有每周（服务器只给了这一段）');
});

test('temple-front#158：停留不写中位数；2 分钟以内写到秒，2 分钟以上不写秒（维护者 2026-12-17）', () => {
  const en = (ms) => stayText('en', ms);
  assert.equal(en(999), '');
  assert.equal(en(42_000), '42 seconds');
  assert.equal(en(60_000), '1 minute');
  assert.equal(en(65_000), '1 minute 5 seconds');
  assert.equal(en(119_000), '1 minute 59 seconds');
  assert.equal(en(119_600), '2 minutes');
  assert.equal(en(150_000), '3 minutes');
  assert.equal(en(89 * 60_000), '89 minutes');
  assert.equal(en(2.5 * 3600_000), '2.5 hours');
  assert.equal(stayText('zh', 65_000), '1 分钟 5 秒钟', '中文：数字和字之间空一格');
});

test('temple-front#158：每周前 3 个国家，跟在每周那一行后面；查不到的不排', () => {
  const cc = [['US', 3], ['CN', 12], ['ZZ', 9], ['SG', 5], ['TW', 1], ['xx', 99], ['JP', 0]];
  const st = { day: full(DAY, { n: 22, med: 65_000 }), week: full(7 * DAY, { n: 80, med: 190_000, cc }), month: full(30 * DAY, { n: 200, med: 3e5 }) };
  const rows = dayRows('zh', st, now);
  assert.deepEqual(rows.map((r) => r.span), ['近 24 小时', '近 7 天', '国家', '近 30 天']);
  assert.equal(rows[2].cc, '中国 12 · 新加坡 5 · 美国 3');
  assert.equal(dayRows('en', st, now)[2].cc, 'China 12 · Singapore 5 · United States 3');
  assert.ok(!dayRows('zh', { ...st, week: full(7 * DAY, { n: 80, med: 1, cc: [['ZZ', 4]] }) }, now).some((r) => r.cc), '只有查不到的：不写国家这一行');
  const same = dayRows('zh', { day: { n: 5, med: 1e4, since: now - 3600_000 }, week: { n: 5, med: 1e4, since: now - 3600_000, cc: [['CN', 5]] } }, now);
  assert.deepEqual(same.map((r) => r.span.startsWith('从') || r.span), [true, '国家'], '每周和每天同一段：国家照样写');
});

test('temple-front#158：断线时不写；平常不显示，移到人数上才出来；左上角不写预览', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(app, /S\.status === 'live' \|\| S\.status === 'watch'\) \? dayRows\(LANG, S\.visits, S\.dayAt\) : \[\]/);
  assert.match(html, /#day\{display:none;position:absolute/);
  assert.match(html, /@media \(hover:hover\)\{\.brand:has\(#online:hover\) #day:not\(\[hidden\]\)/);
  assert.doesNotMatch(app + html, /#shichen|env_active/);
  // 线上看到（front#158）：点过人数，按钮留着焦点，再按任何键 Chrome 就把它当成 :focus-visible，Esc 收不起来；只照 dayOn 开关
  assert.doesNotMatch(html, /focus-visible\)? *#day|:focus-visible\) #day/);
  assert.match(html, /\.brand\.dayOn #day:not\(\[hidden\]\)\{display:grid\}/);
  assert.match(app, /e\.key === 'Escape'\) dayOpen\(false\)/);
  assert.equal(I18N.en.online, '{n} now');
});

test('temple-front#158：窄屏只在词和词之间折行，数字和单位粘住（线上 360px 曾折成「秒」「钟」）', () => {
  const nb = (s) => s.replace(/\u00a0/g, '~');
  assert.equal(nb(glueNumbers('停留 1 分钟 18 秒钟')), '停留 1~分钟 18~秒钟');
  assert.equal(nb(glueNumbers('1,238 位访客')), '1,238~位访客');
  assert.equal(nb(glueNumbers('从 12/16 22:15 起')), '从 12/16 22:15~起', '日期和时刻之间照样能折');
  assert.equal(nb(glueNumbers('stay 1 minute 18 seconds')), 'stay 1~minute 18~seconds');
  assert.equal(nb(glueNumbers('中国 12 · 新加坡 5 · United States 3', true)), '中国~12 · 新加坡~5 · United States~3', '国家：数字和前面的国名粘住');
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(app, /cell\(glueNumbers\(r\.stay\), 'v'\)/);
  assert.match(app, /cell\(glueNumbers\(r\.cc, true\), 'cc'\)/);
  assert.match(html, /#day \.k,#day \.v,#day \.cc\{word-break:keep-all\}/);
});
