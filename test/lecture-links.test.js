// 外部收听（amzzoo/temple#76）：节目单的 links 画成新分页打开、不带来源的普通链接，写明会去哪个网站；没有 links 就收起来
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';

class Node { constructor(tag) { this.tag = tag; this.children = []; this.textContent = ''; this.hidden = false; this.attrs = {}; } append(...c) { this.children.push(...c); } replaceChildren(...c) { this.children = c; } setAttribute(k, v) { this.attrs[k] = v; } getAttribute(k) { return this.attrs[k] ?? null; } addEventListener() {} removeEventListener() {} }
globalThis.document ??= { createElement: (t) => new Node(t), documentElement: { lang: 'zh' } };
const { createLecturePlayer } = await import('../public/lecture.js');

async function setup(program) {
  const ul = new Node('ul'), links = new Node('details'); links.hidden = true; links.querySelector = (s) => (s === 'ul' ? ul : null);
  const nodes = new Map([['[data-lecture="links"]', links]]);
  const root = { hidden: true, querySelector: (s) => { if (!nodes.has(s)) nodes.set(s, new Node('x')); return nodes.get(s); } };
  const media = { paused: true, readyState: 0, addEventListener() {}, removeEventListener() {}, pause() {}, load() {}, removeAttribute() {}, play: () => Promise.resolve() };
  const p = createLecturePlayer({ root, media, t: (k) => k, now: () => Date.UTC(2026, 11, 1), config: () => ({}), connected: () => true, entered: () => true, muted: () => false, volume: () => 0, onFrame() {}, fetchProgram: async () => ({ ok: true, json: async () => program }) });
  await new Promise((r) => setTimeout(r, 0));
  return { p, ul, links };
}

test('links 画成新分页打开、noopener noreferrer 的链接，写明讲者、出处和网站', async () => {
  const { p, ul, links } = await setup({ version: 1, firstDay: '2026-11-30', episodes: [], links: [{ title: '修行六个要点', speaker: '元音老人', source: '印心之家', url: 'https://www.ffxzxy.com/video' }] });
  try {
    assert.equal(links.hidden, false);
    assert.equal(ul.children.length, 1);
    const [a, note] = ul.children[0].children;
    assert.equal(a.href, 'https://www.ffxzxy.com/video'); assert.equal(a.target, '_blank'); assert.equal(a.rel, 'noopener noreferrer');
    assert.equal(a.textContent, '修行六个要点');
    assert.match(note.textContent, /元音老人.*印心之家.*www\.ffxzxy\.com/);
  } finally { p.dispose(); }
});

test('没有 links：整块收起来', async () => {
  const { p, links, ul } = await setup({ version: 1, firstDay: '2026-11-30', episodes: [] });
  try { assert.equal(links.hidden, true); assert.equal(ul.children.length, 0); } finally { p.dispose(); }
});
