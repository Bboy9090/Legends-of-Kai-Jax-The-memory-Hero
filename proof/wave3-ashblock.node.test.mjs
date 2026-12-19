import { registerHooks } from "node:module";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import http from "node:http";
import { createHash } from "node:crypto";

registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context); }
  catch (error) {
    if (error.code === "ERR_MODULE_NOT_FOUND" && specifier.startsWith(".") && !specifier.endsWith(".ts")) {
      return next(specifier + ".ts", context);
    }
    throw error;
  }
}});
const root = "../apps/web/src/game/world/zones/AshblockHeights/";
const script = await import(root + "AshblockHeightsScript.ts");
const assets = await import(root + "AshblockMission1Assets.ts");
const { LEGACY_QUARANTINED_MODELS } = await import("../apps/web/scripts/ashblock-legacy-quarantine.ts");
const encounter = await import(root + "AshblockHeightsEncounters.ts");
const { CanonViolationError, validateAshblockScript, normalizeSpeakerId, getSpeakerColor, ASHBLOCK_SCRIPTS } = script;
const clone = () => structuredClone(ASHBLOCK_SCRIPTS);
const path = "/models/environments/ashblock/ashblock_market_awning_stall.glb";
// Default to the committed canonical GLB (the exact bytes the allowlist hashes and the app ships);
// ASHBLOCK_PROOF_GLB can still point at an external evidence copy, which must hash identically.
const source = process.env.ASHBLOCK_PROOF_GLB ?? new URL("../apps/web/public" + path, import.meta.url);
const exact = await readFile(source);
const toBuffer = bytes => Uint8Array.from(bytes).buffer;

test("same three encounters, 15 ordered beats, 19 lines", () => {
  assert.deepEqual(validateAshblockScript(), {encounters: 3, beats: 15, lines: 19});
  assert.deepEqual(ASHBLOCK_SCRIPTS.map(s => s.encounterId), encounter.ASHBLOCK_ENCOUNTERS.map(s => s.id));
  assert.equal(ASHBLOCK_SCRIPTS.flatMap(s => s.beats).flatMap(b => b.lines).some(l => /^(kaison|jaxon|boryx)$/.test(l.speaker)), false);
});
test("known canonical and alias keys resolve; wrong type/prototype/unknown values reject", () => {
  for (const [a,b] of [["kaison","kai"],["boryx","borax"],["jaxon","jax"],["boryn","boryn"]]) assert.equal(normalizeSpeakerId(a),b);
  assert.equal(getSpeakerColor("kaison").name,"Kai");
  for (const bad of ["constructor","__proto__","toString","",null,12,{},"alien"]) assert.throws(() => normalizeSpeakerId(bad), CanonViolationError);
});
for (const [speaker,tone] of [["boryx","cold"],["borax","cold"],["jaxon","electric"],["jax","electric"]]) {
  test("rejects prohibited " + speaker, () => {
    const s=clone(); s[0].beats[1].lines.push({speaker,tone,text:"Law holds."});
    assert.throws(() => validateAshblockScript(s,{strict:false}), /locked out/);
  });
}
test("captain allowed only in third encounter and required there", () => {
  for (const i of [0,1]) {
    const s=clone(); s[i].beats[1].lines.push({speaker:"block_captain",tone:"commanding",text:"Fang owns this block."});
    assert.throws(() => validateAshblockScript(s,{strict:false}), /only appear/);
  }
  const s=clone();
  for (const b of s[2].beats) for (const l of b.lines) if (l.speaker==="block_captain") Object.assign(l,{speaker:"narrator",tone:"narrative"});
  assert.throws(() => validateAshblockScript(s,{strict:false}), /must appear/);
});
test("legacy Kai line is validated without changing it", () => {
  const s=clone(); const l=s[0].beats[1].lines.find(l=>l.speaker==="kai"); l.speaker="kaison";
  assert.deepEqual(validateAshblockScript(s), validateAshblockScript()); assert.equal(l.speaker,"kaison");
});
test("original negative voice, tone, empty and reordered beat checks still hold", () => {
  for (const mutate of [
    s=>s[0].beats[1].lines[0].tone="cold",
    s=>s[0].beats[1].lines[0].text="Useless. Pathetic.",
    s=>s[0].beats[0].lines[0].text="  ",
    s=>[s[0].beats[0],s[0].beats[2]]=[s[0].beats[2],s[0].beats[0]],
    s=>s[0].encounterId="ghost",
    s=>s[0].beats[0].lines[0].speaker="__proto__",
  ]) {const s=clone();mutate(s);assert.throws(()=>validateAshblockScript(s),CanonViolationError);}
});
test("only Mission 1 heroes and explicit old Kai alias can resolve", () => {
  assert.match(assets.getMission1HeroAsset("kai"), /kai_master\.glb$/);
  assert.equal(assets.getMission1HeroAsset("kaison"),assets.getMission1HeroAsset("kai"));
  assert.match(assets.getMission1HeroAsset("boryn"), /boryn_master\.glb$/);
  for (const bad of ["jax","jaxon","borax","boryx","kai-jax","kaijax","constructor","narrator","block_captain"]) assert.throws(()=>assets.getMission1HeroAsset(bad),CanonViolationError);
});
test("encounter asset mapping has counts 2,3,3 with a captain only in encounter three on both LODs", () => {
  for (const lod of ["master","lod1"]) {
    const e=encounter.ASHBLOCK_ENCOUNTERS.map(spec=>assets.getMission1EncounterAssets(spec.id,lod));
    assert.deepEqual(e.map(a=>a.length),[2,3,3]);
    assert.deepEqual(e.map(a=>a.filter(e=>e.isCaptain).length),[0,0,1]);
    assert.equal(new Set(e.flat().map(o=>o.id)).size,8);
    assert.equal(e[2].at(-1).fighterId,"fang_enforcer");
    for (const a of e.flat()) {assert.equal(assets.assertMission1AssetPath(a.path),a.path); assert.ok(a.path.endsWith("_"+lod+".glb"));}
  }
  assert.throws(()=>assets.getMission1EncounterAssets("constructor"), CanonViolationError);
  assert.throws(()=>assets.getMission1EncounterAssets("d1-e1","bad"), CanonViolationError);
});
test("all 23 scoped asset records are unique and malformed or quarantined paths are rejected",()=>{
  assert.equal(Object.keys(assets.ASHBLOCK_MISSION1_ASSETS).length,23);
  for (const a of Object.values(assets.ASHBLOCK_MISSION1_ASSETS)) {assert.ok(a.bytes>20);assert.match(a.sha256,/^[0-9a-f]{64}$/);}
  for (const a of [...LEGACY_QUARANTINED_MODELS,"constructor","__proto__","/models/characters/jax_master.glb","/models/characters/kaijax_master.glb"]) assert.throws(()=>assets.assertMission1AssetPath(a),CanonViolationError);
});
test("committed exact GLB passes SHA-256 verification; same-length mutation and truncation fail", async () => {
  const independent = createHash("sha256").update(exact).digest("hex");
  assert.equal(independent,assets.ASHBLOCK_MISSION1_ASSETS[path].sha256);
  const bytes=toBuffer(exact); assert.equal(await assets.verifyMission1AssetBytes(path,bytes),bytes);
  const tampered=Uint8Array.from(exact);tampered[tampered.length-1]^=1;
  await assert.rejects(assets.verifyMission1AssetBytes(path,tampered.buffer),/SHA-256 mismatch/);
  await assert.rejects(assets.verifyMission1AssetBytes(path,toBuffer(exact.subarray(0,exact.length-1))),/size mismatch/);
});
test("real local HTTP 200 fetch returns exact bytes; 404 and tampered 200 abort", async (t) => {
  const server=http.createServer((req,res)=>{
    if(req.url==="/ok"){res.writeHead(200);res.end(exact);}
    else if(req.url==="/tampered"){const altered=Buffer.from(exact);altered[altered.length-1]^=1;res.writeHead(200);res.end(altered);}
    else {res.writeHead(404);res.end();}
  });
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const origin="http://127.0.0.1:"+server.address().port;
  const got=await assets.fetchVerifiedMission1Asset(path,()=>origin+"/ok");
  assert.deepEqual(Buffer.from(got),exact);
  await assert.rejects(assets.fetchVerifiedMission1Asset(path,()=>origin+"/missing"),/request failed \(404\)/);
  await assert.rejects(assets.fetchVerifiedMission1Asset(path,()=>origin+"/tampered"),/SHA-256 mismatch/);
});

test("existing cinematic state machine progresses through 3 encounters, payoff only after combat completion", async () => {
  const flow = await import("../apps/web/src/components/game/cinematic/cinematicFlow.ts");
  let state = flow.INITIAL_FLOW;
  for (let i=0;i<3;i++) {
    assert.equal(state.encounterIndex,i);
    for (let j=0;j<4;j++) {
      assert.equal(state.beatIndex,j);
      assert.equal(state.phase,"playing_beat");
      state = flow.advanceFlow(state,ASHBLOCK_SCRIPTS);
    }
    assert.equal(state.phase,"combat");
    assert.equal(flow.getCurrentBeat(state,ASHBLOCK_SCRIPTS),null);
    state=flow.onCombatComplete(state);
    assert.equal(state.phase,"payoff");
    assert.equal(state.beatIndex,4);
    state=flow.advanceFlow(state,ASHBLOCK_SCRIPTS);
  }
  assert.equal(state.phase,"done");
});
