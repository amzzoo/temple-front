// 讲堂媒体：按本地节目单和模拟时钟播放。
import { normalizeProgram, playingAt, captionAt } from './shared/lectures.js';

export function createLecturePlayer({ root, media, t, now, config, connected, entered, muted, volume, onFrame, fetchProgram = () => fetch(new URL('./lectures.json', import.meta.url), {cache:'no-store'}) }) {
  const title=root.querySelector('[data-lecture="title"]'), status=root.querySelector('[data-lecture="status"]');
  const credit=root.querySelector('[data-lecture="credit"]'), caption=root.querySelector('[data-lecture="caption"]'), button=root.querySelector('button');
  let program=null, loadFailed=false, wanted=false, failed=false, pending=false, generation=0, source=null, cycle=null, frame={state:'empty'}, disposed=false;
  const text=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
  function update() {
    if(disposed)return;
    const options=config();
    if(options['lecture.enabled']===0&&wanted){wanted=false;generation++;pending=false;}
    root.hidden=!entered() || options['lecture.enabled']===0;
    frame=program?playingAt(now(),program,options):{state:'empty'};
    const active=connected()&&!loadFailed&&frame.state==='playing'&&options['lecture.enabled']!==0;
    media.muted=!!muted();media.volume=Math.max(0,Math.min(1,volume()));
    if(!active){media.pause();pending=false;}
    const episode=active?frame.episode:null;
    if(episode&&wanted&&!failed){
      if(source!==episode.src){
        generation++;pending=false;source=episode.src;cycle=null;
        media.src=new URL(source, import.meta.url).href;media.load();
      }
      const nextCycle=`${frame.startAt}:${frame.cycle}`;
      if(media.readyState>=1){
        if(Number.isFinite(media.duration)&&Math.abs(media.duration-episode.duration)>Math.max(2,episode.duration*0.05)){
          wanted=false;failed=true;media.pause();
        } else {
          try { if(cycle!==nextCycle||Math.abs(media.currentTime-frame.position)>1)media.currentTime=frame.position;cycle=nextCycle; }
          catch { /* 资源尚未可寻址，loadedmetadata 后再对齐 */ }
        }
      }
      if(wanted&&media.paused&&!pending){
        const own=generation;pending=true;
        Promise.resolve().then(()=>media.play()).then(()=>{if(!disposed&&own===generation){pending=false;if(!wanted)media.pause();update();}},()=>{if(!disposed&&own===generation){pending=false;wanted=false;failed=true;media.pause();update();}});
      }
    }
    const listening=!!(active&&wanted&&!failed&&!media.paused&&!media.ended&&media.readyState>=2);
    text(title,episode?.title||t('lecture_title'));
    text(credit,episode?[t('lecture_recorded'),episode.speaker,episode.source].filter(Boolean).join(' · '):'');
    let message;
    if(!connected())message=t('lecture_offline');
    else if(loadFailed||failed)message=t('lecture_error');
    else if(frame.state==='waiting')message=t('lecture_wait',{t:new Date(frame.nextAt).toLocaleString(document.documentElement.lang||undefined)});
    else if(active)message=t(listening?'lecture_listening':wanted?'lecture_loading':'lecture_join');
    else message=t('lecture_empty');
    text(status,message);text(caption,listening?captionAt(episode,frame.position):'');
    text(button,t(wanted?'lecture_stop':failed||loadFailed?'lecture_retry':'lecture_start'));
    button.disabled=!wanted&&(!connected()||(!active&&!loadFailed));
    button.setAttribute('aria-pressed',String(wanted));
    onFrame({active,episode,listening,time:frame.position||0,media,label:t('lecture_recorded'),connected:connected()});
  }
  async function refresh(){
    try{const r=await fetchProgram();if(!r.ok)throw new Error('节目单不可用');const next=normalizeProgram(await r.json());if(disposed)return;
      if(JSON.stringify(next)!==JSON.stringify(program)){generation++;source=null;cycle=null;failed=false;media.pause();program=next;}
      loadFailed=false;
    }catch{if(!disposed){loadFailed=true;wanted=false;media.pause();}}
    update();
  }
  function toggle(){
    if(loadFailed){refresh();return;}
    wanted=!wanted;failed=false;
    if(!wanted){generation++;pending=false;media.pause();}else if(media.error){source=null;}
    update();
  }
  function mediaChanged(){update();}
  function mediaError(){if(disposed)return;wanted=false;failed=true;pending=false;update();}
  button.addEventListener('click',toggle);
  for(const event of ['loadedmetadata','canplay','ended'])media.addEventListener(event,mediaChanged);
  media.addEventListener('error',mediaError);
  const timer=setInterval(update,250);
  refresh();update();
  return { update,refresh,debug:()=>({state:frame.state,episode:frame.episode?.id,position:frame.position,wanted,listening:!media.paused,failed,loadFailed}),
    dispose(){disposed=true;generation++;clearInterval(timer);media.pause();media.removeAttribute('src');media.load();button.removeEventListener('click',toggle);for(const event of ['loadedmetadata','canplay','ended'])media.removeEventListener(event,mediaChanged);media.removeEventListener('error',mediaError);onFrame({active:false});} };
}
