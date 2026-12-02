// 西南主塔（amzzoo/temple#73 第 2 步）：阶梯砖塔的样子不伸出占地；绕塔的圈照占地推半径
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
const { WORLD } = await import('../shared/rules.js');
const { steppedStupa } = await import('../public/scene3d/temple.js');
const { circuitRadius, CIRCUIT } = await import('../public/scene3d/circuit.js');

const box = (x, z, hw, hd) => [[x - hw, z - hd], [x + hw, z - hd], [x + hw, z + hd], [x - hw, z + hd]];

test('阶梯砖塔：全部在 w × w 的占地里面、约 18 m 高、台阶朝哪边都一样不出界、有顶点颜色', () => {
  for (const face of [1, -1]) {
    const g = steppedStupa(12, face); g.computeBoundingBox();
    const b = g.boundingBox;
    assert.ok(b.min.x >= -6.16 && b.max.x <= 6.16 && b.min.z >= -6.16 && b.max.z <= 6.16, `face ${face}：(${b.min.x}, ${b.max.x}) × (${b.min.z}, ${b.max.z}) 伸出占地`); // 每层的线脚多 0.15 m，只在最底下那层之上
    assert.ok(b.max.y > 17 && b.max.y < 20, `高 ${b.max.y}`);
    assert.ok(b.min.y >= -1e-6);
    assert.ok(g.attributes.color);
  }
});

test('绕塔的半径：原来的小佛塔照旧 4.2 m；12 m 见方的主塔是对角一半再加 1.2 m，段数跟着变多', () => {
  // 小佛塔自己造一个（半径 2.6 m 的圆塔，#421 以前的样子），不靠默认的 WORLD 刚好是哪一种
  const ring = Array.from({ length: 12 }, (_, i) => [16 + 2.6 * Math.cos((i / 12) * 2 * Math.PI), 30 + 2.6 * Math.sin((i / 12) * 2 * Math.PI)]);
  assert.equal(circuitRadius({ ...WORLD, blocks: { ...WORLD.blocks, stupa: ring } }), CIRCUIT.r);
  const big = { ...WORLD, blocks: { ...WORLD.blocks, stupa: box(-48, 37, 6, 6) } };
  const r = circuitRadius(big);
  assert.ok(Math.abs(r - (6 * Math.SQRT2 + 1.2)) < 0.01, `r ${r}`);
  assert.ok(Math.ceil((2 * Math.PI * r) / 2.5) > CIRCUIT.seg);
});
