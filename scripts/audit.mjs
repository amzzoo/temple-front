import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile, lstat } from 'node:fs/promises';

import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Verify the entire tracked tree, not just the directory uploaded to Pages.
// Changes to this allowlist require explicit review; unknown files fail closed.
const repository = fileURLToPath(new URL('../', import.meta.url));
const tracked = new Map();
const outside = new Set([
  '.github/workflows/ci.yml', '.github/workflows/pages.yml',
  '.gitignore', 'README.md', 'LICENSE', 'package.json',
  'docs/AUDIT.md', 'docs/PUBLIC-FILES.tsv', 'docs/SOURCE.md',
  'scripts/audit.mjs', 'scripts/serve.mjs',
]);
const index = execFileSync('git', ['ls-files', '--stage', '-z'], { cwd: repository, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
for (const entry of index.split('\0').filter(Boolean)) {
  const match = /^(100644|100755) [0-9a-f]+ 0\t([^\r\n\t]+)$/.exec(entry);
  assert.ok(match, 'Unexpected Git index entry (non-regular file or unresolved merge)');
  const [, mode, path] = match;
  assert.ok(mode === '100644', `Unexpected executable file: ${path}`);
  assert.ok(path.startsWith('public/') || outside.has(path) || /^test\/[a-z0-9-]+\.test\.js$/.test(path), `Unexpected tracked path: ${path}`);
  assert.ok(!tracked.has(path), `Duplicate tracked path: ${path}`);
  tracked.set(path, mode);
  assert.ok((await lstat(new URL(path, new URL('../', import.meta.url)))).isFile(), `Expected regular tracked file: ${path}`);
}

const site = new URL('../public/', import.meta.url);
const inventory = new URL('../docs/PUBLIC-FILES.tsv', import.meta.url);
const writeInventory = process.argv.includes('--write-manifest');
const expectedRoot = new Set([
  'app.js', 'audio.js', 'commands.js', 'cooldown.js', 'demo.js', 'i18n.js', 'icon.svg',
  'index.html', 'lecture.js', 'lectures.json', 'manifest.webmanifest', 'steer.js', 'walk.js',
  'models', 'scene-data', 'scene3d', 'shared', 'textures', 'vendor',
]);
const allowed = {
  models: /^(?:README\.md|monk-(?:vat\.bin|uv\.bin|index\.bin|color\.jpg|impostor-atlas\.png))$/,
  'scene-data': /^(?:manifest\.json|[a-f0-9]{64}\.bin)$/,
  scene3d: /^[a-z0-9-]+\.js$/,
  shared: /^(?:crowd|lectures|room|rules|world)\.js$/,
  textures: /^(?:README\.md|(?:brick|ground|stone|paving|wood)-(?:color|normal|rough|ao)\.webp)$/,
  vendor: /^(?:README\.md|three\.(?:module\.min\.js|core\.min\.js|LICENSE))$/,
};

const files = [];
for (const entry of await readdir(site, { withFileTypes: true })) {
  const { name } = entry;
  assert.ok(expectedRoot.delete(name), `Unexpected publication entry: ${name}`);
  if (!Object.hasOwn(allowed, name)) {
    assert.ok(entry.isFile(), `Expected regular file: ${name}`);
    files.push(name);
    continue;
  }
  assert.ok(entry.isDirectory(), `Expected real directory: ${name}`);
  const dir = new URL(name + '/', site);
  for (const file of await readdir(dir, { withFileTypes: true })) {
    assert.ok(file.isFile() && allowed[name].test(file.name), `Unexpected publication file: ${name}/${file.name}`);
    files.push(`${name}/${file.name}`);
  }
}
assert.equal(expectedRoot.size, 0, `Missing publication entries: ${[...expectedRoot].join(', ')}`);
files.sort();
assert.deepEqual([...tracked.keys()].filter(p => p.startsWith('public/')).sort(), files.map(p => `public/${p}`), 'Publication directory and tracked files differ');
const local = new Set(files.map(name => new URL(name, site).href));
const hashes = new Map();
const rows = ['path\tbytes\tsha256'];
for (const file of files) {
  const url = new URL(file, site);
  const content = await readFile(url);
  const hash = createHash('sha256').update(content).digest('hex');
  hashes.set(file, hash);
  rows.push(`public/${file}\t${content.length}\t${hash}`);
  if (!file.endsWith('.js') && file !== 'index.html') continue;
  const source = content.toString('utf8');
  const pattern = file.endsWith('.js')
    ? /\b(?:from\s*|import\s*(?:\(\s*)?)['"]([^'"]+)['"]/g
    : /\b(?:href|src)=['"]([^'"]+)['"]/g;
  for (const [, specifier] of source.matchAll(pattern)) {
    assert.ok(!/^(?:[a-z]+:|\/)/i.test(specifier) && local.has(new URL(specifier, url).href),
      `Nonlocal or missing reference in ${file}: ${specifier}`);
  }
  if (file.startsWith('vendor/')) continue;
  assert.doesNotMatch(source, /\bWebSocket\b|\bsendBeacon\b|\bfetch\(\s*['"`]\//, `Network or root-relative fetch in ${file}`);
}

const readJson = async name => JSON.parse(await readFile(new URL(name, site), 'utf8'));
const manifest = await readJson('manifest.webmanifest');
assert.equal(manifest.start_url, './');
assert.equal(manifest.scope, './');
const scene = await readJson('scene-data/manifest.json');
for (const jobs of Object.values(scene.worlds)) {
  for (const hash of Object.values(jobs)) assert.equal(hashes.get(`scene-data/${hash}.bin`), hash);
}
assert.deepEqual((await readJson('lectures.json')).episodes, [], 'Media is excluded from the publication candidate.');

const list = rows.join('\n') + '\n';
if (writeInventory) await writeFile(inventory, list);
else assert.equal(await readFile(inventory, 'utf8'), list, 'Run npm run audit -- --write-manifest after reviewing static changes.');
const bytes = rows.slice(1).reduce((total, row) => total + Number(row.split('\t')[1]), 0);
console.log(`Publication audit passed: ${files.length} regular files, ${bytes} bytes.`);
