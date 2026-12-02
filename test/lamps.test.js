// 古印度石柱油灯（amzzoo/temple#73 第 3 步）：只是画面，不改 WORLD。默认 4 个院落刚好 24 盏（原型）；另外加的一盏都不站在走得到的地方
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
const { setWorld } = await import('../shared/rules.js');
const { walkable } = await import('../shared/room.js');
const { lampTops, lampPosts, lampFlames, LAMP } = await import('../public/scene3d/lamps.js');

test('盏数照 WORLD 推：大道两旁每个石灯笼占地一盏；墙顶、栏柱 = 每个院门 2 + 大殿门 2 + 石栏 6；#415 的地图默认 4 个院落刚好 24 盏', () => {
  for (let c = 0; c <= 8; c++) {
    const W = setWorld({ courts: c });
    assert.equal(lampPosts(W).length, Object.keys(W.blocks).filter((k) => k.startsWith('lantern')).length, `courts ${c}`);
    assert.equal(lampTops(W).length, 2 * c + 2 + 6, `courts ${c}`);
    assert.equal(lampFlames(W).length, lampPosts(W).length + lampTops(W).length);
  }
  const W = setWorld({ courts: 4 });
  if (lampPosts(W).length === 8) assert.equal(lampFlames(W).length, 24, '原型的 24 盏'); // #415 以后的地图（大道两旁 4 对）；同步前的旧地图是 5 对
  setWorld({});
});

test('院落数 0–8：墙顶、栏柱上的油灯都落在既有障碍的占地上（走不到），站在地上的都在原来石灯笼的位置', () => {
  for (let c = 0; c <= 8; c++) {
    const W = setWorld({ courts: c });
    const tops = lampTops(W);
    assert.ok(tops.length >= 4, `courts ${c}`);
    for (const t of tops) {
      assert.equal(walkable(t.x, t.z), false, `courts ${c}：(${t.x}, ${t.z}) 走得到，会有人穿过油灯`);
      assert.ok([LAMP.court, LAMP.hall, LAMP.rail].includes(t.y));
    }
    for (const p of lampPosts(W)) assert.equal(walkable(p.x, p.z), false, `courts ${c}：石柱油灯 (${p.x}, ${p.z}) 不在石灯笼的占地上`);
    const keys = new Set(lampFlames(W).map((f) => `${f.x},${f.z}`));
    assert.equal(keys.size, lampFlames(W).length, `courts ${c}：有两盏叠在一起`);
  }
  setWorld({});
});
