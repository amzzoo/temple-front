import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import './_browser-paths.js';
import {createMonkLOD,MONK_ATLAS,MONK_FRAMES} from '../public/scene3d/monk-lod.js';

const THREE=await import('../public/vendor/three.module.min.js');
const {ATLAS_URL,impostorCell,patchImpostor}=await import('../public/scene3d/monk-impostors.js');
const {patchFragment,patchVertex}=await import('../public/scene3d/monk-vat.js');

test('采用修正静坐的远景图集，走路仍循环，礼拜取最后一帧；朝向和俯角选择不同的图集行',()=>{
  const atlas=readFileSync(new URL(ATLAS_URL));
  // 无损 WebP，从原来的 PNG（7a85b5c3…）转来、像素逐一相同（amzzoo/temple#354）
  assert.equal(createHash('sha256').update(atlas).digest('hex'),'c0cb9d64617b6b5d4a9ad9433f028c14a8089e68776d74de5db94411ab7cb1c1');
  assert.equal(atlas.toString('ascii',0,4)+atlas.toString('ascii',8,16),'RIFFWEBPVP8L','无损 WebP');
  const dims=atlas.readUInt32LE(21);assert.deepEqual([(dims&0x3fff)+1,((dims>>>14)&0x3fff)+1],[MONK_ATLAS.width,MONK_ATLAS.height]);
  const walk=impostorCell([16,24,23.5],0,-1,1,1);
  assert.deepEqual({...walk,mix:.5},{a:39,b:16,mix:.5,col:19,row:15});
  assert.ok(Math.abs(walk.mix-.5)<1e-12);
  const worship=impostorCell([40,34,34],0,0,0,1);
  assert.deepEqual(worship,{a:73,b:73,mix:0,col:27,row:0});
  assert.equal(impostorCell([40,34,34],Math.PI,0,0,1).row,4);
  assert.equal(impostorCell([74,12,0],0,0,0,1).col,28);
  const shader=patchVertex(THREE.ShaderLib.lambert.vertexShader);
  const used=new Set();
  const {columns,rows,azimuths,elevations}=MONK_ATLAS,angles=azimuths*elevations;
  for(const c of MONK_FRAMES.vat.clips.filter(clip=>!clip.legacy)){
    for(let slot=c.offset;slot<c.offset+angles*c.atlasFrames;slot++){
      assert.ok(slot>=512&&slot<columns*rows&&!used.has(slot));
      used.add(slot);
    }
    if(!c.oneShot)continue;
    const last=impostorCell([c.start,c.frames,c.frames],0,0,0,1);
    assert.equal(last.a,c.start+c.frames-1);
    assert.equal(last.b,last.a);
    assert.equal(last.row*columns+last.col,c.offset+c.atlasFrames-1);
    assert.ok(shader.includes(`vatS == ${c.start}`));
  }
  assert.match(shader,/\? min\(vatA \+ 1, vatN - 1\)/);
});

test('LOD 限制 60 名近景 + 自己，280 ms 淡变保留名额，断线与视锥外立即清空',()=>{
  const lod=createMonkLOD();
  const others=Array.from({length:1000},(_,i)=>({id:'v'+i,px:1000-i}));
  const people=[{id:'self',own:true,px:0},...others];
  lod.update(people,0);
  const full=lod.update(people,280);
  assert.deepEqual([full.near.length,full.far.length,full.unique],[61,940,1001]);

  others[0].px=22;
  lod.update(people,300);
  const retiring=lod.update(people,440);
  assert.equal(retiring.nearOther,60);
  assert.equal(retiring.near.find(e=>e.actor.id==='v0').coverage,.5);
  assert.equal(retiring.far.find(e=>e.actor.id==='v0').coverage,-.5);
  assert.ok(lod.update(people,450,{nearLimit:10}).nearOther<=10);
  others[0].visible=false;
  const culled=lod.update(people,500);
  assert.ok([...culled.near,...culled.far].every(e=>e.actor.id!=='v0'));
  const offline=lod.update(people,510,{connected:false});
  assert.deepEqual([offline.near.length,offline.far.length,offline.unique],[1,0,1]);
});

test('实际 three.js 模板有替换点，近景和图集用相同噪声及互补阈值',()=>{
  const basic=THREE.ShaderLib.basic;
  const near=patchFragment(THREE.ShaderLib.lambert.fragmentShader,true);
  const far=patchImpostor(basic.vertexShader,basic.fragmentShader);
  assert.match(near,/lodHash >= vMonkFade\.y/);
  assert.match(far.fragment,/lodHash < vMonkFade\.y/);
  const hash=/float monkHash\(vec2 pixel\) \{[^}]+\}/;
  assert.equal(near.match(hash)?.[0],far.fragment.match(hash)?.[0]);
  assert.match(near,/float softLight = \.90 \+ \.10/);
  assert.match(far.vertex,/vMapUv = .*aCell/);
  assert.ok(!far.vertex.includes('#include <project_vertex>'));
});
