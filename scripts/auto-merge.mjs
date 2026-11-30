// #1: read trusted main only; never checkout or execute a PR's code.
import { pathToFileURL } from 'node:url';
export const REPO = 'amzzoo/temple-front';
const OWNER_ID = 125923619, CODEX_ID = 199175422;
const shaOK = s => typeof s === 'string' && /^[a-f0-9]{40}$/.test(s);
export function trustedPR(p) {
  return p.state === 'open' && !p.draft && p.base?.ref === 'main' &&
    p.base?.repo?.full_name === REPO && p.head?.repo?.full_name === REPO &&
    p.user?.id === OWNER_ID && p.user?.login === 'amzzoo' && shaOK(p.head?.sha);
}
// Codex is optional. A genuine unresolved finding is a stop, not a missing/quota-failed review.
export function reviewOK(comments, head) {
  if (!Array.isArray(comments) || !shaOK(head)) return false;
  const bot = comments.filter(c=>c.user?.id===CODEX_ID &&
    c.user?.login==='chatgpt-codex-connector[bot]' && c.user?.type==='Bot');
  const summaries=bot.filter(c=>c.body?.includes('<!-- codex-pull-request-review-summary -->'));
  if(summaries.length>1)return false;
  const findings=bot.some(c=>c.body?.includes('<!-- codex-code-review-finding:v1 -->'));
  if(!summaries.length)return !findings;
  const matches=[...summaries[0].body.matchAll(/^<!-- codex-review-state:v1 (\{[^\r\n]*\}) -->$/gm)];
  if(matches.length!==1)return false;
  try{
    const r=JSON.parse(matches[0][1]).code_review;
    if(r?.commit_sha===head && r.status==='completed')
      return r.has_unresolved_findings===false && (r.has_any_findings===false || r.has_any_findings===true);
    // Running, stale or quota-failed summaries are not approvals and not a requirement.
    // Actual finding comments remain a manual stop unless a current completed summary resolves them.
    return !findings;
  }catch{return false;}
}
export function reviewsOK(reviews) {
  const latest = new Map();
  for (const r of reviews) {
    if (!r.user?.id || !r.state) return false;
    if (['APPROVED','CHANGES_REQUESTED','DISMISSED'].includes(r.state))
      latest.set(r.user.id,r.state);
  }
  return ![...latest.values()].includes('CHANGES_REQUESTED');
}
// Keep transport, entry points, shared rules, runtime architecture and server-imported
// photo-textures.js outside auto-merge. Explicit low-risk visual modules only.
const ART=new Set(['bevel','clouds','contact','environment','foliage','grass','gravel','ground-tiling','horizon','leaves','lighting','materials','normal-map','paving','pbr-distance','relief','sky','temple','terrain','variation','walls','weather']);
export function allowedPath(path) {
  const m=/^public\/scene3d\/([a-z0-9-]+)\.js$/.exec(path);
  return !!m && ART.has(m[1]);
}
const MANIFEST='public/scene-data/manifest.json';
const ARCHIVE=/^public\/scene-data\/([a-f0-9]{64})\.bin$/;
const regular=x=>x?.mode==='100644' && x.type==='blob' && shaOK(x.sha);
function changes(base,head,changedFiles){
  if(base.truncated!==false||head.truncated!==false||!Array.isArray(base.tree)||!Array.isArray(head.tree))return null;
  const files=t=>new Map(t.tree.filter(x=>x.type!=='tree').map(x=>[x.path,x]));
  const a=files(base),b=files(head);
  const changed=[...new Set([...a.keys(),...b.keys()])].filter(p=>{
    const x=a.get(p),y=b.get(p);return !x||!y||x.sha!==y.sha||x.mode!==y.mode||x.type!==y.type;
  });
  return changed.length>0&&changed.length===changedFiles?{a,b,changed}:null;
}
export function diffOK(base,head,changedFiles,manifest=null){
  const d=changes(base,head,changedFiles);
  if(!d)return false;
  const {a,b,changed}=d;
  const archive=changed.some(p=>p===MANIFEST||ARCHIVE.test(p));
  if(archive){
    // Only generated archives: manifest and building recipe updated together, no deletion,
    // no replacing bytes under an existing content-addressed path.
    if(!changed.includes(MANIFEST)||!changed.includes('public/scene3d/temple.js')||
      !changed.some(p=>ARCHIVE.test(p))||!manifest||!/^([a-f0-9]{64})$/.test(manifest.version))return false;
    const worlds=Object.entries(manifest.worlds??{});
    if(worlds.length!==1||!/^([a-f0-9]{64})$/.test(worlds[0][0]))return false;
    const jobs=Object.entries(worlds[0][1]??{});
    if(!jobs.length||jobs.some(([job,hash])=>!/^(hall|outside|court[1-9][0-9]*)$/.test(job)||!/^([a-f0-9]{64})$/.test(hash)||!regular(b.get('public/scene-data/'+hash+'.bin'))))return false;
    const referenced=new Set(jobs.map(([,hash])=>'public/scene-data/'+hash+'.bin'));
    return changed.every(p=>ARCHIVE.test(p)?!a.has(p)&&regular(b.get(p))&&referenced.has(p):
      (p===MANIFEST||p==='public/scene3d/temple.js')&&regular(a.get(p))&&regular(b.get(p)));
  }
  return changed.every(p=>allowedPath(p)&&regular(a.get(p))&&regular(b.get(p)));
}
export function ciOK(runs, p) {
  const matching=runs.filter(r=>r.head_sha===p.head.sha && r.head_branch===p.head.ref &&
    r.head_repository?.full_name===REPO && r.path==='.github/workflows/ci.yml' &&
    r.event==='pull_request' && r.name==='Frontend CI');
  matching.sort((a,b)=>b.id-a.id);
  return matching[0]?.status==='completed' && matching[0]?.conclusion==='success';
}
// GitHub's active branch rules endpoint is readable with Metadata: read.
// Require strict CI from GitHub Actions itself, and PR-only updates.
// Maintainer must configure an active ruleset with no bypass actors.
export function protectionOK(rules) {
  if (!Array.isArray(rules)) return false;
  return rules.some(r=>r?.type==='pull_request') &&
    rules.some(r=>r?.type==='required_status_checks' &&
      r.parameters?.strict_required_status_checks_policy===true &&
      Array.isArray(r.parameters.required_status_checks) &&
      r.parameters.required_status_checks.some(c=>c?.context==='Frontend checks' &&
        c.integration_id===15368));
}
async function main() {
  if (process.env.GITHUB_REPOSITORY!==REPO || process.env.GITHUB_REF!=='refs/heads/main') throw Error('Only trusted main');
  const token=process.env.GH_TOKEN;
  if (!token) throw Error('Missing token');
  const enabled=process.env.FRONT_AUTO_MERGE_ENABLED==='true';
  async function api(path, method='GET', body) {
    const r=await fetch('https://api.github.com/repos/'+REPO+'/'+path,{
      method,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},
      ...(body?{body:JSON.stringify(body)}:{})
    });
    if (!r.ok) throw Error(method+' '+path+': '+r.status);
    return r.json();
  }
  async function all(path) {
    const out=[];
    for(let page=1;page<=10;page++){
      const x=await api(path+(path.includes('?')?'&':'?')+'per_page=100&page='+page);
      if(!Array.isArray(x)) throw Error('Unexpected list');
      out.push(...x);
      if(x.length<100)return out;
    }
    throw Error('List limit; manual review required');
  }
  const branch=await api('branches/main');
  if (!shaOK(branch.commit?.sha)) throw Error('Invalid main');
  const base=branch.commit.sha;
  const baseTree=await api('git/trees/'+base+'?recursive=1');
  const list=await all('pulls?state=open&base=main');
  for (const item of list) {
    const n=item.number;
    if(!Number.isSafeInteger(n)||n<1)throw Error('Invalid PR number');
    const p=await api('pulls/'+n);
    const skip=reason=>console.log('#'+n+': '+reason);
    if(!trustedPR(p)){skip('manual: author/repo/draft');continue;}
    const h=p.head.sha;
    if(p.base.sha!==base || p.mergeable!==true || !['clean','blocked'].includes(p.mergeable_state)){skip('manual/pending: base or mergeability');continue;}
    const cmp=await api('compare/'+base+'...'+h);
    if(cmp.merge_base_commit?.sha!==base){skip('update branch to current main');continue;}
    const headTree=await api('git/trees/'+h+'?recursive=1');
    const d=changes(baseTree,headTree,p.changed_files);
    let manifest=null;
    if(d?.changed.includes(MANIFEST)){
      const item=d.b.get(MANIFEST);
      if(regular(item)&&item.size<=65536){
        const blob=await api('git/blobs/'+item.sha);
        if(blob.encoding==='base64'&&blob.size<=65536){
          try{manifest=JSON.parse(Buffer.from(blob.content,'base64').toString('utf8'));}catch{}
        }
      }
    }
    if(!diffOK(baseTree,headTree,p.changed_files,manifest)){skip('manual: path, archive, addition/deletion, mode or tree');continue;}
    const [comments,reviews,runs]=await Promise.all([
      all('issues/'+n+'/comments'),all('pulls/'+n+'/reviews'),
      api('actions/workflows/ci.yml/runs?event=pull_request&head_sha='+h+'&per_page=100')
    ]);
    if(!reviewOK(comments,h)||!reviewsOK(reviews)){skip('manual: known unresolved finding or review');continue;}
    if(!Array.isArray(runs.workflow_runs)||!ciOK(runs.workflow_runs,p)){skip('waiting: Frontend CI');continue;}
    const rules=await all('rules/branches/main');
    const protectedMain=branch.protected===true && protectionOK(rules);
    if(!enabled){skip(protectedMain?'DRY RUN: all checks passed; no merge':'DRY RUN: PR checks passed; strict main rules missing; no merge');continue;}
    if(!protectedMain){skip('BLOCKED: active strict PR/CI rules missing');continue;}
    // Recheck identity, heads, protection and reviews immediately before merge.
    const [now,m,c2,r2,activeRules,latestRuns]=await Promise.all([api('pulls/'+n),api('branches/main'),all('issues/'+n+'/comments'),all('pulls/'+n+'/reviews'),all('rules/branches/main'),api('actions/workflows/ci.yml/runs?event=pull_request&head_sha='+h+'&per_page=100')]);
    if(!trustedPR(now)||now.head.sha!==h||now.base.sha!==base||m.commit.sha!==base||
      m.protected!==true||now.mergeable!==true||now.mergeable_state!=='clean'||
      !reviewOK(c2,h)||!reviewsOK(r2)||!protectionOK(activeRules)||
      !Array.isArray(latestRuns.workflow_runs)||!ciOK(latestRuns.workflow_runs,now)){skip('changed or blocked: stop');continue;}
    const result=await api('pulls/'+n+'/merge','PUT',{sha:h,merge_method:'merge'});
    if(result.merged!==true)throw Error('Merge rejected #'+n);
    console.log('#'+n+': merged '+result.sha);
    return; // next run uses the new main
  }
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  main().catch(e=>{console.error(e.message);process.exitCode=1;});
}
