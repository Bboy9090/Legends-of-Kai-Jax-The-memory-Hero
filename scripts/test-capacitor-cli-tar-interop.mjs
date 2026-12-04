#!/usr/bin/env node
// Regression test for "Build APK" failing at `cap sync android` with
// "TypeError: Cannot read properties of undefined (reading 'extract')".
// Cause: the workspace security override forces tar >=7.5.21, which has no
// default export, while @capacitor/cli 5.7.8 used tslib __importDefault(require("tar")).default.
// Fix: patches/@capacitor__cli@5.7.8.patch. This test proves:
//   positive: the patched extractTemplate extracts a real tarball with the overridden tar;
//   negative: the unpatched interop pattern is still broken with that tar (so the patch is needed),
//   and the security override was not weakened (resolved tar >= 7.5.21).
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import assert from 'node:assert/strict';

const root = new URL('..', import.meta.url).pathname;
const rootRequire = createRequire(join(root, 'package.json'));
const cliPkgPath = rootRequire.resolve('@capacitor/cli/package.json');
const cliRequire = createRequire(cliPkgPath);

const tar = cliRequire('tar');
let tarDir = dirname(cliRequire.resolve('tar'));
while (!existsSync(join(tarDir, 'package.json')) || JSON.parse(readFileSync(join(tarDir, 'package.json'), 'utf8')).name !== 'tar') tarDir = dirname(tarDir);
const tarVersion = JSON.parse(readFileSync(join(tarDir, 'package.json'), 'utf8')).version;
const [maj, min, pat] = tarVersion.split('.').map(Number);
assert.ok(maj > 7 || (maj === 7 && (min > 5 || (min === 5 && pat >= 21))), `tar security override weakened: ${tarVersion}`);

// Negative: unpatched pattern must be broken with this tar.
const tslib = cliRequire('tslib');
assert.equal(tslib.__importDefault(tar).default, undefined, 'expected unpatched __importDefault(tar).default to be undefined');

// Positive: patched extractTemplate works end to end.
const work = mkdtempSync(join(tmpdir(), 'cap-tar-'));
const srcDir = join(work, 'src');
const outDir = join(work, 'out');
mkdirSync(srcDir, { recursive: true });
writeFileSync(join(srcDir, 'marker.txt'), 'kai-jax');
await tar.create({ file: join(work, 't.tgz'), gzip: true, cwd: srcDir }, ['marker.txt']);
const { extractTemplate } = cliRequire(join(dirname(cliPkgPath), 'dist/util/template.js'));
await extractTemplate(join(work, 't.tgz'), outDir);
assert.ok(existsSync(join(outDir, 'marker.txt')), 'extractTemplate did not extract');
assert.equal(readFileSync(join(outDir, 'marker.txt'), 'utf8'), 'kai-jax');

console.log(`PASS capacitor-cli tar interop (tar ${tarVersion})`);
