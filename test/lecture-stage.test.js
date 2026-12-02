// 讲经地点（amzzoo/temple#76）：四间讲堂 + 露天说法场；说法场不立幕布，视频节目也画讲经人物。
// 分堂（#76 P2）：哪一处有节目在播才画哪一处的讲经人物；访客在听的那一处才挂海报、放视频；每间讲堂门口一块门牌
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import { buildWorld } from '../shared/world.js';

const ctx = new Proxy({}, { get: () => () => {} });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
const { createLectureStage } = await import('../public/scene3d/lecture.js');
const words = { hall: '讲堂', preparing: '筹备中' };
const halls = (playing, extra = {}) => ['lecture1', 'lecture2', 'lecture3', 'lecture4', 'dais'].map((id) => ({ id, name: '', speaker: '', lang: '', ready: playing.includes(id), playing: playing.includes(id), ...(extra[id] || {}) }));

test('讲堂视频用幕布；露天说法场视频也只画讲经人物；音频两处都是讲经人物', () => {
  const scene = new THREE.Scene(), stage = createLectureStage(scene, buildWorld());
  assert.deepEqual(stage.places.map((p) => p.id), ['lecture1', 'lecture2', 'lecture3', 'lecture4', 'dais']);
  const roots = scene.children.find((c) => c.isGroup).children; // 每个地点一个，照 places 的顺序
  const parts = (root) => { const [frame, cloth, image, , , platform, figure, plaque] = root.children; return { root, frame, cloth, image, platform, figure, plaque }; };
  const video = { videoWidth: 0, videoHeight: 0 };
  stage.setFrame({ active: true, label: '录播', episode: { kind: 'video', title: 't', speaker: 's' }, media: video, listening: false, place: null, halls: halls(['lecture1', 'dais']), words });
  const [hall, , , , dais] = roots.map(parts);
  assert.equal(hall.cloth.visible, true, '讲堂：幕布');
  assert.equal(hall.figure.visible, false);
  assert.equal(dais.cloth.visible, false, '说法场：不立幕布');
  assert.equal(dais.frame.visible, false);
  assert.equal(dais.figure.visible, true, '说法场：讲经人物');
  assert.equal(dais.platform.visible, false, '说法场的讲座本来就有，不另外放台子');
  stage.setFrame({ active: true, label: '录播', episode: { kind: 'audio', title: 't', speaker: 's' }, listening: false, place: null, halls: halls(['lecture1', 'dais']), words });
  for (const s of [hall, dais]) { assert.equal(s.figure.visible, true); assert.equal(s.cloth.visible, false); }
  assert.deepEqual(stage.debug().shown, ['lecture1', 'dais'], '没有节目的讲堂不画讲经人物');
  stage.dispose();
});

test('#76 P2 分堂：在听的那一处才有海报；别处有节目只画人物；没有节目的讲堂空着；门牌照实写', () => {
  const scene = new THREE.Scene(), stage = createLectureStage(scene, buildWorld());
  const roots = scene.children.find((c) => c.isGroup).children, plaque = (i) => roots[i].children[7], figure = (i) => roots[i].children[6];
  const extra = { lecture2: { name: '英语堂', speaker: 'Lama', lang: 'English' }, lecture4: { name: '米拉日巴堂', speaker: '道歌', ready: false } };
  stage.setFrame({ active: true, label: '录播', episode: { kind: 'audio', title: 't', speaker: 'Lama' }, listening: true, place: 'lecture2', halls: halls(['lecture1', 'lecture2', 'dais'], extra), words });
  assert.deepEqual(stage.debug().shown, ['lecture1', 'lecture2', 'dais']);
  assert.equal(plaque(1).visible, true, '在听的那一处挂海报');
  assert.equal(plaque(0).visible, false);assert.equal(figure(0).visible, true, '主堂也在播：画人物，不挂别堂的海报');
  const signs = Object.fromEntries(stage.debug().signs.map((t, i) => [['lecture1', 'lecture2', 'lecture3', 'lecture4'][i], t]));
  assert.equal(signs.lecture2, '英语堂|Lama|English');
  assert.equal(signs.lecture3, '讲堂 3|筹备中', '没有门牌、没有节目：编号 + 筹备中');
  assert.equal(signs.lecture4, '米拉日巴堂|筹备中', '有门牌、还没有节目：不写讲者，写筹备中');
  stage.setFrame({ active: false, place: null, halls: halls([], { lecture3: { name: '元音老人', speaker: '元音老人', ready: true, offsite: true } }), words: { ...words, offsite: '站外收听' } });
  assert.equal(stage.debug().signs[2], '元音老人|元音老人|站外收听', '只有外部链接：写站外收听，不写语言、不像正在播');assert.equal(stage.debug().visible, false, '站外收听的不画讲经人物');
  // 节目单还没拿到（或拿不到）：只写堂名，不说"筹备中"
  stage.setFrame({ active: false, place: null, halls: [], words });
  assert.equal(stage.debug().signs[1], '讲堂 2');assert.equal(stage.debug().visible, false);
  // 离得最近的那一处
  const L2 = stage.places.find((p) => p.id === 'lecture2');
  assert.equal(stage.placeAt({ x: (L2.poly[0][0] + L2.poly[1][0]) / 2, z: -35 }).id, 'lecture2');
  assert.equal(stage.placeAt({ x: 0, z: 200 }), null);
  stage.dispose();
});
