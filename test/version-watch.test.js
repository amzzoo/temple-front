// 只改前端的新版本提示（amzzoo/temple#330 维护者 2026-12-04 10:56）：拿首页里对外的 /r/<P>/ 比对这一页自己的 P
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ownPrefix, prefixIn, createVersionWatch, VERSION_GAP_MS, VERSION_EVERY_MS } from '../public/reload-mark.js';

const A = '0123456789abcdef', B = 'fedcba9876543210';
const page = (p) => `<!DOCTYPE html><link rel="stylesheet" href="/r/${p}/style.css"><script type="module" src="/r/${p}/app.js"></script>`;
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const flush = () => new Promise((r) => setImmediate(r));
function rig(over = {}) {
  const st = { t: 1_000_000, timers: [], fetches: 0, html: page(A), fail: false, seen: [] };
  const w = createVersionWatch({
    own: A, store: mem(), now: () => st.t, random: () => 0.5,
    fetchIndex: () => { st.fetches++; return st.fail ? Promise.reject(new Error('offline')) : Promise.resolve(st.html); },
    onNew: (p) => st.seen.push(p),
    setTimer: (fn, ms) => { st.timers.push({ fn, ms }); return st.timers.length; }, clearTimer: () => {},
    ...over,
  });
  return { st, w };
}

test('自己的 P：只认 /r/<16 位>/ 载入的；本机 npm start、serve.mjs 载入的不开', () => {
  assert.equal(ownPrefix(`https://jingshan.org/r/${A}/app.js`), A);
  assert.equal(ownPrefix('http://localhost:3000/app.js'), null);
  assert.equal(ownPrefix('https://jingshan.org/r/xyz/app.js'), null);
  assert.equal(ownPrefix('not a url'), null);
  assert.equal(prefixIn(page(B)), B, '首页里第一个 /r/<P>/');
  assert.equal(prefixIn('<html></html>'), null);
  const { st, w } = rig({ own: null });
  st.t += VERSION_GAP_MS * 2;
  assert.equal(w.check(), false); assert.equal(w.on, false); assert.equal(st.timers.length, 0, '不开就不排计时器');
});

test('一样就不提示；不一样提示一次；两次至少隔 5 分钟、同时只发一个', async () => {
  const { st, w } = rig();
  assert.equal(w.check(), false, '刚载入的 5 分钟不查');
  st.t += VERSION_GAP_MS; assert.equal(w.check(), true); assert.equal(w.check(), false, '查着的时候不再发');
  await flush(); assert.deepEqual(st.seen, []); assert.equal(st.fetches, 1);
  st.html = page(B); st.t += 60_000; assert.equal(w.check(), false, '不到 5 分钟不查');
  st.t += VERSION_GAP_MS; assert.equal(w.check(), true); await flush();
  assert.deepEqual(st.seen, [B]);
});

test('访客关掉以后同一版不再提示，再换一版才提示；存储用不了也只在这一页里记', async () => {
  for (const store of [mem(), { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } }]) {
    const { st, w } = rig({ store });
    st.html = page(B); st.t += VERSION_GAP_MS; w.check(); await flush();
    assert.deepEqual(st.seen, [B]); w.dismiss(B);
    st.t += VERSION_GAP_MS; w.check(); await flush(); assert.deepEqual(st.seen, [B], '关掉的那一版不再提示');
    const C = 'aaaaaaaaaaaaaaaa'; st.html = page(C); st.t += VERSION_GAP_MS; w.check(); await flush();
    assert.deepEqual(st.seen, [B, C]);
  }
});

test('查不到（离线、首页出错、首页里没有前缀）就当没事；一分钟后的下一次触发能再查，不会一直重试', async () => {
  const { st, w } = rig();
  st.fail = true; st.t += VERSION_GAP_MS; w.check(); await flush();
  assert.deepEqual(st.seen, []);
  st.t += 30_000; assert.equal(w.check(), false, '不连着重试');
  st.t += 30_000; st.fail = false; st.html = page(B); assert.equal(w.check(), true, '一分钟后回到前景、重连就再查'); await flush();
  assert.deepEqual(st.seen, [B]);
  st.html = '<html>坏掉的首页</html>'; st.t += VERSION_GAP_MS; w.check(); await flush(); assert.deepEqual(st.seen, [B]);
});

test('低频兜底：30–60 分钟随机一次，排完一次排下一次；stop 以后不再查', async () => {
  const { st, w } = rig({ random: () => 0 });
  assert.equal(st.timers.length, 1); assert.equal(st.timers[0].ms, VERSION_EVERY_MS[0]);
  st.html = page(B); st.t += st.timers[0].ms; st.timers[0].fn(); await flush();
  assert.deepEqual(st.seen, [B]); assert.equal(st.timers.length, 2, '排了下一次');
  const r = rig({ random: () => 0.999999 }); assert.ok(r.st.timers[0].ms < VERSION_EVERY_MS[1] && r.st.timers[0].ms > VERSION_EVERY_MS[1] - 10);
  w.stop(); st.t += VERSION_GAP_MS * 3; assert.equal(w.check(), false);
});

test('app.js：重连成功、回到前景查；协议升级排了自动刷新就不提示；横幅可以点刷新、可以关掉', () => {
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /own: DEMO \? null : ownPrefix\(import\.meta\.url\)/);
  assert.match(app, /fetch\('\/', \{ cache: 'no-cache', credentials: 'omit' \}\)/);
  assert.match(app, /banner\(DEMO \? demoBanner : null\); if \(!DEMO\) \{ versionWatch\.check\(\); showNewVersion\(\); \}/);
  assert.match(app, /if \(HW\.on\) pollWatch\(\); versionWatch\.check\(\); \}/);
  assert.match(app, /if \(reason === 'version'\) \{ versionReloading = true;/);
  assert.match(app, /banner\('new_version', \{ label: 'refresh', fn: \(\) => location\.reload\(\) \}, null, \{ label: 'later', fn: \(\) => \{ versionWatch\.dismiss\(newVersion\);/);
});
