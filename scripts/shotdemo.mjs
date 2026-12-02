import fs from "node:fs";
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
setTimeout(() => fail('超过 120 秒'), 400_000).unref();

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
await send('Page.enable'); await send('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('js_effects_v1',\"{}\")"}); await send('Page.navigate', { url: base + '/?demo&debug&lang=en&hour=10&weather=clear' }); // 带雨：画面真的拿到天气（sceneOpts 的选项被注释吃掉过，temple-front#79）

const result = await ev(`(async () => {
  const s = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 240 && (!document.getElementById('enter') || document.getElementById('enter').disabled); i++) await s(250);
  const enter = document.getElementById('enter');
  if (!enter || enter.disabled) return { ok: false, why: '「入寺」按钮一直没有亮（画面没准备好）' };
  enter.click();
  for (let i = 0; i < 80 && !(window.__js && window.__js.scene && window.__js.scene.FX && window.__js.scene.FX.entered && window.__js.S.status === 'demo'); i++) await s(250);
  const js = window.__js;
  if (!js || !js.scene || !js.scene.FX || !js.scene.FX.entered) return { ok: false, why: '按了入寺，3D 画面没有进去' };
  await s(6000); const J=window.__js; const me=()=>J.S.people.get(J.S.me); J.walker.to({x:34,z:-37}); for(let i=0;i<40&&Math.hypot(me().x-34,me().z+37)>2;i++)await s(1000); const c=document.querySelector('canvas'); const ev=(t,x)=>c.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:x,clientY:300,button:2,buttons:t==='pointerup'?0:2,pointerId:7})); ev('pointerdown',600); for(let i=1;i<=13;i++){ev('pointermove',600+i*20);await s(30);} ev('pointerup',860); document.title=JSON.stringify([me().x,me().z,J.scene?.debug?.lecture?.()]); await s(3000); return {ok:true,status:"shot",calls:1,triangles:1,people:1};
  // 细节几何要在动（temple-front#46）：慢的绘图（这里就是软件绘图）上也要在 25 秒内多载一点或载完，不能卡在 0/n 只剩代理方块
  const notice = document.getElementById('detailNotice'), done = () => (notice.hidden ? Infinity : Number((/(\\d+)\\s*\\/\\s*\\d+/.exec(notice.textContent) || [])[1] ?? -1));
  const before = done();
  let after = before;
  for (let i = 0; i < 100 && after <= before && before !== Infinity; i++) { await s(250); after = done(); }
  if (before !== Infinity && after <= before) return { ok: false, why: '细节几何 25 秒都没有进度（' + notice.textContent + '）：渐进载入卡住了' };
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
  return { ok: true, status: js.S.status, people: js.S.people.size, calls: stats && stats.calls, triangles: stats && stats.triangles, detail: notice.hidden ? 'done' : notice.textContent, freed, rebuilt };
})()`);
if (!result?.ok) fail((result?.why || '页面里的检查没有跑完') + (errors.length ? '\n  ' + [...new Set(errors)].slice(0, 10).join('\n  ') : ''));
if (errors.length) fail('有未处理的例外：\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
if (!(result.calls > 0)) fail('入寺了但没有画任何东西（draw calls = ' + result.calls + '）');
console.log(`✔ 冒烟通过：${result.status}、${result.people} 个人、${result.calls} 次 draw、${result.triangles} 个三角面，细节 ${result.detail}，${result.rebuilt ? '重建一次 ' + result.rebuilt + '，' : ''}${result.freed ? '拆掉时放掉 ' + result.freed + '，' : ''}没有例外`);
const img=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync("plaque.png",Buffer.from(img.result.data,'base64'));console.log('shot');cleanup(); process.exit(0);
