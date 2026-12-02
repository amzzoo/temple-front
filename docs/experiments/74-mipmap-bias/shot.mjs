// #74 mipmap bias experiment: one Chrome, sequential. node shot.mjs <outdir> <dpr> <bias,...>
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [out, dprArg, biasArg] = process.argv.slice(2);
const DPR = Number(dprArg || 1), BIASES = (biasArg || '0,-0.5,-1,-1.5').split(',').map(Number);
mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = 'C:/temple/tf-74', chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const kids = [], dirs = [];
const cleanup = () => { for (const k of kids) try { k.kill(); } catch {} for (const d of dirs) try { rmSync(d, { recursive: true, force: true }); } catch {} };
setTimeout(() => { console.error('timeout'); cleanup(); process.exit(1); }, 900_000).unref();
const port = 20000 + Math.floor(Math.random() * 20000);
kids.push(spawn(process.execPath, ['scripts/serve.mjs'], { cwd: root, env: { ...process.env, PORT: String(port) }, stdio: 'ignore' }));
const base = `http://127.0.0.1:${port}`;
for (let i = 0; i < 50; i++) { try { if ((await fetch(base + '/')).ok) break; } catch {} await sleep(200); }
const dport = 9300 + Math.floor(Math.random() * 600), profile = mkdtempSync(join(tmpdir(), 'exp74-')); dirs.push(profile);
const chrome = spawn(chromePath, ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--no-default-browser-check', `--remote-debugging-port=${dport}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' }); kids.push(chrome);
let target;
for (let i = 0; i < 300 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${dport}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const wait = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); wait.get(m.id)?.(m); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); return r.result?.result?.value ?? r.result?.exceptionDetails?.exception?.description; };
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 700, deviceScaleFactor: DPR, mobile: false });
const shot = async (name) => { const img = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(out, name), Buffer.from(img.result.data, 'base64')); };
const url = base + '/?demo&debug&lang=en&hour=12';
await send('Page.navigate', { url }); await sleep(3000);
const fx = { mipmap: { on: true, bias: 0 }, dpr: { on: true, pixelRatio: DPR } };
await ev(`localStorage.clear();localStorage.setItem('js_effects_v1',${JSON.stringify(JSON.stringify(fx))});1`);
await send('Page.navigate', { url }); await sleep(1500);
console.log(await ev(`(async () => {
  const s = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 240 && (!document.getElementById('enter') || document.getElementById('enter').disabled); i++) await s(250);
  document.getElementById('enter').click();
  for (let i = 0; i < 80 && !(window.__js?.scene?.FX?.entered); i++) await s(250);
  const notice = document.getElementById('detailNotice');
  for (let i = 0; i < 240 && !notice.hidden; i++) await s(250);
  await s(8000);
  return JSON.stringify({ detail: notice.hidden ? 'done' : notice.textContent, cam: window.__js.scene.debug.cam, sel: !!document.getElementById('effect-mipmap-value'), aniso: document.getElementById('effect-anisotropy-value')?.max, anisoVal: document.getElementById('effect-anisotropy-value')?.value, gl: (()=>{const g=document.createElement('canvas').getContext('webgl2');const e=g.getExtension('EXT_texture_filter_anisotropic');return [g.getParameter(g.RENDERER), e?g.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT):'none'];})() });
})()`));
const log = [];
for (const bias of BIASES) {
  const r = await ev(`(async () => {
    const s = (ms) => new Promise((r) => setTimeout(r, ms));
    const sel = document.getElementById('effect-mipmap-value'); sel.value = '${bias}'; sel.dispatchEvent(new Event('change')); await s(2500);
    const fr = []; let last = performance.now();
    await new Promise((res) => { let n = 0; const f = (t) => { fr.push(t - last); last = t; if (++n < 30) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    fr.shift(); fr.sort((a, b) => a - b);
    const st = window.__js.scene.debug.stats();
    return { median: fr[fr.length >> 1], p90: fr[Math.floor(fr.length * .9)], dpr: st.dpr, calls: st.calls, sel: sel.value, fx: JSON.parse(localStorage.getItem('js_effects_v1') || '{}').mipmap };
  })()`);
  const tag = `b${bias}`;
  await shot(`${tag}_a.png`);
  for (let k = 1; k <= 3; k++) { await ev(`window.__js.scene.debug.cam.yaw += 0.0005; new Promise(r=>setTimeout(r,2000))`); await shot(`${tag}_t${k}.png`); }
  await ev(`window.__js.scene.debug.cam.yaw -= 0.0015; new Promise(r=>setTimeout(r,2000))`);
  await shot(`${tag}_c.png`);
  log.push({ bias, ...r }); console.log(JSON.stringify({ bias, ...r }));
}
writeFileSync(join(out, 'log.json'), JSON.stringify(log, null, 1));
cleanup(); process.exit(0);
