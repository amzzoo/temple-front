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
  // 无损 WebP：#246 的 V34 图集（PNG 6cf6370e…，前 29 行就是原来的 7a85b5c3…）转来、像素逐一相同（scripts/v34-worship-assets.py）
  assert.equal(createHash('sha256').update(atlas).digest('hex'),'b77576b2fd269caa8f74be42c9a228271c3e516153e340188abc2e4b8f213c0e');
  assert.deepEqual([MONK_ATLAS.width,MONK_ATLAS.height,MONK_ATLAS.rows,MONK_ATLAS.originY],[3072,3552,37,84]);
  assert.deepEqual(MONK_ATLAS.lowOrigin,{row:29,originY:80},'V34 从第 29 行起，脚底锚点 80');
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

test('V34 礼拜的远景（amzzoo/temple#246）：每一拜从同一格开始，格子在第 29 行以后；那几行的脚底锚点和烘焙一样是 80',async()=>{
  const {vatClip,CLIPS}=await import('../public/scene3d/monk-vat.js');
  const c=MONK_FRAMES.vat.clips.find(clip=>clip.name==='worshipV34'),{columns,lowOrigin}=MONK_ATLAS;
  assert.deepEqual([c.start,c.frames,c.ms,c.atlasFrames,c.offset,c.oneShot],[183,48,6000,16,928,true]);
  assert.equal(c.offset,lowOrigin.row*columns,'从新的一行起');
  const anim={type:'worship',t0:0,dur:18000};
  const cells=[0,1,2].map(bow=>[0,1500,3000,5999].map(t=>impostorCell(vatClip({anim},bow*6000+t,false),0,0,0,1)));
  assert.deepEqual(cells[1],cells[0]);assert.deepEqual(cells[2],cells[0]);
  assert.deepEqual({...cells[0][0]},{a:183,b:184,mix:0,col:0,row:29});
  assert.deepEqual(cells[0][2],{a:207,b:208,mix:0,col:8,row:29});
  assert.equal(cells[0][3].row*columns+cells[0][3].col,c.offset+c.atlasFrames-1,'一拜的最后一格');
  for(const deg of [10,40])for(let k=0;k<8;k++){
    const yaw=k*Math.PI/4,el=deg*Math.PI/180;
    const {row}=impostorCell([183,48,20],0,Math.sin(yaw)*Math.cos(el),Math.sin(el),Math.cos(yaw)*Math.cos(el));
    assert.ok(row>=lowOrigin.row&&row<MONK_ATLAS.rows,`${deg}° ${k}: ${row}`);
  }
  assert.ok(impostorCell(CLIPS.bow.slice(0,2).concat(0),0,0,0,1).row<lowOrigin.row,'鞠躬（11 号，原来叫 worship 的那段）还在原来的行');
  const v=patchImpostor(THREE.ShaderLib.basic.vertexShader,THREE.ShaderLib.basic.fragmentShader).vertex;
  assert.ok(v.includes(`position.y + (aCell.y >= 29. ? ${80/96-.5} : 0.375)`),'V34 的行锚点 80，其余 84');
});
