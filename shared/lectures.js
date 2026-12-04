// 讲经节目与排播：纯函数，不读本机时区、不改变 Room 或浏览器时钟。
export const DAY_MS = 86400000;
export const LECTURE_DEFAULTS = Object.freeze({ enabled: 1, hourUtc: 12, minuteUtc: 0, mode: 0, dais: 1 });
// 露天说法场的佛号、咒语（#76 维护者 2026-12-04 11:10）：后台 lecture.dais 选第几个（0 关闭、1 阿弥陀佛佛号、2 楞严咒），
// 不再和主堂共用节目。节目单里 hall: 'dais' 加 chant 的那几段就是素材；选了却没有素材 = 门牌"筹备中"、不播（不拿别的顶替）
export const DAIS_CHANTS = Object.freeze(['', 'amitabha', 'shurangama']);
export const CHANT_NAMES = Object.freeze({ amitabha: '阿弥陀佛佛号', shurangama: '楞严咒' });
const TYPES = { audio: ['mp3', 'm4a', 'ogg', 'opus', 'wav'], video: ['mp4', 'webm'] };
const fail = (message) => { throw new Error('讲经节目单：' + message); };
// 分堂（#76 P2）：节目、外部链接可以带 hall（播放地点的 id：lecture1–lecture4、dais）；不带的照旧属于"主堂"（编号最小的讲堂 + 露天说法场）
const HALL_ID = /^[a-zA-Z0-9_-]{1,40}$/;
const hallOf = (x) => { if (x.hall === undefined) return {}; if (typeof x.hall !== 'string' || !HALL_ID.test(x.hall)) fail('讲堂编号不对'); return { hall: x.hall }; };
const chantOf = (e) => { if (e.chant === undefined) return {}; if (!DAIS_CHANTS.includes(e.chant) || !e.chant || e.hall !== 'dais') fail('佛号、咒语只能是 ' + DAIS_CHANTS.filter(Boolean).join('、') + '，而且 hall 要是 dais'); return { chant: e.chant }; };
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function normalizeProgram(raw) {
  if (!raw || raw.version !== 1 || !Array.isArray(raw.episodes)) fail('格式或版本不支持');
  const firstDay = raw.firstDay || '2026-01-01';
  const epoch = Date.parse(firstDay + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(firstDay) || !Number.isFinite(epoch) || new Date(epoch).toISOString().slice(0, 10) !== firstDay) fail('起始日期不对');
  const ids = new Set();
  const episodes = raw.episodes.map((e) => {
    if (!e || typeof e.id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(e.id) || ids.has(e.id)) fail('节目编号不对或重复');
    ids.add(e.id);
    if (!Object.prototype.hasOwnProperty.call(TYPES, e.kind) || typeof e.title !== 'string' || !e.title.trim() || !Number.isFinite(e.duration) || e.duration <= 0) fail('标题、类型或时长不对');
    let ext, src;
    if (typeof e.file === 'string') {
      if (e.file.startsWith('/') || /[\\\0]/.test(e.file) || e.file.split('/').some(p => !p || p === '.' || p === '..')) fail('素材路径不对');
      ext = e.file.split('.').pop().toLowerCase();
      src = `/lecture-media/${e.id}.${ext}`;
    } else if (typeof e.src === 'string') {
      ext = e.src.split('.').pop(); src = e.src;
      if (src !== `/lecture-media/${e.id}.${ext}`) fail('播放地址不对');
    } else fail('缺少素材文件');
    if (!TYPES[e.kind].includes(ext)) fail('素材类型不支持');
    if (e.cues !== undefined && !Array.isArray(e.cues)) fail('字幕格式不对');
    const cues = (e.cues || []).map(c => {
      if (!c || typeof c.text !== 'string' || !Number.isFinite(c.start) || !Number.isFinite(c.end) || c.start < 0 || c.end <= c.start || c.end > e.duration) fail('字幕时间不对');
      return { start: c.start, end: c.end, text: c.text };
    }).sort((a,b) => a.start-b.start);
    for (let i=1;i<cues.length;i++) if (cues[i].start < cues[i-1].end) fail('字幕重叠');
    return { id:e.id, kind:e.kind, title:e.title.trim(), speaker:typeof e.speaker === 'string' ? e.speaker : '', source:typeof e.source === 'string' ? e.source : '', duration:e.duration, src, ...(e.file ? {file:e.file} : {}), ...hallOf(e), ...chantOf(e), cues };
  });
  // 外部收听（#76 维护者 2026-12-01：没有明确授权转载的开示，先只放外链、不抓取转存）：只收 https、最多 20 条，浏览器新分页打开，不预载、不嵌入
  if (raw.links !== undefined && !Array.isArray(raw.links)) fail('外部链接格式不对');
  const links = (raw.links || []).slice(0, 20).map((l) => {
    if (!l || typeof l.title !== 'string' || !l.title.trim() || l.title.length > 80 || typeof l.url !== 'string' || l.url.length > 300 || !/^https:\/\/[^\s"'<>]+$/.test(l.url)) fail('外部链接不对');
    let host; try { host = new URL(l.url).host; } catch { fail('外部链接不对'); }
    return { title: l.title.trim(), url: l.url, host, speaker: typeof l.speaker === 'string' ? l.speaker.slice(0, 80) : '', source: typeof l.source === 'string' ? l.source.slice(0, 200) : '', ...hallOf(l) };
  });
  // 门牌（#76 P2）：halls[地点 id] = { name 堂名, speaker 讲者或主题, lang 语言 }；只是门口牌匾上的字，有没有节目照 episodes / links 算
  if (raw.halls !== undefined && (!raw.halls || typeof raw.halls !== 'object' || Array.isArray(raw.halls))) fail('门牌格式不对');
  const halls = {};
  for (const [id, h] of Object.entries(raw.halls || {}).slice(0, 20)) {
    if (!HALL_ID.test(id) || !h || typeof h !== 'object') fail('门牌格式不对');
    const name = text(h.name, 40); if (!name) fail('门牌缺少堂名');
    halls[id] = { name, speaker: text(h.speaker, 80), lang: text(h.lang, 20) };
  }
  return { version:1, firstDay, episodes, ...(links.length ? { links } : {}), ...(Object.keys(halls).length ? { halls } : {}) };
}

export function playingAt(serverNow, program, cfg = {}) {
  if (!program?.episodes?.length) return { state:'empty' };
  const enabled = cfg['lecture.enabled'] ?? LECTURE_DEFAULTS.enabled;
  if (!enabled) return { state:'disabled' };
  if (program.loop) return loopAt(serverNow, program);
  const h = cfg['lecture.hourUtc'] ?? LECTURE_DEFAULTS.hourUtc, m = cfg['lecture.minuteUtc'] ?? LECTURE_DEFAULTS.minuteUtc;
  const mode = cfg['lecture.mode'] ?? LECTURE_DEFAULTS.mode;
  if (!Number.isFinite(serverNow) || !Number.isInteger(h) || h<0 || h>23 || !Number.isInteger(m) || m<0 || m>59 || (mode!==0 && mode!==1)) return { state:'invalid' };
  const offset = (h*60+m)*60000, first = Date.parse(program.firstDay+'T00:00:00Z')+offset;
  if (!Number.isFinite(first)) return { state:'invalid' };
  if (serverNow < first) return { state:'waiting', nextAt:first };
  const day = Math.floor((serverNow-first)/DAY_MS), startAt=first+day*DAY_MS, nextAt=startAt+DAY_MS;
  const episode=program.episodes[day%program.episodes.length], elapsed=(serverNow-startAt)/1000;
  if (mode===0 && elapsed>=episode.duration) return { state:'waiting', nextAt };
  const position=mode===1 ? elapsed%episode.duration : elapsed;
  return { state:'playing', episode, position, startAt, nextAt, cycle:mode===1 ? Math.floor(elapsed/episode.duration) : 0 };
}

// 佛号、咒语（programFor 给的 loop: true）：整天循环，不看每天开播时间、排播方式。从 firstDay 00:00 UTC 起照服务器时钟一段接一段，
// 所有人同一段、同一进度；几段就轮着放（一轮 = 全部时长加起来）
function loopAt(serverNow, program) {
  const epoch = Date.parse(program.firstDay + 'T00:00:00Z'), total = program.episodes.reduce((n, e) => n + e.duration, 0);
  if (!Number.isFinite(serverNow) || !Number.isFinite(epoch) || !(total > 0)) return { state:'invalid' };
  if (serverNow < epoch) return { state:'waiting', nextAt:epoch };
  const elapsed = (serverNow - epoch) / 1000, cycle = Math.floor(elapsed / total);
  let t = elapsed - cycle * total;
  for (const episode of program.episodes) {
    if (t < episode.duration) { const startAt = serverNow - t * 1000; return { state:'playing', episode, position:t, startAt, nextAt:startAt + episode.duration * 1000, cycle }; }
    t -= episode.duration;
  }
  const episode = program.episodes.at(-1); // 浮点误差落在最后：当作最后一段的结尾
  return { state:'playing', episode, position:episode.duration, startAt:serverNow - episode.duration * 1000, nextAt:serverNow, cycle };
}

export function captionAt(episode, position) {
  const cues=episode?.cues || []; let lo=0,hi=cues.length-1;
  while(lo<=hi){const mid=(lo+hi)>>1,c=cues[mid];if(position<c.start)hi=mid-1;else if(position>=c.end)lo=mid+1;else return c.text;}
  return '';
}

// 听感只消费地图描述；不会改变权威区域、身份或在场人数。
// 自然空间听感（#76 维护者 2026-12-01 09:39）：走近才听得到、离开就是真正的 0，不加全寺的背景声。
// - 室内讲堂（有门）：在讲堂里 1；门外照离门的距离渐弱，LECTURE_DOOR_M 米外 0。只在门口渐弱：隔着墙不漏音
// - 露天说法场（没有门的范围）：在听众范围里 1；出了范围照离边的距离渐弱，LECTURE_EDGE_M 米外 0
// - 没有范围的旧地点：12 米内 1，再 16 米渐弱到 0
export const LECTURE_DOOR_M = 5, LECTURE_EDGE_M = 8;
const inPoly = (x, z, poly) => { let inside = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) inside = !inside; } return inside; };
const edgeDist = (x, z, poly) => { let best = Infinity; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, az] = poly[j], [bx, bz] = poly[i], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, u = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0; best = Math.min(best, Math.hypot(x - ax - u * dx, z - az - u * dz)); } return best; };
export function lectureGain(position, places) {
  if(!position||!Number.isFinite(position.x)||!Number.isFinite(position.z))return 0;
  let gain=0;
  for(const p of places){
    if(Array.isArray(p.poly)&&p.poly.length>=3){
      if(inPoly(position.x,position.z,p.poly))return 1;
      const d=p.door?Math.hypot(position.x-p.door.x,position.z-p.door.z):edgeDist(position.x,position.z,p.poly), reach=p.door?LECTURE_DOOR_M:LECTURE_EDGE_M;
      gain=Math.max(gain,Math.max(0,1-d/reach));
    }else{
      const d=Math.hypot(position.x-p.x,position.z-p.z);
      gain=Math.max(gain,d<12?1:Math.max(0,1-(d-12)/16));
    }
  }
  return gain;
}

// 播放地点：每间室内讲堂各一个（#76 P2，维护者 2026-12-01「按讲堂分内容」），加上露天说法场（WORLD.blocks.dais）。
// main：主堂（编号最小的讲堂）：不带 hall 的节目在这里播。露天说法场（chant）原来也是主堂，#76 维护者 2026-12-04 起改放佛号、咒语，自己选、自己排。
// 只是画面和音量：不改服务器的区域、身份、人数；浏览器只放一路声音（离得最近、有节目的那一处），地点再多也不多下载。
const lectureNo = (id) => { const m = /^lecture(\d+)$/.exec(id); return m ? +m[1] : Infinity; };
export const DAIS_TOP = 0.88; // 说法场讲座的高度（temple.js 的 platform(0.8)：0.8 的台子 + 0.08 的台面）
// 露天说法场：讲经人物站在讲座上面向南边的听众（+z），不放幕布；听讲的范围是讲座前面到说法场（zones.assembly）的南边
function daisPlace(world) {
  const b = world.blocks?.dais; if (!b) return [];
  const xs = b.map((p) => p[0]), zs = b.map((p) => p[1]), a = world.zones?.assembly;
  const x0 = Math.min(a?.x0 ?? Infinity, Math.min(...xs) - 6), x1 = Math.max(a?.x1 ?? -Infinity, Math.max(...xs) + 6);
  const z0 = Math.min(...zs) - 1, z1 = Math.max(a?.z1 ?? -Infinity, Math.max(...zs) + 12);
  return [{ id: 'dais', poly: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2, y: DAIS_TOP, yaw: 0, builtInPlatform: true, screen: false }];
}
// 优先使用区域显式锚点；现地图由讲坛占地与门朝向定位，不在大殿佛座上放录播人物。
export function lecturePlaces(world) {
  if (world.regions) return [...lectureRooms(world).sort((a, b) => lectureNo(a.id) - lectureNo(b.id)).map((p, i) => ({ ...p, main: i === 0 })), ...daisPlace(world).map((p) => ({ ...p, main: false, chant: true }))];
  const xs=world.walk.map(p=>p[0]),zs=world.walk.map(p=>p[1]);
  return [{id:'hall',x:(Math.min(...xs)+Math.max(...xs))/2,z:Math.min(...zs)-0.7,y:0,yaw:0}];
}
function lectureRooms(world) {
  return Object.entries(world.regions).flatMap(([id,r])=>{
    if(r.lecture&&Number.isFinite(r.lecture.x)&&Number.isFinite(r.lecture.z))return [{id,poly:r.poly,door:r.door,...r.lecture,builtInPlatform:!!world.blocks?.[`${id}Seat`]}];
    const seat=world.blocks?.[`${id}Seat`],door=r.door;
    if(!seat||!door)return [];
    return [{id,poly:r.poly,door,x:seat.reduce((n,p)=>n+p[0],0)/seat.length,z:seat.reduce((n,p)=>n+p[1],0)/seat.length,
      y:0.7,yaw:Math.atan2(door.nx,door.nz),builtInPlatform:true}];
  });
}

// 一处地点的节目单（#76 P2）：hall 是这处的，或不带 hall 而这处是主堂。格式和 normalizeProgram 的结果一样，playingAt 直接用。
// 露天说法场（place.chant）：只放后台 lecture.dais 选的那种佛号、咒语（cfg 没给照默认），整天循环（loop）；讲经的节目不在这里播
export function programFor(program, place, cfg = {}) {
  if (!program || !place) return null;
  if (place.chant) {
    const want = DAIS_CHANTS[cfg['lecture.dais'] ?? LECTURE_DEFAULTS.dais] || '';
    const episodes = want ? (program.episodes || []).filter((e) => e.hall === place.id && e.chant === want) : [];
    return { version: 1, firstDay: program.firstDay, episodes, loop: true };
  }
  const mine = (x) => (x.chant ? false : x.hall ? x.hall === place.id : !!place.main);
  const episodes = (program.episodes || []).filter(mine), links = (program.links || []).filter(mine);
  return { version: 1, firstDay: program.firstDay, episodes, ...(links.length ? { links } : {}) };
}
// 后台用（#76）：每种佛号、咒语实际有几段素材、共几秒（没有 = 未就绪）
export function chantStatus(program) {
  return Object.fromEntries(DAIS_CHANTS.filter(Boolean).map((c) => { const eps = (program?.episodes || []).filter((e) => e.chant === c); return [c, { name: CHANT_NAMES[c], count: eps.length, seconds: eps.reduce((n, e) => n + e.duration, 0), titles: eps.map((e) => e.title) }]; }));
}
// 门牌（#76 P2 维护者 12:43 第 4 点）：堂名、讲者或主题、语言；没有节目、也没有外部链接就是"筹备中"（ready: false），不误标已上线。
// name 空：画面用"讲堂 N"之类的通称；speaker 空就用这处第一集的讲者。
export function hallSign(program, place, cfg = {}) {
  const own = programFor(program, place, cfg) || { episodes: [] }, h = program?.halls?.[place?.id] || {};
  return { id: place?.id, name: h.name || '', speaker: h.speaker || own.episodes[0]?.speaker || '', lang: h.lang || '', ready: own.episodes.length > 0 || !!own.links?.length };
}
