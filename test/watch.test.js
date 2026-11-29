// 观礼（#116）的连线语义：按"入寺"只是请求，真的入寺快照来了才不再观礼（#148 ChatGPT P2）
import test from 'node:test';
import assert from 'node:assert/strict';
import { watchState, watchOn, helloOf, enterOf } from '../public/watch.js';

test('观礼 → 抢最后一个座位没抢到 → 断线重连：照样观礼', () => {
  const w = watchState();
  assert.deepEqual(helloOf(w, 16, 't'), { t: 'hello', v: 16, token: 't' }, '一开始是一般的入寺');
  watchOn(w, 'choose');
  assert.equal(helloOf(w, 16, 't').watch, true, '选了观礼');
  watchOn(w, 'snapshot', { watch: true });
  assert.deepEqual(enterOf(16, 't'), { t: 'hello', v: 16, token: 't' }, '按入寺送一般的 hello');
  watchOn(w, 'enter'); watchOn(w, 'no-hello');
  assert.equal(helloOf(w, 16, 't').watch, true, '空位被别人先占了：断线重连还是观礼');
  watchOn(w, 'queue');
  assert.equal(helloOf(w, 16, 't').watch, true, '排队中断线：还没入寺，重连回到观礼');
});

test('观礼 → 真的入寺 → 断线重连：一般的入寺（回到自己的座位）', () => {
  const w = watchState();
  watchOn(w, 'choose'); watchOn(w, 'snapshot', { watch: true }); watchOn(w, 'enter');
  watchOn(w, 'snapshot', { you: 'abc' });
  assert.deepEqual(helloOf(w, 16, 't'), { t: 'hello', v: 16, token: 't' });
});
