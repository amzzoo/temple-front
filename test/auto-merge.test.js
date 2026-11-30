import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewOK,reviewsOK,diffOK,ciOK,trustedPR,protectionOK,REPO } from '../scripts/auto-merge.mjs';
const h='a'.repeat(40), old='b'.repeat(40);
const state={commit_sha:h,status:'completed',has_any_findings:false,has_unresolved_findings:false};
const comment=(r=state,user={id:199175422,login:'chatgpt-codex-connector[bot]',type:'Bot'})=>({user,body:'<!-- codex-pull-request-review-summary -->\n<!-- codex-review-state:v1 '+JSON.stringify({code_review:r})+' -->'});
test('Codex optional; authenticated unresolved findings still block',()=>{
  assert.ok(reviewOK([],h));
  assert.ok(reviewOK([comment()],h));
  assert.ok(reviewOK([comment({...state,status:'failed',has_any_findings:true,has_unresolved_findings:true})],h));
  assert.ok(reviewOK([comment({...state,status:'running'})],h));
  assert.ok(reviewOK([comment({...state,commit_sha:old})],h));
  assert.ok(reviewOK([comment({...state,has_unresolved_findings:true},{id:1,login:'chatgpt-codex-connector[bot]',type:'Bot'})],h));
  const finding={user:comment().user,body:'<!-- codex-code-review-finding:v1 -->'};
  for(const c of [[comment({...state,has_unresolved_findings:true})],[comment({...state,has_unresolved_findings:undefined})],[comment(),comment()],[finding],[finding,comment({...state,status:'failed'})],[{...comment(),body:'<!-- codex-pull-request-review-summary -->\ninvalid'}]])assert.equal(reviewOK(c,h),false);
  assert.ok(reviewOK([finding,comment()],h));
});
test('changes requested blocks until later approval',()=>{
  const r={user:{id:12},state:'CHANGES_REQUESTED'};
  assert.equal(reviewsOK([r]),false);
  assert.ok(reviewsOK([r,{...r,state:'APPROVED'}]));
});
const entry=(path,sha=old,mode='100644',type='blob')=>({path,sha,mode,type});
const tree=(...t)=>({truncated:false,tree:t});
test('only existing ordinary client files, no deletes, adds, symlinks or other paths',()=>{
  const p='public/scene3d/clouds.js', a=tree(entry(p));
  assert.ok(diffOK(a,tree(entry(p,h)),1));
  assert.equal(diffOK(a,tree(),1),false);
  assert.equal(diffOK(a,tree(entry(p,h,'120000')),1),false);
  assert.equal(diffOK(a,tree(entry(p,h),entry('public/new.js',h)),2),false);
  assert.equal(diffOK(a,tree(entry(p,h),entry('shared/room.js',h)),2),false);
  for(const p of ['public/app.js','public/conn.js','public/watch.js','public/httpwatch.js','public/reload-mark.js','public/index.html','public/scene3d/index.js','public/scene3d/photo-textures.js','public/scene3d/geometry-worker.js','public/scene3d/people.js','.github/workflows/ci.yml','shared/room.js'])
    assert.equal(diffOK(tree(entry(p)),tree(entry(p,h)),1),false);
  assert.equal(diffOK(a,{...tree(entry(p,h)),truncated:true},1),false);
  assert.equal(diffOK(a,tree(entry(p,h)),2),false);
});
test('only trusted same-repository PR and latest matching CI',()=>{
  const p={state:'open',draft:false,base:{ref:'main',repo:{full_name:REPO}},head:{sha:h,ref:'test/foo',repo:{full_name:REPO}},user:{id:125923619,login:'amzzoo'}};
  assert.ok(trustedPR(p));assert.equal(trustedPR({...p,user:{id:1,login:'amzzoo'}}),false);assert.equal(trustedPR({...p,draft:true}),false);
  assert.equal(trustedPR({...p,head:{...p.head,repo:{full_name:'fork/temple-front'}}}),false);
  const r={id:1,head_sha:h,head_branch:'test/foo',head_repository:{full_name:REPO},path:'.github/workflows/ci.yml',event:'pull_request',name:'Frontend CI',status:'completed',conclusion:'success'};
  assert.ok(ciOK([r],p));assert.equal(ciOK([{...r,head_sha:old}],p),false);
  assert.equal(ciOK([r,{...r,id:2,status:'in_progress',conclusion:null}],p),false);
});

test('active PR and strict GitHub Actions CI rules required',()=>{
  const pr={type:'pull_request'};
  const status={type:'required_status_checks',parameters:{strict_required_status_checks_policy:true,required_status_checks:[{context:'Frontend checks',integration_id:15368}]}};
  assert.ok(protectionOK([pr,status]));
  for(const rules of [null,{},[],[pr],[status],[pr,{...status,parameters:{...status.parameters,strict_required_status_checks_policy:false}}],[pr,{...status,parameters:{...status.parameters,required_status_checks:[{context:'Frontend checks'}]}}],[pr,{...status,parameters:{...status.parameters,required_status_checks:[{context:'Frontend checks',integration_id:1}]}}]])
    assert.equal(protectionOK(rules),false);
});

test('generated geometry only: new referenced content-addressed file and matching recipe/manifest; no arbitrary binary',()=>{
  const t='public/scene3d/temple.js',m='public/scene-data/manifest.json',hash='c'.repeat(64),bin='public/scene-data/'+hash+'.bin',other='public/scene-data/'+'d'.repeat(64)+'.bin';
  const a=tree(entry(t),entry(m)), b=tree(entry(t,h),entry(m,h),entry(bin,h));
  const manifest={version:'e'.repeat(64),worlds:{['f'.repeat(64)]:{hall:hash}}};
  assert.ok(diffOK(a,b,3,manifest));
  assert.equal(diffOK(a,b,3),false);
  assert.equal(diffOK(a,tree(entry(t,h),entry(m,h),entry(bin,h),entry(other,h)),4,manifest),false);
  assert.equal(diffOK(a,tree(entry(t,h),entry(m,h),entry(bin,h,'120000')),3,manifest),false);
  assert.equal(diffOK(tree(entry(t),entry(m),entry(bin)),b,3,manifest),false);
  assert.equal(diffOK(a,tree(entry(t,h),entry(m,h),entry('public/models/monk-vat.bin',h)),3,manifest),false);
  assert.equal(diffOK(a,tree(entry(t),entry(m,h),entry(bin,h)),2,manifest),false);
  assert.equal(diffOK(a,tree(entry(t,h),entry(m,h),entry(bin,h),entry('public/app.js',h)),4,manifest),false);
});
