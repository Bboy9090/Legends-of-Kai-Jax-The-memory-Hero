import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pruneRetiredArt,retiredArt} from './prune-retired-art.mjs';
const art=Buffer.from('synthetic retired artwork fixture');
const rel='images/old.png';
const sha=createHash('sha256').update(art).digest('hex');
const registry={[rel]:sha};
const put=(dir,name,bytes)=>{const f=path.join(dir,name);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,bytes);return f;};
function fixture(t) {
 const base=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'art-gate-test-'));
 t.after(()=>fs.rmSync(base,{recursive:true,force:true}));
 const src=path.join(base,'public'),dist=path.join(base,'dist');
 const origin=put(src,rel,art),copy=put(dist,rel,art);
 return {base,src,dist,origin,copy};
}
test('qualified registry has eleven unique exact digests',()=>{
 assert.equal(Object.keys(retiredArt).length,11);
 assert.equal(new Set(Object.values(retiredArt)).size,11);
 for(const sha of Object.values(retiredArt))assert.match(sha,/^[a-f0-9]{64}$/);
});
test('only generated retired copy is removed; source and unrelated assets retained',t=>{
 const {src,dist,origin,copy}=fixture(t);
 const approved=put(dist,'images/current.webp','approved');
 const result=pruneRetiredArt(dist,src,registry);
 assert.deepEqual(result,[{path:rel,bytes:art.length,sha256:sha}]);
 assert.deepEqual(fs.readFileSync(origin),art);
 assert.equal(fs.readFileSync(approved,'utf8'),'approved');
 assert.equal(fs.existsSync(copy),false);
 assert.deepEqual(pruneRetiredArt(dist,src,registry),[]);
});
for(const [name,setup,error] of [
 ['renamed exact bytes with arbitrary extension',({dist})=>put(dist,'assets/other.bin',art),/alternate path/],
 ['runtime literal reference',({dist})=>put(dist,'assets/app.js','const p="/images/old.png"'),/referenced/],
 ['basename in web manifest',({dist})=>put(dist,'manifest.webmanifest','{"src":"old.png"}'),/referenced/],
 ['unexpected replacement at retired path',({copy})=>fs.writeFileSync(copy,'not retired'),/Unexpected replacement/],
 ['modified source',({origin})=>fs.writeFileSync(origin,'changed'),/Historical source changed/],
 ['missing source',({origin})=>fs.unlinkSync(origin),/ENOENT/],
 ['output child symlink',({dist,origin})=>fs.symlinkSync(origin,path.join(dist,'linked.png')),/Unexpected symlink/],
 ['output directory symlink',({dist,src})=>fs.symlinkSync(src,path.join(dist,'linked-dir'),'dir'),/Unexpected symlink/],
 ['source path symlink',({origin,base})=>{const f=put(base,'outside.png',art);fs.unlinkSync(origin);fs.symlinkSync(f,origin);},/Historical source symlink/],
]){
 test(name+' fails closed before any generated removal',t=>{
  const f=fixture(t);setup(f);const before=fs.readFileSync(f.copy);
  assert.throws(()=>pruneRetiredArt(f.dist,f.src,registry),error);
  assert.deepEqual(fs.readFileSync(f.copy),before);
 });
}
test('symlink ancestor and source output reject before removal',t=>{
 const f=fixture(t);const indirect=path.join(f.base,'alias');fs.symlinkSync(f.base,indirect,'dir');
 assert.throws(()=>pruneRetiredArt(path.join(indirect,'dist'),f.src,registry),/symlink ancestors/);
 assert.throws(()=>pruneRetiredArt(f.src,f.src,registry),/Never prune source/);
 assert.deepEqual(fs.readFileSync(f.origin),art);
 assert.deepEqual(fs.readFileSync(f.copy),art);
});
