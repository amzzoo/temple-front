import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {buildWorld} from '../shared/world.js'
import {walkable,findPath,regionAt} from '../shared/room.js'
import {cushionLayout} from '../shared/cushions.js'
import {roomCamera} from '../public/scene3d/room-camera.js'

const old=buildWorld(),world=buildWorld({spacious:true})
test('Preview deepens only the first pair, preserving the public default and thresholds',()=>{
 for(let i=1;i<=4;i++){
   const key='lecture'+i,r=world.regions[key]
   assert.deepEqual(r.door,old.regions[key].door)
   assert.equal(Math.abs(old.regions[key].poly[1][0]-old.regions[key].poly[0][0]),8)
   assert.equal(Math.abs(r.poly[1][0]-r.poly[0][0]),i<=2?13:8)
 }
})
test('Both new halls have 50 reachable seats and a clear centre aisle',()=>{
 for(const r of cushionLayout(world).filter(a=>['lecture1','lecture2'].includes(a.id))){
   const {x,z,nx}=world.regions[r.id].door,start={x:x+nx*6,z}
   assert.equal(r.points.length,50)
   for(const p of r.points){
     assert.ok(walkable(p.x,p.z,world))
     assert.equal(regionAt(p.x,p.z,world),r.id)
     assert.ok(findPath(start,p,world))
   }
 }
})
test('Indoor orbit keeps the camera below beams, allows the open door and avoids the solid wall',()=>{
 const p={x:-50,y:1.2,z:-35},r=world.regions
 const eye={x:-51,y:11,z:-35}
 roomCamera(eye,p,r); assert.ok(eye.y<3.4)
 const door={x:-42,y:2,z:-35}
 roomCamera(door,p,r); assert.equal(door.x,-42)
 const wall={x:-42,y:2,z:-26}
 roomCamera(wall,p,r); assert.ok(wall.x<-44)
})
test('Detailed activities retain one sample and tool track per frame',()=>{
 const load=file=>fs.readFileSync(new URL('../public/court/'+file,import.meta.url))
 const meta=JSON.parse(load('actions.json'))
 for(const k of ['sweep','incense']){
   assert.equal(load(k+'.bin').length,meta[k].n*1189*6)
   assert.equal(meta[k].props.length,meta[k].n)
 }
})
