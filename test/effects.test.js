import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import {WORLD} from '../shared/rules.js';
import {defaults,normalizeEffects,inPolygon,PRESETS,PRESET_KEYS,presetPatch,matchPreset} from '../public/scene3d/effects-config.js';
import {beveledBox} from '../public/scene3d/bevel.js';
import {wallChunks,selectChunks,createWalls} from '../public/scene3d/walls.js';
import {scatterPoints} from '../public/scene3d/scatter.js';
import {createPaving} from '../public/scene3d/paving.js';
import {createSurfaces} from '../public/scene3d/materials.js';
import {createSunShadows,createTempleLights} from '../public/scene3d/lighting.js';
import {LAMP} from '../public/scene3d/lamps.js'; // 石柱油灯的火焰高度（#73 第 3 步；原来石灯笼是 1.22）
import {createHorizon,distantTreeSites,horizonBounds} from '../public/scene3d/horizon.js';
import {buildWorld} from '../shared/world.js';
import {geometryKey,packGeometry,unpackGeometry} from '../public/scene3d/geometry-data.js';
const {buildGeometryJob,buildTemple,geometryJobs}=await import('../public/scene3d/temple.js');
const {createGeometryStream,geometryPriority}=await import('../public/scene3d/geometry-stream.js');

test('画面设置读取异常值时回退，手机默认关闭重效果，选择不修改共享规则',()=>{
 const before=JSON.stringify(WORLD),d=defaults(true);
 assert.equal(d.grass.on,false);assert.equal(d.normals.on,false);assert.equal(defaults(false).grass.on,true);
 const n=normalizeEffects({bevel:{on:false,amount:500},bricks:{distance:NaN},contact:{strength:-10}});
 assert.equal(n.bevel.on,false);assert.equal(n.bevel.amount,.12);assert.equal(n.bricks.distance,16);assert.equal(n.contact.strength,0);
 assert.deepEqual(n.anisotropy,{on:true,samples:4});
 assert.equal(JSON.stringify(WORLD),before);
});
test('材质过滤默认 4×，受设备限制，关闭回到 1× 并保留贴图',()=>{
 const surfaces=createSurfaces(8);
 const brick=surfaces.material('brick'),ground=surfaces.material('ground');
 surfaces.configure(defaults());
 const textures=[brick.map,ground.map,brick.normalMap,ground.normalMap];
 assert.equal(textures.length,new Set(textures).size);
 for(const texture of textures){
  assert.equal(texture.anisotropy,4);
  assert.equal(texture.minFilter,THREE.LinearMipmapLinearFilter);
  assert.equal(texture.magFilter,THREE.LinearFilter);
 }
 const version=brick.map.version;
 surfaces.configure(defaults());
 assert.equal(brick.map.version,version);
 surfaces.configure(normalizeEffects({anisotropy:{samples:16}}));
 for(const texture of textures)assert.equal(texture.anisotropy,8);
 assert.ok(brick.map.version>version);
 assert.equal(brick.map,textures[0]);
 surfaces.configure(normalizeEffects({anisotropy:{on:false,samples:16}}));
 for(const texture of textures)assert.equal(texture.anisotropy,1);
 surfaces.dispose();
});
test('图片模式复用本地贴图，缺图回落，关掉后释放已载入和迟到的贴图',async()=>{
 const tex=(n)=>new URL(`../public/textures/${n}.webp`,import.meta.url).href; // 贴图网址相对模块（#301）
 const requests=new Map();
 const progress=[];
 const surfaces=createSurfaces(8,url=>new Promise((resolve,reject)=>requests.set(url,{resolve,reject})),p=>progress.push(p));
 const brick=surfaces.material('brick'),stone=surfaces.material('stone');
 const settle=()=>new Promise(resolve=>setImmediate(resolve));
 surfaces.configure(defaults(),false);
 const fallbackMap=brick.map;
 await settle();
 assert.equal(requests.size,0);
 surfaces.configure(defaults());
 await settle();
 assert.equal(requests.size,17);
 const photo=new THREE.Texture(),rough=new THREE.Texture(),late=new THREE.Texture();
 let released=0;
 photo.addEventListener('dispose',()=>released++);
 late.addEventListener('dispose',()=>released++);
 requests.get(tex('brick-color')).resolve(photo);
 requests.get(tex('brick-normal')).reject(Error('missing image'));
 requests.get(tex('brick-rough')).resolve(rough);
 await settle();
 assert.equal(brick.map,photo);
 assert.deepEqual(progress.at(-1),{done:3,failed:1,missing:['brick-normal.webp']});
 assert.equal(brick.roughnessMap,rough);
 surfaces.configure(normalizeEffects({allMaps:{on:false}}));
 assert.equal(brick.map,photo);
 assert.equal(brick.roughnessMap,null);
 assert.equal(brick.normalMap,null);
 surfaces.configure(defaults());
 assert.equal(photo.colorSpace,THREE.SRGBColorSpace);
 assert.equal(photo.anisotropy,4);
 assert.ok(brick.normalMap);
 assert.equal(surfaces.material('brick'),brick);
 surfaces.configure(normalizeEffects({photo:{on:false}}));
 assert.equal(brick.map,fallbackMap);
 assert.deepEqual(progress.at(-1),{done:0,failed:0});
 assert.equal(released,1);
 requests.get(tex('stone-color')).resolve(late);
 requests.get(tex('stone-normal')).reject(Error('missing image'));
 requests.get(tex('stone-ao')).reject(Error('missing image'));
 requests.get(tex('stone-rough')).reject(Error('missing image'));
 await settle();
 assert.equal(released,2);
 assert.equal(stone.map,null);
 assert.deepEqual(progress.at(-1),{done:0,failed:0});
 surfaces.dispose();
});
test('暖灯受附近位置与实际供灯状态限制，日光投影只跟随启用时的近景',()=>{
 const scene=new THREE.Scene(),sun=new THREE.DirectionalLight();
 const world={blocks:{lanternA:[[0,0],[2,2]],lanternB:[[20,20],[22,22]]},objects:{lampstand:{x:8,z:0}}};
 const lights=createTempleLights(scene,world,1),options={on:true,strength:1};
 lights.update({x:1,z:1},1,0,options,true);
 const [light]=scene.children;
 assert.ok(light.isPointLight&&light.intensity>0);
 assert.deepEqual(light.position.toArray(),[1,LAMP.flameY,1]);
 assert.equal(light.castShadow,true);
 lights.update({x:8,z:0},0,1,options);
 assert.deepEqual(light.position.toArray(),[8,1.05,0]);
 assert.ok(light.intensity>0);
 lights.update({x:8,z:0},0,0,options);
 assert.equal(scene.children.length,0);
 const shadows=createSunShadows(scene,sun);
 shadows.setDirection(0,1,0);
 shadows.update({x:7.2,z:9.6},true,true);
 assert.equal(sun.castShadow,true);
 assert.deepEqual(sun.position.toArray(),[7,30,10]);
 assert.deepEqual(sun.target.position.toArray(),[7,0,10]);
 assert.equal(sun.shadow.mapSize.x,1024);
 const previousMap=new THREE.WebGLRenderTarget(1024,1024);
 let released=false;previousMap.addEventListener('dispose',()=>released=true);
 sun.shadow.map=previousMap;
 shadows.update({x:7,z:10},true,true,2048);
 assert.ok(released);assert.equal(sun.shadow.map,null);assert.equal(sun.shadow.mapSize.x,2048);
 shadows.update({x:7,z:10},true,false);
 assert.equal(sun.castShadow,false);
});
test('倒角保持米制外尺寸，不把装饰扩大到碰撞占地之外',()=>{
 for(const amount of [0,.04,.5]){const g=beveledBox(2,1,.4,amount);g.computeBoundingBox();const b=g.boundingBox;
  for(const [value,expected]of [[b.max.x,1],[b.min.x,-1],[b.max.y,.5],[b.max.z,.2],[b.min.z,-.2]])assert.ok(Math.abs(value-expected)<1e-6);
  g.dispose();}
});
test('砖墙视锥与像素筛选不占用镜头外的预算，保留显示容差',()=>{
 const {x,z}={x:-22,z:-22};
 const eye={x,z},parts=wallChunks(WORLD);
 const [near]=selectChunks(parts,eye,16);
 assert.ok(near);
 const frustum={intersectsBox:box=>box===near.box};
 assert.deepEqual(selectChunks(parts,eye,16,24,{frustum,fov:50,screenH:800}),[near]);
 assert.deepEqual(selectChunks(parts,eye,16,24,{frustum,fov:50,screenH:1}),[]);
 assert.deepEqual(selectChunks(parts,eye,16,24,{frustum,fov:50,screenH:1,sunShadows:true}),selectChunks(parts,eye,16));
});
test('外围树林复用实例且始终落在可走区域之外，关闭时释放资源',()=>{
 const core=horizonBounds(WORLD),sites=distantTreeSites(core);
 assert.deepEqual(sites,distantTreeSites(core));
 assert.ok(sites.length>0&&sites.length<=18*17);
 for(const {x,z} of sites){
  assert.ok(!inPolygon(core.x+x,core.z+z,WORLD.walk));
 }
 const scene=new THREE.Scene(),horizon=createHorizon(scene,WORLD,0x4a5640);
 horizon.configure(true);
 const [group]=scene.children;
 assert.equal(group.children.filter(mesh=>mesh.isInstancedMesh).length,2);
 let disposed=0;
 for(const mesh of group.children)mesh.geometry.addEventListener('dispose',()=>disposed++);
 horizon.configure(false);
 assert.equal(scene.children.length,0);
 assert.equal(disposed,3);
});

test('建筑几何可打包往返，院落数和几何设置会切换缓存键',async()=>{
 const world=buildWorld(),options=defaults();
 const job=geometryJobs(world).find(job=>job.id==='hall');
 const original=buildGeometryJob(world,job,options);
 const buffer=packGeometry(original),records=unpackGeometry(buffer);
 assert.equal(records.length,original.length);
 for(const [i,record] of records.entries()){
  assert.equal(record.kind,original[i].kind);
  assert.equal(record.roof,original[i].roof);
  for(const [name,array] of Object.entries(record.attributes)){
   assert.deepEqual(array,original[i].geometry.attributes[name].array);
  }
  original[i].geometry.dispose();
 }
 assert.throws(()=>unpackGeometry(buffer.slice(0,-4)));
 const current=await geometryKey(world,options);
 assert.notEqual(current,await geometryKey(buildWorld({courts:2}),options));
 assert.notEqual(current,await geometryKey(world,normalizeEffects({bevel:{on:false}})));
 assert.equal(current,await geometryKey(world,normalizeEffects({variation:{strength:.4}})));
});
test('Worker 不可用时分区重建，先保留代理轮廓，到齐后替换',()=>{
 const scene=new THREE.Scene(),options=defaults();
 const temple=buildTemple(scene,options,null,true);
 const queued=temple.jobs.length;
 assert.equal(scene.children.filter(mesh=>mesh.name.startsWith('Temple proxy ')).length,queued);
 const p={x:0,z:0},view={player:p,eye:p,target:p,direction:{x:1,z:0},moving:true};
 assert.ok(geometryPriority({x:10,z:0},view)<geometryPriority({x:-10,z:0},view));
 const stream=createGeometryStream(WORLD,options,temple,()=>{});
 for(let i=0;i<500&&stream.status().done<queued;i++)stream.tick(view);
 assert.equal(stream.status().done,queued);
 assert.equal(stream.status().sources.main,queued);
 assert.equal(scene.children.filter(mesh=>mesh.name.startsWith('Temple proxy ')).length,0);
 stream.dispose();temple.dispose();
 assert.equal(scene.children.length,0);
});
test('砖墙按当前地图和距离选择，切换关闭释放实例且不提前释放共享几何',()=>{
 const original=JSON.stringify(WORLD),parts=wallChunks(WORLD);assert.ok(parts.length>0);
 assert.equal(selectChunks(parts,{x:1000,z:1000},16).length,0);
 const scene=new THREE.Scene(),mat=new THREE.MeshLambertMaterial(),walls=createWalls(scene,WORLD,mat);
 for(let n=0;n<32;n++)walls.update({x:-22,z:-22},{on:true,distance:16});
 assert.ok(walls.debug().active>0&&walls.debug().active<=24);assert.ok(scene.children.every(m=>m.isInstancedMesh));
 const tint=new THREE.Color();scene.children[0].getColorAt(0,tint);assert.ok(tint.r>tint.g&&tint.r<.5,'近景沿用红砖颜色');
 walls.update({x:-22,z:-22},{on:true,distance:16},0);const uniform=new THREE.Color();scene.children[0].getColorAt(1,uniform);scene.children[0].getColorAt(0,tint);assert.ok(tint.equals(uniform),'关闭色差后砖色一致');
 const geo=scene.children[0].geometry;let disposed=0;geo.addEventListener('dispose',()=>disposed++);
 walls.update({x:1000,z:1000},{on:false,distance:16});assert.equal(scene.children.length,0);assert.equal(disposed,0);
 walls.dispose();assert.equal(disposed,1);mat.dispose();assert.equal(JSON.stringify(WORLD),original);
});
test('散布结果可复现，避开道路、区域内部和现有障碍',()=>{
 const points=scatterPoints(WORLD,100,735);assert.equal(points.length,100);assert.deepEqual(points,scatterPoints(WORLD,100,735));
 for(const {x,z}of points){assert.ok(Math.abs(x)>=2.5);assert.ok(inPolygon(x,z,WORLD.walk));assert.ok(!Object.values(WORLD.regions).some(r=>inPolygon(x,z,r.poly)));assert.ok(!Object.values(WORLD.blocks).some(p=>inPolygon(x,z,p)));}
});
test('石板不遮住人物脚下光圈，有材质 UV，关闭时释放独有几何',()=>{
 const scene=new THREE.Scene(),mat=new THREE.MeshLambertMaterial(),paving=createPaving(scene,WORLD,mat,{on:true,size:1});
 assert.equal(scene.children.length,2);assert.equal(scene.children[1].name,'axis earth'); // 石板路 + 两旁的夯土带（#73 第 2 步）
 const g=scene.children[0].geometry;g.computeBoundingBox();assert.ok(g.boundingBox.max.y<.025);assert.ok(g.attributes.uv);
 let disposed=false;g.addEventListener('dispose',()=>disposed=true);paving.configure({on:false,size:1});assert.equal(scene.children.length,0);assert.equal(disposed,true);paving.dispose();mat.dispose();
});

test('石板沿坡面整体转动，路面保持刚性，石板使用独立 UV',()=>{
 const scene=new THREE.Scene(),material=new THREE.MeshLambertMaterial();
 const heightAt=(x,z)=>.04*x+.02*z;
 const paving=createPaving(scene,WORLD,material,{on:true,size:1},heightAt);
 const {position,normal,uv}=scene.children[0].geometry.attributes;
 let topVertices=0,offsetUV=false;
 for(let i=0;i<position.count;i++){
  if(normal.getY(i)<.99)continue;
  const x=position.getX(i),z=position.getZ(i),offset=position.getY(i)-heightAt(x,z);
  assert.ok(Math.abs(normal.getX(i)/normal.getY(i)+.04)<1e-5);
  assert.ok(Math.abs(normal.getZ(i)/normal.getY(i)+.02)<1e-5);
  assert.ok(offset>=.0139&&offset<=.0211);
  offsetUV||=Math.abs(uv.getX(i)-x)>.1;
  topVertices++;
 }
 assert.ok(topVertices>0&&offsetUV);
 paving.dispose();material.dispose();
});

test('地面防重复（#74）：替换点在 three 的原始着色器里都还在；开关只改 uniform；照片和程序地面用同一份材质', async () => {
  const {patchTiling,tilingUniforms,configureTiling,FAR_RATIO}=await import('../public/scene3d/ground-tiling.js');
  const shader={vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader,uniforms:{}};
  patchTiling(shader,THREE.ShaderChunk.normal_fragment_maps);
  assert.match(shader.vertexShader,/jsWorld=\(modelMatrix\*vec4\(transformed,1\.\)\)\.xyz/);
  assert.ok(!shader.fragmentShader.includes('#include <map_fragment>'),'颜色贴图换成防重复采样');
  assert.ok(shader.fragmentShader.includes('jsTex( normalMap, vNormalMapUv )'),'法线用同一组偏移，凹凸和颜色对得上');
  assert.throws(()=>patchTiling({vertexShader:'',fragmentShader:''},''),/missing/,'three 升级后替换点不见了就报错，不悄悄失效');
  const o=defaults();
  assert.ok(o.tiling.on&&o.tilingFar.on&&defaults(true).tiling.on,'默认开着（两次采样，手机也开）');
  const u=tilingUniforms(o);
  assert.equal(u.jsTile.value,1);assert.equal(u.jsTileFar.value.y,o.tilingFar.distance*FAR_RATIO);
  configureTiling(u,normalizeEffects({tiling:{on:false},tilingFar:{distance:20}}));
  assert.equal(u.jsTile.value,0);assert.deepEqual([u.jsTileFar.value.x,u.jsTileFar.value.y],[20,20*FAR_RATIO]);
  configureTiling(u,normalizeEffects({tiling:{strength:0}}));
  assert.equal(u.jsTile.value,0,'强度 0 等于关掉');
  const s=createSurfaces(4),ground=s.material('ground');s.configure(o,false);
  assert.equal(typeof ground.onBeforeCompile,'function');
  const cacheKey=ground.customProgramCacheKey();
  configureTiling(u,normalizeEffects({mipmap:{bias:-2}}));
  assert.equal(u.jsMipBias.value,-2);
  configureTiling(u,normalizeEffects({mipmap:{on:false,bias:-2}}));
  assert.equal(u.jsMipBias.value,0);
  assert.equal(ground.customProgramCacheKey(),cacheKey,'开关不重新编译');
  // #147 ChatGPT P2：颜色和法线的混合权重只看位置（同一个），远处淡化不被防重复的开关拦住
  const {TILING_GLSL,TILING_MAP}=await import('../public/scene3d/ground-tiling.js');
  const mixLine=TILING_GLSL.split('\n').find((l)=>l.includes('return mix(a,b'));
  assert.ok(mixLine&&!/a\.|b\./.test(mixLine.replace('mix(a,b','')),'混合权重不用采样出来的颜色');
  const gate=TILING_MAP.indexOf('if(jsTile>.5)'),far=TILING_MAP.indexOf('jsFar*');
  assert.ok(far>0&&gate>far,'远处淡化在防重复的开关外面');
  configureTiling(u,normalizeEffects({tiling:{on:false},tilingFar:{on:true}}));
  assert.equal(u.jsTile.value,0);assert.equal(u.jsTileFarOn.value,1,'只开远处淡化');
  assert.notEqual(s.material('stone').customProgramCacheKey(),'js-ground-tiling-1','只改地面');
  s.dispose();
});

test('画质档：一次换一整组、都在范围内，均衡就是本机默认，调过一项就是自定，不动要重建的几项',()=>{
  for(const mobile of [false,true]){
    assert.equal(matchPreset(defaults(mobile),mobile),'balanced');
    for(const name of PRESETS){
      const patch=presetPatch(name,mobile);
      assert.deepEqual(Object.keys(patch),PRESET_KEYS);
      for(const id of ['smooth','bevel','monkSmooth','relief','paving'])assert.ok(!(id in patch),id);
      const applied=normalizeEffects({...defaults(mobile),...patch},mobile);
      for(const id of PRESET_KEYS)assert.deepEqual(applied[id],patch[id],name+' '+id);
      assert.equal(matchPreset(applied,mobile),name);
    }
  }
  const saver=presetPatch('saver');
  assert.equal(saver.grass.on,false);assert.equal(saver.sunShadows.on,false);assert.equal(saver.dpr.pixelRatio,0.75);
  const fine=presetPatch('fine',true);
  assert.equal(fine.grass.on,true);assert.equal(fine.sunShadows.on,true);assert.equal(fine.sunShadows.resolution,2048);
  const tweaked=defaults();tweaked.grass.density=1.2;
  assert.equal(matchPreset(tweaked),'custom');
  assert.equal(presetPatch('auto'),null);
});
