import './test/_browser-paths.js';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {buildWorld} from './shared/world.js';
import {defaults} from './public/scene3d/effects-config.js';
import {geometryKey,packGeometry,unpackGeometry} from './public/scene3d/geometry-data.js';
const {geometryJobs,buildGeometryJob}=await import('./public/scene3d/temple.js');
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
 if(job.id!=='hall'&&old.worlds[signature][job.id]!==hash)throw Error('Unrelated archive changed: '+job.id);
 fs.writeFileSync(folder+hash+'.bin',bytes);
 manifest.worlds[signature][job.id]=hash;
 console.log(JSON.stringify({job:job.id,hash,old:old.worlds[signature][job.id],triangles:records.reduce((n,r)=>n+r.geometry.attributes.position.count/3,0),bytes:bytes.length}));
 for(const r of records)r.geometry.dispose();
}
fs.writeFileSync(folder+'manifest.json',JSON.stringify(manifest,null,2)+'\n');
