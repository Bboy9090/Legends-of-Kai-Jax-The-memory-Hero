import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const scripts=dirname(fileURLToPath(import.meta.url)), ids=['kai','jax','kai-jax'];
const paths={kai:'kai_master',jax:'jax_master','kai-jax':'kaijax_master'};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
function fixtureGlb(id) {
  // Synthetic structural fixture only: not an approved or shipped character.
  const doc = {
    asset: { version: "2.0" }, extras: { syntheticTestOnly: id },
    buffers: [{ byteLength: 128 }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 36 },
      { buffer: 0, byteOffset: 36, byteLength: 12 },
      { buffer: 0, byteOffset: 48, byteLength: 48 },
      { buffer: 0, byteOffset: 96, byteLength: 4 },
      { buffer: 0, byteOffset: 100, byteLength: 16 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0,0,0], max: [1,1,0] },
      { bufferView: 1, componentType: 5121, count: 3, type: "VEC4" },
      { bufferView: 2, componentType: 5126, count: 3, type: "VEC4" },
      { bufferView: 3, componentType: 5126, count: 1, type: "SCALAR", min: [0], max: [0] },
      { bufferView: 4, componentType: 5126, count: 1, type: "VEC4" },
    ],
    nodes: [{ mesh: 0, skin: 0 }, { name: "SyntheticJoint" }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 2 } }] }],
    skins: [{ joints: [1] }],
    animations: [{ samplers: [{ input: 3, output: 4 }], channels: [{ sampler: 0, target: { node: 1, path: "rotation" } }] }],
    scenes: [{ nodes: [0, 1] }], scene: 0,
  };
  const source = Buffer.from(JSON.stringify(doc));
  const json = Buffer.alloc(Math.ceil(source.length / 4) * 4, 0x20);
  source.copy(json);
  const bytes = Buffer.alloc(12 + 8 + json.length + 8 + 128);
  bytes.write("glTF"); bytes.writeUInt32LE(2, 4); bytes.writeUInt32LE(bytes.length, 8);
  bytes.writeUInt32LE(json.length, 12); bytes.writeUInt32LE(0x4e4f534a, 16); json.copy(bytes, 20);
  const bin = 20 + json.length;
  bytes.writeUInt32LE(128, bin); bytes.writeUInt32LE(0x004e4942, bin + 4);
  bytes.writeFloatLE(1, bin + 8 + 12); bytes.writeFloatLE(1, bin + 8 + 28);
  for (let i = 0; i < 3; i++) bytes.writeFloatLE(1, bin + 8 + 48 + i * 16);
  bytes.writeFloatLE(1, bin + 8 + 112);
  return bytes;
}

function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'approval-synthetic-only-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 for(const dir of ['scripts','src/assets','public/models/characters','donors'])mkdirSync(join(root,dir),{recursive:true});
 for(const name of ['import-approved-core-character-assets.mjs','validate-core-character-assets.mjs'])copyFileSync(join(scripts,name),join(root,'scripts',name));
 const registryFile=join(root,'src/assets/modelRegistry.ts');
 const registry=['export const MODEL_REGISTRY = {',...ids.map(id=>` "${id}": { path: "/models/characters/${paths[id]}.glb" },`),' kai_jax: { path: "/models/characters/kaijax_master.glb" },',' kaijax: { path: "/models/characters/kaijax_master.glb" },','};'].join('\n');
 writeFileSync(registryFile,registry);
 const manifest=join(root,'src/assets/core-character-assets.release.json');
 writeFileSync(manifest,JSON.stringify({schemaVersion:1,releaseAuthority:'blocked-pending-approved-assets',characters:Object.fromEntries(ids.map(id=>[id,{approved:false,path:null,sha256:null,provenance:null,approvalReceipt:null}]))}));
 const file=id=>join(root,'public/models/characters',paths[id]+'.glb'), donor=id=>join(root,'donors',id+'.glb');
 for(const id of ids){const b=fixtureGlb(id);writeFileSync(file(id),b);writeFileSync(donor(id),b);}
 const args=['--approve-current','--provenance','SYNTHETIC TEST ONLY','--approval-receipt','SYNTHETIC TEST ONLY',...ids.flatMap(id=>['--'+id,donor(id)])];
 const before=readFileSync(manifest),snapshot=()=>Object.fromEntries(ids.map(id=>[id,sha(readFileSync(file(id)))]));
 const modelBefore=snapshot();
 const run=(argv=args)=>spawnSync(process.execPath,[join(root,'scripts/import-approved-core-character-assets.mjs'),...argv],{encoding:'utf8'});
 const validate=()=>spawnSync(process.execPath,[join(root,'scripts/validate-core-character-assets.mjs')],{encoding:'utf8'});
 const unchanged=()=>{assert.deepEqual(readFileSync(manifest),before);assert.deepEqual(snapshot(),modelBefore);assert.equal(existsSync(join(root,'public/models/canonical')),false);};
 return{root,registryFile,registry,manifest,file,donor,args,run,validate,unchanged,snapshot,modelBefore,before};
}
test('approved synthetic exact current assets record registry paths and pass the independent validator without copying models',t=>{
 const a=fixture(t);assert.equal(a.validate().status,2);const r=a.run();assert.equal(r.status,0,r.stderr);
 const m=JSON.parse(readFileSync(a.manifest));assert.equal(m.releaseAuthority,'approved-current');
 for(const id of ids){assert.equal(m.characters[id].path,'/models/characters/'+paths[id]+'.glb');assert.equal(m.characters[id].sha256,a.modelBefore[id]);}
 assert.deepEqual(a.snapshot(),a.modelBefore);assert.equal(existsSync(join(a.root,'public/models/canonical')),false);
 const v=a.validate();assert.equal(v.status,0,v.stderr);
});
test('dry-run and missing receipt/approval leave all files unchanged',t=>{
 const a=fixture(t);let r=a.run([...a.args,'--dry-run']);assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/metadata-only/);a.unchanged();
 r=a.run(a.args.filter(x=>x!=='--approve-current'));assert.notEqual(r.status,0);a.unchanged();
 const bad=a.args.slice();bad[bad.indexOf('--approval-receipt')+1]=' ';r=a.run(bad);assert.notEqual(r.status,0);a.unchanged();
});
test('different valid donor bytes are rejected without overwriting runtime assets',t=>{
 const a=fixture(t);writeFileSync(a.donor('jax'),fixtureGlb('different'));const r=a.run();assert.notEqual(r.status,0);assert.match(r.stderr,/separate replacement review/);a.unchanged();
});
test('header-only GLB is rejected rather than writing a misleading approval',t=>{
 const a=fixture(t), bytes=Buffer.alloc(12);bytes.write('glTF');bytes.writeUInt32LE(2,4);bytes.writeUInt32LE(12,8);writeFileSync(a.donor('kai'),bytes);
 const r=a.run();assert.notEqual(r.status,0);assert.match(r.stderr,/GLB/);a.unchanged();
});
test('fused alias mismatch rejects before manifest mutation',t=>{
 const a=fixture(t);writeFileSync(a.registryFile,a.registry.replace('kaijax: { path: "/models/characters/kaijax_master.glb"','kaijax: { path: "/models/characters/kai_master.glb"'));const r=a.run();assert.notEqual(r.status,0);assert.match(r.stderr,/aliases do not match/);a.unchanged();
});
test('symlinked donor rejected, current models and manifest unchanged',t=>{
 const a=fixture(t);unlinkSync(a.donor('kai'));symlinkSync(a.file('kai'),a.donor('kai'));const r=a.run();assert.notEqual(r.status,0);assert.match(r.stderr,/not a regular file/);a.unchanged();
});
test('duplicate valid identity bytes rejected even when current bytes and donors match',t=>{
 const a=fixture(t);const b=readFileSync(a.file('kai'));writeFileSync(a.file('jax'),b);writeFileSync(a.donor('jax'),b);
 const before=a.snapshot(),r=a.run();assert.notEqual(r.status,0);assert.match(r.stderr,/reuse asset paths or bytes/);
 assert.deepEqual(a.snapshot(),before);assert.deepEqual(readFileSync(a.manifest),a.before);
});
test('old importer reproduces release mismatch in synthetic disposable app', {skip: !process.env.A1_BASELINE_IMPORTER},t=>{
 const a=fixture(t);copyFileSync(process.env.A1_BASELINE_IMPORTER,join(a.root,'scripts/import-approved-core-character-assets.mjs'));
 const r=a.run();assert.equal(r.status,0,r.stderr);assert.equal(existsSync(join(a.root,'public/models/canonical/kai.glb')),true);
 const v=a.validate();assert.equal(v.status,1,v.stderr);assert.match(v.stderr,/approval path differs from runtime registry/);
});
