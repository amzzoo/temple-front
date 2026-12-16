import '../test/_browser-paths.js';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {buildWorld} from '../shared/world.js';
import {digest,geometryVersion} from './geometry-version.mjs';
import {defaults} from '../public/scene3d/effects-config.js';
import {geometryKey,packGeometry} from '../public/scene3d/geometry-data.js';

const {geometryJobs,buildGeometryJob}=await import('../public/scene3d/temple.js');
const root=fileURLToPath(new URL('../',import.meta.url));
const folder=path.join(root,'public/scene-data');
const options=defaults(),manifest={version:geometryVersion(root),worlds:{}};
for(const world of [buildWorld(),buildWorld({spacious:true})]){
const signature=await geometryKey(world,options);
if(manifest.worlds[signature])continue; // Before private layout sync both calls return the same world.
manifest.worlds[signature]={};
fs.mkdirSync(folder,{recursive:true});
for(const job of geometryJobs(world)){
  if(job.id==='entrance')continue;
  const records=buildGeometryJob(world,job,options);
  const bytes=gzipSync(Buffer.from(packGeometry(records)),{level:9}),hash=digest(bytes);
  fs.writeFileSync(path.join(folder,hash+'.bin'),bytes);
  manifest.worlds[signature][job.id]=hash;
  for(const {geometry} of records)geometry.dispose();
}
}
const filename=path.join(folder,'manifest.json');
fs.writeFileSync(filename+'.tmp',JSON.stringify(manifest,null,2)+'\n');
fs.renameSync(filename+'.tmp',filename);
const kept=new Set(Object.values(manifest.worlds).flatMap(jobs=>Object.values(jobs)).map(hash=>hash+'.bin'));
for(const entry of fs.readdirSync(folder)){
  if(/^[0-9a-f]{64}\.bin$/.test(entry)&&!kept.has(entry))fs.unlinkSync(path.join(folder,entry));
}
