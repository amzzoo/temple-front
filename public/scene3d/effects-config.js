// 只管本机画面，不写服务器 cfg。数字边界是前台效果的操作范围。
export const EFFECTS = [
  ['smooth','fx_smooth','detail',6,24,2,12],
  ['monkSmooth','fx_monkSmooth','detail',1,3,1,2],
  ['bevel','fx_bevel','amount',0,0.12,0.01,0.04],
  ['bricks','fx_bricks','distance',4,32,1,16],
  ['paving','fx_paving','size',0.5,2,0.1,1],
  ['variation','fx_variation','strength',0,0.5,0.02,0.18],
  ['terrain','fx_terrain','strength',0,1,0.05,0.5],
  ['tiling','fx_tiling','strength',0,1,0.05,0.7],
  ['tilingFar','fx_tilingFar','distance',6,40,1,16],
  ['grass','fx_grass','density',0.1,2,0.1,0.7],
  ['gravel','fx_gravel','density',0.1,2,0.1,0.5],
  ['leaves','fx_leaves','density',0.1,2,0.1,0.4],
  ['contact','fx_contact','strength',0,0.7,0.05,0.3],
  ['normals','fx_normals','strength',0,1,0.05,0.35],
  ['anisotropy','fx_anisotropy','samples',1,16,1,4],
  ['photo','fx_photo'],
  ['allMaps','fx_allMaps'],
  ['pbr','fx_pbr','distance',4,80,1,24],
  ['lamps','fx_lamps','strength',0,2,0.1,1],
  ['sunShadows','fx_sunShadows','resolution',[512,1024,2048],null,null,1024],
  ['staticShadows','fx_staticShadows'],
  ['indoorShade','fx_indoorShade'], // 室内遮光（amzzoo/temple#74）：在殿里剖开屋顶时，屋顶照样挡太阳；要开着太阳阴影（静态或实时）才看得出来 // 静态投影（amzzoo/temple#74）：建筑、墙、树投到地上的阴影，只在太阳方向变了才重画；开实时太阳阴影时停用
  ['horizon','fx_horizon'],
  ['treeCards','fx_treeCards','distance',[20,36,60],null,null,36], // 树木贴图；distance：菩提树的叶片卡片在镜头几米内画（amzzoo/temple#74，V6.7.23 原型的 20 / 36 / 60 m），更远每团少画一张卡片，照样是贴图（维护者 2026-12-03：所有树都要有贴图，远处不换成没有贴图的树冠）；关掉这一项才是纯色的树冠、竹叶
  ['geometryStream','fx_geometryStream'],
  ['relief','fx_relief','height',0,2,0.05,0.6], // 地势轻微起伏（#73）：只改画法，服务器、寻路照旧是平面；height 是大范围起伏的幅度（米）
  ['crowd','fx_crowd','faint',0,0.8,0.05,0.18], // 远处人群（#116）：名单外的真人画成简化的人群（格子人数是真的，位置是大概的）；faint 是"淡一点"（amzzoo/temple#333 第 3 步；0.18 = 原来的透明度 0.82，默认值待维护者看过再定）
  ['crowdAtlas','fx_crowdAtlas'], // 远处人群用图集（amzzoo/temple#333 第 3 步）：和远景人物同一张图集、2 个三角形一人、礼拜时不上传；关掉是原来的简化小人
  ['mist','fx_mist','range',0.25,2,0.05,1], // 远处淡雾的档位（#74）：0.25 约等于原型的浓雾 18–120 m（16–65 m），1.6 约等于极淡 105–340 m；晴天、阴天的淡雾距离 × 倍数（range）；关掉几乎没有雾；雨、雾天气照旧
  ['clouds','fx_clouds'],
  ['dpr','fx_dpr','pixelRatio',[0.75,1,1.5,2,2.5,0],null,null,1],
  ['mipmap','fx_mipmap','bias',[0,-1,-2,-3,-4,99],null,null,0],
  ['lampShadows','fx_lampShadows'], // 夜间光影：离镜头最近那盏灯的投影（#74，维护者 2026-12-05：默认开，手机的「均衡」也开；省电档关）
  ['monkModel','fx_monkModel'], // 人物低模（#168）：Tripo 1000 Mesh + GPU 顶点动画；关掉就画原来的程序模型
  ['monkLod','fx_monkLod','nearLimit',0,200,1,60],
  ['monkAtlas','fx_monkAtlas','scale',[1,0.5],null,null,1], // 远景人物、远处人群的图集（amzzoo/temple#481）：1 完整（96 像素一格）、0.5 一半（48 像素一格，两张约少下载 2.2 MB）；手机默认一半；关掉就是完整的
  ['bamboo','fx_bamboo','density',0.2,1,0.1,1], // 竹林精舍外围的密竹林（amzzoo/temple#511，原型的 cfg.bambooDensity）：隔几丛取一丛；关掉只剩可走范围里的竹丛。是静态几何，改了要按"套用"重建
  ['lotus','fx_lotus','density',0.2,2,0.1,1], // 莲池的莲叶、莲花（amzzoo/temple#382）：画在地图上的池子里（竹林精舍），只是画面
  ['groundMix','fx_groundMix','strength',0,1,0.05,0.6], // 地面多材质（amzzoo/temple#74）：黄土、林地落叶、碎石、苔藓成片分布，乘在原来的颜色上
  ['weathering','fx_weathering','strength',0,1,0.05,0.5], // 墙脚风化、青苔（amzzoo/temple#74）：砖石立面靠近地面的一段变暗、带苔斑；只改 uniform，马上生效
  ['lampLight','fx_lampLight','strength',0,2,0.05,1], // 远处灯火照明（amzzoo/temple#74）：每盏油灯、有人供灯的灯台、有人上香的香炉照到地面、墙壁的暖光（开场烘焙一张图，不加光源、不加阴影 pass）
  ['lampGlow','fx_lampGlow','strength',0,1.5,0.05,0.8], // 远处灯火柔光（amzzoo/temple#74）：夜里每盏石柱油灯一团光晕，一次 draw；近处有真的灯光，淡掉
  ['branches','fx_branches'], // 分叉树干（amzzoo/temple#74）：菩提树干上段分出伸进树冠的主枝、小枝，一次 draw
  ['birds','fx_birds','count',0,16,1,8], // 鸟（amzzoo/temple#382）：停在菩提树、佛塔顶上，偶尔飞过；靠近才听得见鸟叫。只是画面，不算人数
  ['courtyard','fx_courtyard','distance',[20,33,50],null,null,33], // 新院落（temple-front#143）：讲堂立面、大殿山墙和室内、山门、花草；distance：花草、落叶这些小东西画到几米。关掉回到原来的画法，只留林荫树（它们是障碍）
  ['pollen','fx_pollen','density',0.1,1,0.1,1], // 晴天白天飘的花粉（#143）：一次 draw
  ['ritualMotion','fx_ritualMotion'], // 扫地、上香的新动作（#143）：入寺以后下载约 1.2 MB；关掉不下载，照原来的动作
  ['templeMonks','fx_templeMonks'], // 寺里的僧人（#146）：经行、打坐的一队，不是访客；入寺以后下载约 1.7 MB，关掉不下载。是内容不是画质，不跟着画质档开关
];
export const defaults = (mobile=false) => Object.fromEntries(EFFECTS.map(([id,,param,,,,value]) => {
  const on = !(mobile && ['grass','leaves','normals','sunShadows','staticShadows'].includes(id));
  const initial=mobile&&id==='monkSmooth'?1:mobile&&id==='contact'?.20:mobile&&id==='monkAtlas'?0.5:value;
  return [id, param ? {on, [param]:initial} : {on}];
}));
// 存在访客浏览器里的设定（effects.js）带着版本 rev。默认值改过的项目，旧版存下来的照新默认：
// rev 2（#74，2026-12-05）：夜间光影（lampShadows）默认改开。旧版存的"关"多半只是当时的默认，换成新默认；
// 但存的设定正好是「省电」档的，照旧关着（那是访客自己选的），新的「远处灯火照明」也跟着省电档关。
// rev 3（temple-front#143，2026-12-16）：新院落上线，电脑的实时太阳阴影（sunShadows）默认改开，旧版存的"关"照新默认；省电档的人，新加的几项也跟着关。
export const EFFECTS_REV=3;
const NEW_IN={2:['lampLight'],3:['courtyard','pollen','ritualMotion']};
export function migrateEffects(saved,mobile=false){
  if(!saved||typeof saved!=='object'||saved.rev>=EFFECTS_REV)return saved;
  const out={...saved};
  // 旧版还没有的项目：比对省电档时当它和省电档一样（关），不然旧的省电档永远对不上（front#141 Codex）
  const rev=saved.rev??1,off={};
  for(const [since,ids] of Object.entries(NEW_IN))if(rev<since)for(const id of ids)if(!saved[id])off[id]={on:false};
  if(matchPreset(normalizeEffects({...saved,...off},mobile),mobile)==='saver')return {...out,...off};
  if(rev<2)delete out.lampShadows;
  if(!saved.sunShadows?.on)delete out.sunShadows;
  return out;
}
export function normalizeEffects(raw,mobile=false){
  const out=defaults(mobile);
  for(const [id,,param,min,max] of EFFECTS){const v=raw?.[id];if(!v||typeof v!=='object')continue;
    if(typeof v.on==='boolean')out[id].on=v.on;
    if(param&&Number.isFinite(v[param])){
      if(Array.isArray(min)){if(min.includes(v[param]))out[id][param]=v[param];}
      else out[id][param]=Math.min(max,Math.max(min,v[param]));
    }
  }return out;
}
// 画质档（ARCHITECTURE 第 9 节、第 12 节第 5 阶段的"前台画质选单"）：访客自己按一下换一整组，之后每一项照样能自己调。
// 不是自动画质（不量 FPS、不替访客改）。只动马上生效、吃设备的几项；要重建的（smooth、bevel、monkSmooth）、地势、地面图案不动。
// "均衡"就是这台设备的默认值（手机照样关草、落叶、法线）。各档的内容是起点，维护者看过再调。
export const PRESETS=['saver','balanced','fine'];
const PRESET_SWITCHED=['bricks','grass','gravel','leaves','contact','normals','photo','allMaps','pbr','sunShadows','staticShadows','indoorShade','groundMix','lampShadows','lampLight','clouds','lotus','birds','weathering','lampGlow','branches','courtyard','pollen','ritualMotion'];
export const PRESET_KEYS=[...PRESET_SWITCHED,'anisotropy','dpr','monkLod','monkAtlas'];
export function presetPatch(name,mobile=false){
  if(!PRESETS.includes(name))return null;
  const base=defaults(mobile),out=Object.fromEntries(PRESET_KEYS.map(id=>[id,{...base[id]}]));
  if(name==='saver'){
    for(const id of PRESET_SWITCHED)out[id].on=false;
    out.anisotropy.samples=1;out.dpr.pixelRatio=0.75;out.monkLod.nearLimit=20;out.monkAtlas.scale=0.5;
  }else if(name==='fine'){
    for(const id of PRESET_SWITCHED)out[id].on=true;
    out.anisotropy.samples=8;out.dpr.pixelRatio=0;out.sunShadows.resolution=2048;out.pbr.distance=40;out.monkLod.nearLimit=120;out.monkAtlas.scale=1;
  }
  return out;
}
// 现在的设定正好是哪一档；自己调过其中任何一项就是 'custom'。
export function matchPreset(options,mobile=false){
  for(const name of PRESETS){const p=presetPatch(name,mobile);
    if(PRESET_KEYS.every(id=>Object.entries(p[id]).every(([k,v])=>options?.[id]?.[k]===v)))return name;}
  return 'custom';
}
export function seeded(seed=73){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export const bounds = poly => ({x0:Math.min(...poly.map(p=>p[0])),x1:Math.max(...poly.map(p=>p[0])),z0:Math.min(...poly.map(p=>p[1])),z1:Math.max(...poly.map(p=>p[1]))});
export function inPolygon(x,z,poly){let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[c,d]=poly[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes;}return yes;}
