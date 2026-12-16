// 渐进载入不会饿死（loadGate）：低阶手机每帧都超过 40 ms、或访客一直在拖，几何照样慢慢载完，不会永远只剩代理方块
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './_browser-paths.js';
const { loadGate, STARVE_MS } = await import('../public/scene3d/effects.js');

const simulate = ({ seconds, gap, inputEvery = 0 }) => {
  let lastWork = -Infinity, runs = 0, lastInput = -Infinity;
  for (let now = 0; now < seconds * 1000; now += gap) {
    if (inputEvery && now % inputEvery < gap) lastInput = now;
    const g = loadGate(now, gap, lastInput, lastWork);
    if (g.run) { runs++; lastWork = now; }
  }
  return runs;
};

test('平常（每帧 16 ms、没在操作）：每 75 ms 做一点', () => {
  assert.equal(loadGate(1000, 16, -Infinity, 930).run, false);
  assert.equal(loadGate(1000, 16, -Infinity, 925).run, true);
  assert.equal(loadGate(1000, 16, -Infinity, 925).reason, '');
  const runs = simulate({ seconds: 10, gap: 16 });
  assert.ok(runs > 100, `10 秒做了 ${runs} 次`);
});

test('画面一直慢（每帧 50 ms，低阶手机、软件绘图）：以前一次都不做，现在每 STARVE_MS 至少做一点', () => {
  assert.equal(loadGate(1000, 50, -Infinity, 0).reason, 'slow');
  assert.equal(loadGate(1000, 50, -Infinity, 0).run, false);
  assert.equal(loadGate(STARVE_MS, 50, -Infinity, 0).run, true);
  const runs = simulate({ seconds: 30, gap: 50 });
  assert.ok(runs >= Math.floor(30_000 / STARVE_MS) - 1 && runs <= Math.ceil(30_000 / STARVE_MS) + 1, `30 秒做了 ${runs} 次`);
});

test('一直在拖（每 300 ms 有输入）：先让路，但也不会饿死', () => {
  assert.equal(loadGate(1000, 16, 900, 0).reason, 'activity');
  const runs = simulate({ seconds: 30, gap: 16, inputEvery: 300 });
  assert.ok(runs >= 15, `30 秒做了 ${runs} 次`);
});

test('走路不算操作：自己走动时渐进载入照常做（amzzoo/temple#638）', () => {
  const src = fs.readFileSync(new URL('../public/scene3d/index.js', import.meta.url), 'utf8');
  const sets = src.split('\n').filter((l) => /lastInput\s*=(?!=)/.test(l.replace('lastInput=-Infinity', '')));
  assert.equal(sets.length, 1, '只有访客按、拖的时候才算操作'); assert.match(sets[0], /pointermove/);
});

test('第一次（还没做过）马上做，就算画面慢', () => {
  assert.equal(loadGate(5, 80, -Infinity, -Infinity).run, true);
});
