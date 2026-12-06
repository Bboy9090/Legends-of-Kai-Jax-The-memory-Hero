import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifyPackagedModels } from './verify-packaged-models.mjs';
function glb(name) {
  const json=Buffer.from(JSON.stringify({asset:{version:'2.0'},extras:{name}}).padEnd(100,' '));
  const b=Buffer.alloc(20+json.length);
  b.write('glTF');b.writeUInt32LE(2,4);b.writeUInt32LE(b.length,8);b.writeUInt32LE(json.length,12);b.writeUInt32LE(0x4e4f534a,16);json.copy(b,20);return b;
}
function fixture(t) {
  const root=mkdtempSync(join(tmpdir(),'packaged-glbs-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  for(const folder of ['characters','enemies','worlds']) for(const base of ['public','dist']) {
    const dir=join(root,base,'models',folder);mkdirSync(dir,{recursive:true});writeFileSync(join(dir,'master.glb'),glb(folder));
  }
  mkdirSync(join(root,'src','assets'),{recursive:true});
  writeFileSync(join(root,'src','assets','modelRegistry.ts'),'const x="/models/characters/master.glb"');
  writeFileSync(join(root,'src','assets','arenaRegistry.ts'),'const x="/models/worlds/master.glb"');
  return root;
}
test('all nested models are checked byte for byte',t=>{const result=verifyPackagedModels(fixture(t));assert.equal(result.required,3);assert.equal(result.packaged,3);assert.ok(result.records.every(x=>x.sha256.length===64));});
test('missing nested enemy blocks packaging',t=>{const root=fixture(t);unlinkSync(join(root,'dist/models/enemies/master.glb'));assert.throws(()=>verifyPackagedModels(root),/Required packaged model missing/);});
test('wrong valid GLB is rejected',t=>{const root=fixture(t);writeFileSync(join(root,'dist/models/characters/master.glb'),glb('wrong'));assert.throws(()=>verifyPackagedModels(root),/differs from source/);});
test('truncated GLB is rejected even if both copies match',t=>{const root=fixture(t);for(const base of ['public','dist'])writeFileSync(join(root,base,'models/worlds/master.glb'),glb('world').subarray(0,40));assert.throws(()=>verifyPackagedModels(root),/Invalid GLB header/);});
test('missing registry reference is rejected',t=>{const root=fixture(t);writeFileSync(join(root,'src/assets/modelRegistry.ts'),'const x="/models/missing.glb"');assert.throws(()=>verifyPackagedModels(root),/Required packaged model missing/);});
