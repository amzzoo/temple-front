// 讲堂媒体：跟上服务器时钟的公共进度，不显示普通播放器控制条。
// 自然空间听感（amzzoo/temple#76 维护者 2026-12-01 09:39）：
// - 走近讲堂、露天说法场就自动听到（volume() 照位置给 0–1），离开渐弱到真正 0；不用每次按"开始听"。两处同一节目、只放一路声音
// - 到 0 之后 stopAfterMs 才暂停（门口来回走不会反复启停），再过 releaseMs 放掉音源、不再下载；再走近照服务器时钟从当前进度接上
// - 第一次要有访客的点击：入寺那一下由 app.js 叫 unlock()；浏览器还是不让播（例如 iOS），按钮变成"启用声音"，按一下就好（只提示，不反复试）
// - 访客按了"停止听"就不自动开始，直到再按"开始听"；全寺静音照样生效
// - 观礼（positionless）没有自己的位置：不自动播放，按了"开始听"才用 manualVolume 听
import { normalizeProgram, playingAt, captionAt } from './shared/lectures.js';

export function createLecturePlayer({ root, media, t, now, config, connected, entered, muted, volume, positionless = () => false, manualVolume = 0.6, stopAfterMs = 1500, releaseMs = 10000, onFrame, fetchProgram = () => fetch(new URL('lectures.json', import.meta.url), {cache:'no-store'}) }) {
  const title=root.querySelector('[data-lecture="title"]'), status=root.querySelector('[data-lecture="status"]');
  const credit=root.querySelector('[data-lecture="credit"]'), caption=root.querySelector('[data-lecture="caption"]'), button=root.querySelector('button');
  let program=null, loadFailed=false, failed=false, pending=false, generation=0, source=null, cycle=null, frame={state:'empty'}, disposed=false;
  let optOut=false, manual=false, blocked=false, zeroSince=null, level=0;
  const text=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
  const release=()=>{if(!source)return;media.pause();media.removeAttribute('src');media.load();source=null;cycle=null;}; // 不再下载
  function update() {
    if(disposed)return;
    const options=config(), clock=now();
    root.hidden=!entered() || options['lecture.enabled']===0;
    frame=program?playingAt(clock,program,options):{state:'empty'};
    const active=connected()&&!loadFailed&&frame.state==='playing'&&options['lecture.enabled']!==0;
    const episode=active?frame.episode:null, posless=!!positionless();
    const near=posless?0:Math.max(0,Math.min(1,volume()||0));
    const want=!!episode&&!optOut&&!failed&&(near>0||(posless&&manual)); // 想听：走近了，或观礼时自己按了
    if(want)zeroSince=null;else if(zeroSince===null)zeroSince=clock;
    const keep=want||(!!episode&&!media.paused&&clock-zeroSince<stopAfterMs); // 刚到 0：先渐弱，过一会才停
    const target=want?(posless&&manual?manualVolume:near):0;
    level+=(target-level)*(target>level?0.5:0.35);if(Math.abs(target-level)<0.01)level=target; // 每 250 ms 一步：短淡入淡出
    media.muted=!!muted();media.volume=Math.max(0,Math.min(1,level));
    if(!keep){
      if(!media.paused)media.pause();pending=false;level=0;media.volume=0; // 停下就是真正的 0
      if(source&&(!episode||clock-zeroSince>=releaseMs))release();
    }else{
      if(source!==episode.src){
        generation++;pending=false;source=episode.src;cycle=null;
        media.src=source;media.load();
      }
      const nextCycle=`${frame.startAt}:${frame.cycle}`;
      if(media.readyState>=1){
        if(Number.isFinite(media.duration)&&Math.abs(media.duration-episode.duration)>Math.max(2,episode.duration*0.05)){
          failed=true;media.pause();
        } else {
          try { if(cycle!==nextCycle||Math.abs(media.currentTime-frame.position)>1)media.currentTime=frame.position;cycle=nextCycle; }
          catch { /* 资源尚未可寻址，loadedmetadata 后再对齐 */ }
        }
      }
      if(want&&!failed&&!blocked&&media.paused&&!pending){
        const own=generation;pending=true;
        Promise.resolve().then(()=>media.play()).then(()=>{if(!disposed&&own===generation){pending=false;update();}},(e)=>{if(!disposed&&own===generation){pending=false;if(e?.name==='NotAllowedError'||/NotAllowed/.test(String(e?.message)))blocked=true;else failed=true;media.pause();update();}});
      }
    }
    const listening=!!(episode&&keep&&!failed&&!media.paused&&!media.ended&&media.readyState>=2);
    text(title,episode?.title||t('lecture_title'));
    text(credit,episode?[t('lecture_recorded'),episode.speaker,episode.source].filter(Boolean).join(' · '):'');
    let message;
    if(!connected())message=t('lecture_offline');
    else if(loadFailed||failed)message=t('lecture_error');
    else if(frame.state==='waiting')message=t('lecture_wait',{t:new Date(frame.nextAt).toLocaleString(document.documentElement.lang||undefined)});
    else if(!active)message=t('lecture_empty');
    else if(blocked)message=t('lecture_unlock_hint');
    else if(optOut)message=t('lecture_stopped');
    else if(listening)message=t('lecture_listening');
    else if(want)message=t('lecture_loading');
    else message=t(posless?'lecture_join':'lecture_far');
    text(status,message);text(caption,listening?captionAt(episode,frame.position):'');
    text(button,t(failed||loadFailed?'lecture_retry':blocked?'lecture_unlock':(want||listening)?'lecture_stop':'lecture_start'));
    button.disabled=!connected()&&!want;
    button.setAttribute('aria-pressed',String(want||listening));
    onFrame({active,episode,listening,time:frame.position||0,media,label:t('lecture_recorded'),connected:connected()});
  }
  // 外部收听（amzzoo/temple#76）：没有授权转载的开示只放外链。新分页打开、不带来源（noopener noreferrer），不预载、不嵌入；写明会去哪个网站
  const linksEl=root.querySelector('[data-lecture="links"]');
  function renderLinks(list){
    if(!linksEl||typeof linksEl.querySelector!=='function'||typeof document==='undefined')return;
    const ul=linksEl.querySelector('ul');if(!ul)return;
    ul.replaceChildren(...(list||[]).map((l)=>{
      const li=document.createElement('li'),a=document.createElement('a'),note=document.createElement('small');
      a.href=l.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=l.title;
      note.textContent=' · '+[l.speaker,l.source,l.host].filter(Boolean).join(' · ');
      li.append(a,note);return li;
    }));
    linksEl.hidden=!(list&&list.length);
  }
  async function refresh(){
    try{const r=await fetchProgram();if(!r.ok)throw new Error('节目单不可用');const next=normalizeProgram(await r.json());if(disposed)return;
      if(JSON.stringify(next)!==JSON.stringify(program)){generation++;release();failed=false;program=next;renderLinks(next.links);}
      loadFailed=false;
    }catch{if(!disposed){loadFailed=true;media.pause();}}
    update();
  }
  // 按钮：出错就重试；被浏览器挡下就在这一下点击里播放（启用声音）；在听就停止（之后不自动开始）；没在听就开始（观礼时用固定音量）
  function toggle(){
    if(loadFailed){refresh();return;}
    if(failed){failed=false;release();update();return;}
    if(blocked){blocked=false;optOut=false;if(positionless())manual=true;update();return;}
    const on=button.getAttribute('aria-pressed')==='true';
    if(on){optOut=true;manual=false;generation++;pending=false;media.pause();}
    else{optOut=false;if(positionless())manual=true;}
    update();
  }
  // 入寺那一下点击（真的访客手势）：先替这个媒体元素拿到播放许可，之后走近讲堂就能自动播放（iOS 只认点击里的 play）
  function unlock(){
    if(disposed||source||media.src)return;
    const ep=program&&playingAt(now(),program,config()).episode;if(!ep)return;
    const own=++generation;source=ep.src;cycle=null;media.src=source;media.load();media.volume=0;
    Promise.resolve().then(()=>media.play()).then(()=>{if(own===generation){media.pause();update();}},(e)=>{if(own===generation&&(e?.name==='NotAllowedError'||/NotAllowed/.test(String(e?.message))))blocked=true;update();});
  }
  function mediaChanged(){update();}
  function mediaError(){if(disposed||!media.getAttribute?.('src')&&!source)return;failed=true;pending=false;update();}
  button.addEventListener('click',toggle);
  for(const event of ['loadedmetadata','canplay','ended'])media.addEventListener(event,mediaChanged);
  media.addEventListener('error',mediaError);
  const timer=setInterval(update,250);
  refresh();update();
  return { update,refresh,unlock,debug:()=>({state:frame.state,episode:frame.episode?.id,position:frame.position,optOut,manual,blocked,listening:!media.paused,source,level,failed,loadFailed}),
    dispose(){disposed=true;generation++;clearInterval(timer);media.pause();media.removeAttribute('src');media.load();button.removeEventListener('click',toggle);for(const event of ['loadedmetadata','canplay','ended'])media.removeEventListener(event,mediaChanged);media.removeEventListener('error',mediaError);onFrame({active:false});} };
}
