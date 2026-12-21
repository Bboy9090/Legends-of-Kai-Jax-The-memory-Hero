import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const script = join(dirname(fileURLToPath(import.meta.url)), "validate-core-character-assets.mjs");
const entries = { kai: "kai_master", jax: "jax_master", "kai-jax": "kaijax_master" };
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");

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
function app(t) {
  const root = mkdtempSync(join(tmpdir(), "core-character-authority-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "scripts"));
  copyFileSync(script, join(root, "scripts/validate-core-character-assets.mjs"));
  mkdirSync(join(root, "src/assets"), { recursive: true });
  mkdirSync(join(root, "public/models/characters"), { recursive: true });
  const registry = [
    "export const MODEL_REGISTRY = {",
    ...Object.entries(entries).map(([id, model]) => `  "${id}": {\n    path: "/models/characters/${model}.glb",\n  },`),
    '  kai_jax: { path: "/models/characters/kaijax_master.glb" },',
    '  kaijax: { path: "/models/characters/kaijax_master.glb" },',
    "};",
  ].join("\n");
  const registryFile = join(root, "src/assets/modelRegistry.ts");
  writeFileSync(registryFile, registry);
  const manifest = { schemaVersion: 1, releaseAuthority: "approved-current", characters: {} };
  for (const [id, model] of Object.entries(entries)) {
    const path = `/models/characters/${model}.glb`;
    const bytes = fixtureGlb(id);
    writeFileSync(join(root, "public", path.slice(1)), bytes);
    manifest.characters[id] = { approved: true, path, sha256: sha256(bytes), provenance: "SYNTHETIC TEST ONLY", approvalReceipt: "SYNTHETIC TEST ONLY" };
  }
  const save = () => writeFileSync(join(root, "src/assets/core-character-assets.release.json"), JSON.stringify(manifest));
  const run = () => {
    save();
    const result = spawnSync(process.execPath, [join(root, "scripts/validate-core-character-assets.mjs")], { encoding: "utf8" });
    assert.ifError(result.error);
    return { status: result.status, output: result.stdout + result.stderr };
  };
  return { root, manifest, registryFile, registry, run,
    file(id) { return join(root, "public", manifest.characters[id].path.slice(1)); },
    replace(id, bytes) { writeFileSync(this.file(id), bytes); manifest.characters[id].sha256 = sha256(bytes); },
  };
}

test("distinct synthetic rig envelopes with matching canonical paths and hashes pass structural gate", t => {
  const a = app(t);
  assert.equal(a.run().status, 0);
});
test("explicit pending asset state exits 2, distinct from invalid input", t => {
  const a = app(t);
  a.manifest.releaseAuthority = "blocked-pending-approved-assets";
  for (const id of Object.keys(entries)) a.manifest.characters[id].approved = false;
  const r = a.run();
  assert.equal(r.status, 2); assert.match(r.output, /BLOCKED/);
});
test("pending plus malformed approved entry is invalid, not an expected block", t => {
  const a = app(t);
  a.manifest.releaseAuthority = "blocked-pending-approved-assets";
  a.manifest.characters.kai.approved = false;
  a.manifest.characters.jax.sha256 = "bad";
  const r = a.run(); assert.equal(r.status, 1); assert.match(r.output, /invalid SHA-256/);
});
test("non-GLB with correct digest is rejected", t => {
  const a = app(t);
  a.replace("kai", Buffer.from("not a model"));
  const r = a.run(); assert.equal(r.status, 1); assert.match(r.output, /invalid GLB/);
});
test("alternate or traversal approval paths cannot stand in for runtime model", t => {
  const a = app(t);
  a.manifest.characters.kai.path = "/models/characters/../characters/kai_master.glb";
  const r = a.run(); assert.equal(r.status, 1); assert.match(r.output, /differs from runtime registry/);
});
test("matching bytes linked from outside the release model tree are rejected", t => {
  const a = app(t);
  const file = a.file("kai"), outside = join(a.root, "external.glb");
  writeFileSync(outside, readFileSync(file)); unlinkSync(file);
  symlinkSync(outside, file, "file");
  const r = a.run(); assert.equal(r.status, 1); assert.match(r.output, /not a regular contained asset/);
});
test("duplicate core identities are rejected even if all individual hashes match", t => {
  const a = app(t);
  a.replace("jax", readFileSync(a.file("kai")));
  const r = a.run(); assert.equal(r.status, 1); assert.match(r.output, /reuse identical asset bytes/);
});
test("registry alias mismatch is rejected", t => {
  const a = app(t);
  writeFileSync(a.registryFile, a.registry.replace('kaijax: { path: "/models/characters/kaijax_master.glb"', 'kaijax: { path: "/models/characters/kai_master.glb"'));
  const r = a.run(); assert.equal(r.status, 1); assert.match(r.output, /aliases do not match/);
});
test("truthy strings do not authorize assets; whitespace receipts do not count", t => {
  const a = app(t);
  a.manifest.characters.kai.approved = "true";
  a.manifest.characters.jax.approvalReceipt = "   ";
  const r = a.run(); assert.equal(r.status, 1); assert.match(r.output, /invalid approved flag/); assert.match(r.output, /missing required field approvalReceipt/);
});
test("truncated binary and invalid schema cannot pass", t => {
  const a = app(t);
  a.replace("kai", readFileSync(a.file("kai")).subarray(0, 40));
  assert.equal(a.run().status, 1);
  a.manifest.schemaVersion = 999;
  const r = a.run(); assert.equal(r.status, 1); assert.match(r.output, /invalid manifest schema/);
});
test("file with stale approved digest is rejected", t => {
  const a = app(t);
  writeFileSync(a.file("kai"), fixtureGlb("different"));
  const r = a.run(); assert.equal(r.status, 1); assert.match(r.output, /SHA-256 mismatch/);
});
test("approved-current cannot contain unapproved entries", t => {
  const a = app(t);
  a.manifest.characters.kai.approved = false;
  const r = a.run(); assert.equal(r.status, 1); assert.match(r.output, /contradicts pending/);
});
