import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
const THREE = await import('../public/vendor/three.module.min.js');
const {WORLD, ACTIONS, setWorld} = await import('../shared/rules.js');
const {defaults,normalizeEffects,presetPatch,migrateEffects,matchPreset,EFFECTS_REV} = await import('../public/scene3d/effects-config.js');
const {bakeLampLight,lampSources,lampMix,falloff,patchLampLight,lampLightUniforms,createLampLight,RADIUS,TEXEL} = await import('../public/scene3d/lamp-light.js');
const {pickLamps,nearFade,createTempleLights,busyNear,NEAR_FULL,NEAR_END} = await import('../public/scene3d/lighting.js');
const {lampSpot,incenseSpot,incenseLength,smokeDensity,createOfferings,INCENSE} = await import('../public/scene3d/offerings.js');
const {LAMPSTAND,lampstandCup} = await import('../public/scene3d/temple.js');
const {lampPosts,wallLamps} = await import('../public/scene3d/lamps.js');
const {I18N} = await import('../public/i18n.js');
const {posAt} = await import('../shared/room.js');
const {createPaving} = await import('../public/scene3d/paving.js');
const {readFileSync} = await import('node:fs');

const bake=bakeLampLight(WORLD);
const at=(x,z,ch=0)=>{const i=Math.floor((x-bake.x0)/bake.texel),j=Math.floor((z-bake.z0)/bake.texel);return bake.data[(j*bake.width+i)*4+ch]/255;};
const bounds=(p)=>({x0:Math.min(...p.map(q=>q[0])),x1:Math.max(...p.map(q=>q[0])),z0:Math.min(...p.map(q=>q[1])),z1:Math.max(...p.map(q=>q[1]))});

test('远处灯火照明（#74）：烘焙图——灯脚下最亮、照不到 RADIUS 以外；三个通道分开', () => {
  assert.equal(bake.texel,TEXEL);
  const posts=lampPosts(WORLD);
  assert.ok(posts.length>0);
  for(const p of posts){
    assert.ok(at(p.x+0.5,p.z+0.5)>0.8,'灯脚下');
  }
  const s=WORLD.objects.lampstand,b=WORLD.objects.burner;
  assert.ok(at(s.x,s.z+1.2,1)>0.6,'灯台前面（G）');
  assert.ok(at(b.x+1,b.z,2)>0.6,'香炉旁边（B）');
  assert.equal(at(s.x,s.z+RADIUS.stand+0.5,1),0,'灯台照不到 4 m 以外');
  assert.equal(falloff(0,5),1);assert.equal(falloff(5,5),0);assert.ok(falloff(2,5)>falloff(3,5));
  assert.equal(lampSources(setWorld({map:'bamboo'})).length,0,'竹林精舍没有油灯、灯台、香炉');
  setWorld({});
});

test('远处灯火照明：比灯高的墙挡光（不穿墙）；大殿有屋顶，门两侧墙顶的灯照不进殿里', () => {
  // 小地图：一盏石柱油灯（火焰 1.62 m），东边 1.5 m 一道 2.8 m 的院墙
  const box=(x0,x1,z0,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
  const mini={walk:box(-20,20,-20,20),blocks:{lanternL0:box(-.2,.2,-.2,.2),court1N:box(1.5,2,-6,6)},objects:{}};
  const m=bakeLampLight(mini),mat=(x,z)=>{const i=Math.floor((x-m.x0)/m.texel),j=Math.floor((z-m.z0)/m.texel);return m.data[(j*m.width+i)*4]/255;};
  assert.ok(mat(-2.6,0)>0.3,'墙这一边');
  assert.equal(mat(2.6,0),0,'墙那一边同样距离：被挡住');
  assert.equal(mat(1.75,0),0,'墙里面');
  const low={...mini,blocks:{...mini.blocks,court1N:undefined,rail1:box(1.5,2,-6,6)}};delete low.blocks.court1N;
  const n=bakeLampLight(low);assert.ok(n.data[(Math.floor((0-n.z0)/n.texel)*n.width+Math.floor((2.6-n.x0)/n.texel))*4]>0,'比灯矮的石栏不挡');
  const hall=Object.entries(WORLD.blocks).filter(([k])=>/^hall[WES]/.test(k)).map(([,p])=>bounds(p));
  const x0=Math.min(...hall.map(b=>b.x0)),x1=Math.max(...hall.map(b=>b.x1)),z0=Math.min(...hall.map(b=>b.z0)),z1=Math.max(...hall.map(b=>b.z1));
  const tops=lampSources(WORLD).filter(s=>s.hall);
  assert.ok(tops.length>=2,'大殿门两侧墙顶的灯');
  for(const t of tops){
    const inZ=t.z<(z0+z1)/2?t.z+1.5:t.z-1.5;
    assert.ok(inZ>z0&&inZ<z1&&t.x>x0&&t.x<x1);
    assert.equal(at(t.x,inZ),0,'殿里');
    const outZ=t.z<(z0+z1)/2?t.z-1.5:t.z+1.5;
    assert.ok(at(t.x,outZ)>0.3,'殿外');
  }
});

test('远处灯火照明：强度只跟夜里亮度、服务器确认过的供奉数走；关掉、白天的油灯是 0', () => {
  const o=defaults();
  assert.ok(o.lampLight.on&&defaults(true).lampLight.on,'默认开（手机也开）');
  assert.equal(presetPatch('saver').lampLight.on,false,'省电档关');
  assert.equal(presetPatch('fine').lampLight.on,true);
  assert.deepEqual(lampMix(o.lampLight,0,0,0,true),[0,0,0,0],'白天、没有供奉');
  assert.deepEqual(lampMix(normalizeEffects({lampLight:{on:false}}).lampLight,1,5,5,true),[0,0,0,0],'关掉');
  const night=lampMix(o.lampLight,1,0,0);assert.ok(night[0]>0&&night[1]===0&&night[2]===0&&night[3]===0,'夜里只有油灯；新院落关着没有壁灯');
  assert.ok(lampMix(o.lampLight,1,0,0,true)[3]>0,'新院落开着：外墙的壁灯');
  const lit=lampMix(o.lampLight,0,3,2);assert.ok(lit[0]===0&&lit[1]>0&&lit[2]>0,'白天有人供灯、上香：灯台、香炉有一点');
  assert.ok(lampMix(o.lampLight,1,60,0)[1]>lampMix(o.lampLight,1,1,0)[1],'供灯多亮一点');
  assert.equal(lampMix(o.lampLight,1,60,0)[1],lampMix(o.lampLight,1,500,0)[1],'有上限');
  for(const lang of Object.keys(I18N))assert.ok(I18N[lang].fx_lampLight,lang);
});

test('远处灯火照明：着色器加在光照算完之后；不认得的 three 版本直接报错', () => {
  const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  const u=lampLightUniforms();patchLampLight(shader,u);
  assert.equal(shader.uniforms.jsLampMix,u.jsLampMix,'同一组 uniform（每帧只改数字）');
  assert.ok(shader.fragmentShader.includes('outgoingLight+=jsLampLight(diffuseColor.rgb);\n#include <opaque_fragment>'));
  assert.ok(shader.vertexShader.includes('vJsLamp=(modelMatrix*jsLampPos).xyz;'));
  assert.throws(()=>patchLampLight({uniforms:{},vertexShader:'',fragmentShader:''},u),/lamp light/);
  const L=createLampLight(THREE,WORLD);
  L.update(defaults().lampLight,1,2,3,[{x:1,z:2,r:5,ch:0,fade:.5}]);
  const near=L.uniforms.jsLampNear.value;
  assert.deepEqual([near[0].x,near[0].y,near[0].z],[1,2,5]);
  assert.ok(Math.abs(near[0].w-L.mix()[0]*.5)<1e-9,'扣掉那一盏烘焙的一半');
  assert.equal(near[1].w,0);
  L.dispose();
});

test('远处灯火照明：中轴夯土带（Lambert 材质）也接同一组 uniform，暖光不在夯土边上截断（#74 7445207104）', () => {
  const scene=new THREE.Scene(),u=lampLightUniforms();
  const paving=createPaving(scene,WORLD,new THREE.MeshStandardMaterial(),{on:true,size:1},()=>0,u);
  const earth=scene.children.find(m=>m.name==='axis earth');
  assert.equal(earth.material.type,'MeshLambertMaterial');
  const shader={uniforms:{},vertexShader:THREE.ShaderLib.lambert.vertexShader,fragmentShader:THREE.ShaderLib.lambert.fragmentShader};
  earth.material.onBeforeCompile(shader); // three 的 Lambert 着色器有同样的接口（不认得会直接报错）
  assert.ok(shader.fragmentShader.includes('outgoingLight+=jsLampLight(diffuseColor.rgb);\n#include <opaque_fragment>'));
  assert.ok(shader.vertexShader.includes('vJsLamp=(modelMatrix*jsLampPos).xyz;'));
  assert.equal(shader.uniforms.jsLampMix,u.jsLampMix,'和地面、石板是同一个 uniform 对象：每帧改一次全都跟着变');
  assert.equal(earth.material.customProgramCacheKey(),'axis-earth-lamp');
  paving.dispose();
  const plain=new THREE.Scene();createPaving(plain,WORLD,new THREE.MeshStandardMaterial(),{on:true,size:1},()=>0);
  assert.notEqual(plain.children.find(m=>m.name==='axis earth').material.customProgramCacheKey(),'axis-earth-lamp','没给光照图时照旧');
  const src=readFileSync(new URL('../public/scene3d/effects.js',import.meta.url),'utf8');
  assert.match(src,/createPaving\([^;]*lampLight\.uniforms\)/,'effects.js 把同一组 uniform 交给石板路、夯土带');
});

test('近处真灯光（#74）：5–8 m 平滑淡掉（不再 8 m 一刀切）；香炉有人上香也点；看不到大家时不点供奉的灯', () => {
  assert.equal(nearFade(NEAR_FULL),1);assert.equal(nearFade(NEAR_END),0);
  assert.ok(nearFade(6)>nearFade(7)&&nearFade(6)<1);
  const src=lampSources(WORLD),b=WORLD.objects.burner;
  assert.deepEqual(pickLamps(src,{x:b.x,z:b.z},0,0,0,2),[],'白天、没有供奉：一盏都不点');
  const day=pickLamps(src,{x:b.x,z:b.z},0,0,3,2);
  assert.equal(day.length,1);assert.equal(day[0].ch,2,'白天有人上香：香炉');
  const night=pickLamps(src,{x:b.x,z:b.z},1,4,3,2);
  assert.equal(night.length,2);
  assert.ok(night.every((l,i)=>i===0||night[i-1].d<=l.d),'照距离排');
  const scene=new THREE.Scene(),L=createTempleLights(scene,WORLD,2);
  L.update({x:b.x,z:b.z},1,0,{on:true,strength:1},true,3,0);
  assert.ok(L.near().some(n=>n.ch===2),'香炉');
  assert.equal(L.shadowRedraws(),1,'近灯投影开着：画一次');
  L.update({x:b.x,z:b.z},1,0,{on:true,strength:1},true,3,50);
  L.update({x:b.x,z:b.z},1,0,{on:true,strength:1},true,3,260,()=>false);
  assert.equal(L.shadowRedraws(),1,'没有人在动：不重画（以前每 200 ms 画一次，走动的人影子一秒只跟 5 次，#168 7445228091）');
  const asked=[];const busy=(x,z,r)=>{asked.push([x,z,r]);return true;};
  for(const t of [300,333,366])L.update({x:b.x,z:b.z},1,0,{on:true,strength:1},true,3,t,busy);
  assert.equal(L.shadowRedraws(),4,'投影范围里有人在走、在做动作：每帧重画，影子跟得上');
  assert.ok(asked.every(([x,z,r])=>Math.hypot(x-b.x,z-b.z)<1.5&&r===7),'问的是投影那盏灯（香炉）、投影的范围');
  L.update({x:b.x,z:b.z},1,0,{on:true,strength:1},true,3,400,()=>false);
  assert.equal(L.shadowRedraws(),5,'人停下后再画一帧收尾（影子停在最后的位置）');
  L.update({x:b.x,z:b.z},1,0,{on:true,strength:1},true,3,433,()=>false);
  assert.equal(L.shadowRedraws(),5);
  L.update({x:b.x,z:b.z},1,0,{on:true,strength:1},true,3,1500,()=>false);
  assert.equal(L.shadowRedraws(),6,'都没人动：每 SHADOW_MS（1 秒）补画一次（陆续载入的几何）');
  L.update({x:b.x,z:b.z},0,4,{on:true,strength:1},true,3,1600);
  assert.ok(L.near().length>0,'白天有人供灯、上香：真灯光照旧（弱）');assert.equal(L.shadowActive(),false,'白天不画近灯投影');
  L.update({x:b.x,z:b.z},1,0,{on:false,strength:1},true,3,300);
  assert.deepEqual(L.near(),[]);assert.equal(L.shadowActive(),false);
});

test('近灯投影：投影范围里有人在走、在做动作、刚起身才算「在动」（#168 7445228091）', () => {
  const now=1e6,pt=5e4,at=(x,z)=>({x,z,dx:x,dz:z,mt:now-5000});
  const walker={x:0,z:0,dx:10,dz:0,mt:now-1000}; // 一秒前从 (0,0) 出发往 (10,0) 走
  assert.equal(busyNear([walker],1,0,7,now,pt,posAt),true,'旁边有人在走');
  assert.equal(busyNear([walker],30,0,7,now,pt,posAt),false,'离灯太远的人不算');
  assert.equal(busyNear([at(1,1)],0,0,7,now,pt,posAt),false,'站着不动');
  assert.equal(busyNear([{...at(1,1),anim:{type:'bow',t0:pt-500,dur:2000}}],0,0,7,now,pt,posAt),true,'鞠躬中');
  assert.equal(busyNear([{...at(1,1),anim:{type:'bow',t0:pt-3000,dur:2000}}],0,0,7,now,pt,posAt),false,'动作做完了');
  assert.equal(busyNear([{...at(1,1),riseAt:pt-1000}],0,0,7,now,pt,posAt),true,'刚起身');
  assert.equal(busyNear([{x:20,z:0,dx:0,dz:0,mt:now}],0,0,7,now,pt,posAt),false,'刚从远处出发、还没走进来');
  assert.equal(busyNear([],0,0,7,now,pt,posAt),false);
});

test('夜间光影（近灯投影）默认开、手机均衡档也开、省电档关；旧版存的设定照新默认，省电档的照旧', () => {
  assert.equal(defaults().lampShadows.on,true);
  assert.equal(defaults(true).lampShadows.on,true);
  assert.equal(defaults().sunShadows.on,true,'新院落（front#143）：电脑默认开实时太阳阴影');assert.equal(defaults(true).sunShadows.on,false,'手机照旧关');
  assert.equal(presetPatch('saver').lampShadows.on,false);
  assert.equal(matchPreset(defaults()),'balanced');assert.equal(matchPreset(defaults(true),true),'balanced');
  const old={...defaults(),lampShadows:{on:false}};delete old.lampLight;
  assert.equal(normalizeEffects(migrateEffects(old)).lampShadows.on,true,'旧默认的「关」换成新默认');
  assert.equal(normalizeEffects(migrateEffects(old)).lampLight.on,true,'新的一项照默认');
  const saver={...defaults(),...presetPatch('saver')};
  assert.equal(normalizeEffects(migrateEffects(saver)).lampShadows.on,false,'自己选了省电档：照旧');
  // 旧版（rev 1）存的省电档：根本没有 lampLight 这一项（front#141 Codex）
  for(const mobile of [false,true]){
    const legacy={...defaults(mobile),...presetPatch('saver',mobile)};delete legacy.lampLight;
    const m=normalizeEffects(migrateEffects(legacy,mobile),mobile);
    assert.equal(m.lampShadows.on,false,'旧版省电档：近灯投影照旧关');
    assert.equal(m.lampLight.on,false,'旧版省电档：新的远处灯火照明也跟着关');
    assert.equal(matchPreset(m,mobile),'saver','迁移以后还是省电档');
  }
  // rev 2 存的（还没有新院落的三项，front#143）：太阳阴影的旧默认「关」换成新默认；自己开过、调过解析度的照旧；省电档的新三项也关
  for(const mobile of [false,true]){
    const rev2={...defaults(mobile),sunShadows:{on:false,resolution:1024},lampShadows:{on:false},rev:2},saved2={...defaults(mobile),...presetPatch('saver',mobile),rev:2};
    for(const id of ['courtyard','pollen','ritualMotion']){delete rev2[id];delete saved2[id];}
    const a=normalizeEffects(migrateEffects(rev2,mobile),mobile),b=normalizeEffects(migrateEffects(saved2,mobile),mobile);
    assert.equal(a.sunShadows.on,!mobile);assert.equal(a.courtyard.on,true);assert.equal(a.ritualMotion.on,true);
    assert.equal(a.lampShadows.on,false,'rev 2 起近灯投影的「关」是访客自己选的');
    assert.equal(matchPreset(b,mobile),'saver');assert.equal(b.courtyard.on,false);assert.equal(b.sunShadows.on,false);
    assert.deepEqual(normalizeEffects(migrateEffects({...rev2,sunShadows:{on:true,resolution:512}},mobile),mobile).sunShadows,{on:true,resolution:512});
  }
  const tuned={...old,bricks:{on:false}};
  assert.equal(normalizeEffects(migrateEffects(tuned)).lampLight.on,true,'不是省电档：新的一项照默认开');
  const now={...old,rev:EFFECTS_REV};
  assert.equal(normalizeEffects(migrateEffects(now)).lampShadows.on,false,'新版存的（访客自己关的）照旧');
  assert.equal(migrateEffects(null),null);
});

test('供灯（#74）：60 个陶灯一格一盏，都在台面上、互不重叠；第 61 盏起旁边再点一朵', () => {
  const n=LAMPSTAND.cols*LAMPSTAND.rows;
  assert.equal(n,ACTIONS.lamp.slots,'默认 60 个位置');
  const seen=new Set();
  for(let i=0;i<n;i++){
    const p=lampSpot(i),c=lampstandCup(i);
    assert.ok(Math.abs(p.x)<1.7-0.1&&Math.abs(p.z)<0.7-0.1,'在台面上');
    assert.deepEqual([p.x,p.z],[c.x,c.z],'火焰在陶灯上');
    seen.add(p.x.toFixed(3)+','+p.z.toFixed(3));
  }
  assert.equal(seen.size,n);
  assert.ok(Math.abs(lampSpot(n).x-lampSpot(0).x)>0.03,'超过 60 盏不完全叠在一起');
});

test('上香（#74）：香插在炉口一圈；照时间烧短；香烟有香才有、有上限', () => {
  for(let i=0;i<1000;i++){
    const p=incenseSpot(i),r=Math.hypot(p.x,p.z);
    assert.ok(r>=INCENSE.r0-1e-9&&r<=INCENSE.r1+1e-9,'在盖子外、炉沿内');
    assert.ok(p.lean>=0&&p.lean<=INCENSE.lean);
  }
  const ttl=ACTIONS.incense.ttl;
  assert.equal(incenseLength(0,ttl,0),INCENSE.length);
  assert.ok(incenseLength(0,ttl,ttl/2)<INCENSE.length);
  assert.ok(Math.abs(incenseLength(0,ttl,ttl*2)-INCENSE.length*(1-INCENSE.burn))<1e-12,'最短剩三成，到期服务器拿掉');
  assert.equal(smokeDensity(0),0);assert.ok(smokeDensity(3)>0);assert.equal(smokeDensity(100),1);
});

test('供奉的画面：照服务器的名单画；null（看不到大家）什么都不画；拆掉不留东西', () => {
  const scene=new THREE.Scene(),o=createOfferings(scene,WORLD),glow={on:true,strength:.8};
  const lamp=[{id:'a',slot:3,at:0,ttl:3600000},{id:'b',slot:41,at:0,ttl:3600000}];
  const incense=Array.from({length:5},(_,i)=>({id:'i'+i,slot:i*7,at:0,ttl:600000}));
  o.update({lamp,incense},1,0,1000,glow,500);
  assert.deepEqual(o.debug(),{flames:2,sticks:5,smoke:true,halos:3});
  o.update({lamp:lamp.slice(1),incense:[]},0,16,2000,glow,500);
  assert.deepEqual(o.debug(),{flames:1,sticks:0,smoke:false,halos:1},'到期拿掉；白天还有一点光晕');
  o.update(null,1,32,3000,glow,500);
  assert.deepEqual(o.debug(),{flames:0,sticks:0,smoke:false,halos:0},'看不到大家');
  o.update({lamp,incense},1,48,4000,{on:false,strength:.8},500);
  assert.equal(o.debug().halos,0,'光晕跟「远处灯火柔光」开关');
  assert.equal(o.debug().flames,2,'火焰照样有（不是可选的效果）');
  o.dispose();
  assert.equal(scene.children.length,0);
  const bamboo=createOfferings(new THREE.Scene(),setWorld({map:'bamboo'}));setWorld({});
  bamboo.update({lamp,incense},1,0,0,glow,500);
  assert.deepEqual(bamboo.debug(),{flames:0,sticks:0,smoke:false,halos:0},'没有灯台、香炉的地图');
});

test('外墙的壁灯（temple-front#146）：照亮墙外的地、照不进殿里；新院落关着就不点；真灯离墙远一点、只给很近的开', () => {
  const walls=lampSources(WORLD).filter(s=>s.ch===3),lamps=wallLamps(WORLD);
  assert.ok(lamps.length>=16);assert.equal(walls.length,lamps.length);
  for(const l of lamps){
    assert.ok(at(l.x+l.nx*1.2,l.z+l.nz*1.2,3)>.6,'墙外脚下亮');
    assert.equal(at(l.x-l.nx*2,l.z-l.nz*2,3),0,'墙里面照不到');
  }
  const l=lamps.find(p=>p.nx===1&&p.x>20),v={x:l.x+2,z:l.z};
  assert.equal(pickLamps(walls,v,1,0,0,2).length,0,'新院落关着');
  assert.equal(pickLamps(walls,v,0,0,0,2,true).length,0,'白天');
  const on=pickLamps(walls,v,1,0,0,2,true);
  assert.equal(on.length,1,'隔壁那盏太远，不开真灯：走过去换灯时看不出跳');assert.equal(on[0].fade,1);
  const scene=new THREE.Scene(),L=createTempleLights(scene,WORLD,2);
  L.update(v,1,0,{on:true,strength:1},true,0,0,null,true);
  const lit=scene.children.filter(o=>o.isPointLight&&o.intensity>0);
  assert.equal(lit.length,1);assert.ok(Math.abs(lit[0].position.x-l.x-1.05)<1e-6);assert.ok(L.shadowActive(),'墙上、地上有影子');
  assert.equal(L.near()[0].share,.5);
});
