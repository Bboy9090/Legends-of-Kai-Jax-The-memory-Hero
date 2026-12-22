import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, symlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { auditAudioAssets, requiredSoundPaths } from './validate-audio-assets.mjs';

const registry = `export const SOUND_EFFECTS: Record<string, SoundEffect> = {
  hit: { name: 'Hit', path: '/sounds/hit.mp3', volume: 0.5 },
  kick: { name: 'Kick', path: '/sounds/combat/kick.mp3', volume: 0.5 },
};`;
function setup(t, source = registry) {
  const root = mkdtempSync(join(tmpdir(), 'kai-audio-fixture-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'src/lib'), { recursive: true });
  writeFileSync(join(root, 'src/lib/soundEffects.ts'), source);
  return root;
}
function write(root, path, bytes) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, bytes);
}
test('real registry and historical root assets are included, a duplicate path is audited once', t => {
  const root = setup(t);
  assert.deepEqual(requiredSoundPaths(root), [
    '/sounds/background.mp3',
    '/sounds/combat/kick.mp3',
    '/sounds/hit.mp3',
    '/sounds/music/battle_rush.mp3',
    '/sounds/music/boss_overdrive.mp3',
    '/sounds/music/menu_anthem.mp3',
    '/sounds/success.mp3',
  ]);
  const result = auditAudioAssets(root);
  assert.equal(result.ready.length, 0);
  assert.equal(result.missing.length, 7);
  assert.equal(result.invalid.length, 0);
});
test('unrecognized and escaping registry paths fail closed', t => {
  for (const value of ["'/sounds/../kick.mp3'", "dynamicPath", "'/other/kick.mp3'"]) {
    const root = setup(t, registry.replace("'/sounds/combat/kick.mp3'", value));
    assert.throws(() => requiredSoundPaths(root), /invalid sound registry path/);
  }
});
test('real MP3 decoding, corrupt bytes, missing packaging, hash mismatch and symlink are distinct', t => {
  const root = setup(t);
  // Generated sine only in a disposable TEST fixture; never used as game audio.
  const fixture = join(root, 'fixture.mp3');
  const generated = spawnSync('ffmpeg', ['-nostdin','-v','error','-f','lavfi','-i','sine=frequency=440:duration=0.1','-codec:a','libmp3lame',fixture], {encoding:'utf8'});
  assert.equal(generated.status, 0, generated.stderr);
  const bytes = readFileSync(fixture);
  for (const path of requiredSoundPaths(root)) write(root, 'public'+path, bytes);
  assert.equal(auditAudioAssets(root).ready.length, 7);
  const absent = auditAudioAssets(root, true);
  assert.equal(absent.ready.length, 0);
  assert.equal(absent.missing.length, 7);
  for (const path of requiredSoundPaths(root)) write(root, 'dist'+path, bytes);
  assert.equal(auditAudioAssets(root, true).ready.length, 7);
  write(root, 'dist/sounds/hit.mp3', Buffer.from('corrupt'));
  assert.match(auditAudioAssets(root, true).invalid.join(' '), /SHA-256 differ/);
  write(root, 'public/sounds/hit.mp3', Buffer.from('ID3 fake audio'));
  assert.match(auditAudioAssets(root).invalid.join(' '), /audio decode failed/);
  rmSync(join(root, 'public/sounds/hit.mp3'));
  symlinkSync(fixture, join(root, 'public/sounds/hit.mp3'));
  assert.match(auditAudioAssets(root).invalid.join(' '), /not a regular contained/);
});
