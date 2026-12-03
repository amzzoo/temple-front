// amzzoo/temple#481 第 1 项后半：远景人物、远处人群的图集可以用一半解析度（前台画质选项 monkAtlas），首访少下载。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './_browser-paths.js';
import {WORLD} from '../shared/rules.js';

const THREE=await import('../public/vendor/three.module.min.js');
const {MONK_ATLAS}=await import('../public/scene3d/monk-lod.js');
const {MONK2}=await import('../public/scene3d/monk-variants.js');
const {loadMonkAtlas,patchImpostor,atlasFormat,atlasUrl,createMonkImpostors,ATLAS_URL}=await import('../public/scene3d/monk-impostors.js');
const {patchCrowdAtlas,createCrowd}=await import('../public/scene3d/crowd.js');
const {createRenderTest}=await import('../public/scene3d/render-test.js');
const {EFFECTS,defaults,normalizeEffects,presetPatch,matchPreset,PRESET_KEYS}=await import('../public/scene3d/effects-config.js');
const {createPeople}=await import('../public/scene3d/people.js');

const settle=()=>new Promise(r=>setTimeout(r,0));
const name=u=>String(u).split('/').pop();
// 假的载入函数：记下要了哪个网址，回一张照档名大小的贴图（-half 是一半）
function fakeLoader(){
  const got=[];
  // 原来的人物 3072×3552（V34 加了 8 行，amzzoo/temple#246），V4.1 3072×3168（人际鞠躬加了 4 行，#168）
  const fn=async u=>{got.push(name(u));const half=name(u).includes('-half'),h=name(u).startsWith('monk2')?3168:3552;return new THREE.Texture({width:half?1536:3072,height:half?h/2:h});};
  return {fn,got};
}
// 无损 / 有损 WebP 的画布大小（VP8L 或 VP8X 头）
function webpSize(buf){
  assert.equal(buf.toString('ascii',0,4)+buf.toString('ascii',8,12),'RIFFWEBP');
  const kind=buf.toString('ascii',12,16);
  if(kind==='VP8L'){const d=buf.readUInt32LE(21);return [(d&0x3fff)+1,((d>>>14)&0x3fff)+1];}
  assert.equal(kind,'VP8X');return [buf.readUIntLE(24,3)+1,buf.readUIntLE(27,3)+1];
}

test('半解析度的图集：两张都在、大小是一半、排法一样，字节比完整的少一半以上',()=>{
  for(const variant of [undefined,MONK2]){
    const full=fs.readFileSync(new URL(atlasUrl(variant,1))),half=fs.readFileSync(new URL(atlasUrl(variant,.5)));
    const f=variant?.atlas??MONK_ATLAS,h=atlasFormat(f,.5);
    assert.deepEqual(webpSize(full),[f.width,f.height]);
    assert.deepEqual(webpSize(half),[1536,f.height/2]);
    assert.deepEqual([h.width,h.height,h.cell,h.sizeCell,h.columns,h.rows],[1536,f.height/2,48,96,f.columns,f.rows]);
    assert.ok(half.length<full.length/2,`${name(atlasUrl(variant,.5))}：${half.length} 字节`);
  }
  assert.equal(atlasUrl(undefined,1),ATLAS_URL);
  assert.equal(atlasFormat(MONK_ATLAS,1),MONK_ATLAS,'完整的就是原来那一份');
  assert.equal(atlasFormat(MONK_ATLAS,.5),atlasFormat(MONK_ATLAS,.5),'一半的格式只做一份');
});

test('载入：一半要的是 -half.webp、检查的是 1536×1584；两种解析度各自快取',async()=>{
  const {fn,got}=fakeLoader();
  const half=await loadMonkAtlas(fn,undefined,.5);
  assert.deepEqual(half.image,{width:1536,height:1776});
  assert.deepEqual(got,['monk-impostor-atlas-half.webp']);
  assert.deepEqual((await loadMonkAtlas(fn,MONK2,.5)).image,{width:1536,height:1584});
  await assert.rejects(loadMonkAtlas(async()=>new THREE.Texture({width:1536,height:1392}),MONK2,.5),/dimensions/,'#168 以前的 V4.1 一半图集（少 4 行，没有鞠躬）不用');
  assert.equal(got.at(-1),'monk2-impostor-atlas-half.webp');
  assert.notEqual(await loadMonkAtlas(fn),half,'完整的另外下载');
  assert.equal(await loadMonkAtlas(fn,undefined,.5),half,'同一张不再下载');
  assert.deepEqual(got,['monk-impostor-atlas-half.webp','monk2-impostor-atlas-half.webp','monk-impostor-atlas.webp']);
  // 网址对、大小不对（例如拿到完整的那张）就不用，不会画错格
  await assert.rejects(loadMonkAtlas(async()=>new THREE.Texture({width:3072,height:3552}),undefined,.5),/dimensions/);
  await assert.rejects(loadMonkAtlas(async()=>new THREE.Texture({width:1536,height:1392}),undefined,.5),/dimensions/,'V34 以前的旧一半图集（少 8 行）不用');
});

test('着色器：一半的格子大小、除数是 1536 / 1392；画在画面上的大小和完整的一样',()=>{
  const {vertexShader:v,fragmentShader:fr}=THREE.ShaderLib.basic;
  const quad=s=>s.match(/position\.y \+ (?:\(aCell\.y >= 29\. \? [\d.]+ : )?0?\.375\)?\) \* ([\d.]+);/)[1];
  for(const [f,scale] of [[MONK_ATLAS,1.3],[MONK2.atlas,MONK2.vat.scale]]){
    const full=patchImpostor(v,fr,f,scale).vertex,half=patchImpostor(v,fr,atlasFormat(f,.5),scale).vertex;
    assert.equal(quad(half),quad(full));
    assert.ok(half.includes(`(aCell * 48. + .5 + corner * 47.) / vec2(1536.,${f.height/2}.)`),'一半：格子 48、除数 1536 / 一半的高');
    assert.ok(full.includes(`(aCell * 96. + .5 + corner * 95.) / vec2(3072.,${f.height}.)`));
    assert.equal(half.match(/position\.y \+ .*\) \*/)[0],full.match(/position\.y \+ .*\) \*/)[0],'脚底锚点照比例，一半一样');
  }
  const cf=patchCrowdAtlas(v,fr).vertex,ch=patchCrowdAtlas(v,fr,atlasFormat(MONK_ATLAS,.5)).vertex;
  assert.equal(quad(ch),quad(cf),'远处人群：大小一样');
  assert.ok(ch.includes('* 48. + .5 + crowdCorner * 47.) / vec2(1536., 1776.)'),'远处人群：一半的格子');
  assert.ok(ch.includes('mod(index, 32.)'),'一行还是 32 格');
});

test('前台选项：桌机默认完整、手机默认一半；省电一半、精细完整、均衡照设备；只接受 1 和 0.5',()=>{
  assert.ok(EFFECTS.some(([id,label,param,min])=>id==='monkAtlas'&&label==='fx_monkAtlas'&&param==='scale'&&String(min)==='1,0.5'));
  assert.deepEqual(defaults(false).monkAtlas,{on:true,scale:1});
  assert.deepEqual(defaults(true).monkAtlas,{on:true,scale:.5});
  assert.ok(PRESET_KEYS.includes('monkAtlas'));
  for(const mobile of [false,true]){
    assert.equal(presetPatch('saver',mobile).monkAtlas.scale,.5);
    assert.equal(presetPatch('fine',mobile).monkAtlas.scale,1);
    assert.equal(presetPatch('balanced',mobile).monkAtlas.scale,mobile?.5:1);
    for(const p of ['saver','balanced','fine'])assert.equal(matchPreset(normalizeEffects({...defaults(mobile),...presetPatch(p,mobile)},mobile),mobile),p);
  }
  const tweaked=defaults(false);tweaked.monkAtlas.scale=.5;assert.equal(matchPreset(tweaked),'custom');
  assert.equal(normalizeEffects({monkAtlas:{on:true,scale:.3}}).monkAtlas.scale,1,'不是选项里的值不用');
  assert.equal(normalizeEffects({monkAtlas:{on:true,scale:.5}}).monkAtlas.scale,.5);
});

test('马上换解析度：旧的整组放掉、回到没载入（照旧画 VAT），之后载入的是新的那张；载入中换了，旧的那份不用',async()=>{
  const {fn,got}=fakeLoader();
  const scene=new THREE.Scene(),imp=createMonkImpostors(scene,fn);
  const one=[{actor:{x:0,y:0,z:0,yaw:0,clip:[0,16,0],opacity:1,tint:1},coverage:0}],eye=new THREE.Vector3(0,2,10);
  await imp.load();imp.draw(one,eye,1);
  assert.equal(imp.state,'ready');assert.equal(scene.children.length,1);
  imp.setScale(.5);
  assert.equal(imp.state,'idle',"没载入：people.js 照旧画 VAT / 替身");assert.equal(imp.ready,false);
  assert.equal(scene.children.length,0,'旧的网格（旧的材质、旧的格子大小）拿掉');
  imp.draw(one,eye,1);assert.equal(imp.count,0);
  await imp.load();imp.draw(one,eye,1);
  assert.equal(got.at(-1),'monk-impostor-atlas-half.webp');assert.equal(imp.format.cell,48);assert.equal(imp.count,1);
  assert.equal(scene.children[0].material.customProgramCacheKey(),'monk-atlas-lod-env1-original-48','着色器快取照格子大小分开');
  // 载入中换回完整的：那一半的结果不用
  const slow=[];const later=createMonkImpostors(new THREE.Scene(),u=>new Promise(r=>slow.push(()=>r(fn(u)))),undefined,undefined,.5);
  const p=later.load();await settle();later.setScale(1);
  assert.equal(slow.length,1);for(const go of slow.splice(0))go();await p;
  assert.equal(later.state,'idle');
  const q=later.load();await settle();for(const go of slow.splice(0))go();await q;
  assert.equal(later.state,'ready');assert.equal(later.format,MONK_ATLAS);
});

test('people：前台选一半，两种僧人的远景图集都换成一半',()=>{
  const S={status:'live',me:null,people:new Map()};
  const people=createPeople(new THREE.Scene(),S,{on:true,detail:1},{variants:true,loadAtlas:fakeLoader().fn,fetchBytes:async()=>new ArrayBuffer(0),loadImage:async()=>new THREE.Texture()});
  people.configure({on:true,detail:1},false,{on:true,nearLimit:60},.5);
  assert.equal(people.impostors.scale,.5);assert.equal(people.atlas2.scale,.5);
  people.configure({on:true,detail:1},false,{on:true,nearLimit:60});
  assert.equal(people.impostors.scale,.5,'不传就不变');
  people.configure({on:true,detail:1},false,{on:true,nearLimit:60},1);
  assert.equal(people.impostors.format,MONK_ATLAS);
});

test('远处人群跟着同一个选项：一半就载 -half.webp；换了解析度先回简化小人，载好再用图集',async()=>{
  const {fn,got}=fakeLoader();
  const S={status:'demo',me:null,people:new Map(),count:1,rc:{},crowd:null};
  const c=createCrowd({add(){},remove(){}},S,undefined,createRenderTest(WORLD,{crowd:200}),{loadAtlas:fn});
  const look={atlas:true,atlasScale:.5};
  c.update(Date.now(),0,true,look);await settle();
  c.update(Date.now(),33,true,look);
  assert.equal(c.mode,'atlas');assert.equal(c.atlasScale,.5);
  assert.deepEqual(got,['monk-impostor-atlas-half.webp']);
  c.update(Date.now(),66,true,{...look,atlasScale:1});
  assert.equal(c.mode,'simple','换了：新的那张还没好，先画简化小人，不会用错格子大小');
  await settle();c.update(Date.now(),99,true,{...look,atlasScale:1});
  assert.equal(c.mode,'atlas');assert.equal(got.at(-1),'monk-impostor-atlas.webp');
});
