import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewOK,reviewsOK,diffOK,ciOK,trustedPR,protectionOK,REPO } from '../scripts/auto-merge.mjs';
const h='a'.repeat(40), old='b'.repeat(40);
const state={commit_sha:h,status:'completed',has_any_findings:false,has_unresolved_findings:false};
const comment=(r=state,user={id:199175422,login:'chatgpt-codex-connector[bot]',type:'Bot'})=>({user,body:'<!-- codex-pull-request-review-summary -->\n<!-- codex-review-state:v1 '+JSON.stringify({code_review:r})+' -->'});
test('Codex exact identity, exact head, completed and no findings',()=>{
  assert.ok(reviewOK([comment()],h));
  for(const c of [[],[comment({...state,commit_sha:old})],[comment({...state,status:'in_progress'})],[comment({...state,has_any_findings:true})],[comment({...state,has_unresolved_findings:true})],[comment({...state,has_unresolved_findings:undefined})],[comment(state,{id:1,login:'chatgpt-codex-connector[bot]',type:'Bot'})],[comment(),comment()],[{...comment(),body:'<!-- codex-pull-request-review-summary -->\ninvalid'}]])assert.equal(reviewOK(c,h),false);
});
test('changes requested blocks until later approval',()=>{
  const r={user:{id:12},state:'CHANGES_REQUESTED'};
  assert.equal(reviewsOK([r]),false);
  assert.ok(reviewsOK([r,{...r,state:'APPROVED'}]));
});
const entry=(path,sha=old,mode='100644',type='blob')=>({path,sha,mode,type});
const tree=(...t)=>({truncated:false,tree:t});
test('only existing ordinary client files, no deletes, adds, symlinks or other paths',()=>{
  const p='public/demo.js', a=tree(entry(p));
  assert.ok(diffOK(a,tree(entry(p,h)),1));
  assert.equal(diffOK(a,tree(),1),false);
  assert.equal(diffOK(a,tree(entry(p,h,'120000')),1),false);
  assert.equal(diffOK(a,tree(entry(p,h),entry('public/new.js',h)),2),false);
  assert.equal(diffOK(a,tree(entry(p,h),entry('shared/room.js',h)),2),false);
  for(const p of ['public/app.js','public/conn.js','public/watch.js','public/httpwatch.js','public/reload-mark.js'])
    assert.equal(diffOK(tree(entry(p)),tree(entry(p,h)),1),false);
  assert.equal(diffOK(a,{...tree(entry(p,h)),truncated:true},1),false);
  assert.equal(diffOK(a,tree(entry(p,h)),2),false);
});
test('only trusted same-repository PR and latest matching CI',()=>{
  const p={state:'open',draft:false,base:{ref:'main',repo:{full_name:REPO}},head:{sha:h,ref:'test/foo',repo:{full_name:REPO}},user:{id:125923619,login:'amzzoo'}};
  assert.ok(trustedPR(p));assert.equal(trustedPR({...p,draft:true}),false);
  assert.equal(trustedPR({...p,title:'二级：寺里的僧人'}),false);assert.equal(trustedPR({...p,labels:[{name:'二级'}]}),false);assert.ok(trustedPR({...p,title:'一级：雾',labels:[{name:'待复核'}]}));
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
