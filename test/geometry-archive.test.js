// Rebuild default-world archive in secret-free Frontend CI; compare exact raw geometry,
// not gzip encoding, and bind manifest to the same recipe as private server/geometry-archive.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import './_browser-paths.js';
import {buildWorld} from '../shared/world.js';
import {defaults} from '../public/scene3d/effects-config.js';
import {geometryKey,packGeometry,unpackGeometry} from '../public/scene3d/geometry-data.js';
const {geometryJobs,buildGeometryJob}=await import('../public/scene3d/temple.js');
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('default geometry archive is reproducible and version-bound',async()=>{
  const recipe=['public/scene3d/temple.js','public/scene3d/build.js','public/scene3d/bevel.js','public/scene3d/materials.js','public/scene3d/foliage.js','public/scene3d/geometry-data.js','public/vendor/three.core.min.js','shared/world.js'];
  const manifest=JSON.parse(read('public/scene-data/manifest.json'));
  assert.equal(manifest.version,sha(JSON.stringify(recipe.map(p=>[p,sha(read(p))]))));
  const world=buildWorld(),options=defaults(),key=await geometryKey(world,options);
  assert.deepEqual(Object.keys(manifest.worlds),[key]);
  const jobs=geometryJobs(world).filter(j=>j.id!=='entrance');
  assert.deepEqual(Object.keys(manifest.worlds[key]).sort(),jobs.map(j=>j.id).sort());
  for(const job of jobs){
    const hash=manifest.worlds[key][job.id];assert.match(hash,/^[a-f0-9]{64}$/);
    const compressed=read('public/scene-data/'+hash+'.bin');
    assert.equal(sha(compressed),hash);
    const records=buildGeometryJob(world,job,options);
    try{
      const packed=packGeometry(records);unpackGeometry(packed);
      assert.ok(gunzipSync(compressed,{maxOutputLength:32*1024*1024}).equals(Buffer.from(packed)),job.id+' geometry mismatch');
    }finally{for(const r of records)r.geometry.dispose();}
  }
});
