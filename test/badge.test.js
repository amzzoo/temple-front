// 测试 / 维护标识（amzzoo/temple#579，PROTOCOL 40）的前端半：票从网址移进 sessionStorage、hello 带上一次；名牌只照服务器给的 tg
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { adoptHashBadge, peekBadge, dropBadge, helloWithBadge, helloToSend, badgeKey, helloOf, enterOf, watchState, BADGE_KEY } from '../public/watch.js';
import { I18N } from '../public/i18n.js';
import { record, decode } from '../shared/wire.js';
import { PROTOCOL } from '../shared/rules.js';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
const off = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
const page = (hash) => {
  const loc = { pathname: '/', search: '?lang=zh', hash }, calls = [];
  const hist = { state: null, replaceState: (s, _t, url) => { calls.push(url); const i = url.indexOf('#'); loc.hash = i < 0 ? '' : url.slice(i); } };
  return { loc, hist, calls };
};
const TICKET = 'Qm9vZ2llLTEyMzQ1Njc4OQ';

test('#badge=<票>：移进 sessionStorage，网址上去掉（replaceState，不新增一笔历史），# 上别的东西留着', () => {
  const st = mem(), { loc, hist, calls } = page('#courts=6&badge=' + TICKET);
  assert.equal(adoptHashBadge(loc, hist, st), true);
  assert.equal(st.getItem(BADGE_KEY), TICKET);
  assert.deepEqual(calls, ['/?lang=zh#courts=6']);
  assert.equal(loc.hash, '#courts=6', 'reload-mark 的 courts 留着');
  const only = page('#badge=' + TICKET);
  adoptHashBadge(only.loc, only.hist, mem());
  assert.deepEqual(only.calls, ['/?lang=zh'], '只有票：连 # 都去掉');
});

test('没有 #badge：什么都不做；乱写的票不收，但网址上照样去掉', () => {
  const st = mem(), a = page('#courts=6');
  assert.equal(adoptHashBadge(a.loc, a.hist, st), false);
  assert.deepEqual(a.calls, []);
  const b = page('#badge=' + encodeURIComponent('<script>'));
  assert.equal(adoptHashBadge(b.loc, b.hist, st), true);
  assert.equal(st.getItem(BADGE_KEY), null);
  assert.deepEqual(b.calls, ['/?lang=zh']);
  const c = page('#badge=' + 'a'.repeat(65));
  adoptHashBadge(c.loc, c.hist, st);
  assert.equal(st.getItem(BADGE_KEY), null, '超过 64 字（服务器也不收）');
});

test('hello 带上票只一次：入寺的 hello 带，观礼的 hello 和别的消息不带；送出去就删掉', () => {
  const st = mem(); st.setItem(BADGE_KEY, TICKET);
  const tk = peekBadge(st);
  assert.equal(tk, TICKET);
  assert.deepEqual(helloWithBadge(enterOf(PROTOCOL, 't'), tk), { t: 'hello', v: PROTOCOL, token: 't', badge: TICKET });
  const w = watchState(); w.want = true;
  assert.deepEqual(helloWithBadge(helloOf(w, PROTOCOL, 't'), tk), { t: 'hello', v: PROTOCOL, token: 't', watch: true }, '观礼：服务器不兑换，这里也不送');
  assert.deepEqual(helloWithBadge({ t: 'move', x: 1, z: 2 }, tk), { t: 'move', x: 1, z: 2 });
  assert.deepEqual(helloWithBadge(enterOf(PROTOCOL, 't'), null), { t: 'hello', v: PROTOCOL, token: 't' }, '没有票：hello 和以前逐字相同');
  dropBadge(st);
  assert.equal(peekBadge(st), null, '删掉以后下一次 hello（断线重连）不再带');
});

test('sessionStorage 不能用：票只记在这一页，照样带一次、删掉', () => {
  const { loc, hist } = page('#badge=' + TICKET);
  adoptHashBadge(loc, hist, off);
  assert.equal(peekBadge(off), TICKET);
  dropBadge(off);
  assert.equal(peekBadge(off), null);
  assert.equal(peekBadge(null), null, '连 sessionStorage 都拿不到（传 null）也不出错');
});

test('名牌：只照服务器给的 tg（1 测试、2 维护）；普通访客、乱的值都没有', () => {
  assert.equal(badgeKey({ n: 3, tg: 1 }), 'badge_test');
  assert.equal(badgeKey({ n: 3, tg: 2 }), 'badge_maint');
  for (const p of [{ n: 3 }, { n: 3, tg: 0 }, { n: 3, tg: 3 }, { n: 3, tg: '1' }, null]) assert.equal(badgeKey(p), null);
  for (const [l, d] of Object.entries(I18N)) for (const k of ['badge_test', 'badge_maint']) assert.ok(typeof d[k] === 'string' && d[k].trim() && d[k].length <= 14, `${l}.${k}`);
});

test('线上格式：带 tg 的 join 拆出来还是 tg（名牌照它画）；普通访客没有 tg', () => {
  const p = { id: 'ab', seat: 4, color: 2, n: 77, sitting: false, away: false, x: 1, z: 2, dx: 0, dz: 1 };
  for (const tg of [1, 2]) assert.equal(decode(record({ t: 'ev', a: 'join', p: { ...p, tg } }))[0].p.tg, tg);
  assert.equal('tg' in decode(record({ t: 'ev', a: 'join', p }))[0].p, false);
});

test('app.js：两个送 hello 的地方（连上时 onOpen、观礼中轮到入寺的 send）都带票、送出去才删；名牌都经过 fillName', () => {
  const src = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  // 第一版只改了 send()，可是大多数 hello 是 onOpen 直接 sock.send 的：单元测试、冒烟都过了，本机端到端才发现票没送出去
  const onOpen = src.slice(src.indexOf('onOpen: (sock) =>'), src.indexOf('onMessage:'));
  assert.ok(onOpen.includes('const [hm, ticket] = helloToSend(h, SS);'), 'onOpen 的 hello 带票');
  assert.ok(onOpen.includes('sock.send(JSON.stringify(hm));') && !onOpen.includes('sock.send(JSON.stringify(h));'), 'onOpen 送的是带了票的那个');
  assert.ok(onOpen.includes('if (ticket) dropBadge(SS);'), 'onOpen 送出去就删');
  assert.ok(src.includes('if (!demo) [m, ticket] = helloToSend(m, SS);') && src.includes('if (ticket && ok) dropBadge(SS);'), 'send() 也带票、送出去才删');
  assert.equal(src.split('sock.send(').length - 1, 1, '只有 onOpen 一个地方直接 sock.send');
  assert.ok(src.includes('adoptHashBadge(location, history, SS)'));
  assert.ok(!src.includes("$('#popName').textContent = "), '名牌都经过 fillName（有 tg 才加小字）');
});

test('helloToSend：入寺的 hello 带票并回报带了哪张；观礼、别的消息、没有票都原样', () => {
  const st = mem(); st.setItem(BADGE_KEY, TICKET);
  assert.deepEqual(helloToSend(enterOf(PROTOCOL, 't'), st), [{ t: 'hello', v: PROTOCOL, token: 't', badge: TICKET }, TICKET]);
  const w = watchState(); w.want = true;
  assert.deepEqual(helloToSend(helloOf(w, PROTOCOL, 't'), st), [{ t: 'hello', v: PROTOCOL, token: 't', watch: true }, null]);
  assert.deepEqual(helloToSend({ t: 'ping' }, st), [{ t: 'ping' }, null]);
  dropBadge(st);
  assert.deepEqual(helloToSend(enterOf(PROTOCOL, 't'), st), [{ t: 'hello', v: PROTOCOL, token: 't' }, null]);
});
