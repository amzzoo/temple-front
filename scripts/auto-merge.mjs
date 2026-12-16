// #1: read trusted main only; never checkout or execute a PR's code.
// 现在只是试跑（FRONT_AUTO_MERGE_ENABLED 不是 'true'）。正式启用之前，先请窗口1 Fable 再看一次合并条件（#154 的 7771970212）：
// 下面的 level2 只认标题或标签写了「二级」的，碰到诚实原则却忘了标的画面 PR 照样会被合掉。
import { pathToFileURL } from 'node:url';
export const REPO = 'amzzoo/temple-front';
const OWNER_ID = 125923619, CODEX_ID = 199175422;
const shaOK = s => typeof s === 'string' && /^[a-f0-9]{40}$/.test(s);
export function trustedPR(p) {
  return p.state === 'open' && !p.draft && p.base?.ref === 'main' &&
    p.base?.repo?.full_name === REPO && p.head?.repo?.full_name === REPO &&
    p.user?.id === OWNER_ID && p.user?.login === 'amzzoo' && shaOK(p.head?.sha) && !level2(p);
}
// 标题或标签写了「二级」的，要窗口1 Fable 审过才合（CONTRIBUTING「批准（两级）」），永远不自动合
export const level2 = p => /二级/.test(p.title ?? '') || (p.labels ?? []).some(l => l?.name === '二级');
export function reviewOK(comments, head) {
  const bot = comments.filter(c => c.user?.id === CODEX_ID &&
    c.user?.login === 'chatgpt-codex-connector[bot]' && c.user?.type === 'Bot' &&
    c.body?.includes('<!-- codex-pull-request-review-summary -->'));
  // Ambiguous, changed format or missing review: fail closed.
  if (bot.length !== 1 || !shaOK(head)) return false;
  const matches = [...bot[0].body.matchAll(/^<!-- codex-review-state:v1 (\{[^\r\n]*\}) -->$/gm)];
  if (matches.length !== 1) return false;
  try {
    const r = JSON.parse(matches[0][1]).code_review;
    return r?.commit_sha === head && r.status === 'completed' &&
      r.has_any_findings === false && r.has_unresolved_findings === false;
  } catch { return false; }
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
export function allowedPath(path) {
  return /^public\/(?:[a-z0-9-]+\.(?:js|html|css)|scene3d\/[a-z0-9-]+\.js)$/.test(path) &&
    !/^public\/(?:app|conn|watch|httpwatch|reload-mark)\.js$/.test(path);
}
export function diffOK(base, head, changedFiles) {
  if (base.truncated !== false || head.truncated !== false || !Array.isArray(base.tree) || !Array.isArray(head.tree)) return false;
  const files = t => new Map(t.tree.filter(x => x.type !== 'tree').map(x => [x.path,x]));
  const a=files(base), b=files(head);
  const changed=[...new Set([...a.keys(),...b.keys()])].filter(p=>{
    const x=a.get(p),y=b.get(p);return !x||!y||x.sha!==y.sha||x.mode!==y.mode||x.type!==y.type;
  });
  return changed.length > 0 && changed.length === changedFiles && changed.every(p=>{
    const x=a.get(p),y=b.get(p);
    return allowedPath(p) && x?.mode === '100644' && y?.mode === '100644' &&
      x.type === 'blob' && y.type === 'blob' && shaOK(x.sha) && shaOK(y.sha);
  });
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
    if(!trustedPR(p)){skip('manual: author/repo/draft/二级');continue;}
    const h=p.head.sha;
    if(p.base.sha!==base || p.mergeable!==true || !['clean','blocked'].includes(p.mergeable_state)){skip('manual/pending: base or mergeability');continue;}
    const cmp=await api('compare/'+base+'...'+h);
    if(cmp.merge_base_commit?.sha!==base){skip('update branch to current main');continue;}
    if(!diffOK(baseTree,await api('git/trees/'+h+'?recursive=1'),p.changed_files)){skip('manual: path, addition/deletion, mode or tree');continue;}
    const [comments,reviews,runs]=await Promise.all([
      all('issues/'+n+'/comments'),all('pulls/'+n+'/reviews'),
      api('actions/workflows/ci.yml/runs?event=pull_request&head_sha='+h+'&per_page=100')
    ]);
    if(!reviewOK(comments,h)||!reviewsOK(reviews)){skip('waiting/manual: Codex or review');continue;}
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
