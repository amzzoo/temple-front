// 讲经两个地点（amzzoo/temple#76）：一间讲堂 + 露天说法场；说法场不立幕布，视频节目也画讲经人物
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import { buildWorld } from '../shared/world.js';

const ctx = new Proxy({}, { get: () => () => {} });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
const { createLectureStage } = await import('../public/scene3d/lecture.js');

test('讲堂视频用幕布；露天说法场视频也只画讲经人物；音频两处都是讲经人物', () => {
  const scene = new THREE.Scene(), stage = createLectureStage(scene, buildWorld());
  assert.deepEqual(stage.places.map((p) => p.id), ['lecture1', 'dais']);
  const roots = scene.children.find((c) => c.isGroup).children; // 每个地点一个，照 places 的顺序
  const parts = (root) => { const [frame, cloth, image, , , platform, figure, plaque] = root.children; return { frame, cloth, image, platform, figure, plaque }; };
  const video = { videoWidth: 0, videoHeight: 0 };
  stage.setFrame({ active: true, label: '录播', episode: { kind: 'video', title: 't', speaker: 's' }, media: video, listening: false });
  const [hall, dais] = roots.map(parts);
  assert.equal(hall.cloth.visible, true, '讲堂：幕布');
  assert.equal(hall.figure.visible, false);
  assert.equal(dais.cloth.visible, false, '说法场：不立幕布');
  assert.equal(dais.frame.visible, false);
  assert.equal(dais.figure.visible, true, '说法场：讲经人物');
  assert.equal(dais.platform.visible, false, '说法场的讲座本来就有，不另外放台子');
  stage.setFrame({ active: true, label: '录播', episode: { kind: 'audio', title: 't', speaker: 's' }, listening: false });
  for (const s of roots.map(parts)) { assert.equal(s.figure.visible, true); assert.equal(s.cloth.visible, false); }
  stage.dispose();
});
