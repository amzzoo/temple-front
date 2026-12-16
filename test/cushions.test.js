import test from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
import * as THREE from '../public/vendor/three.module.min.js';
import {buildWorld} from '../shared/world.js';
const {cushionLayout,createCushions,CUSHION_RADIUS}=await import('../public/scene3d/temple.js');
test('all cushions fit their room, avoid obstacles and preserve central aisle',()=>{
 for(const courts of [0,1,4,7]){
  const world=buildWorld({courts}),layout=cushionLayout(world);
  assert.equal(layout.length,1+courts);
  assert.deepEqual(layout,cushionLayout(world));
  for(const region of layout){
   const r=world.regions[region.id],{x,z,nx,nz}=r.door;
   for(const p of region.points){
    assert.ok(Math.abs(p.x-region.c.x)+CUSHION_RADIUS<=region.w/2);
    assert.ok(Math.abs(p.z-region.c.z)+CUSHION_RADIUS<=region.d/2);
    assert.ok(Math.abs(-(p.x-x)*nz+(p.z-z)*nx)-CUSHION_RADIUS>=2.2);
    for(const poly of Object.values(world.blocks)){
     const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]),m=CUSHION_RADIUS+.29;
     assert.ok(p.x<=Math.min(...xs)-m||p.x>=Math.max(...xs)+m||p.z<=Math.min(...zs)-m||p.z>=Math.max(...zs)+m);
    }
    assert.ok(region.points.every(q=>q===p||Math.hypot(p.x-q.x,p.z-q.z)>=1.99));
   }
  }
 }
});
test('shared instanced geometry and material; one mesh per room; disposal',()=>{
 const scene=new THREE.Scene(),world=buildWorld(),c=createCushions(scene,world);
 assert.equal(c.meshes.length,5);
 // V5.1（#344）：讲堂 B 四间共用一份几何、材质，大殿 C 自己一份（cushion-styles.test.js 查得更细）
 const lectures=c.meshes.filter(m=>m.userData.style==='B');
 assert.equal(lectures.length,4);
 assert.ok(c.meshes.every(m=>m.isInstancedMesh&&!m.castShadow));
 assert.ok(lectures.every(m=>m.geometry===lectures[0].geometry&&m.material===lectures[0].material));
 let disposed=0;lectures[0].geometry.addEventListener('dispose',()=>disposed++);
 lectures[0].material.addEventListener('dispose',()=>disposed++);
 console.log('CUSHIONS '+JSON.stringify(c.layout.map(r=>({room:r.id,count:r.points.length}))));
 assert.ok(c.layout[0].points.length>=120);
 assert.ok(c.layout.slice(1).every(r=>r.points.length>=16));
 c.dispose();assert.equal(scene.children.length,0);assert.equal(disposed,2);
});

// New evidence: every physical cushion is reachable from the entrance, using the real shared pathfinder.
test('each cushion has a valid path and faces the front of its room',async()=>{
 const {setWorld}=await import('../shared/rules.js');
 const {walkable,clearPath,findPath}=await import('../shared/room.js');
 try{for(const courts of [0,1,4,7]){
  const world=setWorld({courts});const layout=cushionLayout(world);
  assert.equal(layout.reduce((n,r)=>n+r.points.length,0),144+20*courts+30*Math.min(2,courts)); // 最北一排的两间讲堂深 13 米、各 50 个（temple-front#143）
  for(const r of layout)for(const p of r.points){
   assert.ok(walkable(p.x,p.z));const legs=findPath(world.spawn,p);assert.ok(legs);
   let prev=world.spawn;for(const next of legs){assert.ok(clearPath(prev,next));prev=next;}
   assert.ok(Math.hypot(prev.x-p.x,prev.z-p.z)<=.011);
   const target=r.id==='hall'?{x:0,z:-70}:world.regions[r.id].lecture;
   assert.ok(Math.sin(p.yaw)*(target.x-p.x)+Math.cos(p.yaw)*(target.z-p.z)>0);
  }
 }}finally{setWorld({});}
});
test('Hall distant meshes keep the same indexed seats and recover on approach',()=>{
 const world=buildWorld(),scene=new THREE.Scene(),set=createCushions(scene,world)
 const h=set.meshes.find(m=>m.userData.room==='hall'),near=h.geometry
 const before=h.instanceMatrix.array.slice(),ids=h.userData.cushions
 set.distanceLOD({z:-20},true)
 assert.equal(h.geometry.index.count/3,12)
 assert.equal(h.count,144)
 assert.deepEqual(h.instanceMatrix.array,before)
 assert.equal(h.userData.cushions,ids)
 set.distanceLOD({z:-45},true)
 assert.equal(h.geometry,near)
 set.distanceLOD({z:-20},false)
 assert.equal(h.geometry,near)
 set.dispose()
})
