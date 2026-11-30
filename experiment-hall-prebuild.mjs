import './test/_browser-paths.js';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {buildWorld} from './shared/world.js';
import {defaults} from './public/scene3d/effects-config.js';
import {geometryKey,packGeometry,unpackGeometry} from './public/scene3d/geometry-data.js';
const {geometryJobs,buildGeometryJob,MODELS}=await import('./public/scene3d/temple.js');
const baseline=await import('file:///tmp/temple-before/public/scene3d/temple.js');
const digest=b=>createHash('sha256').update(b).digest('hex');
const files=['public/scene3d/temple.js','public/scene3d/build.js','public/scene3d/bevel.js','public/scene3d/materials.js','public/scene3d/foliage.js','public/scene3d/geometry-data.js','public/vendor/three.core.min.js','shared/world.js'];
const folder='public/scene-data/',old=JSON.parse(fs.readFileSync(folder+'manifest.json'));
const world=buildWorld(),options=defaults(),signature=await geometryKey(world,options);
if(!old.worlds[signature])throw Error('Unexpected world signature');
const manifest={version:digest(JSON.stringify(files.map(f=>[f,digest(fs.readFileSync(f))]))),worlds:{[signature]:{}}};
for(const job of geometryJobs(world)){
 if(job.id==='entrance')continue;
 const records=buildGeometryJob(world,job,options),packed=packGeometry(records),bytes=gzipSync(Buffer.from(packed),{level:9}),hash=digest(bytes);
 unpackGeometry(packed);
 const oldHash=old.worlds[signature][job.id],oldFile=fs.readFileSync(folder+oldHash+'.bin');
 assert.equal(digest(oldFile),oldHash);
 const prior=baseline.buildGeometryJob(world,job,options),priorPacked=packGeometry(prior);
 const same=Buffer.from(priorPacked).equals(Buffer.from(packed));
 const archiveMatches=gunzipSync(oldFile).equals(Buffer.from(priorPacked));
 console.log(JSON.stringify({job:job.id,sameGeometry:same,oldArchiveMatchesRegeneration:archiveMatches,oldBytes:oldFile.length,newBytes:bytes.length,oldTriangles:prior.reduce((n,r)=>n+r.geometry.attributes.position.count/3,0),newTriangles:records.reduce((n,r)=>n+r.geometry.attributes.position.count/3,0)}));
 const priorCount=prior.reduce((n,r)=>n+r.geometry.attributes.position.count/3,0);
 for(const r of prior)r.geometry.dispose();
 if(!/^court\d+$/.test(job.id)){
   assert.ok(same,'Unrelated geometry changed: '+job.id);
   manifest.worlds[signature][job.id]=oldHash;
 }else{
   assert.ok(!same,'Courtyard walls did not change');
   assert.ok(records.reduce((n,r)=>n+r.geometry.attributes.position.count/3,0)-priorCount<=600,'Court triangle budget');
   // Check actual rendered wall models before translation, including gate segments.
   for(const key of job.blocks.filter(k=>/^court\d+/.test(k))){
     const points=world.blocks[key],xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
     const w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs);
     const geo=MODELS[key]();geo.computeBoundingBox();
     const b=geo.boundingBox,eps=1e-4;
     assert.ok(b.min.x>=-w/2-eps&&b.max.x<=w/2+eps&&b.min.z>=-d/2-eps&&b.max.z<=d/2+eps&&b.min.y>=-eps&&b.max.y<=3.045+eps,key+' outside original footprint');
     geo.dispose();
   }
   const roof=records.filter(r=>r.roof==='lecture'+job.id.slice(5));
   assert.equal(roof.length,1,'All roof layers must remain a single hideable mesh');
   roof[0].geometry.computeBoundingBox();
   assert.ok(roof[0].geometry.boundingBox.max.y>5);
   fs.writeFileSync(folder+hash+'.bin',bytes);
   manifest.worlds[signature][job.id]=hash;
 }
 console.log(JSON.stringify({job:job.id,hash,old:old.worlds[signature][job.id],triangles:records.reduce((n,r)=>n+r.geometry.attributes.position.count/3,0),bytes:bytes.length}));
 for(const r of records)r.geometry.dispose();
}
fs.writeFileSync(folder+'manifest.json',JSON.stringify(manifest,null,2)+'\n');
