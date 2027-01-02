import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
function hashFile(file) {
  const digest=createHash('sha256'), buffer=Buffer.allocUnsafe(1024*1024);
  const fd=fs.openSync(file,'r');
  try { let n; while((n=fs.readSync(fd,buffer,0,buffer.length,null))>0) digest.update(buffer.subarray(0,n)); }
  finally { fs.closeSync(fd); }
  return digest.digest('hex');
}
// CanonArt and LoreHub explicitly retain these pre-canon PNGs for history only.
export const retiredArt=Object.freeze({
  "brand/kai-and-jax-before-merge.png": "0de55447cc21aad35ab9133688d9dc4496db4ce897596940fba35d4427fc2b36",
  "brand/kai-jax-vs-architect.png": "00e03ff421938f3a405a1ab25d4e68220f6fdb40b808d2c01d2174943cd2c53d",
  "images/lore/brothers-fusion.png": "9737bfadec05a990f104c9bceaf06b571afbab78af4a7a37382f64bd3b31e8e6",
  "images/lore/brothers-training.png": "5691b00d4760bbdc789adab29ae22ff2558af0c441f2684ad4f98c9c57b1a59a",
  "images/lore/hero-kaijax.png": "f4e35365f7f30603bdf36583bc788bc80c454c88de8d87796709c86915e9a3e2",
  "images/lore/kaijax-shadow.png": "71d39868cf1e7cc9df97410b17cf9f1009d60e6df9cd7d99904c02cad7ea65d3",
  "images/characters/jax.png": "3245c9002f5dc1dffd5bf97f54a64becea6c28f8afeb588254ef3df2e560220f",
  "images/characters/kai-jax.png": "7b317b1fad35389e01162d62905d147a0fbbafe57244b7efa1bf467c8f014a8e",
  "images/characters/kaison.png": "148ffe1ff9fb99fbeedcdeda81517168e0ab1fdc511d08945a0e438b6ec1e906",
  "images/characters/silver.png": "b03959c230b8a68c215e47d28d4152436f19c5ec275840c426e17c396e624bac",
  "images/characters/volter.png": "4a657fe1c170316b1577d994f05f1f1818e60a1f27b014a77b3b809ee89c676d"
});
export function pruneRetiredArt(dist,originals,registry=retiredArt){
  assert.ok(fs.lstatSync(dist).isDirectory()&&!fs.lstatSync(dist).isSymbolicLink(),'Expected generated directory');
  const out=fs.realpathSync(dist),src=fs.realpathSync(originals);
  assert.equal(out,path.resolve(dist),'Generated directory must have no symlink ancestors');
  assert.equal(src,path.resolve(originals),'Source directory must have no symlink ancestors');
  assert.ok(out!==src&&!out.startsWith(src+path.sep)&&!src.startsWith(out+path.sep),'Never prune source');
  const records=[];
  function walk(dir){
    for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
      const file=path.join(dir,entry.name);
      assert.ok(!entry.isSymbolicLink(),'Unexpected symlink '+file);
      if(entry.isDirectory())walk(file);else { assert.ok(entry.isFile(),'Unexpected non-regular file '+file); records.push([path.relative(dist,file).split(path.sep).join('/'),file]); }
    }
  }
  walk(dist);
  const deny=new Set(Object.values(registry)),removed=[];
  for(const [rel,sha] of Object.entries(registry)){
    const original=path.resolve(src,rel);
    assert.ok(original.startsWith(src+path.sep),'Registry path escapes source: '+rel);
    assert.equal(fs.realpathSync(original),original,'Historical source symlink: '+rel);
    assert.ok(fs.lstatSync(original).isFile(),'Historical source not a regular file: '+rel);
    assert.equal(hashFile(original),sha,'Historical source changed: '+rel);
  }
  // Fail before removing anything if runtime code or alternate asset paths refer to retired art.
  for(const[rel,file]of records){
    if(/\.(?:js|mjs|cjs|css|html|json|webmanifest)$/i.test(rel)&&!rel.startsWith('.vite/')){
      const text=fs.readFileSync(file,'utf8');
      for(const old of Object.keys(registry))assert.ok(!text.includes(old)&&!text.includes(path.basename(old)),'Retired artwork referenced: '+rel+' -> '+old);
    }
    // Exact retired bytes cannot hide behind a different extension.
    const sha=hashFile(file);
    assert.ok(!deny.has(sha)||registry[rel]===sha,'Retired art under alternate path: '+rel);
    if(Object.hasOwn(registry,rel))assert.equal(sha,registry[rel],'Unexpected replacement at retired path: '+rel);
  }
  for(const[rel,file]of records)if(Object.hasOwn(registry,rel)){const bytes=fs.statSync(file).size;fs.unlinkSync(file);removed.push({path:rel,bytes,sha256:registry[rel]});}
  return removed;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const removed=pruneRetiredArt(path.resolve('dist'),path.resolve('public'));
 console.log(JSON.stringify({removed,bytes:removed.reduce((n,x)=>n+x.bytes,0)}));
}
