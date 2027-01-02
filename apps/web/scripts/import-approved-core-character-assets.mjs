#!/usr/bin/env node
import { createHash, randomUUID } from 'node:crypto';
import { lstatSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { registryPath, readRegularAsset, inspectRiggedGlb } from './validate-core-character-assets.mjs';

const IDS = ['kai', 'jax', 'kai-jax'];

// Header helper retained for callers. Actual admission additionally verifies
// the same embedded skinned/animated structure as the release validator.
export function validateGlbBuffer(buffer, label = 'asset') {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) throw new Error(`${label}: file is too small to be a GLB`);
  if (buffer.toString('ascii', 0, 4) !== 'glTF') throw new Error(`${label}: missing GLB glTF magic header`);
  if (buffer.readUInt32LE(4) !== 2) throw new Error(`${label}: unsupported GLB version; expected 2`);
  if (buffer.readUInt32LE(8) !== buffer.length) throw new Error(`${label}: GLB length header does not match file length`);
}
export function sha256(buffer) { return createHash('sha256').update(buffer).digest('hex'); }

function requireReceipt(provenance, approvalReceipt) {
  if (typeof provenance !== 'string' || !provenance.trim()) throw new Error('--provenance is required');
  if (typeof approvalReceipt !== 'string' || !approvalReceipt.trim()) throw new Error('--approval-receipt is required');
}
function regular(path) {
  const info = lstatSync(path);
  if (!info.isFile() || info.isSymbolicLink()) throw new Error(`not a regular file: ${path}`);
  return readFileSync(path);
}
export function buildApprovedManifest(current, assets, provenance, approvalReceipt) {
  requireReceipt(provenance, approvalReceipt);
  if (current?.schemaVersion !== 1 || !current.characters || typeof current.characters !== 'object' || Array.isArray(current.characters) ||
      !['approved-current','blocked-pending-approved-assets'].includes(current.releaseAuthority)) throw new Error('invalid current authority manifest');
  const paths = new Set(), digests = new Set();
  const characters = { ...current.characters };
  for (const id of IDS) {
    const asset = assets[id];
    if (!asset || !/^\/models\/characters\/[a-z0-9][a-z0-9_-]*\.glb$/.test(asset.path) ||
        !/^[0-9a-f]{64}$/.test(asset.sha256)) throw new Error(`invalid runtime asset metadata: ${id}`);
    if (paths.has(asset.path) || digests.has(asset.sha256)) throw new Error('core identities reuse asset paths or bytes');
    paths.add(asset.path); digests.add(asset.sha256);
    characters[id] = { approved: true, path: asset.path, sha256: asset.sha256, provenance: provenance.trim(), approvalReceipt: approvalReceipt.trim() };
  }
  return { ...current, releaseAuthority: 'approved-current', characters };
}

function parseArgs(argv) {
  const values = {};
  const flags = new Set(['approve-current','dry-run']);
  const named = new Set([...IDS,'provenance','approval-receipt']);
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith('--')) throw new Error(`unexpected argument: ${token}`);
    const key = token.slice(2);
    if (key in values) throw new Error(`duplicate argument: ${token}`);
    if (flags.has(key)) values[key] = true;
    else if (named.has(key) && argv[i+1] && !argv[i+1].startsWith('--')) values[key] = argv[++i];
    else throw new Error(`unknown or incomplete argument: ${token}`);
  }
  return values;
}

// "approve-current" is a metadata-only admission of the current runtime bytes.
// Different/missing donors are not installed here. Their replacement requires
// a separate review with original assets preserved and gameplay requalified.
export function prepareImport({root, sources, provenance, approvalReceipt, approveCurrent}) {
  if (approveCurrent !== true) throw new Error('refusing to approve core assets without --approve-current');
  requireReceipt(provenance, approvalReceipt);
  const registry = regular(resolve(root,'src/assets/modelRegistry.ts')).toString('utf8');
  const fused = registryPath(registry,'kai-jax');
  if (['kai_jax','kaijax'].some(alias=>registryPath(registry,alias)!==fused)) throw new Error('fused identity aliases do not match runtime path');
  const assets = {}, paths = new Set(), digests = new Set();
  for (const id of IDS) {
    if (!sources[id]) throw new Error(`--${id} is required`);
    const path = registryPath(registry,id);
    const source = resolve(sources[id]);
    const donor = regular(source);
    validateGlbBuffer(donor,id);
    inspectRiggedGlb(donor);
    const current = readRegularAsset(root,path);
    const digest = sha256(donor);
    if (!donor.equals(current)) throw new Error(`${id}: donor differs from currently registered asset; separate replacement review required`);
    if (paths.has(path)||digests.has(digest)) throw new Error('core identities reuse asset paths or bytes');
    paths.add(path); digests.add(digest);
    assets[id]={source,path,sha256:digest,destination:resolve(root,'public',path.slice(1))};
  }
  return assets;
}
export function runImport(argv = process.argv.slice(2), root = resolve(dirname(fileURLToPath(import.meta.url)), '..')) {
  const args = parseArgs(argv);
  const manifestPath = resolve(root,'src/assets/core-character-assets.release.json');
  const before = regular(manifestPath);
  const current = JSON.parse(before);
  const params={root,sources:{kai:args.kai,jax:args.jax,'kai-jax':args['kai-jax']},provenance:args.provenance,approvalReceipt:args['approval-receipt'],approveCurrent:args['approve-current']};
  const assets=prepareImport(params);
  const manifest=buildApprovedManifest(current,assets,params.provenance,params.approvalReceipt);
  if(args['dry-run']){
    console.log(JSON.stringify({manifest,assets:Object.fromEntries(IDS.map(id=>[id,{source:basename(assets[id].source),path:assets[id].path,sha256:assets[id].sha256}])),mode:'metadata-only; no assets or manifest modified'},null,2));
    return;
  }
  // Recheck exact donors and contained runtime files just before writing. Only
  // the authority manifest changes; no GLB, registry or player save is written.
  const recheck=prepareImport(params);
  if(IDS.some(id=>recheck[id].path!==assets[id].path||recheck[id].sha256!==assets[id].sha256)||!regular(manifestPath).equals(before)) throw new Error('authority inputs changed during admission');
  const tmp=manifestPath+'.'+randomUUID()+'.tmp';
  let created=false;
  try {
    writeFileSync(tmp,JSON.stringify(manifest,null,2)+'\n',{flag:'wx',mode:lstatSync(manifestPath).mode&0o777});
    created=true;
    if(!regular(manifestPath).equals(before)) throw new Error('authority manifest changed during admission');
    renameSync(tmp,manifestPath);created=false;
  } finally { if(created) unlinkSync(tmp); }
  console.log('[asset-import] recorded declared approval for exact current Kai, Jax and Kai-Jax runtime bytes; no model replaced');
  for(const id of IDS) console.log(`[asset-import] ${id}: ${assets[id].path} ${assets[id].sha256}`);
  console.log('[asset-import] independently validate declared authority; this is not a human approval or rendering receipt');
}
const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if(isMain){try{runImport();}catch(error){console.error(`[asset-import] BLOCKED — ${error instanceof Error?error.message:String(error)}`);process.exitCode=1;}}
