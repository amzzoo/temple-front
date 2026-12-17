// 静山寺 · 入口：连线、界面、动作。
// 诚实原则：① 生产环境里，画面上的每位访客都对应一个真实连线（寺里的成年僧人是 NPC，不是访客）；演示模式只能显式打开，并一直显示横幅。
//           ② 连不上时不画别人、不显示人数。③ 所有"成功"提示都等服务器确认后才出现。
import { PROTOCOL, ACTIONS, SEATS, WORLD, setWorld, WORSHIP_BOW_MS, WORSHIP_BOWS } from './shared/rules.js';
import { I18N, LANGS, CJK, detectLang, translator, personName, dayRows, glueNumbers } from './i18n.js';
import { Sound } from './audio.js';
import { createLecturePlayer } from './lecture.js';
import { createScene3D, createInert, webglOK } from './scene3d/index.js';
import { createWalker, afterReject } from './walk.js';
import { circuitPoints, lapRoute } from './scene3d/circuit.js';
import { STEER_KEYS, steerDir, farthest } from './steer.js';
import { createConn, medOnSnapshot, createEntryTiming } from './conn.js';
import { setCool as markCool, coolLeft, recool } from './cooldown.js';
import { reloadedFor, markReload, clearReload } from './reload-mark.js';
import { planReload, saveMed, loadMed, ownPrefix, createVersionWatch } from './reload-mark.js'; // #330：协议升级时自己重载（放在已有的档里，私有侧的路由表不用改）
import { watchState, watchOn, helloOf, enterOf, wqKind, waitMsg, unwaitMsg, adoptHashBadge, dropBadge, helloToSend, badgeKey } from './watch.js';
import { nextDelay, isStale, toSnapshot, fetchTimeout, snapshotAge, leaseDelay, leaseKind, leaseCancel } from './httpwatch.js';
import { applyCrowd } from './shared/crowd.js';
import { mountEffectsPanel } from './scene3d/effects-panel.js';
import { pileOffset } from './scene3d/sweep.js';
import { createEnvironment, formatHour, MIST_AMOUNT } from './scene3d/environment.js';
import { parseCommand, keyMap, setKey, singlePress, actionForKey, aliases, COMMANDS } from './commands.js';
import { isMonkCushion, monkIndex, monksAt, MONKS } from './shared/monks.js';
import { posAt, approachPerson, regionAt, doorNear, walkable, findPath } from './shared/room.js';

// 入寺各阶段的时间（amzzoo/temple#588）：入寺 15 秒还没拿到快照，就在 Console 印一行 [jingshan entry slow]（只印、不送服务器）。
// 印的时候才看 env，那时下面的 S、conn 早就有了
const entryTiming = createEntryTiming({ env: () => ({ status: S.status, banner: bannerKey || '-', online: navigator.onLine, hidden: document.hidden,
  net: navigator.connection?.effectiveType || '-', tries: conn.reconnects, P: ownPrefix(import.meta.url) || '-' }) });
entryTiming.mark('app');
const $ = (s) => document.querySelector(s);
const qp = new URLSearchParams(location.search);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 隐私模式等 */ } },
};
function sessionToken() {
  const make = () => { const a = new Uint8Array(18); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  try { let t = sessionStorage.getItem('js_token'); if (!t) { t = make(); sessionStorage.setItem('js_token', t); } return t; } catch { return make(); }
}

// ---------- 语言 ----------
let LANG = detectLang(store.get('js_lang', null));
let t = translator(LANG);
let loadStage=0, sceneEntered=false, firstFrameMs=0;
let detailLoad={done:0,total:1,paused:false,failed:0,pausable:false};
let warmState='';
function renderLoading() {
  const ready=loadStage===3,pending=detailLoad.done<detailLoad.total;
  $('#introLoad').hidden=loadStage<0;
  $('#introLoadBar').max=3;
  $('#introLoadBar').value=Math.max(0,loadStage);
  $('#introLoadLabel').textContent=t(['load_map','load_geometry','load_frame','load_ready'][loadStage]||'load_map');
  $('#enter').disabled=!ready;
  const key=pending
    ? detailLoad.paused ? 'load_paused' : detailLoad.waiting ? 'load_'+detailLoad.waiting : 'load_details'
    : detailLoad.failed ? 'load_partial' : 'load_complete';
  const detailText=t(key,{n:detailLoad.done,m:detailLoad.total});
  $('#detailNotice').hidden=!ready||!sceneEntered||!pending;
  $('#detailNotice').textContent=detailText;
  $('#sceneLoadLabel').textContent=detailText;
  $('#sceneLoadBar').max=detailLoad.total;
  $('#sceneLoadBar').value=detailLoad.done;
  const geometry=detailLoad.geometry,geometryLabel=$('#sceneGeometryLabel');
  geometryLabel.hidden=!geometry?.total;
  if(geometry?.total)geometryLabel.textContent=t('load_geometry_jobs',{
    n:geometry.done,m:geometry.total,a:geometry.sources.archive,b:geometry.sources.cache,w:geometry.sources.worker,h:geometry.sources.main,
  });
  const missing=$('#sceneMissingMaps');
  missing.hidden=!detailLoad.missing?.length;
  if(!missing.hidden)missing.textContent=t('load_missingMaps',{names:detailLoad.missing.join(', ')});
  const button=$('#sceneLoadPause');
  button.hidden=!pending||!detailLoad.pausable;
  button.textContent=t(detailLoad.paused?'load_resume':'load_pause');
  $('#scenePrewarm').disabled=!ready||pending||warmState==='warming'||!scene.prewarm;
  $('#scenePrewarmStatus').textContent=warmState?t('load_'+warmState):'';
}
$('#enter').textContent=t('enter');
renderLoading();

// ---------- 状态 ----------
// status: idle（未入寺） connecting live offline demo stopped
const NIGHT_MINUTES = 5; // 夜晚几分钟过完（temple-front#146）：后台没有送 night.minutes 时用这个
const W = watchState(); // 观礼（#116）：还没真的入寺、连上时要观礼
const S = { crowd: { s: 2, cells: new Map() }, me: null, people: new Map(), offerings: { incense: [], lamp: [] }, garden: null, leaves: null, offset: 0, status: 'idle', map: 'nalanda', nightMinutes: NIGHT_MINUTES, mistAmount: MIST_AMOUNT, lampAmount: 1 }; // map：画面现在是哪一张地图（#414），快照的 map 不一样就换
let stopWorshipSound = null; // 自己三拜的磬声：Sound.worship 回传的停止函数（#246；放在前面，setStatus 早早就会用到）
let framed = false; try { framed = window.top !== window.self; } catch { framed = true; }
const RENDER_TEST=qp.has('render-test');
const DEMO = RENDER_TEST || qp.has('demo') || framed;
const lowPower = (navigator.hardwareConcurrency || 8) <= 4;
const environment = createEnvironment({ initialHour: qp.get('hour'), initialWeather: qp.get('weather'), nightMinutes: () => S.nightMinutes });
const hourNow = () => environment.hour();
const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
function shichen(h) {
  const i = h < 4 ? 0 : h < 5 ? 1 : h < 7 ? 2 : h < 11 ? 3 : h < 13 ? 4 : h < 17 ? 5 : h < 19 ? 6 : h < 23 ? 7 : 8;
  return t('sc', { z: ZHI[Math.floor(((h + 1) % 24) / 2)], d: I18N[LANG].parts[i] });
}

const Sel = { p: null };
const SS = (() => { try { return sessionStorage; } catch { return null; } })(); // #330
const Med = { on: false, id: null, end: 0, mins: 0, timer: 0, lock: null, bows: 0, standMove: null, pending: 0, cushion: null }; // standMove：静坐中送出、还没被服务器接受的那一步（#58）
// pending：选了时长、已经送出 state、还在等服务器确认的分钟数（#344：服务器 ok 了才开始计时，蒲团被抢了 no:taken 如实说）；cushion：正要去坐的蒲团
// 3D 画面（#30）。浏览器不支持 WebGL 就不画，入寺画面如实请访客换浏览器（不进寺、不连线）
// 建画面失败（例如显卡驱动拒绝建立 WebGL 2）也一样：如实提示，不让整个页面停住
const sceneOpts = {
  S, hour: hourNow, birdsNear: (near, dn, bells = 0) => { Sound.near = near; Sound.bells = bells; Sound.sitting = !!Med.on; if (dn) { Sound.day = dn.day; Sound.night = dn.night; } }, // #382：画面告诉声音鸟多近、白天还是夜里
  weather: () => environment.weather, label: (k) => t(k), selected: () => Sel.p, lowPower,
  circling: () => walker.tag() === 'circuit', // 正在绕塔：镜头跟着绕（#360）
  onLoad(load){detailLoad=load;renderLoading();},
  onFirstFrame(){
    firstFrameMs=performance.mark('temple-first-frame').startTime;
    loadStage=3;
    entryTiming.mark('stage3');
    renderLoading();
    if(qp.has('enter'))enterTemple(true);
  },
  fps: () => (Med.on ? 10 : 30),
  // 点地面（拖动镜头不算，#45）：收起名牌，走过去；正在追人鞠躬的话，新的走路取代它
  walkTo: (p) => {
    hidePop();
    // 礼拜中点地面 = 中断礼拜走过去（#246）：第一段带旗标，服务器接受了才结束；被拒绝就照样拜
    walker.to(p, null, (r) => { if (r !== 'rate' && r !== 'worship') toast(t(r === 'offline' ? 'offline_act' : 'blocked')); },
      { interruptWorship: isWorshiping(S.people.get(S.me)) });
  },
  // 点到一个人（拖动镜头不算）：打开他的名牌（可以鞠躬）；点到自己就说明这是自己
  tapPerson: (p) => { if (p.id === S.me) { hidePop(); if (p.sitting) toast(t('my_cushion')); return; } select(p, false); }, // 自己：坐在蒲团上才说「这是你的蒲团」（#360：站着点到自己不再误报）
  // 点到香炉、钟、灯台（拖动镜头不算）：和按动作栏一样，走过去再做
  tapObject: (a) => { hidePop(); if (WORLD.objects[a]?.to) return goTap(a); if (/^plot\d+$/.test(a)) return tend(Number(a.slice(4))); if (a === 'tank') return tankTap(); if (a === 'well') return wellTap(); if (a === 'brickpile' || a === 'bricksite') return brickTap(a); if (/^leaf\d+$/.test(a)) return sweepAt(Number(a.slice(4))); if (a === 'circuit') return circuitTap(); Act[a]?.(); }, // 菜园的土畦、水缸（#366）、水井（#369）
  // 点到蒲团（#344）：看得到有人坐着就说有人（最后由服务器裁决）；不然走到蒲团正上方，到了再选静坐时长
  // 点到佛前礼拜垫（#359）：看得到有人正在那个垫子上拜就说有人（最后由服务器裁决）；不然走到垫子正上方，到了就礼拜（佛像不能点）
  tapMat: (m) => {
    hidePop();
    if (!canAct()) return toast(t('offline_act'));
    const now = Date.now(), mine = S.people.get(S.me);
    if (isWorshiping(mine)) return;
    const on = (q) => Math.round(q.x * 100) === Math.round(m.x * 100) && Math.round(q.z * 100) === Math.round(m.z * 100);
    for (const p of S.people.values()) if (p.id !== S.me && !p.leaving && isWorshiping(p) && on(posAt(p, now))) return toast(t('mat_taken'));
    const at = mine && posAt(mine, now);
    if (at && on(at) && !Math.hypot(mine.dx - at.x, mine.dz - at.z)) return doAct('worship');
    walker.to({ x: m.x, z: m.z }, () => doAct('worship'), (r) => { if (r !== 'rate' && r !== 'worship') toast(t(r === 'offline' ? 'offline_act' : 'blocked')); });
  },
  tapCushion: (c) => {
    hidePop();
    if (!canAct()) return toast(t('offline_act'));
    if (isWorshiping(S.people.get(S.me))) return;
    if (isMonkCushion(WORLD, c.key)) return toast(t('monk_cushion')); // 留给寺里僧人的坐垫（temple-front#146）：先说，不用走过去才知道
    const now = Date.now();
    const mine = S.people.get(S.me), at = mine && posAt(mine, now);
    if (Med.on && at && Math.round(at.x * 100) === Math.round(c.x * 100) && Math.round(at.z * 100) === Math.round(c.z * 100)) return toast(t('my_cushion'));
    for (const p of S.people.values()) {
      if (p.id === S.me || p.leaving || !p.sitting) continue;
      const q = posAt(p, now); if (Math.round(q.x * 100) === Math.round(c.x * 100) && Math.round(q.z * 100) === Math.round(c.z * 100)) return toast(t('cushion_taken'));
    }
    const arrive = () => { Med.cushion = c; if (!Med.on) openOv('#ovSit'); };
    if (at && Math.hypot(at.x - c.x, at.z - c.z) < 0.005 && !Math.hypot(mine.dx - at.x, mine.dz - at.z)) return arrive();
    walker.to({ x: c.x, z: c.z }, arrive, (r) => { if (r !== 'rate' && r !== 'worship') toast(t(r === 'offline' ? 'offline_act' : 'blocked')); });
  },
};
// 院落数（#73，后台设定 courts）：先跟服务器拿画面要用的设定，照它换地图，再建 3D 画面。
// 拿不到（例如没有服务器的演示页、3 秒没回音）就用默认的地图；之后快照的 cfg 不一样，会重新载入一次（见 handle 的 snapshot）
const BOOT_CFG = await fetch('/cfg.json', { cache: 'no-store', signal: AbortSignal.timeout?.(3000) }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
if (Number.isInteger(BOOT_CFG.courts) && BOOT_CFG.courts !== WORLD.courts) setWorld({ courts: BOOT_CFG.courts });
entryTiming.mark('cfg');
let renderTestCounts=[];
if(RENDER_TEST){
  try{
    const {createRenderTest,TEST_COUNTS,testCrowdOptions}=await import('./scene3d/render-test.js');
    const crowd=testCrowdOptions(qp); // ?render-test&crowd=N：模拟的远处人群（#333），只在这个浏览器
    sceneOpts.renderTest=createRenderTest(WORLD,{crowd:crowd.n,crowdAct:crowd.act});
    renderTestCounts=TEST_COUNTS;
  }catch(error){console.error('[render test]',error);}
}
loadStage=1;
entryTiming.mark('stage1');
renderLoading();
// Let the loading status paint before the synchronous base scene is built.
if(!document.hidden)await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
let scene3d = null;
try { if (webglOK()) scene3d = createScene3D($('#scene'), sceneOpts); } catch (e) { console.error('[3d]', e); }
const NO3D = !scene3d;
loadStage=NO3D?-1:2;
entryTiming.mark('stage2');
renderLoading();
let scene = scene3d || createInert(); // let：换地图（#414）时 rebuildScene 换成新的画面
const demoBanner=RENDER_TEST?(scene.renderTest?'test_banner':'test_unavailable'):'demo_banner';
let effectsPanel = scene.effects ? mountEffectsPanel($('#effectsPanel'),scene.effects,(key)=>t(key)) : null;
// 同一条连线上把 3D 画面拆掉、在同一个 renderer 上建新的（#414 换地图）：入寺的状态（FX）照抄过去，画面参数面板重新接上。
// 回传花了几毫秒。现在只有 ?debug 的测试用；换地图（#414 第 4b 步）收到别的地图的快照时会先 setWorld 再叫它
function rebuildScene() {
  if (!scene3d) return null;
  const t0 = performance.now(), fx = { ...scene.FX }, renderer = scene3d.renderer;
  scene3d.dispose();
  scene3d = createScene3D($('#scene'), { ...sceneOpts, renderer });
  scene = scene3d; Object.assign(scene.FX, fx); $('#scene').style.cursor = 'default'; // 换了地图：滑鼠下一次动时再照新画面算手指
  effectsPanel?.dispose(); effectsPanel = scene.effects ? mountEffectsPanel($('#effectsPanel'), scene.effects, (key) => t(key)) : null;
  return Math.round(performance.now() - t0);
}
const canAct = () => S.status === 'live' || S.status === 'demo';

// ---------- 提示与横幅 ----------
let toastTimer = 0;
function toast(text, ms = 3200, btn) {
  $('#toastTxt').textContent = text;
  const b = $('#toastBtn');
  if (btn) { b.hidden = false; b.textContent = btn.label; b.onclick = () => { btn.fn(); $('#toast').classList.remove('on'); }; } else b.hidden = true;
  $('#toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('on'), ms);
}
let bannerKey = null, bannerBtn = null, bannerVars = null, bannerBtn2 = null;
// 后台设定（#20）：服务器在快照里给的 cfg（座位数、冷却、鞠躬距离）。没有就用规则表的默认值（例如演示模式）
const WATCH_VOLUME = 0.6; // 观礼时讲堂录播的音量（没有自己的位置，不照距离算）
// 后台「寺院」那一组管的画面（temple-front#146）：夜晚几分钟过完、雾多浓、晚上灯多亮；没有送就用默认值
function cfgScene(c) {
  const num = (k, d) => (Number.isFinite(c[k]) && c[k] >= 0 ? c[k] : d);
  S.nightMinutes = num('night.minutes', NIGHT_MINUTES); S.mistAmount = num('scene.mist', MIST_AMOUNT); S.lampAmount = num('scene.lamps', 1);
}
let CFG = BOOT_CFG && typeof BOOT_CFG === 'object' ? BOOT_CFG : {}; // 先用 /cfg.json 的（收到快照前的横幅，例如"寺中已满（N 人）"，也照后台的座位数），快照的 cfg 再覆盖
S.avatars = CFG.avatars; cfgScene(CFG); // 人物外观用几款（#168）：画面照 S.avatars 选，后台改了经 cfg 跟着换（setCfg）
const lecture = createLecturePlayer({
  root: $('#lecturePanel'), media: $('#lectureMedia'), listenButton: $('#btnListen'), /* 顶部的耳机图标（#76） */ t: (key, values) => t(key, values),
  now: () => Date.now() + S.offset, config: () => CFG, connected: () => canAct() || S.status === 'watch', entered: () => scene.FX.entered,
  muted: () => !Sound.on,
  volume: () => { if (S.status === 'watch') return 0; const p = S.people.get(S.me); return scene.lectureVolume?.(p ? posAt(p, Date.now()) : null) || 0; }, // 离讲堂、露天说法场多近：> 0 才显示"开始听"；按了以后照它定音量（#76 P1）
  place: () => { const p = S.people.get(S.me); return p ? scene.lecturePlace?.(posAt(p, Date.now())) || null : null; }, places: () => scene.lecturePlaces || [], // 离得最近的那间讲堂（#76 P2）
  positionless: () => S.status === 'watch', manualVolume: WATCH_VOLUME, // 观礼的人没有自己的位置：不自动播放，自己按"开始听"才用固定音量听（#76、#148 Codex P2）
  // 声音默认打开（#76 维护者 2026-12-03 23:11）：按了"停止听"记在这一页（自动重载也记得），走开再走近、换一处都不强行恢复；新开一页照默认
  optedOut: (() => { try { return SS?.getItem('js_lecture_off') === '1'; } catch { return false; } })(), remember: (off) => { if (off) SS?.setItem('js_lecture_off', '1'); else SS?.removeItem('js_lecture_off'); },
  onFrame: (frame) => { Sound.lecture = !!frame.listening; scene.setLecture?.(frame); }, // #382：讲堂在放，鸟和风铃让位
});
const cfgOf = (k, d) => (typeof CFG[k] === "number" ? CFG[k] : d);
// 换上新的设定：快照是整份替换，cfg 是合并；两条路都照新的冷却重算本地倒计时（断线期间后台改了冷却，重连的快照也要算，#155 ChatGPT）
function setCfg(next) {
  const old = CFG; CFG = next; S.avatars = next.avatars; cfgScene(next); recool(CD, old, CFG, Date.now(), (a) => ACTIONS[a]?.cooldown || 0);
  // 移动方式（amzzoo/temple#450）：服务器忙的时候暂时只能点地面走；变了如实说一声（还没进到画面里就不说，按方向键时再说）
  if (old && old !== next && (old['move.click'] === 1) !== (next['move.click'] === 1) && typeof onMoveMode === 'function') onMoveMode(next['move.click'] === 1);
}

// vars：词条里的数字（例如排队的位置），没有就是座位数（满员的提示）；btn2：第二个按钮（观礼：排队入寺 + 改看实时）
function banner(key, btn, vars, btn2) {
  bannerKey = key; bannerBtn = btn || null; bannerVars = vars || null; bannerBtn2 = btn2 || null;
  const el = $('#banner'); el.classList.toggle('on', !!key); el.classList.toggle('demo', key === 'demo_banner'||key==='test_banner');
  if (!key) return;
  $('#bannerTxt').textContent = t(key, vars || { n: cfgOf('seats', SEATS) });
  const b = $('#bannerBtn');
  if (btn) { b.hidden = false; b.textContent = t(btn.label); b.onclick = btn.fn; } else b.hidden = true;
  const b2 = $('#bannerBtn2');
  if (btn2) { b2.hidden = false; b2.textContent = t(btn2.label); b2.onclick = btn2.fn; } else b2.hidden = true;
}
// 人数用服务器给的全寺真实人数（画面上只画附近的人，人数照样是全寺的）
function updOnline() {
  let n = 0; for (const p of S.people.values()) if (!p.leaving && !p.away) n++;
  if (typeof S.count === 'number') n = S.count;
  const o = $('#online'); o.textContent = RENDER_TEST?'':S.status === 'demo' ? t('demo_count') : S.status === 'live' || S.status === 'watch' ? t('online', { n }) : ''; o.hidden = !o.textContent; // 观礼（#116）：人数照样是全寺真的人数（不含观礼的人）
  document.body.classList.toggle('off', !canAct() && S.status !== 'idle');
}
// 来访统计（temple-front#158）：看得到大家的时候才有；演示模式、旧的服务器没有，就没有。只在状态、语言变了时重写。
// 平常不显示（维护者 2026-12-17）：鼠标移到「此刻 N 人」上由 CSS 显示；触屏、键盘点它开关，点别处、按 Esc 收起
function updDay() {
  const el = $('#day'), rows = !RENDER_TEST && (S.status === 'live' || S.status === 'watch') ? dayRows(LANG, S.visits, S.dayAt) : [];
  const cell = (text, cls) => Object.assign(document.createElement('span'), { textContent: text, className: cls });
  el.replaceChildren(...rows.flatMap((r) => r.cc ? [cell(glueNumbers(r.span), 'k'), cell(glueNumbers(r.cc, true), 'cc')] : [cell(glueNumbers(r.span), 'k'), cell(glueNumbers(r.n), 'v'), cell(glueNumbers(r.stay), 'v')]), ...(rows.length ? [cell(t('day_note'), 'note')] : []));
  el.hidden = !rows.length; if (!rows.length) dayOpen(false);
}
function dayOpen(on) { $('.brand').classList.toggle('dayOn', on); }
$('#online').addEventListener('click', () => dayOpen(!$('.brand').classList.contains('dayOn')));
document.addEventListener('pointerdown', (e) => { if (!$('.brand').contains(e.target)) dayOpen(false); }, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') dayOpen(false); });
$('.brand').addEventListener('focusout', (e) => { if (e.relatedTarget && !$('.brand').contains(e.relatedTarget)) dayOpen(false); }); // 键盘 Tab 走开就收起
function setStatus(s) { S.status = s; updOnline(); updDay(); if (s !== 'live' && s !== 'demo') { $('#scene').style.cursor = 'default'; hidePop(); Med.pending = 0; Med.cushion = null; endWorshipSound(); } lecture.update(); } // 断线：等确认的坐下作废（重连后照常再选）；余下的磬声不敲（重连后照快照的进度再排）

// ---------- 冷却显示（以服务器为准，本地只是提示） ----------
const CD = {};
const cool = (a) => coolLeft(CD, a, Date.now());
const cdOf = (a) => cfgOf(`${a}.cooldown`, ACTIONS[a]?.cooldown || 0);
// 自己送出：从现在开始算；服务器说还要等 wait：推回服务器认为的开始（public/cooldown.js，后台改了冷却会照开始的时间重算）
function setCool(a, ms, fromServer = false) { const now = Date.now(), cd = cdOf(a); if (fromServer) markCool(CD, a, now + ms - cd, cd, now); else markCool(CD, a, now, ms, now); }
setInterval(() => {
  document.querySelectorAll('#bar button').forEach((b) => {
    const a = b.dataset.act, left = cool(a);
    b.style.setProperty('--p', left ? (left / CD[a].dur).toFixed(3) : '0'); // 魔兽式的扇形遮罩：剩下的比例（ARCHITECTURE §4）
    b.classList.toggle('wait', !!left || (a === 'worship' && isWorshiping(S.people.get(S.me)))); // 还在三拜：冷却过了也不能重开（#246）
    const near = ACTIONS[a]?.near; b.hidden = !!(near && !WORLD.objects[near]); // 这张地图没有那个物件（竹林精舍没有香炉、钟、灯台，#414）就不放那个按钮
  });
}, 200);
const SLOW = { incense: 'slow_incense', bell: 'slow_bell', worship: 'slow_worship', lamp: 'slow_lamp' };
const REASON = {
  cooldown: (a) => SLOW[a] || 'slow_wait', worship: () => 'slow_worship', room: () => 'slow_bell', target: () => 'gone', pair: () => 'pair_bow',
  mine: (a) => 'mine_' + a, full: (a) => 'full_' + a, far: () => 'far', taken: (a) => (a === 'worship' ? 'mat_taken' : 'cushion_taken'), // 礼拜垫（#359）、蒲团（#344）有人
  monk: () => 'monk_busy', // 他在打坐、经行、走路，现在不回应（temple-front#146）
  changed: () => 'garden_changed', growing: () => 'garden_growing', dry: () => 'garden_dry', empty: (a) => (a === 'brick' ? 'brick_empty' : 'water_empty'), clean: () => 'sweep_clean', // 菜园（#366）、挑水（#369）、落叶（#368）
};

// ---------- 动作：发出请求，等服务器确认 ----------
// 上香、敲钟、点灯：先走到物件旁边（服务器检查距离），到了再请求
const walker = createWalker({ send: (m) => send(m), me: () => S.people.get(S.me) });
function walkThen(key, a) {
  if (!canAct()) return toast(t('offline_act'));
  if (cool(a)) return toast(t(SLOW[a] || 'slow_wait'));
  walker.toObject(key, () => doAct(a), (r) => { if (r !== 'rate') toast(t(r === 'offline' ? 'offline_act' : 'blocked')); });
}
function doAct(a, extra = {}) {
  if (!canAct()) return toast(t('offline_act'));
  if (a === 'worship' && isWorshiping(S.people.get(S.me))) return toast(t('slow_worship')); // 还在三拜（#246）
  if (cool(a)) return toast(t(SLOW[a] || 'slow_wait'));
  if (ACTIONS[a]?.cooldown) setCool(a, cdOf(a));
  send({ t: 'do', a, ...extra });
}
// 公共菜园（amzzoo/temple#366）：点一块土畦 → 走到旁边 → 照它此刻的样子做一下（空地播种、要浇水就浇、成熟就收），带上看到的状态 s。
// 别人刚做了（状态不一样）服务器回 changed；在长的不用走过去，直接说还要多久；结果等服务器的 ev:garden 回来才说（诚实原则 3）
const GARDEN_DUR = 2500; // 弯腰劳动的动画长度（和 shared/garden.js 的 GARDEN.dur 一样）
function plotStage(n) {
  const g = S.garden, p = g?.plots?.[n]; if (!p) return null;
  return p[0] === 2 && Date.now() + S.offset - p[1] >= g.grow ? 3 : p[0];
}
function tend(n) {
  if (!canAct()) return toast(t('offline_act'));
  const s = plotStage(n); if (s === null) return;
  if (s === 2) { const p = S.garden.plots[n]; return toast(t('garden_growing', { m: Math.max(1, Math.ceil((p[1] + S.garden.grow - Date.now() - S.offset) / 60000)) })); }
  if (s === 1 && S.garden.tank <= 0) return toast(t('garden_dry'));
  walker.toObject('plot' + n, () => { const now = plotStage(n); if (now !== null && canAct()) send({ t: 'do', a: 'garden', n, s: now }); },
    (r) => { if (r !== 'rate') toast(t(r === 'offline' ? 'offline_act' : 'blocked')); });
}
function tankInfo() { if (S.garden && canAct()) toast(t('garden_tank', { n: S.garden.tank, c: S.garden.cap })); }
// 挑水（amzzoo/temple#369）：点水井 → 走过去打两桶（挑着的话是倒回井里）；挑着水点水缸 → 走过去倒进去。挑着没挑着照服务器的 w
// 打扫落叶（amzzoo/temple#368）：点落叶堆 → 走到旁边 → 扫一下（带上看到的堆数）；扫掉一堆等服务器的 ev:sweep 才算
const SWEEP_DUR = 2500; // 扫地动画的长度（和 shared/sweep.js 的 SWEEP.dur 一样）
function leafCount(n) {
  const L = S.leaves, s = L?.spots?.[n]; if (!s) return null;
  return s[0] >= L.cap ? L.cap : Math.min(L.cap, s[0] + Math.floor(Math.max(0, Date.now() + S.offset - s[1]) / L.regrow));
}
function sweepAt(n) {
  if (!canAct()) return toast(t('offline_act'));
  if (!leafCount(n)) return toast(t('sweep_clean'));
  const done = () => { const s = leafCount(n); if (s !== null && canAct()) send({ t: 'do', a: 'sweep', n, s }); };
  const failed = (r) => { if (r !== 'rate') toast(t(r === 'offline' ? 'offline_act' : 'blocked')); };
  // 站到要扫的那一堆前面（temple-front#143）：扫把正好落在叶子上；那里站不了、走不到，就照旧走到那一处旁边
  const o = WORLD.objects['leaf' + n], p = posAt(S.people.get(S.me), Date.now()), [dx, dz] = pileOffset(leafCount(n) - 1);
  const pt = { x: Math.round((o.x + dx) * 100) / 100, z: Math.round((o.z + dz + 0.61) * 100) / 100 };
  if (walkable(pt.x, pt.z)) {
    if (Math.hypot(pt.x - p.x, pt.z - p.z) < 0.05) { walker.cancel(); return done(); }
    if (findPath(p, pt)) return walker.to(pt, done, failed);
  }
  walker.toObject('leaf' + n, done, failed);
}
// 绕塔（amzzoo/temple#360）：点佛塔西边的石板 → 选 1 / 3 / 7 圈 → 走到起点，照顺时针的路线一段一段走（每段照样等服务器确认）。
// 点别处、做别的动作、断线就停（walk.js 照旧作废这次走路），不会留下过期的移动
function circuitTap() { if (!canAct()) return toast(t('offline_act')); openOv('#ovCircuit'); }
function circuitGo(laps) {
  if (!canAct()) return toast(t('offline_act'));
  const pts = circuitPoints(WORLD); if (!pts) return toast(t('blocked'));
  toast(t('circuit_go', { n: laps }));
  walker.route([pts[0], ...lapRoute(pts, laps)], () => toast(t('circuit_done', { n: laps }), 5000),
    (r) => { if (r !== 'rate') toast(t(r === 'offline' ? 'offline_act' : 'blocked')); }, 'circuit');
}
document.querySelectorAll('#ovCircuit .chips button').forEach((b) => b.addEventListener('click', () => { closeOv('#ovCircuit'); circuitGo(Number(b.dataset.laps)); }));
// 搬砖（amzzoo/temple#367）：点砖堆 → 走过去抱一块（抱着再点砖堆是放回去）；点工地 → 走过去放下。抱没抱着、工地几块都照服务器
const holdingBrick = () => (S.people.get(S.me)?.b | 0) > 0;
// 传送（amzzoo/temple#414）：点入口的石碑 → 走到旁边 → 送 go{map}。真的换过去要等服务器回新地图的快照（诚实原则 3）；拒绝照 no{a:'go'} 的原因说
function goTap(key) {
  if (!canAct()) return toast(t('offline_act'));
  const to = WORLD.objects[key].to, place = t('map_' + to);
  walker.toObject(key, () => { if (canAct()) { send({ t: 'go', map: to }); toast(t('go_going', { place })); } }, (r) => { if (r !== 'rate') toast(t(r === 'offline' ? 'offline_act' : 'blocked')); });
}
function brickTap(key) {
  if (!canAct()) return toast(t('offline_act'));
  if (!S.bricks) return;
  if (key === 'bricksite' && !holdingBrick()) return toast(t('brick_site', { n: S.bricks.count, cap: S.bricks.cap }));
  if (key === 'bricksite' && S.bricks.count >= S.bricks.cap) return toast(t('full_brick'));
  walker.toObject(key, () => { if (canAct()) send({ t: 'do', a: 'brick' }); }, (r) => { if (r !== 'rate') toast(t(r === 'offline' ? 'offline_act' : 'blocked')); });
}
const Haul = { back: false };
const carrying = () => (S.people.get(S.me)?.w | 0) > 0;
function haulAt(key) {
  if (!canAct()) return toast(t('offline_act'));
  walker.toObject(key, () => { if (canAct()) { Haul.back = key === 'well' && carrying(); send({ t: 'do', a: 'water' }); } },
    (r) => { if (r !== 'rate') toast(t(r === 'offline' ? 'offline_act' : 'blocked')); });
}
function wellTap() { if (S.garden) haulAt('well'); }
function tankTap() {
  if (!S.garden) return;
  if (!carrying()) return tankInfo();
  if (S.garden.tank >= S.garden.cap) return toast(t('full_water'));
  haulAt('tank');
}
const Act = {
  incense: () => walkThen('burner', 'incense'),
  bell: () => walkThen('bell', 'bell'),
  worship: () => doAct('worship'),
  lamp: () => { if (!canAct()) return toast(t('offline_act')); if (cool('lamp')) return toast(t('slow_lamp')); openOv('#ovLamp'); setTimeout(() => $('#wish').focus(), 50); },
  sit: () => { if (!canAct()) return toast(t('offline_act')); if (!Med.on) openOv('#ovSit'); }, // 观礼、排队、断线时不开始新的静坐（#212）
  gassho: () => doAct('gassho'),
  muyu: () => doAct('muyu'),
  bow: () => (Sel.p ? bowTo(Sel.p.id) : toast(t('pick_first'))),
};
document.querySelectorAll('#bar button').forEach((b) => b.addEventListener('click', () => { Sound.init(); hidePop(); Act[b.dataset.act](); }));
const openOv = (s) => $(s).classList.add('on');
const closeOv = (s) => $(s).classList.remove('on');
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('.ov').classList.remove('on')));
document.querySelectorAll('.ov').forEach((o) => o.addEventListener('click', (e) => { if (e.target === o) o.classList.remove('on'); }));
$('#lampGo').addEventListener('click', () => { $('#wish').value = ''; closeOv('#ovLamp'); walkThen('lampstand', 'lamp'); }); // 心愿只清空，从不读取、不发送

// ---------- 静坐 ----------
// 选了时长：送 state，等服务器确认（ok）才开始计时（#344）；蒲团被抢了服务器回 no:taken，如实说、不开始
document.querySelectorAll('#ovSit .chips button').forEach((b) => b.addEventListener('click', () => {
  closeOv('#ovSit'); if (!canAct()) return toast(t('offline_act')); // 选时长的面板开着时断线了（#212）
  walker.cancel(); Med.pending = +b.dataset.min;
  if (!send({ t: 'state', sitting: true })) { Med.pending = 0; toast(t('offline_act')); }
}));
function startMed(mins) {
  Med.mins = mins; Med.on = true; Med.id = S.me; Med.bows = 0; Med.standMove = null; Med.end = Date.now() + Med.mins * 60000; saveMed(SS, Med); // id：哪个人物坐的（#330 接续失败、成了新人物就结束）
  document.body.classList.add('med'); $('#sitRun').style.display = 'block';
  Sound.bell(0.75); scene.ring();
  wake(); updMed(); Med.timer = setInterval(updMed, 250);
}
// 协议升级自己重载以后（#330）：还没坐完的接着坐，画面照原来的结束时间倒数；不送 state，第一份快照的 sitResync 照本地对齐服务器
{ const m = loadMed(SS, Date.now()); if (m) { Med.on = true; Med.id = m.id || null; Med.mins = m.mins; Med.end = m.end; Med.bows = 0; Med.standMove = null; document.body.classList.add('med'); $('#sitRun').style.display = 'block'; wake(); updMed(); Med.timer = setInterval(updMed, 250); } }
function wake() { try { navigator.wakeLock?.request('screen').then((l) => { Med.lock = l; }).catch(() => {}); } catch { /* 不支持 */ } }
function updMed() {
  const left = Math.max(0, Med.end - Date.now());
  $('#sitTime').textContent = String(Math.floor(left / 60000)).padStart(2, '0') + ':' + String(Math.floor(left / 1000) % 60).padStart(2, '0');
  if (!left) endMed(true);
}
// fromServer：服务器自己会让我起身（静坐中送出移动 = 起身，#44），本地跟着结束，不用再送 state
function endMed(full, fromServer) {
  if (!Med.on) return; Med.on = false; clearInterval(Med.timer); saveMed(SS, null);
  document.body.classList.remove('med'); $('#sitRun').style.display = 'none';
  if (!fromServer) send({ t: 'state', sitting: false });
  try { Med.lock?.release(); } catch { /* ignore */ } Med.lock = null;
  if (full) { [0, 3.2, 6.4].forEach((s) => setTimeout(() => Sound.qing(1), s * 1000)); toast(t('sit_done', { m: Med.mins }), 5000); }
  else { Sound.qing(0.7); toast(t('sit_out')); }
  if (Med.bows) { const n = Med.bows; Med.bows = 0; setTimeout(() => toast(t('med_bows', { n }), 5000), full ? 5200 : 2200); }
}
$('#sitStop').addEventListener('click', () => endMed(false));

addEventListener('keydown', (e) => {
  if (e.code !== 'Escape') return;
  const overlays = document.querySelectorAll('.ov.on');
  // 没有打开的面板、名牌、语言选单：Esc 中断礼拜 = 走到原地（#246）。本地不先停，等服务器的 ev:move 才结束
  if (!overlays.length && !Sel.p && !$('#langMenu').classList.contains('on') && !e.repeat && canAct() && isWorshiping(S.people.get(S.me))) walker.stop(true);
  overlays.forEach((o) => o.classList.remove('on')); hidePop(); cancelChase(); $('#langMenu').classList.remove('on');
});

// ---------- 选中再鞠躬、点场景里的物件 ----------
// 点人物 = 选中（脚下光环、名字、「鞠躬」按钮）；点地面或 Esc 取消。键盘：Tab / Shift+Tab 按远近依次选人，Enter 鞠躬。
// 寺里的僧人（temple-front#146）不是访客，不在 S.people 里：要选他、向他鞠躬时，照行程表和服务器时间现算他此刻在哪里、会不会回礼（free）。不是僧人的 id 是 null
const monkAt = (id) => { const m = monksAt(WORLD, Date.now() + S.offset)[monkIndex(id)]; return m ? { id, monk: true, free: m.free, x: m.x, z: m.z, dx: m.x, dz: m.z, mt: 0 } : null; };
const here = (p) => posAt((p.monk && monkAt(p.id)) || p, Date.now());
const distTo = (p) => { const me = S.people.get(S.me); if (!me) return Infinity; const a = here(me), b = here(p); return Math.hypot(a.x - b.x, a.z - b.z); };
const nameOf = (p) => (p.monk ? t('monk_name') : personName(LANG, p.n)); // 僧人的名牌：「寺里的僧人 · 不是访客」，选中了才看得到（头上没有牌子）
// 名牌（#579）：服务器给了 tg 才在名字旁加灰色小字「测试」「维护」；普通访客完全照旧
const tagOf = (p) => { if (p.monk) return t('monk_tag'); const k = badgeKey(p); return k ? t(k) : ''; };
function fillName(el, p) {
  el.textContent = nameOf(p);
  const tg = tagOf(p);
  if (tg) { const s = document.createElement('span'); s.className = 'tg'; s.textContent = tg; el.append(s); }
}
function hidePop() { Sel.p = null; $('#pop').style.display = 'none'; }
function placePop() {
  const p = Sel.p; if (!p) return;
  const s = scene.seat(p), pop = $('#pop');
  pop.style.display = 'block'; const half = pop.offsetWidth / 2 + 8; // 整块留在画面里：走近高的人（僧人）时，头顶已经贴近画面上缘
  pop.style.left = clamp(s.x, half, scene.width - half) + 'px'; pop.style.top = Math.max(s.y - s.r * 2.8, pop.offsetHeight + 8) + 'px';
}
function select(p, announce) {
  Sel.p = p;
  fillName($('#popName'), p);
  placePop();
  if (announce) $('#sr').textContent = t('sel_who', { name: nameOf(p) + (tagOf(p) ? ' · ' + tagOf(p) : ''), m: Math.max(1, Math.round(distTo(p))) });
}
// 附近的人，由近到远（不含自己、正在离开的人、暂离的人：暂离可能已经断线，服务器会拒绝向他鞠躬）；寺里的僧人只在会回礼的时候算进来
const nearby = () => [...S.people.values()].filter((p) => p.id !== S.me && !p.leaving && !p.away).concat(scene.monks().map(monkAt).filter((m) => m?.free)).sort((a, b) => distTo(a) - distTo(b));
// 返回 false = 已经过了最后一个人（或没有人），让 Tab 照常把焦点移到界面按钮上
function tabSelect(back) {
  if (!canAct()) return false;
  const list = nearby();
  if (!list.length) { if (!Sel.p) { $('#sr').textContent = t('nobody_near'); toast(t('nobody_near')); } hidePop(); return false; }
  // 按 id 比对：人物资料可能已被新的快照换掉
  const i = Sel.p ? list.findIndex((p) => p.id === Sel.p.id) : -1, j = i < 0 ? (back ? list.length - 1 : 0) : i + (back ? -1 : 1);
  if (j < 0 || j >= list.length) { hidePop(); return false; }
  select(list[j], true);
  return true;
}

// 鞠躬：对方在 reach 米内就直接鞠躬；太远就先走到旁边。对方可能还在走，最多追 3 次。
// 追人的走路带记号 'bow:<对方 id>'：Esc、点地面会取消它（cancelChase），不会到了之后自己鞠躬；去上香等别的走路不受影响。
function bowTo(id, tries = 0) {
  if (!canAct()) return toast(t('offline_act'));
  const q = S.people.get(id) ?? monkAt(id);
  if (!q || q.leaving) return toast(t('gone'));
  if (q.monk && !q.free) return toast(t('monk_busy')); // 打坐、经行的僧人不回礼：先说，不叫人走过去（走到了会再问一次）
  if (cool('bow')) return toast(t('slow_wait'));
  if (distTo(q) <= cfgOf('bow.reach', ACTIONS.bow.reach)) return doAct('bow', { to: id });
  if (q.away) return toast(t('away_target')); // 暂离（可能已断线）：不追过去，免得走到了才被拒绝
  if (tries >= 3) return toast(t('far'));
  const spot = approachPerson(here(q), here(S.people.get(S.me)), cfgOf('bow.reach', ACTIONS.bow.reach)); // 站在后台设定的鞠躬距离以内
  if (!spot) return toast(t('blocked'));
  walker.to(spot, () => bowTo(id, tries + 1), (r) => { if (r !== 'rate') toast(t(r === 'offline' ? 'offline_act' : 'blocked')); }, { tag: 'bow:' + id });
}
const cancelChase = () => { const tag = walker.tag(); if (tag?.startsWith('bow:')) walker.drop(tag); };
// 追的人离开了或暂离了：停下，说明原因
function chaseLost(id, key) { if (walker.drop('bow:' + id)) toast(t(key)); }

// 按下时还不知道是点一下还是拖动镜头，所以这里只开声音，什么都不做（#45）。
// 真的"点一下"时，3D 画面会叫 sceneOpts 的 walkTo（地面）、tapPerson（人）、tapObject（香炉、钟、灯台）。
$('#scene').addEventListener('pointerdown', () => { if (scene.FX.entered) { Sound.init(); lecture.prime(); } }); // 自动入寺（没点"入寺"）的：之后点画面也拿一次讲堂播放许可
// 滑鼠指到能点的东西变手指（#368 #360）：和点一下是同一个判定（scene.hit = 3D 的 targetAt）。只在滑鼠事件时算（移动、放开、滚轮缩放后），
// 拖动镜头（按着键）时不算；离开画面、换地图、看不到大家时回普通指针。触控没有滑鼠指着，不算
let hoverAt = null, hoverWheel = 0;
function updCursor(e) {
  if (e) { if (e.pointerType === 'touch') return; hoverAt = { x: e.clientX, y: e.clientY }; if (e.buttons) return; }
  $('#scene').style.cursor = hoverAt && scene.FX.entered && scene.hit(hoverAt.x, hoverAt.y) ? 'pointer' : 'default';
}
$('#scene').addEventListener('pointermove', updCursor);
$('#scene').addEventListener('pointerup', updCursor);
$('#scene').addEventListener('pointerleave', () => { hoverAt = null; $('#scene').style.cursor = 'default'; });
$('#scene').addEventListener('wheel', (e) => { hoverAt = { x: e.clientX, y: e.clientY }; clearTimeout(hoverWheel); hoverWheel = setTimeout(() => updCursor(), 150); }, { passive: true }); // 镜头拉近拉远是下一帧才动，等一下再算
$('#popBow').addEventListener('click', () => { const p = Sel.p; hidePop(); if (p) bowTo(p.id); });
addEventListener('keydown', (e) => {
  // 只有焦点在页面本身或画布上时才用 Tab 选人；焦点在按钮、输入框、菜单里时 Tab 照常移动焦点
  const onScene = e.target === document.body || e.target === document.documentElement || e.target.id === 'scene';
  if (!scene.FX.entered || document.querySelector('.ov.on') || !onScene) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  // 长按、输入法组合中的按键不触发鞠躬、命令框和动作（Tab 长按照常一个个往下选）
  if (e.code !== 'Tab' && !singlePress(e)) { if (e.code === 'Enter' || actionForKey(Cmd.keys, e.key)) e.preventDefault(); return; }
  if (e.code === 'Tab') { if (tabSelect(e.shiftKey)) e.preventDefault(); }
  else if (e.code === 'Enter' && Sel.p) { e.preventDefault(); const p = Sel.p; hidePop(); bowTo(p.id); }
  else if (e.code === 'Enter' || e.key === '/') { e.preventDefault(); Cmd.open(e.key === '/' ? '/' : ''); }
  else { const a = actionForKey(Cmd.keys, e.key); if (a) { e.preventDefault(); Sound.init(); Act[a](); } }
});

// ---------- WASD / 方向键走路（#10、#27） ----------
// 按着就往镜头的前后左右走；转镜头、快走到头时重新瞄准；放开就停。每次只是一个普通的 move（到这个方向上走得到的最远点），
// 服务器照规则检查、确认了才动（诚实原则：画面只画服务器确认过的位置）。每秒最多约 3.5 次，服务器允许 4 次。
const Steer = { held: new Set(), dir: null, last: 0, stopping: false, retryAt: 0 };
const steerOn = (e) => (e.target === document.body || e.target === document.documentElement || e.target.id === 'scene') && scene.FX.entered && !document.querySelector('.ov.on') && !e.ctrlKey && !e.metaKey && !e.altKey;
// 还在走吗：服务器确认过的目的地（dx, dz）离此刻的位置还有一段
const moving = (me) => { const c = here(me); return Math.hypot(me.dx - c.x, me.dz - c.z) > 0.05; };
// 停下：送 move 到原地。服务器确认前一直算"要停"（Steer.stopping），被限流拒绝就照 wait 再送（#70 评审）；
// 服务器那边已经停了（目的地就是此刻的位置）就不用送
// 键盘走路的节奏照后台设定 steer.ms、steer.turnDeg（amzzoo/temple#450；人多时维护者调大，送的 move 少）。没有就照原来的 280 毫秒、10 度
const steerMs = () => Math.max(250, cfgOf('steer.ms', 280));
// 现在只能点地面走吗（amzzoo/temple#450）：服务器照后台 move.mode 和负载算的 cfg['move.click']；没有就照旧可以键盘走
const clickOnly = () => cfgOf('move.click', 0) === 1;
let clickToldAt = 0;
function tellClickOnly() { const now = performance.now(); if (now - clickToldAt > 4000) { clickToldAt = now; toast(t('move_click')); } }
function onMoveMode(click) {
  if (click && (Steer.held.size || Steer.dir)) { Steer.held.clear(); steer(true); } // 正在键盘走：停在原地
  if (scene.FX.entered) toast(t(click ? 'move_click' : 'move_free'));
}
const steerTurn = () => { const d = cfgOf('steer.turnDeg', 10); return d >= 180 ? Infinity : 2 * Math.sin((Math.max(0, d) * Math.PI) / 360); }; // 两个单位向量的距离：转 d 度 = 2·sin(d/2)
function sendStop(now) {
  const me = S.people.get(S.me);
  if (!me || !moving(me)) { Steer.stopping = false; return; }
  if (now - Steer.last < steerMs() || now < Steer.retryAt) return;
  Steer.last = now; walker.stop();
}
function steer(force) {
  const me = S.people.get(S.me);
  if (!me || !canAct()) return;
  const dir = clickOnly() ? null : steerDir(Steer.held, scene.camYaw()), now = performance.now(); // 只能点地面走：当成放开
  if (!dir) { if (Steer.dir) { Steer.dir = null; Steer.stopping = true; } if (Steer.stopping) sendStop(now); return; } // 放开了：停在原地
  const from = here(me);
  const turned = !Steer.dir || Math.hypot(dir.x - Steer.dir.x, dir.z - Steer.dir.z) > steerTurn(); // 转了 steer.turnDeg（默认 10）度以上
  const nearEnd = Math.hypot(me.dx - from.x, me.dz - from.z) < 1.5;                      // 快走到这一段的尽头
  if (!force && !turned && !nearEnd && !Steer.stopping) return;
  const to = farthest(from, dir);
  if (!to || Math.hypot(to.x - from.x, to.z - from.z) < 0.3) { // 新的方向前面就是墙：停下，不要照原来的方向继续走（#70 评审）
    Steer.dir = dir; Steer.stopping = true; sendStop(now); return;
  }
  if (now - Steer.last < steerMs()) return;
  Steer.last = now; Steer.dir = dir; Steer.stopping = false;
  hidePop();
  walker.to(to, null, () => {}, { interruptWorship: isWorshiping(me) }); // 被拒绝（太快、走不过去）就停下，键还按着下一次会再试；礼拜中 = 中断（#246），被拒绝就照样拜
}
setInterval(() => { if (Steer.held.size || Steer.dir || Steer.stopping) steer(false); }, 150);
addEventListener('keydown', (e) => {
  if (!STEER_KEYS[e.code] || !steerOn(e)) return;
  e.preventDefault();
  if (clickOnly()) { if (!e.repeat) tellClickOnly(); return; }
  if (!e.repeat && !Steer.held.has(e.code)) { Steer.held.add(e.code); steer(true); } // 自动重复的不算：开始礼拜时清掉了按着的键，要重新按下才中断（#246）
});
addEventListener('keyup', (e) => { if (Steer.held.delete(e.code)) steer(true); });
addEventListener('blur', () => { if (Steer.held.size) { Steer.held.clear(); steer(true); } }); // 切走视窗：当成放开

// ---------- 命令输入框：只接受 / 开头的动作命令。这里没有聊天：输入的文字从不发送给任何人 ----------
const Cmd = {
  keys: keyMap(store.get('js_keys', {})),
  open(prefix) { const f = $('#cmdBox'), i = $('#cmd'); f.classList.add('on'); i.value = prefix; i.focus(); },
  close() { $('#cmdBox').classList.remove('on'); $('#cmd').value = ''; $('#cmd').blur(); },
  run(text) {
    const r = parseCommand(text, LANG);
    if (r.error === 'chat') return toast(t('no_chat'));
    if (r.error === 'unknown') return toast(t('cmd_unknown', { c: r.c }));
    if (r.error === 'badkey') return toast(t('key_bad'));
    if (r.a === 'help') return toast(t('cmd_help', { list: Object.keys(COMMANDS).map((a) => '/' + aliases(LANG, a)[0] + (this.keys[a] ? ` (${this.keys[a]})` : '')).join('  ') }), 9000);
    if (r.a === 'key') {
      const custom = setKey(store.get('js_keys', {}), r.target, r.key);
      store.set('js_keys', custom); this.keys = keyMap(custom); applyLang();
      return toast(t('key_set', { a: t('a_' + r.target), k: r.key.toUpperCase() }));
    }
    Sound.init(); Act[r.a]();
  },
};
$('#cmdBox').addEventListener('submit', (e) => { e.preventDefault(); const v = $('#cmd').value; Cmd.close(); Cmd.run(v); });
$('#cmd').addEventListener('keydown', (e) => { if (e.code === 'Escape') { e.stopPropagation(); Cmd.close(); } });
$('#cmd').addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== $('#cmd')) $('#cmdBox').classList.remove('on'); }, 150));

// ---------- 顶部按钮 ----------
function updSoundBtn() {
  const b = $('#btnSound');
  b.innerHTML = Sound.on ? '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
  b.title = t(Sound.on ? 'sound_on' : 'sound_off'); b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', String(Sound.on));
}
Sound.on = store.get('js_sound', true);
$('#btnSound').addEventListener('click', () => { Sound.init(); Sound.setOn(!Sound.on); store.set('js_sound', Sound.on); updSoundBtn(); lecture.update(); });
function showTimePanel(open) {
  $('#timePanel').classList.toggle('on', open);
  $('#btnTime').setAttribute('aria-expanded', String(open));
}
function updEnvironment() {
  const h = hourNow(), clock = formatHour(h); // 左上角不写时辰、预览（维护者 2026-12-17，temple-front#158）：预览只在「环境预览」面板里看得到
  const label = environment.manualTime
    ? t('t_prev', { t: clock, sc: shichen(h) }) : t('t_now_label', { sc: shichen(h) });
  if ($('#tLabel').textContent !== label) $('#tLabel').textContent = label;
  $('#tSlider').value = h;
  $('#tSlider').setAttribute('aria-valuetext', clock);
  $('#envWeather').value = environment.weather;
  $('#btnTime').setAttribute('aria-pressed', String(environment.previewing));
  document.querySelectorAll('[data-preview-hour]').forEach((b) => {
    b.setAttribute('aria-pressed', String(environment.manualTime && Math.abs(h - Number(b.dataset.previewHour)) < 0.01));
  });
}
$('#btnTime').addEventListener('click', (e) => {
  e.stopPropagation(); $('#langMenu').classList.remove('on');
  showTimePanel(!$('#timePanel').classList.contains('on')); updEnvironment();
});
$('#tSlider').addEventListener('input', (e) => { environment.setHour(e.target.value); updEnvironment(); });
$('#envPresets').addEventListener('click', (e) => {
  const b = e.target.closest('[data-preview-hour]'); if (!b) return;
  environment.setHour(b.dataset.previewHour); updEnvironment();
});
$('#envWeather').addEventListener('change', (e) => { environment.setWeather(e.target.value); updEnvironment(); });
$('#tNow').addEventListener('click', () => { environment.reset(); updEnvironment(); });
$('#btnLang').addEventListener('click', (e) => { e.stopPropagation(); showTimePanel(false); $('#langMenu').classList.toggle('on'); });
$('#langMenu').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; LANG = b.dataset.l; store.set('js_lang', LANG); applyLang(); $('#langMenu').classList.remove('on'); });
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#langMenu,#btnLang')) $('#langMenu').classList.remove('on');
  if (!e.target.closest('#timePanel,#btnTime')) showTimePanel(false);
});
addEventListener('keydown', (e) => { if (e.code === 'Escape') showTimePanel(false); });

// 晨暮钟始终读取真实时钟，不使用预览时钟。
let lastHourInt = new Date().getHours();
setInterval(() => {
  updEnvironment();
  const hi = new Date().getHours();
  if (hi !== lastHourInt) {
    if (!environment.manualTime && (hi === 6 || hi === 18) && scene.FX.entered) {
      Sound.bell(0.8); scene.ring(); toast(t(hi === 6 ? 'bell_morning' : 'bell_evening'));
    }
    lastHourInt = hi;
  }
}, 500);

function applyLang() {
  t = translator(LANG);
  renderLoading();
  if (NO3D) $('#introMsg').textContent = t('no_webgl');
  const html = document.documentElement;
  html.lang = I18N[LANG]._html; html.classList.toggle('ls', !CJK.has(LANG));
  document.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach((e) => { e.innerHTML = t(e.dataset.i18nHtml); }); // 只含 <br>，测试会检查
  document.querySelectorAll('[data-i18n-ph]').forEach((e) => { e.placeholder = t(e.dataset.i18nPh); });
  document.querySelectorAll('[data-i18n-title]').forEach((e) => { e.title = t(e.dataset.i18nTitle); e.setAttribute('aria-label', e.title); });
  document.querySelectorAll('[data-i18n-label]').forEach((e) => e.setAttribute('aria-label', t(e.dataset.i18nLabel)));
  // 动作栏：角落显示快捷键；悬停显示名称、快捷键、斜杠命令（这种语言自己的别名优先，ARCHITECTURE §4）
  document.querySelectorAll('#bar button').forEach((b) => {
    const a = b.dataset.act, k = Cmd.keys[a], name = t('a_' + a), sl = aliases(LANG, a)[0];
    let kb = b.querySelector('.key'); if (!kb) { kb = document.createElement('b'); kb.className = 'key'; kb.setAttribute('aria-hidden', 'true'); b.prepend(kb); }
    kb.textContent = k ? k.toUpperCase() : '';
    b.setAttribute('aria-label', name);
    b.title = name + (k ? ` (${k.toUpperCase()})` : '') + (sl ? ` · /${sl}` : '');
    if (k) b.setAttribute('aria-keyshortcuts', k); else b.removeAttribute('aria-keyshortcuts');
  });
  document.querySelectorAll('#ovSit .chips button').forEach((b) => { b.textContent = t('min', { n: b.dataset.min }); });
  document.querySelectorAll('#ovCircuit .chips button').forEach((b) => { b.textContent = t('laps', { n: b.dataset.laps }); });
  document.title = t('name');
  $('#langMenu').innerHTML = LANGS.map((l) => `<button data-l="${l}" lang="${I18N[l]._html}" class="${l === LANG ? 'cur' : ''}">${I18N[l]._n}</button>`).join('');
  updEnvironment(); lecture.update(); effectsPanel?.update();
  if (bannerKey) banner(bannerKey, bannerBtn, bannerVars, bannerBtn2);
  if (Sel.p) fillName($('#popName'), Sel.p);
  updSoundBtn(); updOnline(); updDay(); scene.invalidate();
}

// ---------- 收到消息 ----------
// 快照和 ev:join 是权威的：人物的动画只看服务器给的 act，不沿用本地旧的（重连期间动作可能已经结束或换了）。
// 先放人，动作等整份名单都放好了再恢复（restoreAct），免得鞠躬的对象还没加进来。
function addPerson(p, fresh) {
  const old = S.people.get(p.id);
  S.people.set(p.id, { ...p, mt: Date.now(), born: old && !fresh ? old.born : performance.now(), anim: null, leaving: 0 });
}
function restoreAct(p) { const q = S.people.get(p.id); if (q && p.act) { startAct(q, p.act.a, p.act.t0, p.act.to); if (p.act.a === 'bow') scene.monkBow(p.act.to, p.act.t0, p.id); } }
// 服务器时间 t0 → 本地 performance 时间。快照恢复和实时事件用同一个基准，新老观察者看到的进度一致。
const localT0 = (t0) => performance.now() - (typeof t0 === 'number' ? Math.max(0, Date.now() + S.offset - t0) : 0);
function isWorshiping(p) {
  const a = p?.anim;
  return a?.type === 'worship' && performance.now() - a.t0 < a.dur;
}
// 自己三拜的磬声（#246）：走动中断、换了别的动作、断线、重新入寺都停掉余下的
function endWorshipSound() { stopWorshipSound?.(); stopWorshipSound = null; }
// 每人同一时间只有一个进行中的动作（和服务器的 p.act 一致）：新的动作取代旧的。
function startAct(p, a, t0, to) {
  p.anim = animFor(a, p, S.people.get(to), localT0(t0));
  const monk = p.anim && a === 'bow' && !p.anim.to && monkAt(to); if (monk) p.anim.at = { x: monk.x, z: monk.z }; // 向寺里的僧人鞠躬：转向他（#146）
  p.riseAt = undefined;
  if (p.id !== S.me) return;
  endWorshipSound();
  if (isWorshiping(p)) { // 自己在礼拜（起拜、重连、快照恢复）：冷却从起拜算，磬声从这一拜开始，已敲的不重播
    const elapsed = performance.now() - p.anim.t0;
    setCool('worship', Math.max(0, cdOf('worship') - elapsed), true);
    stopWorshipSound = Sound.worship(elapsed, WORSHIP_BOW_MS, WORSHIP_BOWS);
  }
}
// 有动画长度（ACTIONS[a].dur）的动作都有动画：三拜、鞠躬、合掌、敲木鱼、上香、点灯、敲钟（姿势在 scene3d/anim.js）。
// t0 是本地 performance 时间：后进来的人从正确的进度开始。鞠躬朝向对象（to）；对象不在画面上时照样鞠躬，只是不转身。
function animFor(a, p, q, t0) {
  const dur = a === 'garden' ? GARDEN_DUR : a === 'sweep' ? SWEEP_DUR : ACTIONS[a]?.dur;
  if (!dur) return null;
  return { type: a, t0, dur, to: q ? q.id : null };
}
// 走近殿、讲堂的门口（还没进去）："可以进去，里面有 N 人"（#75）。人数是真的：服务器的 rc；演示模式照模拟访客算。
// 看不到大家时（连线中、断线）不显示（诚实原则 2）
setInterval(() => {
  const el = $('#door'); if (!el) return;
  const me = S.people.get(S.me), live = S.status === 'live' || S.status === 'demo';
  const c = me && live ? posAt(me, Date.now()) : null, near = c ? doorNear(c.x, c.z, 4) : null;
  // 往别张地图的入口（带 to 的物件，#414）：4 米内显示那张图的真实人数（服务器的 mc）
  const portal = c && !near ? Object.values(WORLD.objects).find((o) => o.to && Math.hypot(o.x - c.x, o.z - c.z) < 4) : null;
  if (portal) { const pn = S.mc?.[portal.to]; if (Number.isInteger(pn)) { el.textContent = t('portal_in', { place: t('map_' + portal.to), n: pn }); el.classList.add('on'); } else el.classList.remove('on'); return; }
  if (!near || regionAt(c.x, c.z) === near.id) { el.classList.remove('on'); return; }
  let n = S.rc?.[near.id];
  if (S.status === 'demo') { n = 0; for (const p of S.people.values()) { const q = posAt(p, Date.now()); if (regionAt(q.x, q.z) === near.id) n++; } }
  if (!Number.isInteger(n)) { el.classList.remove('on'); return; }
  el.textContent = t('door_in', { n }); el.classList.add('on');
}, 500);
const ofType = (a) => Object.prototype.hasOwnProperty.call(S.offerings, a);
function handle(m) {
  switch (m.t) {
    case 'rc': S.rc = m.n && typeof m.n === 'object' ? m.n : {}; break; // 区域人数变了（#75）
    // 山门外人多，在排队（#116）：还没入寺，跟连接中一样不画别人、不显示人数、按钮变暗；收到快照才入寺
    case 'queue': if (S.status !== 'live') { setStatus('connecting'); banner('queue', null, { n: Math.max(1, m.pos | 0).toLocaleString() }); } break;
    case 'snapshot': {
      setCfg(m.cfg && typeof m.cfg === 'object' ? m.cfg : {});
      S.rc = m.rc && typeof m.rc === 'object' ? m.rc : {}; // 每个区域（殿、讲堂）里有几个人（#75）
      S.mc = m.mc && typeof m.mc === 'object' ? m.mc : null; // 每张地图在场人数（#414 第 4 步）：没有（旧服务器、演示模式）就不显示
      S.crowd = { s: m.crowd?.s || 2, cells: applyCrowd(new Map(), Array.isArray(m.crowd?.c) ? m.crowd.c : []) }; // 远处人群（#116）：完整的一份，之后只收变化
      // 服务器的院落数和画面用的地图不一样（例如后台改了、服务重启）：重新载入一次，换成新的地图。同一个值只重载一次，不会一直重载
      const store = (() => { try { return sessionStorage; } catch { return null; } })() || { getItem() { throw 0; }, setItem() { throw 0; }, removeItem() { throw 0; } };
      // 换地图（#414）：快照的 map 和画面现在的不一样（传送过去了、或重新整理时人在别张图）。先换 WORLD，再在同一条连线上重建画面；
      // 快照里的人（下面照常放进 S.people）就是新地图的人，旧地图的人不会留在画面上（诚实原则 1、2）
      const map = typeof m.map === 'string' ? m.map : 'nalanda';
      if (map !== S.map) { setWorld({ map, courts: CFG.courts }); S.map = map; S.switchMs = rebuildScene(); }
      if (map === 'nalanda' && Number.isInteger(CFG.courts) && CFG.courts !== WORLD.courts) { // 院落数只有那烂陀寺有
        // 记下"这个值已经重载过"（public/reload-mark.js）：同一个值只自动重载一次，不会一直重载（#97）
        if (!reloadedFor(store, location, CFG.courts)) { markReload(store, location, CFG.courts); location.reload(); return; }
        // 重载过了还是对不上（例如 /cfg.json 又超时，画面用了默认的地图）：不进入在线，请访客刷新（#157）。
        // 清掉记号：刷新以后对不上还能再自动重载一次
        clearReload(store, location); return onBye('version');
      }
      if (Number.isInteger(CFG.courts)) clearReload(store, location); // 地图对上了：清掉记号
      const known = new Set(S.people.keys());
      walker.cancel();
      endWorshipSound(); // 照快照的 act 再排（restoreAct）
      S.me = m.watch ? null : m.you; S.offset = m.now - Date.now(); // 观礼（#116）：没有自己的小人
      const next = new Map(); for (const p of m.people) next.set(p.id, p);
      for (const id of known) if (!next.has(id)) S.people.delete(id);
      for (const p of m.people) addPerson(p, !known.has(p.id));
      for (const p of m.people) restoreAct(p); // 只恢复当前进度，不再提示"有人向你鞠躬"；自己的礼拜只排还没敲的磬声
      S.offerings = { incense: [], lamp: [], ...m.offerings };
      S.leaves = m.leaves || null; // 落叶（#368）
      S.garden = m.garden || null; // 菜园（#366）：服务器没有（旧版、演示模式）就不画菜
      S.bricks = m.bricks || null; // 搬砖（#367）：工地的真实砖数
      S.count = typeof m.count === 'number' ? m.count : undefined;
      S.visits = { day: m.day, week: m.week, month: m.month }; S.dayAt = m.now; // 来访统计：快照那一刻的，之后不更新
      if (!m.http) { HW.entering = false; HW.lease = null; S.http = false; } // 连上了（入寺或实时观礼）：租约交给这条连线了
      if (m.watch) { S.free = m.free | 0; if (!m.http) setTurn(m); setStatus('watch'); watchBanner(); } // 普通观礼的候补位置看租约（renewLease）
      else { watchOn(W, 'snapshot', m); setStatus(DEMO ? 'demo' : 'live'); banner(DEMO ? demoBanner : null); if (!DEMO) { versionWatch.check(); showNewVersion(); } } // 重连成功也查一次有没有只改前端的新版本（#330）
      if (!DEMO && !m.http) conn.live();
      if (!m.http) entryTiming.mark('snap'); // 入寺的计时到这里结束（#588）
      if (!m.http || !HW.got) lecture.refresh(); // 普通观礼每几秒一份快照：节目单只在第一次拿
      if (m.http) HW.got = true;
      scene.FX.meLabelUntil = performance.now() + 15000;
      { const you = m.watch ? null : m.you, r = medOnSnapshot(Med.on, Med.id, you, you && m.people.find((p) => p.id === you)?.sitting); if (r.end) endMed(false, true); if (r.send !== null) send({ t: 'state', sitting: r.send }); } // 同一个人物：本地和服务器的静坐不一样就照本地改（#212）；接续失败成了新人物、或只能观礼：本地静坐跟着结束（#330）
      if (!m.watch && document.hidden) send({ t: 'state', away: true });
      break;
    }
    case 'ev': ev(m); break;
    case 'count': S.count = m.n | 0; if (m.m && typeof m.m === 'object') S.mc = m.m; updOnline(); break; // m：每张地图在场人数（#414 第 4 步）
    case 'crowd': if (m.full) S.crowd.cells.clear(); S.crowd.s = m.s || S.crowd.s; applyCrowd(S.crowd.cells, Array.isArray(m.c) ? m.c : []); S.crowd.v = (S.crowd.v | 0) + 1; break; // 远处人群：有变化的格子（#116）
    case 'cfg': if (m.cfg && typeof m.cfg === 'object') setCfg({ ...CFG, ...m.cfg }); break; // 后台改了马上生效的设定（#139，例如冷却、鞠躬距离）：在寺里的人马上换上
    case 'watch': S.free = m.free | 0; if (S.status === 'watch' && !S.http) watchBanner(); break; // 观礼中：寺里有几个空位（#116）；能不能入寺看 wq；横幅照实说有没有空位
    case 'wq': onWq(m); break; // 观礼中：候补第几位、轮到了没有（先来先得，#116）；第三段（#326）：按了排队才在候补里
    case 'ok': // 服务器确认坐下了（#344）：这时才开始计时
      if (m.a === 'state' && m.sitting && Med.pending && !Med.on) { const mins = Med.pending; Med.pending = 0; Med.cushion = null; startMed(mins); }
      break;
    case 'no': {
      if (m.a === 'state') { // 坐不下：蒲团已经有人（#344），或是留给僧人的（temple-front#146）。重连对齐时才发现被占了，也照实结束本地的静坐
        Med.pending = 0; Med.cushion = null;
        if (Med.on) endMed(false, true);
        toast(t({ taken: 'cushion_taken', monk: 'monk_cushion' }[m.reason] || 'slow_wait'));
        break;
      }
      if (m.a === 'go') { toast(t({ far: 'far', cooldown: 'go_wait', worship: 'go_worship', busy: 'go_busy' }[m.reason] || 'go_target', { s: Math.max(1, Math.ceil((m.wait || 0) / 1000)) })); break; } // 传送被拒（#414）
      if (m.a === 'hello') { if (S.status === 'watch') { S.turn = 0; watchBanner(); toast(t('watch_full')); } break; } // 观礼中想入寺，还是满的、或还没轮到（#116）
      if (m.a === 'move') { // 服务器不接受这一步：改回服务器认为的位置
        afterReject(S.people.get(S.me), m, Date.now()); // 只改此刻的位置，服务器那边原来的目的地还在走（#70 评审）
        if (Steer.stopping) Steer.retryAt = performance.now() + (m.wait || 300); // 停下被限流：照 wait 再送
        Med.standMove = null; // 静坐中那一步被拒绝：服务器上还在静坐，本地也照样静坐（#58）
        walker.onReject(m); break;
      }
      if (m.reason === 'cooldown' && m.wait) setCool(m.a, m.wait, true); else if (m.reason !== 'worship' && CD[m.a]) CD[m.a].until = 0; // 还在三拜（#246）：冷却照旧
      toast(t((REASON[m.reason] || (() => 'slow_wait'))(m.a)));
      break;
    }
    case 'bye': onBye(m.reason); break;
  }
}
function ev(m) {
  const me = S.me, now = performance.now();
  // 有动画时长的动作：这个人的当前动作换成它
  if (ACTIONS[m.a]?.dur) { const p = S.people.get(m.by ?? m.item?.by); if (p) startAct(p, m.a, m.t0, m.to); }
  switch (m.a) {
    case 'sweep': { // 落叶（#368）：大家看到同一处少了一堆；扫的人扫地；自己扫的才说
      if (S.leaves?.spots && Number.isInteger(m.n) && m.n < S.leaves.spots.length) S.leaves.spots[m.n] = m.spot;
      const p = S.people.get(m.by); if (p) { startAct(p, 'sweep', m.t0); if (p.anim) { p.anim.spot = m.n; p.anim.pile = m.spot?.[0] ?? 0; } } // 扫的是哪一处的哪一堆：新动作照这个转身
      if (m.by === me) toast(t(m.spot?.[0] > 0 ? 'sweep_done' : 'sweep_all'));
      break;
    }
    case 'brick': // 搬砖（#367）：工地多了一块（发给所有人）；是自己放的才说
      if (S.bricks && Number.isInteger(m.count)) S.bricks.count = m.count;
      if (m.by === me) toast(t('brick_put', { n: m.count }));
      break;
    case 'garden': { // 菜园（#366）：大家看到同一块畦的同一个样子；做的人弯腰；是自己做的才说做了什么
      if (S.garden?.plots && Number.isInteger(m.n) && m.n < S.garden.plots.length) S.garden.plots[m.n] = m.plot;
      if (S.garden && Number.isInteger(m.tank)) S.garden.tank = m.tank; // 倒水（#369，step 'pour'）只改缸里的水
      const p = S.people.get(m.by); if (p) startAct(p, 'garden', m.t0);
      if (m.by === me) toast(t('garden_' + m.step));
      break;
    }
    case 'join': addPerson(m.l ? { ...m.p, l: m.l } : m.p, true); restoreAct(m.p); break; // l：名单外的哪一层（#137：1 远处、2 更远，只收到位置和状态，看不到他的动作）
    case 'tier': { const p = S.people.get(m.id); if (p) { p.l = m.l | 0; if (p.l > 0) p.anim = null; } break; } // 看得到的人换了层（#137）；到了远处两层就收不到他的动作和中断，进行中的动作先结束（#491）
    case 'leave': { chaseLost(m.id, 'gone'); const p = S.people.get(m.id); if (p) { p.leaving = now; setTimeout(() => { if (S.people.get(m.id) === p) S.people.delete(m.id); if (Sel.p === p) hidePop(); }, 1500); } break; }
    case 'move': {
      const p = S.people.get(m.id); if (!p) break;
      const c = posAt(p, Date.now()); // 从画面上此刻的位置出发
      p.x = c.x; p.z = c.z; p.dx = m.x; p.dz = m.z; p.mt = Date.now();
      p.anim = null; // 和服务器一致：一走动，进行中的动作就结束了（三拜也是：服务器接受了中断才发这个 move，#246）
      p.riseAt = undefined;
      if (m.id === me) {
        endWorshipSound();
        // 服务器接受了静坐中送出的那一步：服务器已经让我起身，本地静坐也结束（#44、#58）
        const s = Med.standMove;
        if (Med.on && s && Math.abs(s.x - m.x) < 0.011 && Math.abs(s.z - m.z) < 0.011) { Med.standMove = null; endMed(false, true); }
        walker.onMove(m);
      }
      break;
    }
    case 'state': {
      const p = S.people.get(m.id);
      if (p) {
        if (m.sitting) p.riseAt = undefined;
        else if (p.sitting) p.riseAt = now;
        p.sitting = m.sitting; p.away = m.away;
        const w = m.w | 0; // 挑着几份水（#369）：服务器说了才画扁担；自己的才说
        if (m.id === me) { if (w > 0 && !(p.w > 0)) toast(t('water_fetch')); else if (!w && p.w > 0 && Haul.back) toast(t('water_back')); Haul.back = false; }
        p.w = w;
        const b = m.b | 0; // 抱着砖（#367）：服务器说了才画；自己的才说
        if (m.id === me && b !== (p.b | 0)) toast(t(b ? 'brick_pick' : 'brick_back'));
        p.b = b;
      }
      if (m.away) chaseLost(m.id, 'away_target');
      break;
    }
    case 'expire': if (ofType(m.kind)) S.offerings[m.kind] = S.offerings[m.kind].filter((o) => o.id !== m.id); break;
    case 'bell': scene.ring(); Sound.bell(m.by === me ? 1 : 0.65); break;
    case 'gassho': case 'muyu': if (m.by === me) toast(t('did_' + m.a)); break; // 还没有这两个动画，服务器确认后给自己一个提示
    case 'worship': {
      const p = S.people.get(m.by);
      // 同批 move 已确认停下的位置，礼拜时无需走完画面上余下的插值。
      if (p) { p.x = p.dx; p.z = p.dz; p.mt = Date.now(); }
      if (m.by === me) {
        walker.cancel(); Steer.held.clear(); Steer.dir = null; Steer.stopping = false; // 磬声在 startAct 排（Sound.worship）；按着的键要重新按下才中断
      }
      break;
    }
    case 'bow': {
      // 对方或自己不在名单上也不能漏掉"有人向你鞠躬"的提示；弧线只在两人都在时画（scene.arc 自己看）
      scene.arc(m.by, m.to); scene.monkBow(m.to, m.t0, m.by); // 对象是寺里的僧人（#146）：画面照 t0 演他看过来、点头
      if (m.by === me && monkIndex(m.to) >= 0) setTimeout(() => { if (canAct()) toast(t('monk_nod')); }, Math.max(0, m.t0 + MONKS.bowBackMs - Date.now() - S.offset)); // 他点头的那一刻才说；不说「已回礼」，那是真人的
      if (m.by === me) Sound.soft();
      if (m.to === me) {
        if (m.back) { Sound.soft(); toast(t('bowed_back')); }
        else if (Med.on) Med.bows++; // 静坐时不打扰，出定后一起告诉
        else { Sound.soft(); toast(t('bowed_you'), 7000, { label: t('bow_back_btn'), fn: () => bowTo(m.by) }); }
      }
      break;
    }
    default:
      if (ofType(m.a) && m.item) {
        S.offerings[m.a] = S.offerings[m.a].filter((o) => o.slot !== m.item.slot).concat(m.item);
        scene.flare(m.a);
        if (m.item.by === me) {
          if (m.a === 'incense') Sound.strike();
          if (m.a === 'lamp') { Sound.chime(); setTimeout(() => toast(t('lamp_done')), 300); }
        }
      }
  }
  updOnline();
}

// ---------- 连线 ----------
let demo = null;
const token = RENDER_TEST?'temple-render-test-self':sessionToken();
// 测试 / 维护标识的票（#579）：#badge=<票> 移进 sessionStorage、从网址去掉；入寺的 hello 带上，送出去就删掉（onOpen、send 里）
if (!DEMO && !RENDER_TEST) adoptHashBadge(location, history, SS);
// 连线的生命周期在 conn.js（每条连线有自己的计时器；bye 之后的关闭不另外重连，#46、#47）
// 只改前端的新版本（#330 维护者 2026-12-04 10:56）：首页里对外的 /r/<P>/ 和这一页的不一样，横幅请访客点一下刷新。
// 不自动刷新、不打断静坐礼拜听经绕塔；关掉以后同一版不再提示；协议升级已经排了自动刷新（bye:version）就不提示。
// 什么时候查：重连成功、页面回到前景、30–60 分钟随机一次（两次至少隔 5 分钟，reload-mark.js）。别的横幅（断线、满了、观礼）先显示，回到正常再显示这个
let newVersion = null, versionReloading = false;
const versionWatch = createVersionWatch({ own: DEMO ? null : ownPrefix(import.meta.url), store: SS, onNew: (p) => { newVersion = p; showNewVersion(); },
  fetchIndex: () => fetch('/', { cache: 'no-cache', credentials: 'omit' }).then((r) => (r.ok ? r.text() : Promise.reject(new Error('index ' + r.status)))) });
function showNewVersion() {
  if (!newVersion || versionReloading || (bannerKey && bannerKey !== 'new_version') || (S.status !== 'live' && S.status !== 'watch')) return;
  banner('new_version', { label: 'refresh', fn: () => location.reload() }, null, { label: 'later', fn: () => { versionWatch.dismiss(newVersion); newVersion = null; banner(null); } });
}
const conn = createConn({
  open: () => entryTiming.sock(new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws')),
  onOpen: (sock) => { // 选了观礼（#116）：还没真的入寺，断线重连也照样观礼（public/watch.js）
    const h = HW.entering ? enterOf(PROTOCOL, token) : helloOf(W, PROTOCOL, token);
    if (HW.lease) h.lease = HW.lease; // 看共享画面的人入寺、改看实时：照原来的候补位置（#200）
    const [hm, ticket] = helloToSend(h, SS); // 测试 / 维护标识（#579）：入寺的 hello 带上票，送出去就删掉
    sock.send(JSON.stringify(hm));
    if (ticket) dropBadge(SS);
  },
  onMessage: (m) => { try { handle(m); } catch (err) { console.error(err); } },
  onBye: (reason) => onBye(reason),
  ui: {
    connecting: (again) => { if (S.status !== 'live') setStatus(again ? 'offline' : 'connecting'); banner(again ? 'offline' : 'connecting'); },
    offline: () => { setStatus('offline'); banner('offline'); },
  },
  isLive: () => S.status === 'live' || S.status === 'watch',
  isStopped: () => S.status === 'stopped',
});
function send(m) {
  let ok;
  let ticket = null;
  if (!demo) [m, ticket] = helloToSend(m, SS); // 观礼中轮到入寺的 hello（#579）
  if (demo) { demo.send(m); ok = true; } else ok = conn.send(JSON.stringify(m));
  if (ticket && ok) dropBadge(SS);
  // 静坐中送出移动 = 要起身（服务器的规则，见 docs/PROTOCOL.md）。先记下这一步，等服务器接受了（自己的 ev:move，目的地对得上）
  // 才结束本地静坐（#44）；被拒绝（no:move：太快、走不过去）或根本没送出去，就照样在静坐（#58）。
  // 不看 ev:state 的 sitting：那可能是更早请求的回音，会误结束新的静坐（#54 评审）
  if (m.t === 'move' && Med.on && ok) Med.standMove = { x: m.x, z: m.z };
  return ok;
}
function connect() {
  if (DEMO) {
    if (!demo) import('./demo.js').then(({ startDemo }) => {
      demo=startDemo(handle,{solo:RENDER_TEST});setStatus('demo');
      banner(demoBanner);
      send({t:'hello',v:PROTOCOL,token});
    });
    return;
  }
  conn.connect();
}
function onBye(reason) {
  if (DEMO) return; // 演示模式没有真的连线，不要因为 bye 去开 WebSocket（#52 评审）
  const stop = (key, btn) => { setStatus('stopped'); banner(key, btn); conn.stop(); };
  const refresh = { label: 'refresh', fn: () => location.reload() };
  // 服务器重启（部署约停 1 秒；后台存座位 / 院落 / 排播要等 systemd 的 RestartSec=3，约停 3–4 秒）：4–7 秒后才连，
  // 20 秒内连不上照样「正在入寺」（public/conn.js restarted，amzzoo/temple#588）。状态是 offline：不画别人、不显示人数
  if (reason === 'restart') { setStatus('offline'); banner('connecting'); return conn.restarted(); }
  if (reason === 'watchfull') { conn.stop(); return startHttpWatch(); } // 实时观礼满了：改看共享画面（#200 第 4 部分），不重连 WebSocket
  if (reason === 'full' && HW.entering) { HW.entering = false; conn.stop(); return startHttpWatch(); } // 带租约入寺时已经不是他的轮次：回去看共享画面，租约（位置）照旧
  if (reason === 'full') { setStatus('offline'); banner('full', { label: 'watch_btn', fn: startWatch }); return conn.retry(30000); } // 可以选观礼（#116），不选就 30 秒后再试
  if (reason === 'busy') { setStatus('offline'); banner('busy'); return conn.retry(60000); }
  if (reason === 'version') { versionReloading = true; stop(reason, refresh); const d = planReload(SS, Date.now()); if (d !== null) setTimeout(() => location.reload(), d); return; } // #330：错峰、限次自己重载，token 和静坐都在 sessionStorage
  if (reason === 'flood' || reason === 'replaced') return stop(reason, refresh);
  if (reason === 'origin') return stop('origin');
  setStatus('offline'); banner('offline'); conn.retry();
}
// 观礼（#116）：寺里满了，可以先观礼：没有自己的小人、不算人数，看得到山门附近真的访客、听得到钟声。有空位时可以直接入寺（同一条连线送 hello）
function startWatch() { stopHttpWatch(); watchOn(W, 'choose'); banner('connecting'); conn.connect(); }
// 普通观礼（#200 第 4 部分第 2 步，public/httpwatch.js）：实时观礼满了，看大家同一份、每几秒更新一次的 /watch.json。
// 画面上的访客都是真的人（服务器那一刻的位置、目的地、状态），不画动作；太旧就如实说"更新暂停"、不画别人。分页在背景时不拿，回来马上拿。
// 实时观礼有空位（live）时给"改看实时"按钮，访客自己按才连 WebSocket，不会大家一起自动改回去（#116 维护者决定 B）
const HW = { on: false, timer: 0, fails: 0, t: -1, fresh: 0, every: 5000, live: 0, got: false, lease: null, q: '', leaseTimer: 0, entering: false, want: false };
// 第三段（#326）：不再一进来就拿租约；按了「排队入寺」才拿（HW.want）。从实时观礼掉下来、本来就在排的（HW.lease）照旧续
function startHttpWatch() { Object.assign(HW, { on: true, fails: 0, t: -1, fresh: Date.now(), got: false, q: '' }); S.http = true; S.wpos = 0; S.turn = 0; setStatus('connecting'); banner('connecting'); pollWatch(); if (HW.lease) { HW.want = true; renewLease(); } }
function stopHttpWatch() { HW.on = false; S.http = false; clearTimeout(HW.timer); clearTimeout(HW.leaseTimer); } // 租约（HW.lease）留着：入寺、改看实时时交给连线
// 入寺候补的租约（#200 第 4 部分第 3 步）：和实时观礼的人排同一列，照服务器说的 next 续（分页在背景也续，不然会失去位置）。
// 位置、轮到了没有都以服务器回的为准；不认得了（过期、服务重启）就重新排，排到最后（照实）。排不进去（候补满了、同一个网络太多）如实说，只看画面。
// 第三段（#326）：只有访客按了「排队入寺」（HW.want）才拿、才续；轮到了没来、服务器不认得了、排不进去都不自动重新拿，按钮再出现
async function renewLease() {
  clearTimeout(HW.leaseTimer);
  if (!HW.on || !HW.want) return;
  let next = 30_000;
  try {
    const had = HW.lease;
    const r = await fetch('/watch/lease', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(had ? { id: had } : {}), signal: AbortSignal.timeout?.(10_000) });
    const j = await r.json().catch(() => ({}));
    if (!HW.on || !HW.want) return;
    const k = leaseKind(r.status, j, !!had);
    if (k === 'go') { HW.lease = null; HW.want = false; return enterWithLease(); } // 有空位又没人在等：马上入寺（一般的 hello，不带租约）
    if (k === 'ticket') { HW.lease = j.id; HW.q = ''; setTurn(j); next = j.next; }
    else if (k === 'retry') next = 10_000; // 带着租约还失败（代理的 429 / 502 等）：租约和位置留着，过一会再续（Codex 在 #239）
    else { // 不在候补里了：照实说，不自动重新拿
      HW.lease = null; HW.want = false; S.wpos = 0; S.turn = 0; HW.q = k === 'busy' || k === 'full' ? k : '';
      if (k === 'timeout') toast(t('watch_timeout'), 6000);
      if (k === 'busy' || k === 'full') toast(t(k === 'busy' ? 'watch_line_busy' : 'watch_line_full'), 6000);
      if (S.status === 'watch') watchBanner();
      return;
    }
  } catch { next = 10_000; }
  if (!HW.on || !HW.want) return;
  if (S.status === 'watch') watchBanner();
  HW.leaseTimer = setTimeout(renewLease, leaseDelay(next));
}
// 看共享画面的人按「排队入寺」/「取消候补」
function joinHttpLine() { HW.want = true; HW.q = ''; renewLease(); }
function leaveHttpLine() {
  const id = HW.lease; HW.want = false; HW.lease = null; S.wpos = 0; S.turn = 0; clearTimeout(HW.leaseTimer);
  if (id) fetch('/watch/lease', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(leaseCancel(id)), signal: AbortSignal.timeout?.(10_000) }).catch(() => {});
  watchBanner();
}
// 实时观礼的人按「排队入寺」/「取消候补」：只是请求，服务器回 wq 才算
function joinLiveLine() { if (!send(waitMsg())) toast(t('offline_act')); }
function leaveLiveLine() { send(unwaitMsg()); }
// 服务器回的 wq（public/watch.js 的 wqKind）
function onWq(m) {
  const k = wqKind(m);
  if (k === 'go') { send(enterOf(PROTOCOL, token)); return; } // 有空位又没人在等：马上照一般的 hello 入寺（只是请求，入寺快照来了才算）
  if (k === 'turn' || k === 'queued') setTurn(m);
  else {
    S.wpos = 0; S.turn = 0;
    if (k === 'timeout') toast(t('watch_timeout'), 6000);
    if (k === 'busy' || k === 'full') toast(t(k === 'busy' ? 'watch_line_busy' : 'watch_line_full'), 6000);
  }
  if (S.status === 'watch') watchBanner();
}
// 关掉页面：马上让出候补的位置（不用等三个周期）。入寺、改看实时的时候租约已经交给连线，不送
addEventListener('pagehide', () => { if (HW.lease && !HW.entering && S.http) try { navigator.sendBeacon('/watch/lease', JSON.stringify({ id: HW.lease, leave: true })); } catch {} });
function enterWithLease() { HW.entering = true; stopHttpWatch(); banner('connecting'); conn.connect(); } // 轮到了：开连线、带租约入寺
async function pollWatch() {
  clearTimeout(HW.timer);
  if (!HW.on || document.hidden || HW.busy) return; // 同一时间只拿一份（回到前台时可能还有一份在路上）
  HW.busy = true;
  const ac = new AbortController(), kill = setTimeout(() => ac.abort(), fetchTimeout(HW.every)); // 连回应内容一起限时：卡住也会结束、照退避再试
  try {
    const sent = Date.now();
    const r = await fetch('/watch.json', { cache: 'no-cache', signal: ac.signal }); // 浏览器自己带 If-None-Match，没变就是 304
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json();
    if (!HW.on) return;
    if (j.v !== PROTOCOL) { stopHttpWatch(); return onBye('version'); }
    const date = Date.parse(r.headers.get('date') || ''), m = toSnapshot(j, Number.isFinite(date) ? date : undefined);
    if (!m) throw new Error('format');
    HW.fails = 0; HW.every = j.every; HW.live = j.live | 0;
    const age = snapshotAge(j.t, date, Date.now() - sent); // 这份生成了多久（服务器的钟 + 路上和等着处理的时间）：一到就太旧的不画
    if (j.t !== HW.t && !isStale(age, j.every)) { HW.t = j.t; HW.fresh = Date.now() - age; handle(m); } // 新的一份才重画
  } catch { HW.fails++; } finally { clearTimeout(kill); HW.busy = false; }
  if (!HW.on) return;
  staleCheck();
  HW.timer = setTimeout(pollWatch, nextDelay(HW.every, HW.fails));
}
function staleCheck() {
  if (!isStale(Date.now() - HW.fresh, HW.every) || S.status === 'stopped') return false;
  if (S.status !== 'offline') { setStatus('offline'); banner('watch_stale'); }
  return true;
}
// 候补（#116 先来先得）：pos 是第几位（1 = 下一个），hold 是轮到了、座位还替你留几毫秒（服务器说了才算）
function setTurn(m) { S.wpos = m.pos | 0; S.turn = m.hold > 0 ? Date.now() + m.hold : 0; }
// 轮到了：每秒更新"座位替你留 N 秒"；时间到了拿掉入寺按钮（服务器另外排到最后、发新的 wq，Codex 在 #235 指出）
let turnTimer = 0;
function watchBanner() {
  clearTimeout(turnTimer);
  if (S.http) { // 普通观礼：每秒更新"几秒前的画面"
    if (staleCheck()) return;
    turnTimer = setTimeout(() => { if (S.status === 'watch') watchBanner(); }, 1000);
    const age = Math.max(0, Math.round((Date.now() + S.offset - HW.t) / 1000));
    const left = S.turn - Date.now();
    if (left > 0) return banner('watch_turn', { label: 'watch_enter', fn: enterWithLease }, { s: Math.max(1, Math.round(left / 1000)) });
    const queued = HW.lease && S.wpos, key = queued ? 'watch_http_pos' : HW.q ? 'watch_q_no' : 'watch_http';
    const line = queued || HW.want ? { label: 'watch_unwait', fn: leaveHttpLine } : { label: 'watch_wait', fn: joinHttpLine }; // 第三段（#326）：自己按了才排
    return banner(key, line, { n: cfgOf('seats', SEATS), s: Math.round(HW.every / 1000), age, pos: S.wpos }, HW.live > 0 ? { label: 'watch_live', fn: startWatch } : null);
  }
  const left = S.turn - Date.now();
  if (left > 0) turnTimer = setTimeout(() => { if (S.status === 'watch') watchBanner(); }, Math.min(1000, left % 1000 || 1000));
  if (left > 0) banner('watch_turn', { label: 'watch_enter', fn: () => send(enterOf(PROTOCOL, token)) }, { s: Math.max(1, Math.round(left / 1000)) }, { label: 'watch_unwait', fn: leaveLiveLine }); // 只是请求：真的入寺快照来了才不再观礼
  else if (S.wpos > 0) banner('watching', { label: 'watch_unwait', fn: leaveLiveLine }, { n: cfgOf('seats', SEATS), pos: S.wpos });
  else banner(S.free > 0 ? 'watch_idle_free' : 'watch_idle', { label: 'watch_wait', fn: joinLiveLine }, { n: cfgOf('seats', SEATS), free: S.free }); // 第三段（#326）：没在排，按了才排；有空位就照实说有空位（不说"已满"）
}
document.addEventListener('visibilitychange', () => {
  if (S.status === 'live' || S.status === 'demo') send({ t: 'state', away: document.hidden });
  if (document.hidden) { if (!Med.on) Sound.suspend(); } else { Sound.resume(); if (Med.on) wake(); if (HW.on) pollWatch(); versionWatch.check(); } // 回到前景查一次新版本（#330）
});

// ---------- 入寺 ----------
function enterTemple(automatic=false) {
  if(loadStage!==3||sceneEntered)return;
  if(automatic){$('#intro').style.transition='none';scene.FX.veil=0;}
  else { Sound.init(); lecture.prime(); } // 讲堂借这一下点击拿播放许可（#76 2026-12-03 23:11）：不设音源、不拉取媒体，走近讲堂才自动出声
  $('#intro').classList.add('gone');
  scene.FX.entered=true;sceneEntered=true;
  if(scene.renderTest)$('#renderTestPanel').hidden=false;
  renderLoading();
  entryTiming.mark('enter');
  connect();
  if(!automatic){
    setTimeout(() => { Sound.bell(0.55); scene.ring(); }, 1800);
    setTimeout(() => { $('#hint').style.opacity = '0'; }, 14000);
  }
}
$('#enter').addEventListener('click',()=>enterTemple());
if(scene.renderTest){
  const count=$('#renderTestCount');
  for(const n of renderTestCounts)count.add(new Option(n.toLocaleString(),String(n)));
  count.addEventListener('change',()=>{scene.renderTest.setCount(Number(count.value));updateRenderTestPanel();});
  $('#renderTestLOD').addEventListener('change',e=>{scene.renderTest.setLOD(e.target.checked);updateRenderTestPanel();});
  for(const button of document.querySelectorAll('[data-test-view]')){
    button.addEventListener('click',()=>{scene.renderTest.setView(button.dataset.testView);updateRenderTestPanel();});
  }
  $('#renderTestExit').addEventListener('click',()=>{
    demo?.stop();
    scene.renderTest.clear();
    const url=new URL(location.href);
    for(const key of ['render-test','demo','enter','debug'])url.searchParams.delete(key);
    location.assign(url);
  });
}
function updateRenderTestPanel(){
  if(!scene.renderTest||!sceneEntered)return;
  const stats=scene.renderTest.stats(),p=scene.performance();
  for(const button of document.querySelectorAll('[data-test-view]')){
    button.setAttribute('aria-pressed',String(stats.view===button.dataset.testView));
  }
  let status='';
  if(stats.vatState==='off')status=t('test_model_off');
  else if(stats.vatState==='failed'||stats.lod&&stats.atlasState==='failed')status=t('test_assets_failed');
  else if(stats.vatState!=='ready'||stats.lod&&stats.atlasState==='loading'||detailLoad.done<detailLoad.total)status=t('test_loading');
  $('#renderTestStatus').textContent=status;
  $('#renderTestPopulation').textContent=t(p&&stats.vatState==='ready'?'test_population':'test_wait_population',stats);
  $('#renderTestSceneStats').textContent=p?t('test_scene',{
    fps:p.fps.toFixed(1),ms:(1000/p.fps).toFixed(1),p95:p.p95.toFixed(1),frames:p.frames,dpr:stats.dpr,
    calls:p.calls,triangles:p.triangles,geometries:p.geometries,textures:p.textures,
  }):'';
  $('#renderTestActorsStats').textContent=p?t('test_actors',stats):'';
}
$('#sceneLoadPause').addEventListener('click',()=>scene.effects?.setLoadPaused(!detailLoad.paused));
$('#scenePrewarm').addEventListener('click',async()=>{
  warmState='warming';renderLoading();
  try{await scene.prewarm();warmState='warmed';}
  catch{warmState='warmFailed';}
  renderLoading();
});
setInterval(()=>{
  updateRenderTestPanel();
  if(!$('#sceneDiagnostics').open||!$('#timePanel').classList.contains('on'))return;
  const p=scene.performance?.();
  if(!p)return;
  const frame=t('load_perf',{f:p.fps.toFixed(1),p:p.p95.toFixed(1),x:p.max.toFixed(1),c:p.calls,s:(firstFrameMs/1000).toFixed(2)});
  const render=t('load_perfRender',{r:p.raf.toFixed(1),u:p.cpu.toFixed(1),g:p.triangles});
  const resources=t('load_perfResources',{g:p.geometries,t:p.textures,l:p.longTasks??'—'});
  $('#scenePerformance').textContent=[frame,render,resources].join(' · ');
},750);
applyLang();
if (qp.has('debug')) window.__js = { S, get scene() { return scene; }, rebuild: rebuildScene, Med, send, walker, handle, lecture }; // 只给测试用（scene 是 getter：rebuild 以后拿到的是新的）
