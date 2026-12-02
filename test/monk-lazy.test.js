import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import { monkVariantOf } from '../public/scene3d/monk-variants.js';
const { createPeople } = await import('../public/scene3d/people.js');

// #481：第二种僧人的低模、两种的远景图集画面上真的用得到才下载（首访少下载约 3 MB）。
const file = (u) => fs.readFileSync(new URL(u));
const idOf = (v, not = []) => { for (let i = 0; ; i++) if (monkVariantOf('p' + i) === v && !not.includes('p' + i)) return 'p' + i; };

test('第二种僧人：画面上没有就不下载；出现了才下载，下载好之前照旧画成第一种；远景图集没有远处的人不下载', async () => {
  const got = [];
  const opts = {
    variants: true,
    fetchBytes: async (u) => { got.push(String(u).split('/').pop()); const b = file(u); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); },
    loadImage: async (u) => { got.push(String(u).split('/').pop()); return new THREE.Texture(); },
    loadAtlas: async (u) => { got.push(String(u).split('/').pop()); return new THREE.Texture(); },
  };
  const me = idOf(0), a = idOf(0, [me]), b = idOf(1);
  const S = { status: 'live', me, people: new Map([[me, { x: 0, z: 0, dx: 0, dz: 0 }], [a, { x: 2, z: 3, dx: 2, dz: 3 }]]) };
  const people = createPeople(new THREE.Scene(), S, { on: true, detail: 1 }, opts);
  const group = new THREE.Group(), body = new THREE.Mesh(people.geo.selfStand); group.add(body); group.visible = true;
  const self = { p: S.people.get(me), group, body };
  people.configure({ on: true, detail: 1 }, true); await new Promise((r) => setTimeout(r, 20));
  people.update(1000, 1000, self); await new Promise((r) => setTimeout(r, 20));
  assert.ok(got.includes('monk-vat.bin'), '第一种照旧下载');
  assert.deepEqual(got.filter((f) => f.startsWith('monk2-') || f.includes('atlas')), [], '画面上只有第一种：第二种和图集都不下载');

  S.people.set(b, { x: -2, z: 3, dx: -2, dz: 3 });
  people.update(1100, 1100, self); people.update(5000, 5000, self); // 新来的人先淡入
  assert.equal(people.vat.count, 3, '下载好之前第二种照旧画成第一种，不会看不见');
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(got.includes('monk2-vat.bin'), '第二种出现了才下载');
  people.update(6000, 6000, self);
  assert.equal(people.vat.count, 2, '下载好了换成第二种（第一种只剩两个）');
  assert.deepEqual(got.filter((f) => f.includes('atlas')), [], '没有远处的人：图集都不下载');
});
