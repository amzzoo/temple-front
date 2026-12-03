// 竹林精舍禅修场的蒲团（amzzoo/temple#511，共享规则在 amzzoo/temple#543）：前端照当前地图的布局画、照当前地图查朝向，蒲团贴着地面
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
const R = await import('../shared/rules.js');
const { cushionLayout, cushionAt } = await import('../shared/cushions.js');
const { buildTemple } = await import('../public/scene3d/temple.js');
const { createRelief } = await import('../public/scene3d/height.js');
const { defaults, EFFECTS } = await import('../public/scene3d/effects-config.js');

const inBamboo = (fn) => { R.setWorld({ map: 'bamboo' }); try { return fn(R.WORLD); } finally { R.setWorld({ map: 'nalanda', courts: 4 }); } };

test('竹林精舍：禅修场的蒲团照共享布局画出来，换回那烂陀就是那烂陀的', () => {
  const n = inBamboo((W) => {
    const points = cushionLayout(W).flatMap((r) => r.points);
    assert.ok(points.length > 0, '共享规则有竹林禅修场的蒲团（#543）');
    const scene = new THREE.Scene(), temple = buildTemple(scene, defaults(), null, false);
    const drawn = temple.cushions.meshes.reduce((s, m) => s + m.count, 0);
    assert.equal(drawn, points.length, '每个蒲团都画了（点到第几个就是第几个，#344）');
    temple.dispose();
    return points.length;
  });
  const scene = new THREE.Scene(), temple = buildTemple(scene, defaults(), null, false);
  assert.notEqual(temple.cushions.meshes.reduce((s, m) => s + m.count, 0), n, '那烂陀不带竹林的蒲团');
  temple.dispose();
});

test('蒲团的高度：每个蒲团底下都是平地（地势起伏到最大也一样），所以照固定高度放就贴着地面', () => {
  const max = EFFECTS.find((e) => e[0] === 'relief')[4];
  for (const map of ['bamboo', 'nalanda']) {
    R.setWorld(map === 'bamboo' ? { map } : { map, courts: 4 });
    try {
      for (const height of [defaults().relief.height, max]) {
        const relief = createRelief(R.WORLD, { on: true, height });
        for (const r of cushionLayout(R.WORLD)) for (const p of r.points) {
          assert.equal(relief.at(p.x, p.z), 0, `${map} ${r.id} (${p.x}, ${p.z})：地势 ${height} m 时不是平地，蒲团要照地面高度放`);
        }
      }
    } finally { R.setWorld({ map: 'nalanda', courts: 4 }); }
  }
});

test('坐下的朝向：照当前地图查（竹林的蒲团面向北边的佛像）；people.js、index.js 用的是 rules.js 会跟着换的 WORLD', () => {
  inBamboo((W) => {
    const p = cushionLayout(W).flatMap((r) => r.points)[0];
    assert.equal(cushionAt(R.WORLD, p.x, p.z)?.yaw, p.yaw);
    assert.ok(Math.abs(Math.abs(p.yaw) - Math.PI) < 1e-9, '佛像在北边（z 小的那边）：面向 -z');
  });
  // 换地图是 setWorld 换掉 rules.js 的 WORLD（ES 模组的 live binding），import 进来的 WORLD 跟着变；
  // 不能先存一份（const W = WORLD），也不能自己 buildWorld()，不然换了地图还是查旧地图
  for (const f of ['people.js', 'index.js']) {
    const src = readFileSync(new URL('../public/scene3d/' + f, import.meta.url), 'utf8');
    assert.match(src, /import \{[^}]*\bWORLD\b[^}]*\} from '\.\.\/shared\/rules\.js'/, f);
    assert.doesNotMatch(src, /=\s*WORLD\s*[;,]/, f + ' 不能把 WORLD 存成一份');
    assert.match(src, /cushionAt\(WORLD,/, f);
  }
});
