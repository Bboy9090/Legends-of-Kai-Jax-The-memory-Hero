#!/usr/bin/env node
// Presence, actual decoding, and optional byte-for-byte packaging validation.
// This is not a license/owner approval or physical-device playback receipt.
import { readFileSync, lstatSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const appRoot = fileURLToPath(new URL('../', import.meta.url));
export function requiredSoundPaths(root) {
  const source = readFileSync(join(root, 'src/lib/soundEffects.ts'), 'utf8');
  const registry = source.match(/export const SOUND_EFFECTS: Record<string, SoundEffect> = \{([\s\S]*?)^\};/m);
  if (!registry) throw new Error('sound registry not recognized');
  const text = registry[1].replace(/\/\/[^\r\n]*/g, '');
  const records = [...text.matchAll(/^\s*(\w+):\s*\{([^{}]+)\},/gm)];
  if (!records.length || text.replace(/^\s*\w+:\s*\{[^{}]+\},/gm, '').trim()) {
    throw new Error('sound registry contains unrecognized records');
  }
  const keys = new Set();
  const paths = new Set([
    '/sounds/background.mp3',
    '/sounds/hit.mp3',
    '/sounds/music/battle_rush.mp3',
    '/sounds/music/boss_overdrive.mp3',
    '/sounds/music/menu_anthem.mp3',
    '/sounds/success.mp3',
  ]);
  for (const [, key, record] of records) {
    const matches = [...record.matchAll(/\bpath:\s*(['"])([^'"\r\n]+)\1/g)];
    if (keys.has(key) || matches.length !== 1 || !/^\/sounds\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.mp3$/.test(matches[0][2])) {
      throw new Error(`invalid sound registry path: ${key}`);
    }
    keys.add(key);
    paths.add(matches[0][2]);
  }
  return [...paths].sort();
}

function readAsset(root, folder, path) {
  let file = root;
  const parts = [folder, ...path.slice(1).split('/')];
  for (let i = 0; i < parts.length; i++) {
    file = join(file, parts[i]);
    const stat = lstatSync(file);
    if (stat.isSymbolicLink() || (i === parts.length - 1 ? !stat.isFile() : !stat.isDirectory())) {
      throw new Error(`not a regular contained audio asset: ${folder}${path}`);
    }
  }
  const bytes = readFileSync(file);
  if (!bytes.length) throw new Error(`empty audio asset: ${folder}${path}`);
  return { file, digest: createHash('sha256').update(bytes).digest('hex') };
}

function decodeMP3(file) {
  const result = spawnSync('ffmpeg', [
    '-nostdin', '-v', 'error', '-xerror', '-f', 'mp3', '-i', file,
    '-map', '0:a:0', '-progress', 'pipe:1', '-nostats', '-f', 'null', '-',
  ], { encoding: 'utf8', timeout: 30000, maxBuffer: 1024 * 1024 });
  const decoded = [...(result.stdout || '').matchAll(/^out_time_us=(\d+)$/gm)]
    .some(match => Number(match[1]) > 0);
  if (result.error || result.status !== 0 || !decoded) {
    throw new Error(`audio decode failed: ${result.error?.message || result.stderr?.trim() || 'no decoded samples'}`);
  }
}

export function auditAudioAssets(root, packaged = false) {
  const ready = [], missing = [], invalid = [];
  for (const path of requiredSoundPaths(root)) {
    let source;
    try {
      source = readAsset(root, 'public', path);
      decodeMP3(source.file);
    } catch (error) {
      (error.code === 'ENOENT' ? missing : invalid).push(`public${path}: ${error.message}`);
      continue;
    }
    if (packaged) {
      try {
        const output = readAsset(root, 'dist', path);
        if (source.digest !== output.digest) throw new Error('source and packaged SHA-256 differ');
      } catch (error) {
        (error.code === 'ENOENT' ? missing : invalid).push(`dist${path}: ${error.message}`);
        continue;
      }
    }
    ready.push({ path, sha256: source.digest });
  }
  return { ready, missing, invalid };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    if (process.argv.slice(2).some(arg => arg !== '--packaged')) throw new Error('unknown argument');
    const packaged = process.argv.includes('--packaged');
    const result = auditAudioAssets(appRoot, packaged);
    console.log(JSON.stringify({ packaged, ...result }, null, 2));
    if (result.invalid.length) {
      console.error('ERROR_AUDIO_ASSET_INTEGRITY');
      process.exitCode = 1;
    } else if (result.missing.length) {
      console.error('BLOCKED_AUDIO_ASSETS_MISSING');
      process.exitCode = 2;
    } else {
      console.log('AUDIO_ASSET_BYTES_AND_DECODE_OK — not owner approval or device qualification');
    }
  } catch (error) {
    console.error('ERROR_AUDIO_ASSET_INTEGRITY', error);
    process.exitCode = 1;
  }
}
