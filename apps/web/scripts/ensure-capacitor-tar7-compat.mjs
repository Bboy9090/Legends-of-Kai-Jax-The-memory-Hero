#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

function parseVersion(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(version);
  if (!match) throw new Error(`Unparseable version: ${version}`);
  return match.slice(1).map(Number);
}

function atLeast(version, minimum) {
  const a = parseVersion(version);
  const b = parseVersion(minimum);
  for (let i = 0; i < 3; i += 1) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return true;
}

const cliPackagePath = require.resolve('@capacitor/cli/package.json');
const cliPackage = JSON.parse(fs.readFileSync(cliPackagePath, 'utf8'));
if (cliPackage.version !== '5.7.8') {
  throw new Error(
    `Capacitor tar compatibility patch is qualified only for @capacitor/cli 5.7.8; found ${cliPackage.version}`,
  );
}

const tarPackagePath = require.resolve('tar/package.json', {
  paths: [path.dirname(cliPackagePath)],
});
const tarPackage = JSON.parse(fs.readFileSync(tarPackagePath, 'utf8'));
if (!atLeast(tarPackage.version, '7.5.21')) {
  throw new Error(
    `Refusing Capacitor sync with unqualified tar ${tarPackage.version}; expected security-patched tar >=7.5.21`,
  );
}

const templatePath = path.join(path.dirname(cliPackagePath), 'dist', 'util', 'template.js');
let source = fs.readFileSync(templatePath, 'utf8');
const legacyCall = 'tar_1.default.extract';
const patchedCall = 'tar_1.extract';
const legacyCount = source.split(legacyCall).length - 1;
const patchedCount = source.split(patchedCall).length - 1;

if (legacyCount === 1 && patchedCount === 0) {
  source = source.replace(legacyCall, patchedCall);
  fs.writeFileSync(templatePath, source, 'utf8');
} else if (!(legacyCount === 0 && patchedCount === 1)) {
  throw new Error(
    `Unexpected Capacitor template extractor shape: legacy=${legacyCount} patched=${patchedCount}`,
  );
}

const verified = fs.readFileSync(templatePath, 'utf8');
if (!verified.includes(patchedCall) || verified.includes(legacyCall)) {
  throw new Error('Capacitor tar compatibility patch did not verify');
}

console.log(
  `CAPACITOR_TAR7_COMPAT=PASS cli=${cliPackage.version} tar=${tarPackage.version} extractor=${patchedCall}`,
);
