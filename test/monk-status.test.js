import {test} from 'node:test';
import assert from 'node:assert/strict';
import './_browser-paths.js';
const {monkStatusStyle}=await import('../public/scene3d/people.js');
test('持续状态保留完整轮廓，仅弱化色调；真正离开仍淡出',()=>{
 assert.deepEqual(monkStatusStyle(false,false,0,1000),{opacity:1,tint:1});
 assert.deepEqual(monkStatusStyle(true,false,0,1000),{opacity:1,tint:.55});
 assert.deepEqual(monkStatusStyle(false,true,0,1000),{opacity:1,tint:.65});
 assert.equal(monkStatusStyle(true,true,0,1000).opacity,1);
 assert.equal(monkStatusStyle(true,true,1000,1750).opacity,.5);
 assert.equal(monkStatusStyle(false,false,1000,2500).opacity,0);
});
