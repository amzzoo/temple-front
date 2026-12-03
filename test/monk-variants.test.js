import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';
import {MONK2,monkVariantOf,variantClip,REPEAT} from '../public/scene3d/monk-variants.js';
const root=new URL('../public/models/',import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('monk2-manifest.json',root)));
test('stable ID-based variant, balanced population',()=>{let count=0;for(let i=0;i<10000;i++){const id='visitor-'+i,a=monkVariantOf(id);assert.equal(a,monkVariantOf(id));count+=a;}assert.ok(count>4700&&count<5300,`${count}`);});
test('approved resource hashes and vertex addressing',()=>{for(const [name,m] of Object.entries(manifest.files)){const b=fs.readFileSync(new URL(name,root));assert.equal(b.length,m.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),m.sha256);}const f=MONK2.vat;assert.ok(f.verts*2<=f.width*f.rowsPerFrame);assert.equal(f.rows,f.rowsPerFrame*f.clips.reduce((n,c)=>n+c.frames,0));});
test('one shot maps to last frame and cyclic phase uses full count',()=>{const legacy=[{name:'rise',start:159},{name:'walk',start:16},{name:'idle',start:86}];const c=MONK2.vat.clips.find(c=>c.name==='rise');assert.deepEqual(variantClip([159,24,24],legacy),[c.start,c.frames,c.frames-1]);assert.deepEqual(variantClip([16,24,12],legacy),[1,48,24]);assert.deepEqual(variantClip([86,1,0],legacy),[0,1,0]);});
test('worship is three bows: the single-bow V4.1 clip plays three times in the same span',()=>{const legacy=[{name:'worship',start:40}],c=MONK2.vat.clips.find(c=>c.name==='worship'),n=34,f=(k)=>variantClip([40,n,k*n],legacy);assert.equal(REPEAT.worship,3);const peaks=[];let prev=-1;for(let i=0;i<300;i++){const fr=f(i/300)[2];if(fr<prev)peaks.push(i);prev=fr;}assert.equal(peaks.length,2,'wraps twice = three bows');assert.equal(f(0)[2],0);assert.ok(Math.abs(f(1/6)[2]-(c.frames-1)/2)<1e-9,'half of first bow');assert.equal(f(1)[2],c.frames-1);assert.equal(f(0.5)[0],c.start);});
test('V34 worship (amzzoo/temple#246): source clip is one bow looped per bow, so V4.1 plays its single bow once per source bow, not three times',()=>{const legacy=[{name:'worshipV34',start:183}],c=MONK2.vat.clips.find(c=>c.name==='worship'),n=48,f=(k)=>variantClip([183,n,k*n],legacy);assert.deepEqual(f(0),[c.start,c.frames,0]);assert.ok(Math.abs(f(.5)[2]-(c.frames-1)/2)<1e-9,'half of the bow');let prev=-1,wraps=0;for(let i=0;i<300;i++){const fr=f(i/300)[2];if(fr<prev)wraps++;prev=fr;}assert.equal(wraps,0,'no internal repeat');assert.equal(f(1)[2],c.frames-1);});
test('人际鞠躬（amzzoo/temple#168）：两款人物都是 11 号合掌鞠躬；V4.1 映射到它自己的 bow 段，远景格子在第 29 行以后',async()=>{
  const {MONK_FRAMES}=await import('../public/scene3d/monk-lod.js');const {impostorCell}=await import('../public/scene3d/monk-impostors.js');
  const legacy=MONK_FRAMES.vat.clips,src=legacy.find(c=>c.name==='bow'),c=MONK2.vat.clips.find(c=>c.name==='bow');
  assert.deepEqual([src.start,src.frames,src.ms],[40,34,5000],'原来的人物：40–73 帧');
  assert.deepEqual([c.start,c.frames,c.ms,c.oneShot],[331,49,5000,true],'V4.1：追加在最后');
  assert.deepEqual(variantClip([40,34,0],legacy),[c.start,c.frames,0]);
  assert.deepEqual(variantClip([40,34,17],legacy),[c.start,c.frames,24],'一半');
  assert.deepEqual(variantClip([40,34,34],legacy),[c.start,c.frames,48],'最后一帧');
  for(const k of [0,.3,1]){const cell=impostorCell(variantClip([40,34,k*34],legacy),0,0,1,3,MONK2);assert.ok(cell.row>=29&&cell.row<MONK2.atlas.rows,`${k}: ${cell.row}`);}
});
test('V4.1 的鞠躬资源：首帧是它动作的起始姿势、真的弯腰（头部下降超过 0.4 个身高，不是只低头）、双脚着地、末帧回到起始姿势附近（#168）',()=>{
  const f=MONK2.vat,raw=new Uint16Array(fs.readFileSync(new URL('monk2-vat.bin',root)).buffer.slice(0));
  const half=h=>{const s=h>>15?-1:1,e=(h>>10)&31,m=h&1023;return e?s*2**(e-15)*(1+m/1024):s*2**-14*(m/1024);};
  const frame=n=>{const out=[],base=n*f.rowsPerFrame*f.width*4;for(let v=0;v<f.verts;v++)out.push([0,1,2].map(i=>half(raw[base+v*8+i])));return out;};
  const bow=MONK2.vat.clips.find(c=>c.name==='bow'),worship=MONK2.vat.clips.find(c=>c.name==='worship');
  const rest=frame(worship.start),first=frame(bow.start),last=frame(bow.start+bow.frames-1);
  const ys=rest.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys),H=hi-lo;
  const gap=(a,b)=>Math.max(...a.map((p,i)=>Math.hypot(...p.map((x,k)=>x-b[i][k]))));
  assert.ok(gap(first,rest)<1e-3,'首帧 = V4.1 动作的起始姿势（和 worship、walk 一样；只差 float16 舍入）：'+gap(first,rest));
  const head=rest.map((p,i)=>p[1]>hi-.12*H?i:-1).filter(i=>i>=0),feet=rest.map((p,i)=>p[1]<lo+.03*H?i:-1).filter(i=>i>=0);
  let deepest=0,feetMove=0,minY=Infinity;
  for(let n=0;n<bow.frames;n++){const p=frame(bow.start+n);deepest=Math.max(deepest,head.reduce((a,i)=>a+rest[i][1]-p[i][1],0)/head.length/H);
    for(const i of feet)feetMove=Math.max(feetMove,Math.hypot(...p[i].map((x,k)=>x-rest[i][k])));for(const q of p)minY=Math.min(minY,q[1]);}
  assert.ok(deepest>.4,`头部最深下降 ${deepest.toFixed(3)} 个身高`);
  assert.ok(feetMove<.02,`脚底最大位移 ${feetMove.toFixed(4)}`);assert.ok(minY>-.005,`不钻进地面：${minY}`);
  assert.ok(gap(last,rest)<.03,'末帧回到起始姿势附近：'+gap(last,rest));
  // V4.1 自己的 worship 只低头（对照：不是 11 号）
  let shallow=0;for(let n=0;n<worship.frames;n++){const p=frame(worship.start+n);shallow=Math.max(shallow,head.reduce((a,i)=>a+rest[i][1]-p[i][1],0)/head.length/H);}
  assert.ok(shallow<.15,`V4.1 worship 只低头 ${shallow.toFixed(3)}`);
});
