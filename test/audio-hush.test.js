import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {hushed, BELL_HUSH_MS} from '../public/audio.js';

// #382：鸟叫、风吹树叶、风铃和讲堂开示、钟声、静坐互不干扰
test('静坐、讲堂在放、钟声余音里，鸟和风铃让位；平常照旧', () => {
  const base = {sitting: false, lecture: false, now: 50_000, bellUntil: 0};
  assert.equal(hushed(base), false);
  assert.equal(hushed({...base, sitting: true}), true);
  assert.equal(hushed({...base, lecture: true}), true);
  assert.equal(hushed({...base, bellUntil: base.now + 1}), true);
  assert.equal(hushed({...base, bellUntil: base.now}), false);
  assert.ok(BELL_HUSH_MS >= 8000 && BELL_HUSH_MS <= 15000);
});

test('声音和画面接上了：敲钟记下让位的时间、计时器先问 hushed、app.js 交出静坐和讲堂', () => {
  const audio = fs.readFileSync(new URL('../public/audio.js', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(audio, /bell\(v = 1\) \{\s*this\.bellUntil = performance\.now\(\) \+ BELL_HUSH_MS;/);
  const timer = audio.slice(audio.indexOf('this.ambientTimer = setInterval'));
  assert.ok(timer.indexOf('hushed(') >= 0 && timer.indexOf('hushed(') < timer.indexOf('this.bird('), '计时器要在鸟叫之前先问 hushed');
  assert.ok(timer.indexOf('hushed(') < timer.indexOf('this.windBells('), '风铃也要让位');
  const code = app.split(/\r?\n/).map((l) => l.replace(/\/\/.*$/, '')).join('\n');
  assert.match(code, /Sound\.sitting = !!Med\.on/);
  assert.match(code, /Sound\.lecture = !!frame\.listening/);
});
