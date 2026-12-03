// V6.7.29 (#168): 29/23 px, 280 ms 互补遮罩，最多 60 个其他访客使用 VAT。
// 调用方只传服务器已确认的个人。格子统计由 crowd.js 单独画。
const columns=32, azimuths=8, elevations=2, cell=96;
const angles=azimuths*elevations;
// 原 32×16 保持原布局。新动作每个角度的采样帧相邻，从下一行起连续排入图集。
const layout=[
  ['idleV6',0,16,6041.6665,8],
  ['walk',16,24,2375,12],
  // 人际鞠躬（amzzoo/temple#168，维护者 2026-12-03 选历史 11 号「合掌鞠躬 和尚那样的.001」）：交接包 monk-bake-config.json 的 bow，
  // 40–73 帧就是 11 号（scripts/v41-bow-assets.py 的说明；以前这里叫 worship，礼拜早已改用下面的 V34）
  ['bow',40,34,5000,8,true],
  ['sit',74,12,2400,4],
  ['idle',86,1,4000,1],
  ['incense',87,24,3000,6,true],
  ['bell',111,24,2000,6,true],
  ['lamp',135,24,2500,6,true],
  ['rise',159,24,3000,6,true],
  // V34 礼拜（amzzoo/temple#246）：一拜 6 秒 48 帧，首尾相同；三拜由服务器的 dur 决定，按"第几拜"循环这一段
  ['worshipV34',183,48,6000,16,true],
];
let nextCell=0;
const clips=layout.map(([name,start,frames,ms,atlasFrames,oneShot=false],i)=>{
  if(name==='worshipV34')nextCell=Math.ceil(nextCell/columns)*columns; // 从新的一行起，这几行的脚底锚点不同
  const legacy=i<4,offset=legacy?nextCell/angles:nextCell;
  nextCell+=atlasFrames*angles;
  return {name,start,frames,ms,atlasFrames,oneShot,legacy,offset};
});
const rows=Math.ceil(nextCell/columns);
// 脚底锚点（格子里从上数第几像素，照完整的 96 像素格）：一般 84；V34 俯身在 40° 俯角会投影到脚底下方，
// 从 lowOrigin.row 那一行起锚点是 80（烘焙和远景着色器共用这两个数，amzzoo/temple#246）
const lowOrigin=Object.freeze({row:clips.find(c=>c.name==='worshipV34').offset/columns,originY:80});
export const MONK_ATLAS=Object.freeze({width:columns*cell,height:rows*cell,cell,columns,rows,azimuths,elevations,originY:84,lowOrigin});
export const MONK_FRAMES={vat:{clips},atlas:MONK_ATLAS};

export function createMonkLOD({nearLimit=60, enterPx=29, exitPx=23, fadeMs=280, incumbentBias=1.12}={}) {
  if(!Number.isInteger(nearLimit)||nearLimit<0||!(enterPx>exitPx&&exitPx>=0)||!(fadeMs>0)||!(incumbentBias>=1)) throw new RangeError("invalid LOD settings");
  const states=new Map();
  let lastTime=null;
  function update(actors,now,{connected=true,nearLimit:limit=nearLimit}={}) {
    if(!Number.isFinite(now)||!Number.isInteger(limit)||limit<0) throw new RangeError("invalid time or limit");
    const dt=lastTime===null?0:Math.max(0,now-lastTime);
    lastTime=now;
    const present=new Map();
    for(const a of actors) {
      if((!connected&&!a.own)||a.visible===false&&!a.own) continue;
      if(typeof a.id!=="string"||!a.id||!Number.isFinite(a.px)||a.px<0||present.has(a.id)) throw new Error("invalid or duplicate actor");
      present.set(a.id,a);
    }
    if(!connected) states.clear();
    for(const id of states.keys()) if(!present.has(id)||present.get(id).own) states.delete(id);
    const ranked=[];
    for(const a of present.values()) {
      if(a.own) continue;
      let s=states.get(a.id);
      if(!s){s={weight:0,target:false};states.set(a.id,s);}
      s.weight=Math.max(0,Math.min(1,s.weight+(s.target?1:-1)*dt/fadeMs));
      if(a.px>(s.target?exitPx:enterPx)) ranked.push({a,s,score:a.px*(s.target?incumbentBias:1)});
    }
    ranked.sort((x,y)=>y.score-x.score||(x.a.id<y.a.id?-1:x.a.id>y.a.id?1:0));
    const desired=new Set(ranked.slice(0,limit).map(e=>e.a.id));
    for(const [id,s] of states) if(!desired.has(id))s.target=false;
    // If the user lowers the hard cap, drop the lowest-priority retiring slots immediately.
    const occupied=[...states].filter(([,s])=>s.weight>0).sort(([a],[b])=>Number(desired.has(b))-Number(desired.has(a))||present.get(b).px-present.get(a).px||(a<b?-1:a>b?1:0));
    for(const [,s] of occupied.slice(limit)){s.weight=0;s.target=false;}
    let reserved=0;
    for(const s of states.values())if(s.weight>0)reserved++;
    for(const {a,s} of ranked){
      if(!desired.has(a.id))continue;
      if(s.weight>0){s.target=true;continue;}
      if(reserved<limit){s.target=true;reserved++;}else{s.target=false;}
    }
    const near=[],far=[];
    let ownCount=0;
    for(const a of present.values()){
      if(a.own){ownCount++;if(ownCount>1)throw new Error("multiple local actors");near.push({actor:a,coverage:1});continue;}
      const w=states.get(a.id).weight;
      // Shared screen-space hash h: near draws h<w; far draws h>=w.
      if(w>0)near.push({actor:a,coverage:w});
      if(w<1)far.push({actor:a,coverage:w-1});
    }
    return {near,far,unique:present.size,nearOther:near.length-ownCount,triangles:near.reduce((n,e)=>n+(e.actor.variant?2534:1818),0)+far.length*2};
  }
  function reset(){states.clear();lastTime=null;}
  return {update,reset};
}

export function sampleMonkAnimation(manifest,name,phase,{relativeYaw=0,elevation=10}={}){
  const c=manifest.vat.clips.find(clip=>clip.name===name),a=manifest.atlas;
  if(!c||!Number.isFinite(phase)||!Number.isFinite(relativeYaw)||!Number.isFinite(elevation))throw new Error("invalid clip or phase");
  const p=c.oneShot?Math.min(1,Math.max(0,phase)):((phase%1)+1)%1;
  const q=Math.min(p*c.frames,c.frames-1+(c.oneShot?0:1));
  const frame=Math.min(c.frames-1,Math.floor(q));
  const next=c.oneShot?Math.min(frame+1,c.frames-1):(frame+1)%c.frames;
  const az=((Math.round(relativeYaw/(2*Math.PI/a.azimuths))%a.azimuths)+a.azimuths)%a.azimuths;
  const angles=a.elevation_degrees??[10,40];
  let level=0;
  for(let j=1;j<angles.length;j++)if(Math.abs(elevation-angles[j])<Math.abs(elevation-angles[level]))level=j;
  const angle=level*a.azimuths+az;
  const sample=Math.min(c.atlasFrames-1,Math.floor(p*c.atlasFrames));
  const index=c.offset+angle*c.atlasFrames+sample;
  const col=c.legacy?c.offset+sample:index%a.columns;
  const row=c.legacy?angle:Math.floor(index/a.columns);
  return {a:c.start+frame,b:c.start+next,mix:next===frame?0:q-frame,col,row};
}

// 近、远使用相同的像素噪声及互补阈值；人物本来的淡出再用独立阈值。
export function patchMonkFade(src, near) {
  return src.replace('void main() {', `
varying vec2 vMonkFade;
float monkHash(vec2 pixel) {
  return fract(sin(dot(floor(pixel),vec2(12.9898,78.233)))*43758.5453);
}
void main() {
  float lodHash=monkHash(gl_FragCoord.xy);
  if (${near?'lodHash >= vMonkFade.y':'lodHash < vMonkFade.y'}) discard;
  if (vMonkFade.x < .999 && monkHash(gl_FragCoord.xy + vec2(37.,19.)) >= vMonkFade.x) discard;
`);
}
