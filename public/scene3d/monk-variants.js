// Generated from approved V4.1 preview; see public/models/monk2-manifest.json.
export const MONK2 = Object.freeze({"vat":{"width":1024,"rows":1520,"rowsPerFrame":4,"verts":1580,"tris":2534,"scale":1.3,"clips":[{"name":"idle","start":0,"frames":1,"ms":4000,"atlasFrames":1,"oneShot":false,"legacy":false,"offset":0},{"name":"walk","start":1,"frames":48,"ms":2375.0,"atlasFrames":12,"oneShot":false,"legacy":false,"offset":16},{"name":"worship","start":49,"frames":49,"ms":5000,"atlasFrames":8,"oneShot":true,"legacy":false,"offset":208},{"name":"sit","start":98,"frames":12,"ms":2400.0,"atlasFrames":4,"oneShot":false,"legacy":false,"offset":336},{"name":"incense","start":110,"frames":49,"ms":3000,"atlasFrames":6,"oneShot":true,"legacy":false,"offset":400},{"name":"bell","start":159,"frames":49,"ms":2000,"atlasFrames":6,"oneShot":true,"legacy":false,"offset":496},{"name":"lamp","start":208,"frames":49,"ms":2500.0,"atlasFrames":6,"oneShot":true,"legacy":false,"offset":592},{"name":"rise","start":257,"frames":24,"ms":3000,"atlasFrames":6,"oneShot":true,"legacy":false,"offset":688},{"name":"prayer","start":281,"frames":49,"ms":2500.0,"atlasFrames":8,"oneShot":true,"legacy":false,"offset":784},{"name":"prayerHold","start":330,"frames":1,"ms":1000,"atlasFrames":1,"oneShot":false,"legacy":false,"offset":912},{"name":"bow","start":331,"frames":49,"ms":5000,"atlasFrames":8,"oneShot":true,"legacy":false,"offset":928}]},"atlas":{"width":3072,"height":3168,"cell":96,"columns":32,"rows":33,"azimuths":8,"elevations":2},"prefix":"monk2"});
// Hash a server visitor ID, not per-render Math.random; same ID gives same appearance on every client.
export function monkVariantOf(id){
  let h=2166136261;
  for(const c of 'monk-appearance-v1:'+String(id))h=Math.imul(h^c.charCodeAt(0),16777619);
  h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;
  return h>>>31;
}
export const REPEAT=Object.freeze({worship:3});
const byName=new Map(MONK2.vat.clips.map(c=>[c.name,c]));
// Source phase comes from the existing authoritative action selector. Keep one-shot endpoint exact.
export function variantClip(clip,legacyClips){
  const name=legacyClips.find(c=>c.start===clip[0])?.name;
  // V34 礼拜（amzzoo/temple#246）：原来的人物一段是一拜、已经按第几拜循环，V4.1 的一拜照同一个进度播（不再自己重复）
  const v34=name==='worshipV34';
  const c=byName.get(name==='idleV6'?'idle':v34?'worship':name)??byName.get('idle');
  let phase=Math.max(0,Math.min(1,clip[2]/clip[1]));
  // 旧的礼拜片段是三拜；V4.1 的 worship 片段只有一拜，在同一段时间里播三遍（#354）
  const reps=v34?1:REPEAT[c.name]??1;if(reps>1&&phase<1)phase=(phase*reps)%1;
  return [c.start,c.frames,phase*(c.oneShot?c.frames-1:c.frames)];
}
