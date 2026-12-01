// 关掉图片贴图（或整个画面拆掉，#414 换地图）时，已经载好、同一组还没到齐的贴图要当场放掉，不能等那一组到齐
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
const { createPhotoTextures, PHOTO_MAPS } = await import('../public/scene3d/photo-textures.js');

const tick = () => new Promise((r) => setTimeout(r, 0));

test('关掉时：已经到了的马上 dispose；还在载的之后到了也 dispose；什么都不留', async () => {
  const made = [], waiting = [];
  // 每一组的第一张马上到，其余的一直不到（模拟网路慢）
  const load = (url, channel) => new Promise((resolve) => {
    const tex = { url, disposed: 0, dispose() { this.disposed++; } };
    made.push(tex);
    if (channel === 'color') resolve(tex); else waiting.push(() => resolve(tex));
  });
  const photos = createPhotoTextures(load, () => {});
  photos.setEnabled(true);
  await tick(); await tick();
  const arrived = made.filter((t) => /-color\./.test(t.url));
  assert.equal(arrived.length, Object.keys(PHOTO_MAPS).length);
  assert.ok(arrived.every((t) => t.disposed === 0), '还开着的时候不放');
  photos.setEnabled(false);
  assert.ok(arrived.every((t) => t.disposed === 1), "关掉的当下，已经到了的就放掉（不等同一组到齐）");
  for (const go of waiting) go();
  await tick(); await tick();
  assert.ok(made.every((t) => t.disposed === 1), "之后才到的也放掉，每一张都只放一次");
  for (const k of Object.keys(PHOTO_MAPS)) assert.equal(photos.get(k), undefined);
});

test('开着、全部到齐：照旧放进去，不会被放掉', async () => {
  const load = (url) => Promise.resolve({ url, disposed: 0, dispose() { this.disposed++; } });
  const photos = createPhotoTextures(load, () => {});
  photos.setEnabled(true);
  await tick(); await tick();
  const stone = photos.get('stone');
  assert.ok(stone && Object.values(stone).length === PHOTO_MAPS.stone.length);
  assert.ok(Object.values(stone).every((t) => t.disposed === 0));
});
