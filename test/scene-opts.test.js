import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// app.js 交给 3D 画面的选项（sceneOpts）不能被同一行前面的 // 注释吃掉：
// 鸟（3a8c530）那一行的注释后面接着写了 weather / label / selected / lowPower，整整一天雨雾画不出来、省电设备没被认出来，没有任何例外。
test('sceneOpts 里画面要用的选项都在，没有被注释吃掉', () => {
  const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const start = src.indexOf('const sceneOpts = {');
  assert.ok(start >= 0, 'app.js 找不到 sceneOpts');
  const end = src.indexOf('\n};', start);
  const code = src.slice(start, end).split(/\r?\n/).map((line) => line.replace(/\/\/.*$/, '')).join('\n');
  for (const key of ['S', 'hour', 'birdsNear', 'weather', 'label', 'selected', 'lowPower', 'onLoad', 'onFirstFrame', 'fps', 'walkTo', 'tapPerson', 'tapObject']) {
    assert.match(code, new RegExp('(^|[\\s,{])' + key + '\\s*(:|\\(|,|$)', 'm'), key + ' 不在 sceneOpts 里（或在注释里）');
  }
});
