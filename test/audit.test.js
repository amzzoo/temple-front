// scripts/audit.mjs 也查还没 git add 的新档案（#157：提交前在本机过了，推上去 CI 才红）。
// 用另一份 git index 装成「这个档还没 add」，不动工作目录和真的 index。
import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
const git = (args, env) => execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, ...env } }).trim();

test('发布检查：还没加进 git 的新档案也算在内', () => {
  const dir = mkdtempSync(join(tmpdir(), 'audit-'));
  try {
    const env = { GIT_INDEX_FILE: join(dir, 'index') };
    copyFileSync(git(['rev-parse', '--path-format=absolute', '--git-path', 'index']), env.GIT_INDEX_FILE);
    git(['update-index', '--force-remove', 'public/scene3d/monk-vat.js'], env); // 别的程序载入它：没算进来就会报 Missing
    const r = spawnSync(process.execPath, ['scripts/audit.mjs'], { cwd, encoding: 'utf8', env: { ...process.env, ...env } });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /[1-9]\d* not added to git yet/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
