// 讲堂媒体：跟上服务器时钟的公共进度，不显示普通播放器控制条。
// 点击才听（amzzoo/temple#76 维护者 2026-12-02 P1，取代 2026-12-01 09:39 的"走近就自动听"）：
// - 入寺、打开菜单、只是走近，都**不播放、不拉取媒体**（media 没有 src）。走近讲堂、露天说法场（volume() > 0）才显示这一块和"开始听"
// - 按了"开始听"才设 src、在这一下点击里 play（iOS 只认点击里的播放），照服务器时钟从当前进度接上；音量照位置（volume() 给 0–1）
// - 离开：渐弱到真正 0，stopAfterMs 后暂停（门口来回走不反复启停），再过 releaseMs 放掉音源、不再下载；放掉以后再走近要再按一次
// - 浏览器还是不让播：按钮变成"启用声音"，再按一下（又是真的点击）；只提示，不反复试。全寺静音照样生效
// - 观礼（positionless）没有自己的位置：一直显示，按了"开始听"才用 manualVolume 听
import { normalizeProgram, playingAt, captionAt, programFor, hallSign } from './shared/lectures.js';
// 分堂（amzzoo/temple#76 P2）：每间讲堂、露天说法场各有自己的节目单（programFor）。只放一路声音：离得最近的那一处（place()）；
// 走开了还记着那一处（好渐弱）。进了另一处就放掉原来的音源，要再按"开始听"（不把访客没选的内容自动播出来）。
// 没有位置（观礼）的照主堂。门牌（hallSign）的字和"筹备中"交给画面（onFrame 的 halls）。
const MAIN = { id: 'main', main: true };

// 怎样开始听：'click' = 访客按了才听（P1）。私有仓库那份测试照这个选新旧两套（#358 的做法），之后一起清掉
export const LECTURE_START = 'click';
// 收听入口（amzzoo/temple#76 维护者 2026-12-02 12:43、13:15）：listenButton 是顶部工具栏的耳机图标。走近有节目的讲堂才出现，
// 出现那一下柔和闪 3 次（CSS 动画只跑 3 次，不每帧重来）；面板默认收起，点图标或 × 才展开 / 收起。展开不是开始听，收起不是停止听；
// 走出听区照旧淡出、暂停、放掉音源，面板也收起，再走近（或进另一间讲堂）不自动展开。没给 listenButton（旧的用法、测试）就照旧直接显示面板
export function createLecturePlayer({ root, media, listenButton = null, t, now, config, connected, entered, muted, volume, positionless = () => false, manualVolume = 0.6, stopAfterMs = 1500, releaseMs = 10000, onFrame, place = () => null, places = () => [], fetchProgram = () => fetch(new URL('lectures.json', import.meta.url), {cache:'no-store'}) }) {
  const title=root.querySelector('[data-lecture="title"]'), status=root.querySelector('[data-lecture="status"]');
  const credit=root.querySelector('[data-lecture="credit"]'), caption=root.querySelector('[data-lecture="caption"]'), button=root.querySelector('button');
  let program=null, loadFailed=false, failed=false, pending=false, generation=0, source=null, cycle=null, frame={state:'empty'}, disposed=false;
  const closeButton=listenButton?root.querySelector('[data-lecture="close"]'):null, about=root.querySelector('[data-lecture="about"]'), sourceEl=root.querySelector('[data-lecture="source"]');
  let expanded=false, shown=false, hall=null;
  const progAt=(p)=>program?programFor(program,p||MAIN):null;
  // 只有外部链接、没有站内节目的：门牌和面板写"站外收听"，不像寺里正在播（#76 窗口1 Fable 7350787074）
  const signOf=(p)=>{const s=hallSign(program,p);return {...s,offsite:s.ready&&progAt(p).episodes.length===0};};
  let manual=false, blocked=false, zeroSince=null, level=0; // manual：访客按了"开始听"（放掉音源、按"停止听"就回到 false）
  const text=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
  const release=()=>{if(!source)return;media.pause();media.removeAttribute('src');media.load();source=null;cycle=null;}; // 不再下载
  function update() {
    if(disposed)return;
    const options=config(), clock=now(), here=positionless()?null:place();
    if(here&&here.id!==hall?.id){ // 换了一处：放掉原来的音源，回到"开始听"之前
      if(hall){release();manual=false;blocked=false;failed=false;pending=false;generation++;}
      hall=here;renderLinks(progAt(hall)?.links);
    }
    frame=program?playingAt(clock,progAt(hall),options):{state:'empty'};
    const active=connected()&&!loadFailed&&frame.state==='playing'&&options['lecture.enabled']!==0;
    const episode=active?frame.episode:null, posless=!!positionless();
    const near=posless?0:Math.max(0,Math.min(1,volume()||0));
    const want=!!episode&&manual&&!failed&&(near>0||posless); // 想听：自己按了"开始听"，而且还在讲堂旁边（观礼没有位置，按了就算）
    if(want)zeroSince=null;else if(zeroSince===null)zeroSince=clock;
    const keep=want||(!!episode&&!media.paused&&clock-zeroSince<stopAfterMs); // 刚到 0：先渐弱，过一会才停
    const target=want?(posless?manualVolume:near):0;
    const show=entered()&&options['lecture.enabled']!==0&&(posless||near>0||keep||blocked); // 只在讲堂、露天说法场旁边显示（还在渐弱的、等"启用声音"的也留着）
    if(listenButton){
      if(show&&!shown){listenButton.classList.remove('pulse');void listenButton.offsetWidth;listenButton.classList.add('pulse');} // 刚进听区：重新开始那 3 次闪
      if(!show)expanded=false;
      shown=show;listenButton.hidden=!show;listenButton.setAttribute('aria-expanded',String(show&&expanded));
    }
    root.hidden=!show||(!!listenButton&&!expanded);
    level+=(target-level)*(target>level?0.5:0.35);if(Math.abs(target-level)<0.01)level=target; // 每 250 ms 一步：短淡入淡出
    media.muted=!!muted();media.volume=Math.max(0,Math.min(1,level));
    if(!keep){
      if(!media.paused)media.pause();pending=false;level=0;media.volume=0; // 停下就是真正的 0
      if(source&&(!episode||clock-zeroSince>=releaseMs)){
        const left=!!episode;release(); // 没有节目（掉线、节目单出错、节目完了）马上放掉；走开了过 releaseMs 才放
        if(left)manual=false;           // 走开放掉的：再走近要再按"开始听"。掉线放掉的：重连、还在旁边就照进度接上（访客原来就在听）
      }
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
        Promise.resolve().then(()=>media.play()).then(played(own),refused(own)); // 按过了、走回来（还没放掉）或换下一集：同一个媒体元素接着播
      }
    }
    const listening=!!(episode&&keep&&!failed&&!media.paused&&!media.ended&&media.readyState>=2);
    const sign=program&&hall?signOf(hall):null;
    text(title,episode?.title||sign?.name||t('lecture_title'));
    text(credit,episode?[t('lecture_recorded'),episode.speaker].filter(Boolean).join(' · '):'');
    // 来源、授权的长文和外部链接收在「来源与授权」里，默认关着（#76 维护者 12:43 第 3 点）
    if(sourceEl)text(sourceEl,episode?.source||'');
    if(about&&linksEl)about.hidden=!(episode?.source||!linksEl.hidden);
    let message;
    if(!connected())message=t('lecture_offline');
    else if(loadFailed||failed)message=t('lecture_error');
    else if(frame.state==='waiting')message=t('lecture_wait',{t:new Date(frame.nextAt).toLocaleString(document.documentElement.lang||undefined)});
    else if(!active)message=t(sign?.offsite?'lecture_offsite':sign&&!sign.ready?'lecture_preparing':'lecture_empty');
    else if(blocked)message=t('lecture_unlock_hint');
    else if(listening)message=t('lecture_listening');
    else if(want)message=t('lecture_loading');
    else message=t('lecture_join');
    text(status,message);text(caption,listening?captionAt(episode,frame.position):'');
    text(button,t(failed||loadFailed?'lecture_retry':blocked?'lecture_unlock':(want||listening)?'lecture_stop':'lecture_start'));
    button.disabled=!connected()&&!want;
    button.setAttribute('aria-pressed',String(want||listening));
    if(listenButton)listenButton.classList.toggle('on',listening); // 收听中：图标换成金色，不闪
    const on=connected()&&!loadFailed&&!!program&&options['lecture.enabled']!==0;
    const halls=program&&!loadFailed?places().map(p=>({...signOf(p),main:!!p.main,playing:on&&playingAt(clock,progAt(p),options).state==='playing'})):[];
    onFrame({active,episode,listening,time:frame.position||0,media,label:t('lecture_recorded'),connected:connected(),
      place:hall?.id||null,halls,words:{hall:t('lecture_title'),preparing:t('lecture_preparing'),offsite:t('lecture_offsite')}});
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
      if(JSON.stringify(next)!==JSON.stringify(program)){generation++;release();failed=false;program=next;renderLinks(progAt(hall).links);}
      loadFailed=false;
    }catch{if(!disposed){loadFailed=true;media.pause();}}
    update();
  }
  // 按钮：出错就重试；在听就停止；没在听（或被浏览器挡下、"启用声音"）就在这一下点击里开始
  function toggle(){
    if(loadFailed){refresh();return;}
    if(failed){failed=false;release();update();return;}
    const on=button.getAttribute('aria-pressed')==='true';
    if(on&&!blocked){manual=false;generation++;pending=false;media.pause();update();return;}
    blocked=false;manual=true;startNow();update();
  }
  // 在访客的点击里直接设 src、play（iOS 只认点击里的播放）；音量从 0 开始，update 照位置渐强、对齐公共进度
  function startNow(){
    if(disposed||!connected()||loadFailed)return;
    const options=config();if(options['lecture.enabled']===0)return;
    const ep=program&&playingAt(now(),progAt(hall),options).episode;if(!ep)return;
    if(source!==ep.src){generation++;source=ep.src;cycle=null;media.src=source;media.load();}
    level=0;media.volume=0;
    const own=generation;pending=true;
    let started;try{started=media.play();}catch(e){started=Promise.reject(e);}
    Promise.resolve(started).then(played(own),refused(own));
  }
  const played=(own)=>()=>{if(!disposed&&own===generation){pending=false;update();}};
  const refused=(own)=>(e)=>{if(!disposed&&own===generation){pending=false;if(e?.name==='NotAllowedError'||/NotAllowed/.test(String(e?.message)))blocked=true;else failed=true;media.pause();update();}};
  function mediaChanged(){update();}
  function mediaError(){if(disposed||!media.getAttribute?.('src')&&!source)return;failed=true;pending=false;update();}
  button.addEventListener('click',toggle);
  const flip=()=>{expanded=!expanded;update();};
  const close=()=>{expanded=false;update();listenButton?.focus?.();};
  listenButton?.addEventListener('click',flip);closeButton?.addEventListener('click',close);
  for(const event of ['loadedmetadata','canplay','ended'])media.addEventListener(event,mediaChanged);
  media.addEventListener('error',mediaError);
  const timer=setInterval(update,250);
  refresh();update();
  return { update,refresh,debug:()=>({hall:hall?.id||null,state:frame.state,episode:frame.episode?.id,position:frame.position,manual,blocked,listening:!media.paused,source,level,failed,loadFailed}),
    dispose(){disposed=true;generation++;clearInterval(timer);media.pause();media.removeAttribute('src');media.load();button.removeEventListener('click',toggle);listenButton?.removeEventListener('click',flip);closeButton?.removeEventListener('click',close);for(const event of ['loadedmetadata','canplay','ended'])media.removeEventListener(event,mediaChanged);media.removeEventListener('error',mediaError);onFrame({active:false});} };
}
