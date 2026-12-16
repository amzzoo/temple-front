// 真浏览器冒烟（amzzoo/temple#394）：无头 Chrome 打开演示模式、按「入寺」，3D 画面要建得起来、不能有未处理的例外。
// 单元测试不建整个场景，抓不到「整个画面建不起来」这一类（temple-front#36 → #40、#23 → #28）。
// 用法：node scripts/smoke-browser.mjs [--url http://127.0.0.1:4173] [--chrome <路径>]
//   没给 --url 就自己起 scripts/serve.mjs（随机端口）；Chrome 照 --chrome、环境变量 CHROME、常见路径找。不加任何依赖：Chrome 调试协议 + Node 自带 WebSocket。
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CANDIDATES = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const chromePath = arg('--chrome') || process.env.CHROME || CANDIDATES.find((p) => existsSync(p));
if (!chromePath) { console.error('找不到 Chrome：用 --chrome 或环境变量 CHROME 指定'); process.exit(2); }

const kids = [], dirs = [];
const cleanup = () => { for (const k of kids) try { k.kill(); } catch {} for (const d of dirs) try { rmSync(d, { recursive: true, force: true }); } catch {} };
const fail = (msg) => { console.error('✖ 冒烟失败：' + msg); cleanup(); process.exit(1); };
setTimeout(() => fail('超过 240 秒'), 240_000).unref();

let base = arg('--url');
if (!base) {
  const port = 20000 + Math.floor(Math.random() * 20000);
  const root = fileURLToPath(new URL('..', import.meta.url));
  kids.push(spawn(process.execPath, ['scripts/serve.mjs'], { cwd: root, env: { ...process.env, PORT: String(port) }, stdio: 'ignore' }));
  base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) { try { if ((await fetch(base + '/')).ok) break; } catch {} await sleep(200); }
}

const dport = 9300 + Math.floor(Math.random() * 600), profile = mkdtempSync(join(tmpdir(), 'smoke-')); dirs.push(profile);
const flags = ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--no-default-browser-check', `--remote-debugging-port=${dport}`, `--user-data-dir=${profile}`];
if (process.env.CI) flags.push('--no-sandbox', '--disable-dev-shm-usage'); // CI 的容器里 Chrome 的沙箱常常起不来
const chrome = spawn(chromePath, [...flags, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] }); kids.push(chrome);
let chromeErr = '', chromeExit = null;
chrome.stderr.on('data', (d) => { chromeErr = (chromeErr + d).slice(-2000); });
chrome.on('exit', (code) => { chromeExit = code; });
let target;
// CI 的机器忙的时候 Chrome 起来要比较久（temple-front#46 有一次 15 秒内没起来）：等到 60 秒，Chrome 自己先结束了就不再等
for (let i = 0; i < 300 && !target && chromeExit === null; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${dport}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
if (!target) fail('Chrome 没有起来（' + chromePath + (chromeExit !== null ? `，退出码 ${chromeExit}` : '，60 秒') + '）' + (chromeErr ? '\n' + chromeErr.trim().split('\n').slice(-8).join('\n') : ''));
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const wait = new Map(), errors = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.exceptionThrown') errors.push('exception: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console.error: ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
  wait.get(m.id)?.(m);
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 700, deviceScaleFactor: 1, mobile: false });
await send('Page.enable'); await send('Page.navigate', { url: base + '/?demo&debug&lang=en&weather=rain' }); // 带雨：画面真的拿到天气（sceneOpts 的选项被注释吃掉过，temple-front#79）

const result = await ev(`(async () => {
  const s = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 240 && (!document.getElementById('enter') || document.getElementById('enter').disabled); i++) await s(250);
  const enter = document.getElementById('enter');
  if (!enter || enter.disabled) return { ok: false, why: '「入寺」按钮一直没有亮（画面没准备好）' };
  enter.click();
  for (let i = 0; i < 80 && !(window.__js && window.__js.scene && window.__js.scene.FX && window.__js.scene.FX.entered && window.__js.S.status === 'demo'); i++) await s(250);
  const js = window.__js;
  if (!js || !js.scene || !js.scene.FX || !js.scene.FX.entered) return { ok: false, why: '按了入寺，3D 画面没有进去' };
  await s(3000);
  // 细节几何要在动（temple-front#46）：慢的绘图（这里就是软件绘图）上也要在 25 秒内多载一点或载完，不能卡在 0/n 只剩代理方块
  const notice = document.getElementById('detailNotice'), done = () => (notice.hidden ? Infinity : Number((/(\\d+)\\s*\\/\\s*\\d+/.exec(notice.textContent) || [])[1] ?? -1));
  const before = done();
  let after = before;
  for (let i = 0; i < 100 && after <= before && before !== Infinity; i++) { await s(250); after = done(); }
  if (before !== Infinity && after <= before) return { ok: false, why: '细节几何 25 秒都没有进度（' + notice.textContent + '）：渐进载入卡住了' };
  const both=()=>js.scene.debug.lecture().buddhaState==='ready'&&js.scene.debug.backgroundBuddha()==='ready';
  for(let i=0;i<80&&!both();i++)await s(250);
  if(!both())return {ok:false,why:'Buddha load states: plaza='+js.scene.debug.lecture().buddhaState+', background='+js.scene.debug.backgroundBuddha()};
  const stats = js.scene.debug && js.scene.debug.stats ? js.scene.debug.stats() : null;
  if (stats && stats.rain !== true) return { ok: false, why: '开了 ?weather=rain，画面上没有雨（天气没交给画面？）' };
  // 画质档（效果面板最上面）：选「省电」草要关、选单要认得出是省电；再选回「均衡」（本机默认），不能有例外
  const preset = document.getElementById('effectPreset'), grass = document.getElementById('effect-grass');
  if (!preset || !grass) return { ok: false, why: '效果面板没有画质档或草的开关' };
  const pick = async (v) => { preset.value = v; preset.dispatchEvent(new Event('change')); await s(600); };
  await pick('saver');
  if (preset.value !== 'saver' || grass.checked) return { ok: false, why: '选了省电，选单是 ' + preset.value + '、草' + (grass.checked ? '还开着' : '关了') };
  await pick('balanced');
  if (preset.value !== 'balanced') return { ok: false, why: '选回均衡，选单是 ' + preset.value };
  // 手指和点一下要是同一个（amzzoo/temple#368 #360：两份清单漏过绕塔）：用真的滑鼠事件走 app.js / index.js 的处理，pointermove 看游标、
  // pointerdown + pointerup 看点到什么（tapProbe：只回报、不真的去做），两边要一样。画面一格一格试，再对准每样东西（物件、扫把、木桩、绕塔、别人）试；
  // 近看一次、拉远俯看一次。地上走路、佛像、装饰是普通指针，点了是 null
  const handTap = await (async () => {
    const cv = document.getElementById('scene'), rc = cv.getBoundingClientRect(), dbg = js.scene.debug, seen = {}, bad = [];
    const src = [...document.scripts].find((x) => /app\\.js/.test(x.src)).src, { WORLD } = await import(src.replace(/app\\.js.*$/, 'shared/rules.js'));
    let tapped; dbg.tapProbe((t) => { tapped = t; });
    const kindOf = (t) => !t ? null : t.kind === 'object' ? (t.key === 'circuit' ? 'circuit' : /^leaf\\d+$/.test(t.key) ? 'leaf' : WORLD.objects[t.key]?.to ? 'portal' : t.key.replace(/\\d+$/, '')) : t.kind;
    const probe = (x, y, label) => {
      if (!(x > 2 && y > 2 && x < rc.width - 2 && y < rc.height - 2)) return;
      const o = { clientX: x, clientY: y, pointerId: 41, pointerType: 'mouse', isPrimary: true, bubbles: true };
      cv.dispatchEvent(new PointerEvent('pointermove', { ...o, buttons: 0 }));
      const hand = cv.style.cursor === 'pointer', h = kindOf(js.scene.hit(x, y));
      tapped = undefined;
      cv.dispatchEvent(new PointerEvent('pointerdown', { ...o, button: 0, buttons: 1 }));
      cv.dispatchEvent(new PointerEvent('pointerup', { ...o, button: 0, buttons: 0 }));
      const k = tapped === undefined ? 'no-tap' : kindOf(tapped);
      if (hand !== !!(k && k !== 'no-tap') || h !== k) bad.push(label + '@' + Math.round(x) + ',' + Math.round(y) + ' 手指 ' + hand + ' / 指到 ' + h + ' / 点到 ' + k);
      if (k && k !== 'no-tap') seen[k] = (seen[k] || 0) + 1;
    };
    const round = (pose) => {
      for (let i = 1; i < 16; i++) for (let j = 1; j < 10; j++) probe((rc.width * i) / 16, (rc.height * j) / 10, pose + ' 格');
      for (const k of Object.keys(WORLD.objects)) { const p = dbg.screenOf(k); if (p) probe(p.x, p.y, pose + ' ' + k); }
      for (const b of dbg.sweep().brooms) for (const [x, y, z] of [[b.x, 0.3, b.z], [b.stake.x, 1.0, b.stake.z]]) { const p = dbg.screenOf({ x, y, z }); probe(p.x, p.y, pose + ' 扫把' + b.n); }
      const c = dbg.circuit(); for (const q of [c.post, c.start].filter(Boolean)) { const p = dbg.screenOf({ x: q.x, y: q.y ?? 0.3, z: q.z }); probe(p.x, p.y, pose + ' 绕塔'); }
      for (const id of [...js.S.people.keys()].filter((id) => id !== js.S.me).slice(0, 12)) { const q = dbg.seatOf(id); if (q) probe(q.x, q.y - q.r * 0.5, pose + ' 人'); }
    };
    const cam = dbg.cam, keep = { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist };
    round('近看');
    cam.pitch = 1.1; cam.dist = 28; await s(1500);
    round('俯看');
    Object.assign(cam, keep); dbg.tapProbe(null); await s(800);
    cv.dispatchEvent(new PointerEvent('pointerleave', { pointerId: 41, pointerType: 'mouse' }));
    if (cv.style.cursor === 'pointer') bad.push('滑鼠离开画面以后还是手指');
    return { bad, seen };
  })();
  if (handTap.bad.length) return { ok: false, why: '手指和点一下对不上 ' + handTap.bad.length + ' 处：' + handTap.bad.slice(0, 6).join('；') };
  // 有没有人、山门看得到要看演示的随机站位（temple-front#144：只剩落叶 14、钟 2 就红过一次），落叶和钟每次都在：至少两种、共 5 次才算试到
  if (Object.keys(handTap.seen).length < 2 || Object.values(handTap.seen).reduce((a, b) => a + b, 0) < 5) return { ok: false, why: '试的地方几乎都点不到东西（' + JSON.stringify(handTap.seen) + '）：检查没有试到' };
  // 同一条连线上重建一次画面（#414 换地图的做法：拆掉旧的、在同一个 renderer 上建新的）：还在入寺状态、照样画得出来
  let rebuilt = null;
  if (js.rebuild) {
    const ms = js.rebuild(); await s(3000);
    const st = js.scene.debug.stats();
    if (!js.scene.FX.entered || !(st.calls > 0)) return { ok: false, why: '重建画面以后没有画东西或不在入寺状态（draw calls ' + st.calls + '）' };
    rebuilt = ms + ' ms';
  }
  // 最后整个拆掉（amzzoo/temple#414 换地图要用）：几何要全部放掉、贴图最多剩 1 张（three 自己第一帧建的查表贴图），回圈要停
  let freed = null;
  if (js.scene.dispose) {
    const geo0 = stats.geometries, tex0 = stats.textures;
    js.scene.dispose(); await s(1500);
    const st = js.scene.debug.stats();
    if (st.geometries !== 0 || st.textures > 1) return { ok: false, why: '拆掉画面以后还有 ' + st.geometries + ' 个几何、' + st.textures + ' 张贴图没放掉（原来 ' + geo0 + ' / ' + tex0 + '）' };
    freed = geo0 + ' 个几何、' + (tex0 - st.textures) + ' 张贴图';
  }
  const extra = performance.getEntriesByType('resource').map((r) => r.name).filter((n) => /scene3d\\/(preview|visits|courtyard-art|interior|gable|bodhi|ridges|morning|ritual-motion|room-camera)\\.js|\\/court\\//.test(n));
  if (extra.length) return { ok: false, why: '没有 visit 也下载了试景的档：' + extra.join('、') };
  return { ok: true, status: js.S.status, people: js.S.people.size, calls: stats && stats.calls, triangles: stats && stats.triangles, detail: notice.hidden ? 'done' : notice.textContent, freed, rebuilt, handTap: handTap.seen };
})()`);
if (!result?.ok) fail((result?.why || '页面里的检查没有跑完') + (errors.length ? '\n  ' + [...new Set(errors)].slice(0, 10).join('\n  ') : ''));
if (errors.length) fail('有未处理的例外：\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
if (!(result.calls > 0)) fail('入寺了但没有画任何东西（draw calls = ' + result.calls + '）');
console.log(`✔ 冒烟通过：${result.status}、${result.people} 个人、${result.calls} 次 draw、${result.triangles} 个三角面，细节 ${result.detail}，${result.rebuilt ? '重建一次 ' + result.rebuilt + '，' : ''}${result.freed ? '拆掉时放掉 ' + result.freed + '，' : ''}没有例外，手指和点一下一致（试到 ${Object.entries(result.handTap || {}).map(([k, v]) => k + ' ' + v).join('、')}）`);
// 试景预览（temple-front#143）：?demo&visit=hall 也要建得起来、两个新动作载得到、换得回原景、拆得干净
await send('Page.navigate', { url: base + '/?demo&debug&lang=en&visit=hall&weather=clear&hour=8.5' });
await sleep(1000);
const tour = await ev(`(async () => {
  const s = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 240 && !(document.getElementById('enter') && !document.getElementById('enter').disabled); i++) await s(250);
  const enter = document.getElementById('enter');
  if (!enter || enter.disabled) return { ok: false, why: '「入寺」按钮一直没有亮' };
  enter.click();
  const js = window.__js, lab = () => js.scene.debug.lab?.();
  for (let i = 0; i < 120 && !(js.scene.FX?.entered && js.S.status === 'demo' && lab()?.[0] === 2); i++) await s(250);
  if (!js.scene.FX?.entered) return { ok: false, why: '3D 画面没有进去' };
  if (lab()?.[0] !== 2) return { ok: false, why: '新动作没有载到（' + JSON.stringify(lab()) + '）' };
  await s(3000);
  const calls = js.scene.debug.stats().calls, triangles = js.scene.debug.stats().triangles;
  const b = [...document.querySelectorAll('nav button')].find((x) => x.textContent === '看原景');
  if (!b) return { ok: false, why: '没有「看原景」按钮' };
  b.click(); await s(1500); b.click(); await s(1500);
  js.scene.dispose(); await s(1500);
  const st = js.scene.debug.stats();
  if (st.geometries !== 0 || st.textures > 1) return { ok: false, why: '拆掉以后还有 ' + st.geometries + ' 个几何、' + st.textures + ' 张贴图' };
  return { ok: true, calls, triangles };
})()`);
if (!tour?.ok) fail('试景预览：' + (tour?.why || '页面里的检查没有跑完') + (errors.length ? '\n  ' + [...new Set(errors)].slice(0, 10).join('\n  ') : ''));
if (errors.length) fail('试景预览有例外：\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
console.log(`✔ 试景预览通过：${tour.calls} 次 draw、${tour.triangles} 个三角面，拆得干净`);
cleanup(); process.exit(0);
