import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
const {createLecturePlayer}=await import('../public/lecture.js');
const {lectureGain,lecturePlaces,LECTURE_DOOR_M}=await import('../shared/lectures.js');
const {buildWorld}=await import('../shared/world.js');
class Element extends EventTarget{ textContent='';disabled=false;attrs={};setAttribute(k,v){this.attrs[k]=v;}getAttribute(k){return this.attrs[k]??null;} }
class Media extends EventTarget{
 paused=true;ended=false;readyState=1;duration=30;currentTime=0;src='';muted=false;volume=1;blocked=false;loads=0;plays=0;
 load(){this.loads++;this.currentTime=0;this.paused=true;}
 play(){this.plays++;if(this.blocked){const e=new Error('play() failed');e.name='NotAllowedError';return Promise.reject(e);}this.readyState=2;this.paused=false;return Promise.resolve();}
 pause(){this.paused=true;}
 removeAttribute(k){if(k==='src')this.src='';}
}
const wait=()=>new Promise(r=>setTimeout(r,0));
async function setup({near=0.5,watch=false,listenButton=null}={}){
 const nodes=new Map(),root={hidden:true,querySelector(s){if(!nodes.has(s))nodes.set(s,new Element());return nodes.get(s);}},media=new Media();
 let clock=Date.UTC(2026,10,26,12,0,8),online=true,fetchFails=false,gain=near,mute=false,positionless=watch;const frames=[];
 const player=createLecturePlayer({root,media,listenButton,t:k=>k,now:()=>clock,config:()=>({'lecture.mode':1}),connected:()=>online,entered:()=>true,muted:()=>mute,volume:()=>gain,positionless:()=>positionless,manualVolume:0.6,onFrame:f=>frames.push(f),fetchProgram:async()=>{if(fetchFails)throw new Error('offline');return {ok:true,json:async()=>({version:1,firstDay:'2026-11-26',episodes:[{id:'a',title:'测试',kind:'audio',src:'/lecture-media/a.wav',duration:30,cues:[{start:0,end:20,text:'字幕'}]}]})};}});
 await wait();
 const status=()=>nodes.get('[data-lecture="status"]').textContent, button=root.querySelector('button');
 const step=async(ms=250)=>{clock+=ms;player.update();await wait();};
 return{player,media,root,button,nodes,status,step,clock:()=>clock,gain:v=>gain=v,mute:v=>mute=v,online:v=>online=v,fetchFails:v=>fetchFails=v,watch:v=>positionless=v,frames};
}

const click=(h)=>h.button.dispatchEvent(new Event('click'));

test('入寺、只是走近都不播放、不拉取媒体；走近讲堂才显示"开始听"（#76 P1）',async()=>{
 const h=await setup({near:0});try{
  for(let i=0;i<4;i++)await h.step();
  assert.equal(h.root.hidden,true,'远处：不显示');assert.equal(h.media.src,'','没有 src：不下载');assert.equal(h.media.plays,0);
  h.gain(0.8);for(let i=0;i<8;i++)await h.step();
  assert.equal(h.root.hidden,false,'走近：显示');assert.equal(h.media.src,'','走近也不拉取');assert.equal(h.media.plays,0,'不自动播放');
  assert.equal(h.status(),'lecture_join');assert.equal(h.button.textContent,'lecture_start');
  h.gain(0);await h.step();assert.equal(h.root.hidden,true,'走开：收起来');
 }finally{h.player.dispose();}
});

test('按"开始听"：在这一下点击里 play（iOS），从公共进度接上，音量渐强到位置给的值',async()=>{
 const h=await setup({near:0.5});try{
  await h.step();
  click(h);
  assert.equal(h.media.plays,1,'点击的当下就 play，不等下一个微任务');assert.equal(h.media.src,'/lecture-media/a.wav');
  await wait();await h.step();
  assert.equal(h.media.paused,false);
  assert.ok(Math.abs(h.media.currentTime-8.25)<0.01,`从服务器时钟的进度开始（${h.media.currentTime}）`);
  for(let i=0;i<8;i++)await h.step();
  assert.ok(Math.abs(h.media.volume-0.5)<0.02,`渐强到 0.5（${h.media.volume}）`);
  assert.equal(h.status(),'lecture_listening');assert.equal(h.button.textContent,'lecture_stop');
  assert.equal(h.nodes.get('[data-lecture="caption"]').textContent,'字幕');
 }finally{h.player.dispose();}
});

test('离开：渐弱到 0、过一会才暂停（门口来回不反复启停），再过一阵放掉音源不再下载；放掉以后再走近要再按一次',async()=>{
 const h=await setup({near:1});try{
  await h.step();click(h);await wait();for(let i=0;i<4;i++)await h.step();
  const plays=h.media.plays;
  h.gain(0);await h.step();
  assert.equal(h.media.paused,false,'刚离开：先渐弱，不马上停');
  h.gain(0.3);await h.step();assert.equal(h.media.plays,plays,'门口又走回来：没有重新 play');
  h.gain(0);for(let i=0;i<8;i++)await h.step();
  assert.equal(h.media.paused,true,'到 0 一阵子之后暂停');assert.equal(h.media.volume,0);
  assert.equal(h.media.src,'/lecture-media/a.wav','还没放掉（马上走回来不用重新载入）');
  await h.step(10000);
  assert.equal(h.media.src,'','过了 releaseMs：放掉音源，不再下载');assert.equal(h.root.hidden,true);
  h.gain(0.8);for(let i=0;i<4;i++)await h.step();
  assert.equal(h.media.paused,true,'再走近：不自动开始');assert.equal(h.media.src,'');assert.equal(h.button.textContent,'lecture_start');
  click(h);await wait();await h.step();
  assert.equal(h.media.paused,false,'按了才接上');
  assert.ok(Math.abs(h.media.currentTime-((h.clock()-Date.UTC(2026,10,26,12,0,0))/1000)%30)<0.3,'照服务器时钟的当前进度（播放器差 1 秒以上才重新对齐）');
 }finally{h.player.dispose();}
});

test('"停止听"就停，走近也不自动开始；再按"开始听"才恢复；全寺静音照样生效',async()=>{
 const h=await setup({near:1});try{
  await h.step();click(h);await wait();await h.step();assert.equal(h.media.paused,false);
  click(h);await h.step();
  assert.equal(h.media.paused,true);assert.equal(h.status(),'lecture_join');assert.equal(h.button.textContent,'lecture_start');
  for(let i=0;i<6;i++)await h.step();assert.equal(h.media.paused,true,'走近也不自动开始');
  click(h);await wait();await h.step();assert.equal(h.media.paused,false);
  h.mute(true);await h.step();assert.equal(h.media.muted,true,'静音照旧');
 }finally{h.player.dispose();}
});

test('浏览器不让播：提示「启用声音」，不反复试；再按一下（又是真的点击）就听得到',async()=>{
 const h=await setup({near:1});try{
  h.media.blocked=true;await h.step();click(h);await wait();await h.step();
  const tries=h.media.plays;
  assert.equal(h.player.debug().blocked,true);assert.equal(h.status(),'lecture_unlock_hint');assert.equal(h.button.textContent,'lecture_unlock');
  for(let i=0;i<8;i++)await h.step();
  assert.equal(h.media.plays,tries,'被挡下以后不每 250 ms 再试');
  h.media.blocked=false;click(h);assert.equal(h.media.plays,tries+1,'在这一下点击里再试');await wait();await h.step();
  assert.equal(h.media.paused,false);
 }finally{h.player.dispose();}
});

test('观礼（没有自己的位置）：一直显示，不自动播放；自己按"开始听"才用固定音量听',async()=>{
 const h=await setup({near:0.9,watch:true});try{
  await wait();for(let i=0;i<4;i++)await h.step();
  assert.equal(h.media.paused,true,'观礼不默认播放');assert.equal(h.media.src,'');assert.equal(h.root.hidden,false);assert.equal(h.status(),'lecture_join');
  click(h);await h.step();await wait();for(let i=0;i<8;i++)await h.step();
  assert.equal(h.media.paused,false);assert.ok(Math.abs(h.media.volume-0.6)<0.02,`固定音量 0.6（${h.media.volume}）`);
 }finally{h.player.dispose();}
});

test('掉线停下、放掉音源，重连（还在旁边）照进度接上；节目单重取失败停止并撤下展示',async()=>{
 const h=await setup({near:1});try{
  await h.step();click(h);await wait();await h.step();assert.equal(h.media.paused,false);
  h.online(false);for(let i=0;i<8;i++)await h.step();assert.equal(h.media.paused,true);assert.equal(h.status(),'lecture_offline');assert.equal(h.media.src,'','掉线：不再下载');
  h.online(true);await h.step(3000);await wait();assert.equal(h.media.paused,false);
  h.fetchFails(true);await h.player.refresh();assert.equal(h.media.paused,true);assert.equal(h.frames.at(-1).active,false);
  h.fetchFails(false);await h.player.refresh();assert.equal(h.player.debug().loadFailed,false);
 }finally{h.player.dispose();}
});

test('音量：讲堂里 1、门外渐弱到 0、隔墙 0；露天说法场范围里 1、外缘渐弱到 0；远处真正 0',()=>{
 const w=buildWorld(),P=lecturePlaces(w),[l]=P,door=l.door,a=w.zones.assembly;
 const g=(x,z)=>lectureGain({x,z},P);
 assert.equal(g(l.x,l.z),1);
 assert.ok(g(door.x+door.nx*2.5,door.z+door.nz*2.5)>0.3&&g(door.x+door.nx*2.5,door.z+door.nz*2.5)<0.7,'门外 2.5 米：一半左右');
 assert.equal(g(door.x+door.nx*(LECTURE_DOOR_M+1),door.z+door.nz*(LECTURE_DOOR_M+1)),0,'门外再远：0');
 const xs=l.poly.map(p=>p[0]),zs=l.poly.map(p=>p[1]),back={x:door.nx>0?Math.min(...xs)-1:Math.max(...xs)+1,z:(Math.min(...zs)+Math.max(...zs))/2};
 assert.equal(g(back.x,back.z),0,'讲堂背面墙外 1 米：隔墙不漏音');
 assert.equal(g((a.x0+a.x1)/2,(a.z0+a.z1)/2),1,'说法场中间');
 assert.equal(g((a.x0+a.x1)/2,a.z1+20),0,'说法场外 20 米');
 assert.equal(g(0,-70),0,'大殿佛座前：听不到讲经');
});

// 顶部的耳机图标（amzzoo/temple#76 维护者 2026-12-02 12:43、13:15）
class Icon extends Element{hidden=true;focused=0;cls=new Set();pulses=0;classList={add:(c)=>{this.cls.add(c);if(c==='pulse')this.pulses++;},remove:(c)=>this.cls.delete(c),toggle:(c,on)=>on?this.cls.add(c):this.cls.delete(c)};focus(){this.focused++;}}
test('耳机图标：走近才出现、只闪一回；面板默认收起，展开不是开始听，收起不是停止听；走开收起、再走近不自动展开',async()=>{
 const icon=new Icon(),h=await setup({near:0,listenButton:icon});try{
  await h.step();
  assert.equal(icon.hidden,true,'入寺、离讲堂远：没有图标');assert.equal(h.root.hidden,true);
  h.gain(0.5);for(let i=0;i<4;i++)await h.step();
  assert.equal(icon.hidden,false,'走近：图标出现');assert.equal(icon.pulses,1,'闪那一回只在出现时开始，不每帧重来');
  assert.equal(h.root.hidden,true,'面板默认收起');assert.equal(icon.getAttribute('aria-expanded'),'false');
  icon.dispatchEvent(new Event('click'));await h.step();
  assert.equal(h.root.hidden,false,'点图标展开');assert.equal(icon.getAttribute('aria-expanded'),'true');
  assert.equal(h.media.plays,0,'展开不是开始听');assert.equal(h.media.src,'','展开不拉取媒体');
  click(h);await h.step();await h.step();
  assert.equal(h.media.paused,false,'按「开始听」才听');assert.ok(icon.cls.has('on'),'收听中：图标换颜色');
  h.nodes.get('[data-lecture="close"]').dispatchEvent(new Event('click'));await h.step();
  assert.equal(h.root.hidden,true,'× 收起');assert.equal(icon.focused,1,'焦点回到图标');assert.equal(h.media.paused,false,'收起不是停止听');
  h.gain(0);for(let i=0;i<12;i++)await h.step(250);
  assert.equal(icon.hidden,true,'走开：图标收起');assert.equal(h.media.paused,true);
  h.gain(0.5);for(let i=0;i<4;i++)await h.step();
  assert.equal(icon.hidden,false);assert.equal(icon.pulses,2,'再走近：再闪一回');assert.equal(h.root.hidden,true,'再走近不自动展开');
 }finally{h.player.dispose();}
});
