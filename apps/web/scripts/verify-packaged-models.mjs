import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
function glbs(root, dir=root) {
  return readdirSync(dir, { withFileTypes:true }).flatMap(entry => {
    const file=join(dir,entry.name);
    if(entry.isSymbolicLink()) throw new Error('Symlink in model directory: '+file);
    if(entry.isDirectory()) return glbs(root,file);
    return entry.isFile() && /\.glb$/i.test(entry.name) ? [relative(root,file).split(/[/\\]/).join('/')] : [];
  });
}
function checkedBytes(root,name) {
  let file=root;
  for(const part of name.split('/')) {
    if(!part || part==='.' || part==='..' || !readdirSync(file).includes(part)) throw new Error('Missing exact asset path: '+name);
    file=join(file,part);
    if(lstatSync(file).isSymbolicLink()) throw new Error('Symlink asset: '+name);
  }
  if(!lstatSync(file).isFile()) throw new Error('Not a regular asset: '+name);
  const data=readFileSync(file);
  if(data.length<20 || data.toString('ascii',0,4)!=='glTF' || data.readUInt32LE(4)!==2 || data.readUInt32LE(8)!==data.length || data.readUInt32LE(16)!==0x4e4f534a || data.readUInt32LE(12)>data.length-20) throw new Error('Invalid GLB header: '+name);
  JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString('utf8'));
  return data;
}
export function verifyPackagedModels(appRoot) {
  const src=join(appRoot,'public','models'), dist=join(appRoot,'dist','models');
  const required=new Set();
  for(const registry of ['modelRegistry.ts','arenaRegistry.ts']) {
    const source=readFileSync(join(appRoot,'src','assets',registry),'utf8');
    const refs=[...source.matchAll(/["']\/models\/([^"'\r\n]+\.glb)["']/g)].map(m=>m[1]);
    if(!refs.length) throw new Error('No model references found in '+registry);
    refs.forEach(name=>required.add(name));
  }
  for(const folder of ['characters','enemies','worlds']) {
    const names=glbs(src,join(src,folder));
    if(!names.length) throw new Error('Missing approved model group: '+folder);
    names.forEach(name=>required.add(name));
  }
  const shipped=glbs(dist);
  for(const name of required) {
    if(!shipped.includes(name)) throw new Error('Required packaged model missing: '+name);
  }
  const records=shipped.sort().map(name=>{
    const a=checkedBytes(src,name), b=checkedBytes(dist,name);
    const sha=digest(a);
    if(digest(b)!==sha) throw new Error('Packaged model differs from source: '+name);
    return {path:'models/'+name,bytes:b.length,sha256:sha};
  });
  return {required:required.size,packaged:records.length,records};
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const result=verifyPackagedModels(resolve(dirname(fileURLToPath(import.meta.url)),'..'));
  console.log('[release-assets] '+JSON.stringify(result));
}
