// 论坛入口（amzzoo/temple#313）：寺外独立论坛的普通链接。新分页打开、不带来源、不预载；七种语言都有字和说明
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { I18N } from '../public/i18n.js';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const FORUM = 'https://jingshan.discourse.group/';

test('论坛入口：固定 HTTPS 网址、新分页打开、noopener noreferrer', () => {
  const m = html.match(/<a\b[^>]*id="lnkForum"[^>]*>/);
  assert.ok(m, '右上角有论坛链接');
  const a = m[0];
  assert.ok(a.includes(`href="${FORUM}"`), a);
  assert.ok(a.includes('target="_blank"'), a);
  assert.match(a, /rel="noopener noreferrer"/);
  assert.ok(a.includes('data-i18n-title="forum_tip"'), '悬停提示和读屏名字随语言换');
  const inner = html.slice(html.indexOf(a)).match(/<a\b[\s\S]*?<\/a>/)[0];
  assert.ok(inner.includes('data-i18n="forum"'), '看得到字，手机不靠悬停');
});

test('论坛入口：不预载、不嵌入（点了才连过去）', () => {
  const host = 'discourse.group';
  const uses = html.split(host).length - 1;
  assert.equal(uses, 1, '页面里只有链接那一处提到论坛');
  assert.doesNotMatch(html, /<(iframe|link|script|img)\b[^>]*discourse/i);
});

test('论坛入口：七种语言都有字和说明，说明以看得到的字开头（读屏名字包含可见文字）', () => {
  for (const [lang, d] of Object.entries(I18N)) {
    assert.ok(d.forum && d.forum_tip, lang);
    assert.ok(d.forum_tip.startsWith(d.forum), `${lang}: ${d.forum_tip}`);
  }
});
