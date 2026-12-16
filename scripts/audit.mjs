import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, lstat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = new URL('../', import.meta.url);
const cwd = fileURLToPath(root);
const outside = new Set(['.gitattributes', '.github/workflows/ci.yml', '.github/workflows/auto-merge.yml', '.github/workflows/pages.yml', '.github/workflows/trigger-private-sync.yml', '.gitignore', 'README.md', 'LICENSE', 'package.json', 'docs/AUDIT.md', 'docs/PUBLIC-FILES.tsv', 'docs/SOURCE.md', 'scripts/audit.mjs', 'scripts/auto-merge.mjs', 'scripts/geometry-version.mjs', 'scripts/half-atlas.py','scripts/prebuild-scene-geometry.mjs', 'scripts/v34-worship-assets.py', 'scripts/v41-bow-assets.py', 'scripts/monk3-assets.py', 'scripts/serve.mjs', 'scripts/smoke-browser.mjs', 'test/_browser-paths.js']);
const shared = /^shared\/(?:bamboo|bricks|crowd|cushions|garden|lectures|monks|perf|room|rules|settings|sweep|wire|world)\.js$/;
const allowed = /^public\/(?:[a-z0-9-]+\.(?:js|json|html|svg|webmanifest)|court\/(?:actions\.json|(?:sweep|incense)\.bin)|models\/(?:README\.md|plaza-buddha\.glb|background-buddha\.glb|monk[23]?-(?:vat\.bin|uv\.bin|index\.bin|color\.jpg|impostor-atlas(?:-half)?\.webp)|monk2-manifest\.json)|scene-data\/(?:manifest\.json|[a-f0-9]{64}\.bin)|scene3d\/[a-z0-9-]+\.js|textures\/(?:README\.md|(?:brick|ground|stone|paving|wood)-(?:color|normal|rough|ao)\.webp)|vendor\/(?:README\.md|three\.(?:module\.min\.js|core\.min\.js|LICENSE))|lecture-media\/(?:README\.md|lotus\/(?:README\.md|cbeta-header\.xml|lotus-text\.json)))$/;
const files = new Set();
const list = (...args) => execFileSync('git', ['ls-files', '-z', ...args], { cwd, encoding: 'utf8', maxBuffer: 4*1024*1024 }).split('\0').filter(Boolean);
const tracked = list('--stage').map((entry) => {
  const m = /^100644 [a-f0-9]+ 0\t([^\r\n\t]+)$/.exec(entry);
  assert.ok(m, 'Non-regular or unresolved tracked file');
  return m[1];
});
// 还没 git add 的新档案一起查（.gitignore 里的不算）：不然提交前在本机跑会过，推上去 CI 才红（#157）
const fresh = list('--others', '--exclude-standard');
for (const [kind, paths] of [['tracked', tracked], ['new', fresh]]) for (const p of paths) {
  assert.ok(allowed.test(p) || shared.test(p) || outside.has(p) || /^test\/[a-z0-9-]+\.test\.js$/.test(p), 'Unexpected '+kind+' path: '+p);
  assert.ok((await lstat(new URL(p, root))).isFile(), 'Expected file: '+p);
  files.add(p);
}
for (const p of ['public/index.html','public/app.js','public/demo.js','public/conn.js','public/watch.js','public/httpwatch.js','shared/room.js','shared/rules.js','shared/world.js','shared/wire.js','shared/crowd.js','shared/lectures.js','shared/settings.js','shared/perf.js']) assert.ok(files.has(p), 'Missing '+p);
const local = new Set([...files].filter(p => allowed.test(p) || shared.test(p)).map(p => p.replace(/^public\//,'')));
// 站外只许点了才去的普通链接（<a href>，不载入任何资源），逐个列名：论坛（amzzoo/temple#313）
const outbound = new Set(['https://jingshan.discourse.group/']);
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
for (const p of files) {
  if (!(allowed.test(p)||shared.test(p)) || p.startsWith('public/vendor/') || !(p.endsWith('.js')||p==='public/index.html')) continue;
  const source = await readFile(new URL(p, root), 'utf8');
  const pattern = p.endsWith('.js') ? /\b(?:from\s*|import\s*(?:\(\s*)?)['"]([^'"]+)['"]/g : /\b(?:href|src)=['"]([^'"]+)['"]/g;
  for (const [, spec] of source.matchAll(pattern)) {
    if (!spec.startsWith('./') && !spec.startsWith('../') && p.endsWith('.js')) continue;
    if (p === 'public/index.html' && outbound.has(spec)) {
      assert.ok(new RegExp(`<a\\b[^>]*\\bhref=["']${escapeRe(spec)}["']`).test(source) && !new RegExp(`\\bsrc=["']${escapeRe(spec)}`).test(source), 'Outbound URL only as <a href>: '+spec);
      continue;
    }
    const u = new URL(spec, 'https://local.invalid/'+p.replace(/^public\//,''));
    assert.ok(u.origin==='https://local.invalid' && local.has(u.pathname.slice(1)), 'Missing module/resource '+p+': '+spec);
  }
}
assert.ok(files.has('public/models/plaza-buddha.glb'),'Missing plaza Buddha');
const buddha=await readFile(new URL('public/models/plaza-buddha.glb',root));
assert.equal(buddha.length,1813064);
assert.equal(createHash('sha256').update(buddha).digest('hex'),'8881b63855ee02519ed7a441f0bbbe693e930f55122789f3ec5f4880cbb4143e');
assert.ok(files.has('public/models/background-buddha.glb'),'Missing background Buddha');
assert.equal(createHash('sha256').update(await readFile(new URL('public/models/background-buddha.glb',root))).digest('hex'),'ca4ac28a17e7a59fa0c3e63f3f32d680bedff8292603ea9811a174402102a002');
const manifest = JSON.parse(await readFile(new URL('public/scene-data/manifest.json',root),'utf8'));
for (const jobs of Object.values(manifest.worlds)) for (const hash of Object.values(jobs)) {
  const data = await readFile(new URL('public/scene-data/'+hash+'.bin',root));
  assert.equal(createHash('sha256').update(data).digest('hex'),hash);
}
assert.ok(files.has('public/lecture-media/lotus/cbeta-header.xml') === files.has('public/lecture-media/lotus/lotus-text.json'), 'CBETA text must retain original header');
console.log('Publication audit passed: '+files.size+' regular files'+(fresh.length ? ' ('+fresh.length+' not added to git yet)' : '')+'.');
