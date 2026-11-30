const {chromium}=require('/tmp/temple-visual/node_modules/playwright');
const {PNG}=require('/tmp/temple-visual/node_modules/pngjs');
const fs=require('node:fs'),{spawn}=require('node:child_process'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve('monk-evidence');fs.mkdirSync(out,{recursive:true});
const report={mode:'isolated actual people.js + VAT/atlas WebGL; no live visitors',runs:[]};
const save=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
const fixture=`<!doctype html><style>body{margin:0}</style><script type="module">
import * as T from '/vendor/three.module.min.js';
import {createPeople} from '/scene3d/people.js';
import {WORLD} from '/shared/rules.js';
import {regionAt} from '/shared/room.js';
const scene=new T.Scene();scene.background=new T.Color(0x223344);
const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});renderer.setSize(800,600);document.body.append(renderer.domElement);
const camera=new T.PerspectiveCamera(45,800/600,.1,300),z=WORLD.spawn.z-2;
camera.position.set(0,3,z+8);camera.lookAt(0,.65,z-10);camera.updateMatrixWorld();
const me={x:0,z,dx:0,dz:z,mt:Date.now()},other={x:0,z:z-5,dx:0,dz:z-5,mt:Date.now(),away:false};
const S={status:'demo',me:'me',people:new Map([['me',me],['other',other]])};
const people=createPeople(scene,S);people.configure({on:true,detail:1},true);
const projection=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
const view={camera,frustum:new T.Frustum().setFromProjectionMatrix(projection),focal:600/(2*Math.tan(Math.PI/8)),brightness:.65,monkLight:{tint:[1,1,1],direction:[0,1,0],strength:.1}};
let t=10000;
function tick(){t+=100;people.update(Date.now(),t,null,view);renderer.render(scene,camera);}
window.runCase=async(distance,away)=>{
 other.z=other.dz=z-distance;other.away=away;other.leaving=0;
 if(regionAt(me.x,me.z)!==regionAt(other.x,other.z))throw Error('case crosses region');
 for(let i=0;i<10;i++)tick();
 for(let i=0;i<100&&!people.impostors.ready;i++){tick();await new Promise(r=>setTimeout(r,50));}
 for(let i=0;i<8;i++)tick();
 const near=scene.getObjectByName('monk-vat'),far=scene.getObjectByName('monk-impostors'),m=near.count?near:far;
 return {near:near.count,far:far?.count??0,fade:[...m.geometry.getAttribute('aFade').array.slice(0,3)],calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
};
window.runSelfCase=async(away)=>{
 S.people.delete('other');me.away=away;
 const group=new T.Group(),body=new T.Mesh(people.geo.selfStand);group.add(body);group.position.set(0,0,z-5);
 t+=100;people.update(Date.now(),t,{p:me,group,body},view);renderer.render(scene,camera);
 const m=scene.getObjectByName('monk-vat');
 return {near:m.count,fade:[...m.geometry.getAttribute('aFade').array.slice(0,3)],calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
};
window.ready=()=>people.vat.ready;
</script>`;
function pixels(buffer){const p=PNG.sync.read(buffer),bg=p.data.slice(0,3);let n=0;for(let i=0;i<p.data.length;i+=4)if(Math.abs(p.data[i]-bg[0])+Math.abs(p.data[i+1]-bg[1])+Math.abs(p.data[i+2]-bg[2])>3)n++;return n}
(async()=>{const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
for(const [name,root,port] of [['before','/tmp/temple-before',4173],['candidate',process.cwd(),4174]]){
const origin='http://127.0.0.1:'+port,server=spawn(process.execPath,['scripts/serve.mjs'],{cwd:root,env:{...process.env,PORT:String(port)},stdio:'inherit'}),context=await browser.newContext({viewport:{width:800,height:600}}),page=await context.newPage(),run={name,cases:[],errors:[]};report.runs.push(run);page.on('pageerror',e=>run.errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|webgl/i.test(m.text()))run.errors.push(m.text())});
try{for(let i=0;i<100;i++){try{if((await fetch(origin)).ok)break}catch{}await new Promise(r=>setTimeout(r,200));}
await page.route(origin+'/__monk-test.html',r=>r.fulfill({contentType:'text/html',body:fixture}));
await page.goto(origin+'/__monk-test.html');await page.waitForFunction(()=>window.ready?.(),{},{timeout:60000});
for(const [tier,distance] of [['near',5],['far',45]])for(const [state,away] of [['active',false],['away',true],['returned',false]]){
const data=await page.evaluate(([d,a])=>window.runCase(d,a),[distance,away]);
assert.equal(tier==='near'?data.near:data.far,1);assert.equal(tier==='near'?data.far:data.near,0);
const file=name+'-'+tier+'-'+state+'.png',png=await page.locator('canvas').screenshot({path:path.join(out,file)});
const item={tier,state,file,pixels:pixels(png),...data};run.cases.push(item);save();console.log(JSON.stringify({name,...item}));
}
for(const [state,away] of [['active',false],['away',true],['returned',false]]){
 const data=await page.evaluate(a=>window.runSelfCase(a),away);
 assert.equal(data.near,1);
 const file=name+'-self-'+state+'.png',png=await page.locator('canvas').screenshot({path:path.join(out,file)});
 const item={tier:'self',state,file,pixels:pixels(png),...data};run.cases.push(item);save();console.log(JSON.stringify({name,...item}));
}
assert.equal(run.errors.length,0);
}finally{await context.close();server.kill();save();}}
for(const run of report.runs)for(const tier of ['near','far','self']){
 const [active,away,returned]=run.cases.filter(x=>x.tier===tier);
 assert.ok(active.pixels>0);assert.ok(Math.abs(active.pixels-returned.pixels)<=Math.max(2,active.pixels*.02),'returned silhouette within rasterization tolerance');
 assert.equal(active.calls,away.calls);assert.equal(active.triangles,away.triangles);
 if(run.name==='candidate'){assert.equal(away.fade[0],1);assert.ok(away.pixels>=active.pixels*.95);}else{assert.ok(away.pixels<active.pixels*.6);}
}
report.completed=true;save();
}finally{await browser.close()}})().catch(e=>{report.error=String(e.stack||e);save();console.error(e);process.exitCode=1});
