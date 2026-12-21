import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync, truncateSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'prune-release-models.mjs');
const LARGE = 6 * 1024 * 1024; // above the 5 MB prune threshold (sparse files: no real disk use)

function app(t, source, models) {
  const root = mkdtempSync(join(tmpdir(), 'prune-models-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'src'), { recursive: true });
  writeFileSync(join(root, 'src', 'registry.ts'), source);
  for (const [rel, size] of Object.entries(models)) {
    const file = join(root, 'dist', 'models', rel);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, '');
    truncateSync(file, size);
  }
  execFileSync(process.execPath, [SCRIPT], { cwd: root, stdio: 'pipe' });
  return (rel) => existsSync(join(root, 'dist', 'models', rel));
}

test('large models ship only for an exact models/<path>.glb reference', (t) => {
  const has = app(t, 'const a = "/models/Kept_Model_withSkinLONG.glb"; const tier = "boss";', {
    'Kept_Model_withSkinLONG.glb': LARGE,
    'Kept_Model_withSkin.glb': LARGE, // its name is a prefix of the referenced file's
    'boss.glb': LARGE, // "boss" appears only as an ordinary word
  });
  assert.equal(has('Kept_Model_withSkinLONG.glb'), true);
  assert.equal(has('Kept_Model_withSkin.glb'), false);
  assert.equal(has('boss.glb'), false);
});

test('large models in subfolders are checked too', (t) => {
  const has = app(t, 'const a = "/models/legacy/used.glb";', {
    'legacy/used.glb': LARGE,
    'legacy/unused.glb': LARGE,
    'legacy-2/vil.glb': LARGE,
  });
  assert.equal(has('legacy/used.glb'), true);
  assert.equal(has('legacy/unused.glb'), false);
  assert.equal(has('legacy-2/vil.glb'), false);
});

test('small models always ship, referenced or not', (t) => {
  const has = app(t, '', { 'sky/dome.glb': 1024, 'symbols/fang.glb': 2048 });
  assert.equal(has('sky/dome.glb'), true);
  assert.equal(has('symbols/fang.glb'), true);
});

test('references respect path boundaries, query strings and base-URL templates', (t) => {
  const has = app(t, 'const a = "/models/legacy/suffix.glb.bak"; const b = "notmodels/legacy/prefix.glb"; const c = `${BASE_URL}models/legacy/live.glb?rev=1`; const d = "/models/other/live.glb";', {
    'legacy/suffix.glb': LARGE,
    'legacy/prefix.glb': LARGE,
    'legacy/live.glb': LARGE,
    'other/live.glb': LARGE,
    'unrelated/live.glb': LARGE,
  });
  assert.equal(has('legacy/suffix.glb'), false);
  assert.equal(has('legacy/prefix.glb'), false);
  assert.equal(has('legacy/live.glb'), true);
  assert.equal(has('other/live.glb'), true);
  assert.equal(has('unrelated/live.glb'), false);
});

test('approved groups retain large files even without literal references', (t) => {
  const has = app(t, '', {
    'characters/hero/master.glb': LARGE,
    'enemies/boss/master.glb': LARGE,
    'worlds/area/master.glb': LARGE,
    'legacy/master.glb': LARGE,
  });
  for (const rel of ['characters/hero/master.glb', 'enemies/boss/master.glb', 'worlds/area/master.glb']) {
    assert.equal(has(rel), true, rel);
  }
  assert.equal(has('legacy/master.glb'), false);
});

function linkFixture(t, where) {
  const root = mkdtempSync(join(tmpdir(), 'prune-symlink-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const outside = join(root, 'outside');
  const appDir = join(root, 'app');
  const source = join(appDir, 'src');
  mkdirSync(outside);
  mkdirSync(source, { recursive: true });
  writeFileSync(join(source, 'registry.ts'), '');
  const victim = join(outside, 'unused.glb');
  writeFileSync(victim, '');
  truncateSync(victim, LARGE);
  const link = join(appDir, where);
  mkdirSync(dirname(link), { recursive: true });
  symlinkSync(outside, link, process.platform === 'win32' ? 'junction' : 'dir');
  return { outside, appDir, victim };
}

test('linked models root refuses pruning and leaves the external file intact', (t) => {
  const { appDir, victim } = linkFixture(t, 'dist/models');
  assert.throws(() => execFileSync(process.execPath, [SCRIPT], { cwd: appDir, stdio: 'pipe' }), /Expected real directory/);
  assert.equal(existsSync(victim), true);
});

test('linked dist ancestor refuses pruning before reaching its models', (t) => {
  const { appDir, outside } = linkFixture(t, 'dist');
  const models = join(outside, 'models');
  mkdirSync(models);
  const victim = join(models, 'unused.glb');
  writeFileSync(victim, '');
  truncateSync(victim, LARGE);
  assert.throws(() => execFileSync(process.execPath, [SCRIPT], { cwd: appDir, stdio: 'pipe' }), /Expected real directory/);
  assert.equal(existsSync(victim), true);
});

test('nested links abort before deleting any otherwise eligible models', (t) => {
  const { appDir, victim } = linkFixture(t, 'dist/models/z-linked');
  const local = join(appDir, 'dist/models/a-unused.glb');
  writeFileSync(local, '');
  truncateSync(local, LARGE);
  assert.throws(() => execFileSync(process.execPath, [SCRIPT], { cwd: appDir, stdio: 'pipe' }), /Symlink in model directory/);
  assert.equal(existsSync(victim), true);
  assert.equal(existsSync(local), true);
});
