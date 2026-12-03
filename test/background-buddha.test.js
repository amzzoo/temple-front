import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from '../public/vendor/three.module.min.js';
import {buildWorld} from '../shared/world.js';
import {backgroundBuddhaSite,parseBackgroundBuddha,createBackgroundBuddha} from '../public/scene3d/background-buddha.js';
const raw=await readFile(new URL('../public/models/background-buddha.glb',import.meta.url));
const buffer=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
const flush=()=>new Promise(r=>setImmediate(r));
test('static Buddha asset and north exterior site',()=>{const a=parseBackgroundBuddha(buffer);assert.equal(a.position.length/3,2784);assert.equal(a.index.length/3,4345);assert.equal(backgroundBuddhaSite(buildWorld()).height,99);assert.equal(backgroundBuddhaSite({blocks:{}}),null);assert.throws(()=>parseBackgroundBuddha(buffer.slice(0,20)));});
test('background Buddha releases scene and late bitmap',async()=>{const s=new THREE.Scene();let closed=0;const a=createBackgroundBuddha(s,buildWorld(),{fetchBytes:async()=>buffer,decode:async()=>({width:1024,height:1024,close:()=>closed++})});await flush();assert.equal(a.debug(),'ready');assert.ok(s.getObjectByName('background-buddha'));a.dispose();a.dispose();assert.equal(closed,1);assert.equal(s.children.length,0);let done;const b=createBackgroundBuddha(s,buildWorld(),{fetchBytes:async()=>buffer,decode:()=>new Promise(r=>done=r)});await flush();b.dispose();done({close:()=>closed++});await flush();assert.equal(closed,2);assert.equal(s.children.length,0);});


test('pedestal is 2m thick and supports the 99m statue',async()=>{const s=new THREE.Scene();const site=backgroundBuddhaSite(buildWorld());assert.equal(site.y,2);assert.equal(site.height,99);const a=createBackgroundBuddha(s,buildWorld(),{fetchBytes:async()=>buffer,decode:async()=>({width:1024,height:1024,close(){}})});await flush();assert.equal(a.debug(),'ready');const root=s.getObjectByName('background-buddha');assert.equal(root.children.length,3);const [statue,bottom,top]=root.children;assert.equal(bottom.geometry.parameters.height,1);assert.equal(top.geometry.parameters.height,1);assert.equal(bottom.position.y,.5);assert.equal(top.position.y,1.5);const box=new THREE.Box3().setFromObject(statue);assert.ok(Math.abs(box.min.y-2)<1e-4);assert.ok(Math.abs(box.max.y-101)<1e-4);a.dispose();});
