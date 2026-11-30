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
 assert.ok(c.meshes.every(m=>m.isInstancedMesh&&m.geometry===c.meshes[0].geometry&&m.material===c.meshes[0].material&&!m.castShadow));
 let disposed=0;c.meshes[0].geometry.addEventListener('dispose',()=>disposed++);
 c.meshes[0].material.addEventListener('dispose',()=>disposed++);
 console.log('CUSHIONS '+JSON.stringify(c.layout.map(r=>({room:r.id,count:r.points.length}))));
 assert.ok(c.layout[0].points.length>=120);
 assert.ok(c.layout.slice(1).every(r=>r.points.length>=16));
 c.dispose();assert.equal(scene.children.length,0);assert.equal(disposed,2);
});
