import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import {WORLD} from '../shared/rules.js';
import {defaults,normalizeEffects} from '../public/scene3d/effects-config.js';
import {createSurfaces} from '../public/scene3d/materials.js';
import {patchWeathering} from '../public/scene3d/weathering.js';
import {patchBrickTone,brickToneUniforms,configureBrickTone,contrasted,linearMean,PHOTO_BRICK_MEAN} from '../public/scene3d/brick-tone.js';
import {wallChunks,wallBricks,brickRandom,BRICK,createWalls} from '../public/scene3d/walls.js';

const raw=()=>({vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader,uniforms:{}});
const compile=m=>{const shader=raw();m.onBeforeCompile(shader);return shader;};

test('墙面 B（amzzoo/temple#74）：色图对比 0.88 放在颜色贴图取样之后，大范围色差在风化之前；替换点不见了就报错', () => {
  const shader=raw();patchWeathering(shader);patchBrickTone(shader,THREE.ShaderChunk);
  const f=shader.fragmentShader;
  assert.match(f,/sampledDiffuseColor\.rgb=clamp\(mix\(vec3\(0\.55\),sampledDiffuseColor\.rgb,0\.88\),0\.,1\.\);\n\tdiffuseColor \*= sampledDiffuseColor;/);
  assert.ok(!f.includes('#include <map_fragment>'),'用的是改过的 map_fragment');
  const tone=f.indexOf('jsBrickTone(diffuseColor.rgb);'),weather=f.indexOf('jsWeathering(diffuseColor.rgb);');
  assert.ok(tone>0&&weather>tone,'色差先、墙脚风化后');
  assert.ok(f.indexOf('float jsWeatherNoise(')<f.indexOf('void jsBrickTone('),'噪声函数先定义');
  assert.match(f,/vJsWeather\.x\+vJsWeather\.z,vJsWeather\.y\)\/2\.50/,'连续的世界坐标，两种墙向都对');
  assert.match(f,/\.7\*jsWeatherNoise\(q\)\+\.3\*jsWeatherNoise\(q\*\.33\+9\.1\)/);
  assert.throws(()=>patchBrickTone(raw(),THREE.ShaderChunk),/jsWeatherNoise/,'要先 patchWeathering');
  assert.throws(()=>{const s=raw();patchWeathering(s);patchBrickTone(s,{map_fragment:''});},/sampledDiffuseColor/,'three 升级后替换点不见了就报错');
});

test('墙面 B：强度跟着「色差」走（默认 0.12，关掉是 0），只改 uniform；对比后的平均亮度', () => {
  const u=brickToneUniforms(defaults());
  assert.ok(Math.abs(u.jsBrickMacro.value-.12)<1e-9);
  configureBrickTone(u,normalizeEffects({variation:{on:false}}));assert.equal(u.jsBrickMacro.value,0);
  configureBrickTone(u,normalizeEffects({variation:{strength:.36}}));assert.ok(Math.abs(u.jsBrickMacro.value-.24)<1e-9);
  assert.ok(Math.abs(contrasted(PHOTO_BRICK_MEAN)-.578)<1e-3);
  assert.equal(contrasted(.55),.55);
  assert.equal(linearMean(new Uint8Array([255,255,255,255,0,0,0,255])),.5);
});

test('墙面 B+C 的材质：只有砖墙和立体砖有这一段、cache key 分开；法线 0.25 只给砖墙；立体砖不加法线贴图、色调跟远处整面墙', () => {
  const s=createSurfaces(4),o=defaults();
  const stone=s.material('stone'),brick=s.material('brick'),detail=s.material('brickDetail'),wood=s.material('wood');
  s.configure(o,false);
  const [a,b,d,w]=[stone,brick,detail,wood].map(compile);
  assert.ok(b.fragmentShader.includes('jsBrickTone(')&&d.fragmentShader.includes('jsBrickTone('));
  assert.ok(!a.fragmentShader.includes('jsBrickTone(')&&!w.fragmentShader.includes('jsBrickTone('),'屋顶、石、木不受影响');
  assert.ok(!a.fragmentShader.includes('sampledDiffuseColor.rgb=clamp'),'石材的贴图对比不变');
  assert.equal(brick.customProgramCacheKey(),'temple-pbr-weather-brick');
  assert.equal(detail.customProgramCacheKey(),'temple-pbr-weather-brick');
  assert.equal(stone.customProgramCacheKey(),'temple-pbr-weather','其他材质不和砖墙共用编译结果');
  assert.equal(b.uniforms.jsBrickMacro,d.uniforms.jsBrickMacro,'远近同一个 uniform');
  assert.ok(Math.abs(brick.normalScale.x-.25)<1e-9,'砖墙法线 0.25');
  assert.ok(Math.abs(stone.normalScale.x-.35)<1e-9,'其他材质照旧 0.35');
  assert.equal(detail.normalMap,null,'立体砖照实验 C 不加法线贴图');
  assert.ok(brick.map,'远处整面墙有程序砖纹');
  assert.ok(detail.color.r<.9&&detail.color.r>.8&&detail.color.r===detail.color.b,'照程序砖纹（对比后）的平均亮度压暗');
  const version=brick.version;
  s.configure(normalizeEffects({variation:{on:false}}),false);
  assert.equal(b.uniforms.jsBrickMacro.value,0);assert.equal(brick.version,version,'不标 needsUpdate');
  s.configure(normalizeEffects({bricks:{on:false}}),false);
  assert.equal(detail.color.r,1,'不画砖纹时不压暗');
  s.dispose();
});

const court=wallChunks(WORLD).filter(p=>/^court/.test(p.id));
const half=BRICK.seam/2;

test('墙面 C：28×10 cm 错缝、缝 8 mm、深浅 ±2 mm、偏移 ±1 mm，都在原墙范围里', () => {
  const p=court[0],bricks=wallBricks(p),wall=p.axis?p.b.z1-p.b.z0:p.b.x1-p.b.x0;
  assert.ok(bricks.length>0);
  for(const [x,y,z,w,h,d,tone] of bricks){
    const along=p.axis?x-p.b.x0:z-p.b.z0,len=p.axis?w:d,thick=p.axis?d:w;
    assert.ok(along-len/2>=Math.max(half,p.start)-1e-9&&along+len/2<=Math.min(p.len-half,p.end)+1e-9,'不出这一段、墙两头留半条缝');
    assert.ok(len<=BRICK.width-BRICK.seam+1e-9);
    assert.ok(Math.abs(h-(BRICK.rowH-BRICK.seam))<1e-9);
    assert.ok(Math.abs(thick-(wall-2*BRICK.inset))<=2*BRICK.depth+1e-9,'砖面深浅总幅 4 mm');
    assert.ok(thick<wall-.17,'凸出底墙 8–12 mm，不碰墙脚、压顶的外缘');
    assert.ok(y-h/2>0&&y+h/2<=p.h+BRICK.jitter-half+1e-9,'不超过墙高，不遮压顶');
    assert.ok(tone>=-1&&tone<=1);
  }
  const rows=new Set(bricks.map(b=>Math.round((b[1]-BRICK.rowH/2)/BRICK.rowH)));
  assert.equal(rows.size,Math.round(p.h/BRICK.rowH),'院墙 2.8 m 是 28 行（以前浮点误差少一行）');
  const row0=bricks.filter(b=>Math.abs(b[1]-BRICK.rowH/2)<.002).map(b=>{const a=p.axis?b[0]-p.b.x0:b[2]-p.b.z0,l=p.axis?b[3]:b[5];return [a-l/2,a+l/2];}).sort((a,b)=>a[0]-b[0]);
  for(let i=1;i<row0.length;i++){const gap=row0[i][0]-row0[i-1][1];assert.ok(gap>=BRICK.seam-2*BRICK.jitter-1e-9&&gap<=BRICK.seam+2*BRICK.jitter+1e-9,'缝 8 mm ± 偏移');}
  assert.deepEqual(wallBricks(p),bricks,'同一段每次建出来都一样');
  assert.equal(brickRandom(1,2,3,0),brickRandom(1,2,3,0));assert.notEqual(brickRandom(1,2,3,0),brickRandom(1,2,4,0));
});

test('墙面 C：分块切开的砖两半刚好接上、颜色深浅一样，不多一条缝', () => {
  const byWall=new Map();for(const p of court)(byWall.get(p.id)||byWall.set(p.id,[]).get(p.id)).push(p);
  const [parts]=[...byWall.values()].filter(v=>v.length>1);assert.ok(parts,'有一面院墙分成两段以上');
  const [a,b]=parts,cut=a.end,key=v=>Math.round(v*1e6);
  const ends=new Map();
  for(const r of wallBricks(a)){const at=a.axis?r[0]-a.b.x0:r[2]-a.b.z0,l=a.axis?r[3]:r[5];if(Math.abs(at+l/2-cut)<1e-9)ends.set(key(r[1]),r);}
  let joined=0;
  for(const r of wallBricks(b)){const at=b.axis?r[0]-b.b.x0:r[2]-b.b.z0,l=b.axis?r[3]:r[5];if(Math.abs(at-l/2-cut)>1e-9)continue;
    const left=ends.get(key(r[1]));assert.ok(left,'切口两边同一块砖');
    assert.equal(left[6],r[6],'色差一样');assert.equal(a.axis?left[5]:left[3],a.axis?r[5]:r[3],'深浅一样');joined++;}
  assert.ok(joined>=Math.floor(a.h/BRICK.rowH)/2,'错缝的那一半行在切口正好切到砖中间');
});

test('墙面 C：色差默认 ±18%（照「色差」强度），关掉色差全部同色；换强度不重建', () => {
  const scene=new THREE.Scene(),mat=new THREE.MeshLambertMaterial(),walls=createWalls(scene,WORLD,mat);
  for(let n=0;n<32;n++)walls.update({x:-22,z:-22},{on:true,distance:16});
  const base=new THREE.Color().setHex(BRICK.color),c=new THREE.Color();let lo=Infinity,hi=-Infinity;
  for(const m of scene.children)for(let i=0;i<m.count;i++){m.getColorAt(i,c);const k=c.r/base.r;lo=Math.min(lo,k);hi=Math.max(hi,k);}
  assert.ok(lo>=.82-1e-6&&hi<=1.18+1e-6&&lo<.85&&hi>1.15,`±18%：${lo.toFixed(3)}…${hi.toFixed(3)}`);
  const builds=walls.debug().builds;
  walls.update({x:-22,z:-22},{on:true,distance:16},0);
  for(const m of scene.children)for(let i=0;i<m.count;i++){m.getColorAt(i,c);assert.ok(Math.abs(c.r-base.r)<1e-6);}
  assert.equal(walls.debug().builds,builds,'只重写实例颜色');
  walls.dispose();mat.dispose();
});
