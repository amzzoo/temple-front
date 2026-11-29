import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
const {createLecturePlayer}=await import('../public/lecture.js');
class Element extends EventTarget{ textContent='';disabled=false;attrs={};setAttribute(k,v){this.attrs[k]=v;} }
class Media extends EventTarget{
 paused=true;ended=false;readyState=1;duration=30;currentTime=0;src='';muted=false;volume=1;blocked=false;
 load(){this.currentTime=0;this.paused=true;}
 play(){if(this.blocked)return Promise.reject(new Error('NotAllowedError'));this.readyState=2;this.paused=false;return Promise.resolve();}
 pause(){this.paused=true;}
 removeAttribute(k){if(k==='src')this.src='';}
}
const wait=()=>new Promise(r=>setTimeout(r,0));
async function setup(){
 const nodes=new Map(),root={hidden:true,querySelector(s){if(!nodes.has(s))nodes.set(s,new Element());return nodes.get(s);}},media=new Media();
 let clock=Date.UTC(2026,10,26,12,0,8),online=true,fetchFails=false;const frames=[];
 const player=createLecturePlayer({root,media,t:k=>k,now:()=>clock,config:()=>({'lecture.mode':1}),connected:()=>online,entered:()=>true,muted:()=>false,volume:()=>0.5,onFrame:f=>frames.push(f),fetchProgram:async()=>{if(fetchFails)throw new Error('offline');return {ok:true,json:async()=>({version:1,firstDay:'2026-11-26',episodes:[{id:'a',title:'测试',kind:'audio',src:'/lecture-media/a.wav',duration:30,cues:[{start:0,end:20,text:'字幕'}]}]})};}});
 await wait();
 return{player,media,root,button:root.querySelector('button'),nodes,advance:ms=>clock+=ms,online:v=>online=v,fetchFails:v=>fetchFails=v,frames};
}
test('不自动播放；点击后迟到从公共进度听，个人停止和恢复不改变排播',async()=>{
 const h=await setup();try{
  assert.equal(h.media.src,'');assert.equal(h.media.paused,true);
  h.button.dispatchEvent(new Event('click'));await wait();
  assert.equal(h.media.currentTime,8);assert.equal(h.media.paused,false);
  assert.equal(h.nodes.get('[data-lecture="caption"]').textContent,'字幕');
  h.button.dispatchEvent(new Event('click'));h.advance(5000);h.player.update();
  assert.equal(h.media.paused,true);
  h.button.dispatchEvent(new Event('click'));await wait();assert.equal(h.media.currentTime,13);
 }finally{h.player.dispose();}
});
test('浏览器拒播时不显示收听成功，重试可恢复；掉线停下，重连对齐进度',async()=>{
 const h=await setup();try{
  h.media.blocked=true;h.button.dispatchEvent(new Event('click'));await wait();
  assert.equal(h.player.debug().failed,true);assert.equal(h.player.debug().wanted,false);
  assert.equal(h.nodes.get('[data-lecture="status"]').textContent,'lecture_error');
  h.media.blocked=false;h.button.dispatchEvent(new Event('click'));await wait();assert.equal(h.media.paused,false);
  h.online(false);h.player.update();assert.equal(h.media.paused,true);
  h.advance(3000);h.online(true);h.player.update();await wait();assert.equal(h.media.currentTime,11);assert.equal(h.media.paused,false);
 }finally{h.player.dispose();}
});

test('节目单重取失败时停止媒体并撤下展示，恢复后等待用户重新开始',async()=>{
 const h=await setup();try{
  h.button.dispatchEvent(new Event('click'));await wait();assert.equal(h.media.paused,false);
  h.fetchFails(true);await h.player.refresh();assert.equal(h.media.paused,true);assert.equal(h.frames.at(-1).active,false);
  h.fetchFails(false);await h.player.refresh();assert.equal(h.player.debug().loadFailed,false);assert.equal(h.media.paused,true);
 }finally{h.player.dispose();}
});

test('掉线期间仍可取消收听，取消后重连不自动恢复',async()=>{
 const h=await setup();try{
  h.button.dispatchEvent(new Event('click'));await wait();
  h.online(false);h.player.update();assert.equal(h.button.disabled,false);
  h.button.dispatchEvent(new Event('click'));assert.equal(h.player.debug().wanted,false);
  h.online(true);h.player.update();await wait();assert.equal(h.media.paused,true);
 }finally{h.player.dispose();}
});
