import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync, truncateSync } from 'node:fs';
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
