// 院落数换了要重新载入一次的记号（#97、#157）
import test from 'node:test';
import assert from 'node:assert/strict';
import { reloadedFor, markReload, clearReload } from '../public/reload-mark.js';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const off = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };

test('sessionStorage：同一个值只重载一次；地图对上了清掉，下次换了照样能重载', () => {
  const st = mem(), loc = { hash: '' };
  assert.equal(reloadedFor(st, loc, 6), false);
  markReload(st, loc, 6);
  assert.equal(reloadedFor(st, loc, 6), true);
  assert.equal(reloadedFor(st, loc, 4), false, '换成别的值：还能重载');
  clearReload(st, loc);
  assert.equal(reloadedFor(st, loc, 6), false, '清掉以后：后来又对不上，还能再自动重载一次');
  assert.equal(loc.hash, '');
});

test('存储关掉了：记在网址的 # 上，键值精确比对（courts=10 不是 courts=1），# 上别的东西留着', () => {
  const loc = { hash: '#x=1' };
  markReload(off, loc, 10);
  assert.equal(reloadedFor(off, loc, 10), true);
  assert.equal(reloadedFor(off, loc, 1), false, 'courts=10 不会当成 courts=1');
  assert.ok(new URLSearchParams(loc.hash.replace(/^#/, '')).get('x') === '1');
  clearReload(off, loc);
  assert.equal(reloadedFor(off, loc, 10), false);
  assert.equal(loc.hash, 'x=1');
});
