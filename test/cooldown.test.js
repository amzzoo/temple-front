// 冷却的本地提示：后台改了冷却（cfg），照"开始 + 新的冷却"重算（#155 ChatGPT P2）
import test from 'node:test';
import assert from 'node:assert/strict';
import { setCool, coolLeft, recool } from '../public/cooldown.js';

const def = (a) => ({ bell: 60_000, bow: 10_000 })[a] || 0;

test('已经在冷却：缩短到 0 马上放开；延长照新的锁住；无关的设定不改计时', () => {
  const cd = {};
  setCool(cd, 'bell', 1000, 60_000, 1000); // 1 秒时敲钟，冷却 60 秒
  setCool(cd, 'bow', 1000, 10_000, 1000);
  assert.equal(coolLeft(cd, 'bell', 11_000), 50_000);
  recool(cd, {}, { 'bell.cooldown': 0 }, 11_000, def);
  assert.equal(coolLeft(cd, 'bell', 11_000), 0, '缩短到 0：马上放开，让服务器决定');
  assert.equal(coolLeft(cd, 'bow', 5000), 6000, '鞠躬的冷却没改，计时不动');
  setCool(cd, 'bell', 20_000, 60_000, 20_000);
  recool(cd, { 'bell.cooldown': 60_000 }, { 'bell.cooldown': 120_000 }, 30_000, def);
  assert.equal(coolLeft(cd, 'bell', 30_000), 110_000, '延长：从敲钟那一刻算 120 秒');
  recool(cd, { 'bell.cooldown': 120_000 }, { 'bell.cooldown': 30_000 }, 40_000, def);
  assert.equal(coolLeft(cd, 'bell', 40_000), 10_000, '缩短到 30 秒：还剩 10 秒');
  recool(cd, { 'bell.cooldown': 30_000, 'lamp.ttl': 1 }, { 'bell.cooldown': 30_000, 'lamp.ttl': 2 }, 41_000, def);
  assert.equal(coolLeft(cd, 'bell', 41_000), 9000, '别的设定改了：不动');
});

test('服务器说还要等 wait：推回服务器认为的开始，后台改了冷却照样重算', () => {
  const cd = {}, now = 50_000;
  setCool(cd, 'bell', now + 20_000 - 60_000, 60_000, now); // 服务器：还要等 20 秒（冷却 60 秒，40 秒前敲的）
  assert.equal(coolLeft(cd, 'bell', now), 20_000);
  recool(cd, { 'bell.cooldown': 60_000 }, { 'bell.cooldown': 45_000 }, now, def);
  assert.equal(coolLeft(cd, 'bell', now), 5000, '冷却改成 45 秒：40 秒前敲的，还剩 5 秒');
});

test('断线期间后台把冷却改成 0、漏掉了 cfg：重连的快照（整份替换）照样放开；快照里没有这项就照规则表的默认值', () => {
  const cd = {};
  setCool(cd, 'bell', 1000, 60_000, 1000);
  const before = { 'bell.cooldown': 60_000, seats: 1000 };
  recool(cd, before, { 'bell.cooldown': 0, seats: 1000 }, 5000, def); // 重连的快照：cfg 整份换掉
  assert.equal(coolLeft(cd, 'bell', 5000), 0);
  setCool(cd, 'bow', 1000, 30_000, 1000);
  recool(cd, { 'bow.cooldown': 30_000 }, {}, 5000, def); // 快照没有 cfg（演示模式）：回到规则表的 10 秒
  assert.equal(coolLeft(cd, 'bow', 5000), 6000);
});
