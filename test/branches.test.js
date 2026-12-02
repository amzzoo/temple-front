import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import {WORLD} from '../shared/rules.js';
import {defaults,normalizeEffects,presetPatch} from '../public/scene3d/effects-config.js';
import {BODHI_CROWNS} from '../public/scene3d/foliage.js';
import {branchSegments,createBranches} from '../public/scene3d/branches.js';
import {I18N} from '../public/i18n.js';

test('分叉树干（amzzoo/temple#74）：每团树冠一根主枝、两根小枝；从树干上段分出，末端在树冠里', () => {
  const segs=branchSegments();
  assert.equal(segs.length,BODHI_CROWNS.length*3);
  BODHI_CROWNS.forEach(([x,y,z,r],i)=>{
    const [fork,tip,r0,r1]=segs[i*3];
    assert.ok(fork.y>=2.4&&fork.y<=3.2,'从树干上段（树干高 3.2 m）分出');
    assert.ok(Math.hypot(fork.x,fork.z)<1e-9,'分叉点在树干中心线上');
    assert.ok(Math.hypot(tip.x-x,tip.y-y,tip.z-z)<r,'主枝末端藏在这团树冠里');
    assert.ok(r0>r1,'往外变细');
    for(const [a,b,t0,t1] of segs.slice(i*3+1,i*3+3)){
      assert.equal(a,tip,'小枝从主枝末端分出');
      assert.ok(Math.hypot(b.x-x,b.y-y,b.z-z)<r*1.2,'小枝不伸出树冠太多');
      assert.ok(t0<r1+0.01&&t1<t0);
    }
  });
});

test('分叉树干：一个 Mesh、木头颜色、照设定开关；没有菩提树的地图不画；拆掉不留东西', () => {
  assert.ok(defaults().branches.on&&defaults(true).branches.on,'默认开着（几十个三角形，手机也开）');
  assert.equal(normalizeEffects({branches:{on:false}}).branches.on,false);
  assert.equal(presetPatch('saver').branches.on,false);
  assert.equal(presetPatch('fine').branches.on,true);
  for(const lang of Object.keys(I18N))assert.ok(I18N[lang].fx_branches,lang);

  const scene=new THREE.Scene(),material=new THREE.MeshStandardMaterial({vertexColors:true});
  const b=createBranches(scene,WORLD,material);
  assert.ok(WORLD.blocks.bodhi,'这张地图有菩提树');
  assert.ok(scene.children.includes(b.mesh));
  const g=b.mesh.geometry;
  assert.ok(g.attributes.color&&g.attributes.uv,'有顶点颜色（木头）和贴图坐标');
  assert.ok(g.attributes.position.count<2000,'很轻');
  const box=new THREE.Box3().setFromBufferAttribute(g.attributes.position),p=WORLD.blocks.bodhi,c=WORLD.objects.bodhi||{x:p.reduce((s,q)=>s+q[0],0)/p.length,z:p.reduce((s,q)=>s+q[1],0)/p.length};
  assert.ok(box.containsPoint(new THREE.Vector3(c.x,3,c.z)),'在菩提树的位置上');
  b.configure(true);assert.equal(b.mesh.visible,true);
  b.configure(false);assert.equal(b.mesh.visible,false);
  b.dispose();
  assert.ok(!scene.children.includes(b.mesh));

  const none=createBranches(new THREE.Scene(),{...WORLD,blocks:{}},material);
  assert.equal(none.mesh,null);
  none.configure(true);none.dispose();
});
