// Experimental visual comparison only. The renderer's normal interactive load guard
// is bypassed equally for both software-WebGL variants, not for performance testing.
const {chromium}=require('/tmp/temple-visual/node_modules/playwright');
const fs=require('node:fs'),{spawn}=require('node:child_process'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve('hall-evidence');fs.mkdirSync(out,{recursive:true});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const report={mode:'software WebGL; not FPS benchmark',runs:[]};
const save=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
(async()=>{const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
for(const [name,root,port] of [['before','/tmp/temple-before',4173],['candidate',process.cwd(),4174]]){
 const origin='http://127.0.0.1:'+port,server=spawn(process.execPath,['scripts/serve.mjs'],{cwd:root,env:{...process.env,PORT:String(port)},stdio:'inherit'});
 const context=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1}),page=await context.newPage();
 const run={name,errors:[],screens:[]};report.runs.push(run);save();page.on('pageerror',e=>run.errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|webgl/i.test(m.text()))run.errors.push(m.text())});
 try{
 for(let i=0;i<100;i++){try{if((await fetch(origin)).ok)break}catch{}await delay(200);}
 await page.route(origin+'/scene3d/effects.js',r=>{const s=fs.readFileSync(path.join(root,'public/scene3d/effects.js'),'utf8'),a="now-lastInput<650?'activity':frameGap>40?'slow':''";assert.equal(s.split(a).length,2);return r.fulfill({status:200,contentType:'text/javascript',body:s.replace(a,"''")});});
 await page.route(origin+'/scene3d/render-test.js',r=>{const s=fs.readFileSync(path.join(root,'public/scene3d/render-test.js'),'utf8'),a="    entrance:{x:world.spawn.x";assert.equal(s.split(a).length,2);return r.fulfill({status:200,contentType:'text/javascript',body:s.replace(a,"    hallFront:{x:world.regions.lecture1.door.x+world.regions.lecture1.door.nx*3,z:world.regions.lecture1.door.z,yaw:world.regions.lecture1.door.nx*Math.PI/2,pitch:.23,dist:14},\n    hallOblique:{x:world.regions.lecture1.door.x+world.regions.lecture1.door.nx*2,z:world.regions.lecture1.door.z,yaw:world.regions.lecture1.door.nx*Math.PI/2+.64,pitch:.37,dist:15},\n    hallInside:{x:world.regions.lecture1.door.x-world.regions.lecture1.door.nx*3,z:world.regions.lecture1.door.z,yaw:world.regions.lecture1.door.nx*Math.PI/2,pitch:.22,dist:6},\n"+a)});});
 await page.goto(origin+'/?render-test&enter&debug&hour=12&weather=clear');
 await page.waitForFunction(()=>{const j=window.__js,s=j?.scene;return j?.S.status==='demo'&&s?.renderTest&&s.effects&&!s.effects.loadingPending&&s.effects.debug().geometry.done===s.effects.debug().geometry.total&&s.renderTest.stats().vatState==='ready';},{},{timeout:180000});
 for(const view of ['hallFront','hallOblique','hallInside']){
 await page.evaluate(v=>window.__js.scene.renderTest.setView(v),view);
 await page.waitForFunction(v=>window.__js.scene.renderTest.stats().view===v,view);
 await delay(1800);
 if(view==='hallFront')await page.addStyleTag({content:'body>*:not(#scene){visibility:hidden!important} #scene{visibility:visible!important}'});
 const data=await page.evaluate(()=>{const s=window.__js.scene;return {camera:{...s.debug.cam},geometry:s.effects.debug().geometry,draw:s.debug.stats(),sky:s.debug.sky()};});
 const file=name+'-'+view+'.png';const clip=await page.evaluate(()=>{const r=document.querySelector('#scene').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};}); await page.screenshot({path:path.join(out,file),clip,timeout:90000,animations:'disabled'});run.screens.push({view,file,data});save();
 console.log(JSON.stringify({name,view,geometry:data.geometry,calls:data.draw.calls,triangles:data.draw.triangles,camera:data.camera}));
 }
 assert.equal(run.errors.length,0);assert.equal(run.screens[0].data.geometry.failed,0);assert.equal(run.screens[0].data.geometry.sources.archive,run.screens[0].data.geometry.total);
 }catch(e){run.diagnostic=await page.evaluate(()=>{const s=window.__js?.scene;return {status:window.__js?.S?.status,geometry:s?.effects?.debug(),render:s?.renderTest?.stats()};}).catch(String);console.log(JSON.stringify(run.diagnostic));await page.screenshot({path:path.join(out,name+'-failure.png'),timeout:10000}).catch(()=>{});throw e;}finally{await context.close();server.kill();save();}
}
report.completed=true;save();
}finally{await browser.close()}})().catch(e=>{report.error=String(e.stack||e);save();console.error(e);process.exitCode=1;});
