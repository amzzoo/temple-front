// 分堂（amzzoo/temple#76 P2）：收听照离得最近的那一处；换一处要再按"开始听"；门牌照实："筹备中"、"站外收听"
import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
const {createLecturePlayer}=await import('../public/lecture.js');
const {lecturePlaces}=await import('../shared/lectures.js');
const {buildWorld}=await import('../shared/world.js');
class Element extends EventTarget{ textContent='';disabled=false;hidden=false;attrs={};setAttribute(k,v){this.attrs[k]=v;}getAttribute(k){return this.attrs[k]??null;} }
class Media extends EventTarget{
 paused=true;ended=false;readyState=1;duration=30;currentTime=0;src='';muted=false;volume=1;loads=0;plays=0;
 load(){this.loads++;this.currentTime=0;this.paused=true;}
 play(){this.plays++;this.readyState=2;this.paused=false;return Promise.resolve();}
 pause(){this.paused=true;}
 getAttribute(k){return k==='src'?this.src||null:null;}
 removeAttribute(k){if(k==='src')this.src='';}
}
const wait=()=>new Promise(r=>setTimeout(r,0));
const ep=(id,hall)=>({id,title:id,kind:'audio',speaker:'讲者'+id,src:`/lecture-media/${id}.wav`,duration:30,...(hall?{hall}:{})});

test('#76 P2：主堂、别堂各播各的；换一处放掉原来的音源、接上那一处的（不叠播），按过"停止听"的换一处也不播；只有外链的写"站外收听"，什么都没有的写"筹备中"',async()=>{
 const places=lecturePlaces(buildWorld()),P=Object.fromEntries(places.map(p=>[p.id,p]));
 const nodes=new Map(),root={hidden:true,querySelector(s){if(!nodes.has(s))nodes.set(s,new Element());return nodes.get(s);}},media=new Media(),frames=[];
 let clock=Date.UTC(2026,10,26,12,0,8),here=P.lecture1;
 const player=createLecturePlayer({root,media,t:k=>k,now:()=>clock,config:()=>({'lecture.mode':1}),connected:()=>true,entered:()=>true,muted:()=>false,volume:()=>here?1:0,
  place:()=>here,places:()=>places,onFrame:f=>frames.push(f),
  fetchProgram:async()=>({ok:true,json:async()=>({version:1,firstDay:'2026-11-26',episodes:[ep('main'),ep('en','lecture2')],
   links:[{title:'印心之家',url:'https://example.org/yinxin',hall:'lecture3'}],halls:{lecture3:{name:'元音老人',speaker:'元音老人'},lecture4:{name:'英语教学'}}})})});
 await wait();
 const step=async()=>{clock+=250;player.update();await wait();},status=()=>nodes.get('[data-lecture="status"]').textContent,button=root.querySelector('button');
 const click=()=>button.dispatchEvent(new Event('click'));
 try{
  await step();await step();await step();
  assert.equal(media.src,'/lecture-media/main.wav','主堂自动放主堂的节目（#76 2026-12-03 23:11 声音默认打开）');assert.equal(player.debug().hall,'lecture1');assert.equal(media.plays,1);
  here=P.dais;await step();await step();
  assert.equal(status(),'lecture_preparing','露天说法场不再放主堂的节目（#76 #581）：节目单里没有佛号、咒语就是筹备中');assert.equal(media.plays,1,'不拿主堂节目顶替');
  here=P.lecture2;await step();await step();
  assert.equal(media.src,'/lecture-media/en.wav','进了另一处：放掉原来的、接上 lecture2 自己的节目（同一个媒体元素，不叠播）');assert.equal(media.plays,2);assert.equal(media.paused,false);
  click();await step();assert.equal(media.paused,true,'停止听');
  here=P.lecture1;await step();await step();
  assert.equal(media.src,'','按过"停止听"：换一处也不播、不拉取');assert.equal(media.plays,2);
  here=P.lecture3;await step();
  assert.equal(media.src,'');assert.equal(status(),'lecture_offsite','只有外链：站外收听，不像寺里正在播');
  here=P.lecture4;await step();assert.equal(status(),'lecture_preparing','什么都没有：筹备中');
  const halls=Object.fromEntries(frames.at(-1).halls.map(h=>[h.id,h]));
  assert.equal(halls.lecture1.playing,true);assert.deepEqual([halls.dais.ready,halls.dais.playing],[false,false],'说法场没有素材：门牌筹备中');assert.equal(halls.lecture2.playing,true);
  assert.deepEqual([halls.lecture3.ready,halls.lecture3.offsite,halls.lecture3.playing],[true,true,false]);
  assert.deepEqual([halls.lecture4.ready,halls.lecture4.offsite,halls.lecture4.name],[false,false,'英语教学']);
  assert.equal(frames.at(-1).words.offsite,'lecture_offsite');
 }finally{player.dispose();}
});

test('#76 #581：露天说法场只放后台 lecture.dais 选的那种（1 阿弥陀佛、2 楞严咒、0 关闭），换了马上生效；主堂照旧放主堂的',async()=>{
 const places=lecturePlaces(buildWorld()),P=Object.fromEntries(places.map(p=>[p.id,p]));
 const nodes=new Map(),root={hidden:true,querySelector(s){if(!nodes.has(s))nodes.set(s,new Element());return nodes.get(s);}},media=new Media(),frames=[];
 let clock=Date.UTC(2026,10,26,12,0,8),here=P.dais;const cfg={'lecture.mode':1,'lecture.dais':1};
 const chant=(id,c)=>({...ep(id,'dais'),chant:c});
 const player=createLecturePlayer({root,media,t:k=>k,now:()=>clock,config:()=>({...cfg}),connected:()=>true,entered:()=>true,muted:()=>false,volume:()=>here?1:0,
  place:()=>here,places:()=>places,onFrame:f=>frames.push(f),
  fetchProgram:async()=>({ok:true,json:async()=>({version:1,firstDay:'2026-11-26',episodes:[ep('main'),chant('ami','amitabha'),chant('shu','shurangama')]})})});
 await wait();
 const step=async()=>{clock+=250;player.update();await wait();},status=()=>nodes.get('[data-lecture="status"]').textContent;
 const dais=()=>frames.at(-1).halls.find(h=>h.id==='dais');
 try{
  await step();await step();await step();
  assert.equal(media.src,'/lecture-media/ami.wav','默认 1：阿弥陀佛');assert.equal(dais().ready,true);
  cfg['lecture.dais']=2;await step();await step();
  assert.equal(media.src,'/lecture-media/shu.wav','后台换成楞严咒：不用重新载入页面就换');assert.equal(media.paused,false);
  here=P.lecture1;await step();await step();
  assert.equal(media.src,'/lecture-media/main.wav','主堂照旧放主堂的节目，不放佛号、咒语');
  cfg['lecture.dais']=0;here=P.dais;await step();await step();
  assert.equal(status(),'lecture_preparing','关闭：说法场不放');assert.equal(dais().ready,false);
 }finally{player.dispose();}
});
