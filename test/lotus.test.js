// 莲池（amzzoo/temple#382）：叶子、花都在水面里，没有池子的地图什么都不画，同样的地图大家看到的一样
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
const R = await import('../shared/rules.js');
const { lotusLayout, LOTUS_COLORS, createLotus } = await import('../public/scene3d/lotus.js');
const THREE = await import('../public/vendor/three.module.min.js');

test('竹林精舍的池子里有莲叶、莲花，都在池边以内；那烂陀没有池子就不画', () => {
  R.setWorld({ map: 'bamboo' });
  const W = R.WORLD, L = lotusLayout(W);
  // 每片叶、每朵花都在某一口池（#511 照原型两口方池 pondW / pondE）的池边以内
  const ponds = ['pondW', 'pondE'].map((k) => { const poly = W.blocks[k], xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]); return { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cz: (Math.min(...zs) + Math.max(...zs)) / 2, rx: (Math.max(...xs) - Math.min(...xs)) / 2, rz: (Math.max(...zs) - Math.min(...zs)) / 2 }; });
  assert.ok(L.pads.length >= 20 && L.flowers.length >= 6, `${L.pads.length} 叶 ${L.flowers.length} 花`);
  for (const p of [...L.pads.map((p) => ({ ...p, rr: p.r })), ...L.flowers.map((f) => ({ ...f, rr: 0.25 * f.s }))]) {
    const e = Math.min(...ponds.map(({ cx, cz, rx, rz }) => Math.hypot((p.x - cx) / (rx - 0.1), (p.z - cz) / (rz - 0.1))));
    assert.ok(e < 1, `(${p.x.toFixed(2)}, ${p.z.toFixed(2)}) 在池子外面：${e}`);
  }
  for (const f of L.flowers) assert.ok(LOTUS_COLORS.includes(f.color));
  assert.deepEqual(lotusLayout(W), L, '同样的地图、同样的密度，位置一样');
  assert.ok(lotusLayout(W, 2).pads.length > L.pads.length && lotusLayout(W, 0.2).pads.length < L.pads.length);
  R.setWorld({ map: 'nalanda', courts: 4 });
  assert.equal(lotusLayout(R.WORLD).pads.length, 0);
});

test('关掉就不画、打开照密度画，dispose 放掉', () => {
  R.setWorld({ map: 'bamboo' });
  const scene = new THREE.Scene(), lo = createLotus(scene, R.WORLD);
  lo.update(0, { on: false, density: 1 }); assert.deepEqual(lo.counts(), { pads: 0, flowers: 0 });
  lo.update(100, { on: true, density: 1 }); const c = lo.counts(); assert.ok(c.pads > 0 && c.flowers > 0);
  assert.equal(c.pads, lotusLayout(R.WORLD).pads.length);
  lo.dispose(); assert.equal(scene.children.length, 0);
  R.setWorld({ map: 'nalanda', courts: 4 });
});
