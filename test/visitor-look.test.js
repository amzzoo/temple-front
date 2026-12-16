// 访客的形象一律是小和尚，成年人和绛红色的袈裟只给寺里的人（维护者 temple-front#146 的 7772858238「只要是成年人都是npc」）。
// 僧人头上不挂牌子，全靠身形和衣服分得出来。加新的访客造型时这里不过，就是造型不合规矩，不要放宽数字。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import './_browser-paths.js';
import { measure } from './_model.js';
const { VAT, CLIPS } = await import('../public/scene3d/monk-vat.js');
const { MONK2 } = await import('../public/scene3d/monk-variants.js');
const { MONK3 } = await import('../public/scene3d/temple-monks.js');
const { MONK } = await import('../public/scene3d/people.js');

const standing = (vat) => vat.clips.find((c) => c.name === 'idle').start;
const VISITORS = { monk: [VAT, CLIPS.idle[0]], monk2: [MONK2.vat, standing(MONK2.vat)] }, TEMPLE = { monk3: [MONK3.vat, standing(MONK3.vat)] };

test('每一款人物都归好了类：是访客，还是寺里的人；访客的画法没有用到寺里的人', () => {
  const found = readdirSync(new URL('../public/models/', import.meta.url)).filter((f) => f.endsWith('-vat.bin')).map((f) => f.slice(0, -8));
  assert.deepEqual(found.sort(), [...Object.keys(VISITORS), ...Object.keys(TEMPLE)].sort(), '新加的人物要写进 VISITORS 或 TEMPLE');
  const dir = new URL('../public/scene3d/', import.meta.url);
  const users = readdirSync(dir).filter((f) => f.endsWith('.js') && /\bMONK3\b|monk3/.test(readFileSync(new URL(f, dir), 'utf8')));
  assert.deepEqual(users, ['temple-monks.js']);
});

test('访客：小个子、大头，身上没有绛红色；寺里的人：成年人的身高和比例，穿绛红色的袈裟', () => {
  for (const [name, [vat, frame]] of Object.entries(VISITORS)) {
    const m = measure(name, vat, frame), say = `${name} 高 ${m.height.toFixed(2)} 米、头占 ${m.head.toFixed(2)}、绛红 ${m.crimson.toFixed(3)}`;
    assert.ok(m.height < 1.45 && m.head > 0.2 && m.crimson < 0.02, say);
  }
  for (const [name, [vat, frame]] of Object.entries(TEMPLE)) {
    const m = measure(name, vat, frame), say = `${name} 高 ${m.height.toFixed(2)} 米、头占 ${m.head.toFixed(2)}、绛红 ${m.crimson.toFixed(3)}`;
    assert.ok(m.height > 1.6 && m.head < 0.17 && m.crimson > 0.4, say);
  }
});

test('低模没载到时画的程序模型，衣服也不是绛红色', () => {
  for (const c of [MONK.robe, MONK.robeDark]) { const [r, g, b] = [c >> 16, (c >> 8) & 255, c & 255]; assert.ok(g > r * 0.5 && g > b, c.toString(16)); }
});
