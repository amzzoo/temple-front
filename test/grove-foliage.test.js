import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import {defaults} from '../public/scene3d/effects-config.js';
import {buildBamboo} from '../shared/bamboo.js';
import {buildWorld} from '../shared/world.js';
const R=await import('../shared/rules.js');
const {buildTemple}=await import('../public/scene3d/temple.js');
const {groveFoliage,grovePlan,CULMS}=await import('../public/scene3d/bamboo-grove.js');
const {createPuffCards}=await import('../public/scene3d/foliage.js');

// 维护者 2026-12-03（amzzoo/temple#74）：所有树都要有贴图，竹林精舍的竹叶、树也一样；纯色只当图集做不出来、关掉树木贴图时的代替
test('竹林的叶子：每丛竹的叶团都在，禅修场两旁 10 棵树；那烂陀寺没有', () => {
  const f=groveFoliage(buildBamboo());
  const perClump=CULMS+Math.ceil(CULMS/2);
  assert.equal(f.bamboo.length,grovePlan().length*perClump,'每丛 5 根竹竿：顶上 5 团、中段 3 团');
  assert.equal(f.trees.length,10);
  for(const p of f.bamboo)assert.ok(p.r>0&&p.y>2&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.color>0);
  assert.deepEqual(groveFoliage(buildBamboo()),f,'同一个种子，同样的位置');
  assert.ok(groveFoliage(buildBamboo(),{density:0.5}).bamboo.length<f.bamboo.length,'竹林密度照样作用在竹叶上');
  assert.deepEqual(groveFoliage(buildWorld({courts:4})),{bamboo:[],trees:[]});
});

test('叶团的贴图卡片：每团两张交叉、一次 draw，颜色照叶团自己的绿', () => {
  const tex=new THREE.Texture(),puffs=[{x:1,y:5,z:2,r:1,sy:1.6,color:0x4f7a3a},{x:-3,y:6,z:0,r:.8,sy:1.4,color:0x6f8f45}];
  const m=createPuffCards(tex,puffs);
  assert.ok(m.isInstancedMesh);assert.equal(m.count,4);assert.equal(m.material.map,tex);
  assert.ok(m.material.alphaTest>0,'透明的地方不画（也不投影）');
  const c=new THREE.Color();m.getColorAt(2,c);assert.equal(c.getHex(),0x6f8f45);
  assert.equal(createPuffCards(tex,[]).count,0,'没有叶团：零张');
});

test('竹林精舍：有图集画贴图卡片、不画纯色叶团；关掉才换成纯色；放掉时一起放掉；那烂陀寺不画', () => {
  R.setWorld({map:'bamboo'});
  try{
    const scene=new THREE.Scene(),temple=buildTemple(scene,defaults(),null,false);
    const s0=temple.groveLeaves();
    assert.ok(s0.puffs>groveFoliage(R.WORLD).bamboo.length,'竹林 + 可走范围里的竹丛');
    assert.equal(s0.cards+Number(s0.fallback),0,'图集还没做好：先不画（马上就做好）');
    temple.setFoliage(null);
    let s=temple.groveLeaves();
    assert.equal(s.textured,false);assert.equal(s.fallback,true,'没有图集：纯色叶团');
    const atlases={leaf:new THREE.Texture(),tree:new THREE.Texture(),bamboo:new THREE.Texture()};
    temple.setFoliage(atlases);
    s=temple.groveLeaves();
    assert.equal(s.textured,true);assert.equal(s.fallback,false,'有图集：只有贴图卡片');
    assert.equal(s.cards,s.puffs*2+s.trees*3);
    const cards=scene.children.filter(m=>m.userData.groveLeaves);
    assert.deepEqual(cards.map(m=>m.material.map).sort((a,b)=>a.id-b.id),[atlases.tree,atlases.bamboo].sort((a,b)=>a.id-b.id),'竹叶用竹叶图集、树用整棵树的图集');
    temple.setFoliage(atlases);
    assert.deepEqual(scene.children.filter(m=>m.userData.groveLeaves),cards,'同一份图集：不重建');
    temple.dispose();
    assert.equal(scene.children.filter(m=>m.userData.groveLeaves).length,0,'放掉以后场景里没有竹林的叶子');
  }finally{R.setWorld({map:'nalanda',courts:4});}
  const scene=new THREE.Scene(),temple=buildTemple(scene,defaults(),null,false);
  temple.setFoliage({leaf:new THREE.Texture(),tree:new THREE.Texture(),bamboo:new THREE.Texture()});
  assert.deepEqual(temple.groveLeaves(),{puffs:0,trees:0,cards:0,textured:false,fallback:false});
  temple.dispose();
});
