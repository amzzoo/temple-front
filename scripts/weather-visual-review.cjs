// Isolated visual evidence, not a production change or a GPU benchmark.
const {chromium}=require('/tmp/temple-visual/node_modules/playwright');
const {PNG}=require('/tmp/temple-visual/node_modules/pngjs');
const fs=require('node:fs'),{spawn}=require('node:child_process'),path=require('node:path');
const assert=require('node:assert/strict');
const out=path.resolve('weather-evidence');fs.mkdirSync(out,{recursive:true});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const report={mode:'headless software WebGL; same fixed plaza camera; not hardware FPS',runs:[]};
const save=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
const variants=[['original','/tmp/temple-before',false],['before-weather-fix',process.cwd(),true],['fixed',process.cwd(),false]];
function measure(b){const p=PNG.sync.read(b);let sum=0,n=0;for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){const i=(y*p.width+x)*4;sum+=.2126*p.data[i]+.7152*p.data[i+1]+.0722*p.data[i+2];n++;}return sum/n;}
(async()=>{const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
for(let k=0;k<variants.length;k++){
const [name,root,revert]=variants[k],port=4173+k,origin='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['scripts/serve.mjs'],{cwd:root,env:{...process.env,PORT:String(port)},stdio:'inherit'});
const context=await browser.newContext({viewport:{width:1440,height:676},deviceScaleFactor:1});
const page=await context.newPage();const run={name,errors:[],screens:[]};report.runs.push(run);save();
page.on('pageerror',e=>run.errors.push(e.message));
try{
for(let i=0;i<100;i++){try{if((await fetch(origin)).ok)break}catch{}await pause(200);}
if(revert){const source=fs.readFileSync(path.join(root,'public/scene3d/environment.js'),'utf8'),marker='const day = k.weatherDay; // 天气的昼夜色调与环境补光独立';assert.equal(source.split(marker).length,2);await page.route(origin+'/scene3d/environment.js',r=>r.fulfill({status:200,contentType:'text/javascript',body:source.replace(marker,'const day = Math.max(0, Math.min(1, (k.hemi - 0.55) / 1.2));')}));}
// Software WebGL may run slower than the interactive loader's 40ms threshold.
// For screenshots only, bypass that gate, identically in every variant; never use this run for FPS.
await page.route(origin+'/scene3d/effects.js',r=>{
 const source=fs.readFileSync(path.join(root,'public/scene3d/effects.js'),'utf8');
 const marker="now-lastInput<650?'activity':frameGap>40?'slow':''";
 assert.equal(source.split(marker).length,2);
 return r.fulfill({status:200,contentType:'text/javascript',body:source.replace(marker,"''")});
});
run.testOnlyOverride='effects.js: bypass interactive load gate';
await page.goto(origin+'/?render-test&enter&debug&hour=22&weather=clear');
await page.waitForFunction(()=>{const j=window.__js,s=j?.scene;return j?.S.status==='demo'&&s?.renderTest&&s.effects&&!s.effects.loadingPending&&s.effects.debug().geometry.done===s.effects.debug().geometry.total&&s.renderTest.stats().vatState==='ready';},{},{timeout:120000});
await page.evaluate(()=>{window.__js.scene.renderTest.setView('plaza');});
for(const weather of ['clear','rain','fog']){
await page.evaluate(w=>{const e=document.querySelector('#envWeather');e.value=w;e.dispatchEvent(new Event('change',{bubbles:true}));},weather);
await page.waitForFunction(w=>{const s=window.__js.scene,k=s.debug.sky();return k.h===22&&k.weather===w&&s.renderTest.stats().view==='plaza'&&k.rainVisible===(w==='rain');},weather,{timeout:20000});
await pause(1500);
const state=await page.evaluate(()=>{const s=window.__js.scene;return {sky:s.debug.sky(),cam:{...s.debug.cam},geometry:s.effects.debug().geometry,actors:s.renderTest.stats()};});
const file=name+'-'+weather+'.png';const png=await page.locator('#scene').screenshot({path:path.join(out,file),timeout:30000});
const item={weather,file,meanLuma:measure(png),state};run.screens.push(item);save();console.log(JSON.stringify({name,weather,luma:item.meanLuma,sky:state.sky.sky,fog:state.sky.fog,hemi:state.sky.hemi,cam:state.cam}));
}
assert.equal(run.errors.length,0);
}catch(e){run.diagnostic=await page.evaluate(()=>{const j=window.__js,s=j?.scene;return {status:j?.S.status,loading:s?.effects?.loadingPending,geometry:s?.effects?.debug(),stats:s?.renderTest?.stats(),sky:s?.debug?.sky(),body:document.body.innerText.slice(0,2000)};}).catch(e=>String(e));console.log(JSON.stringify(run.diagnostic));await page.screenshot({path:path.join(out,name+'-failure.png'),timeout:10000}).catch(()=>{});throw e;}finally{await context.close();server.kill();save();}
}
const [old,bug,fixed]=report.runs;for(const w of ['clear','rain','fog']){const a=old.screens.find(s=>s.weather===w),b=bug.screens.find(s=>s.weather===w),c=fixed.screens.find(s=>s.weather===w);assert.deepEqual(b.state.cam,c.state.cam);assert.equal(a.state.sky.sky,c.state.sky.sky);assert.equal(a.state.sky.fog,c.state.sky.fog);if(w==='clear'){assert.equal(b.state.sky.sky,c.state.sky.sky);}else{assert.notEqual(b.state.sky.fog,c.state.sky.fog);}}
report.completed=true;save();
}finally{await browser.close();}})().catch(e=>{report.error=String(e.stack||e);save();console.error(e);process.exitCode=1;});
