import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve("apps/web");
const sourceRoot = join(root, "src");
const modelRoot = join(root, "public/models");
const registry = readFileSync(join(sourceRoot, "assets/modelRegistry.ts"), "utf8");
const PAIRS = [
  {
    identity: "ashen-tiger",
    canonical: "BORYN.glb",
    duplicate: "Meshy_AI_Ashen_Tiger_Warrior_0219222741_texture.glb",
  },
  {
    identity: "neon-wraith",
    canonical: "darjshadowkaijax.glb",
    duplicate: "neon-wraiths.glb",
  },
];

function sha256(filename) {
  return createHash("sha256").update(readFileSync(filename)).digest("hex");
}

function collectSource(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...collectSource(full));
    else if (/\.(ts|tsx|js|jsx|json|css|html)$/.test(entry.name)) files.push(full);
  }
  return files;
}

test("distinct character identities use exact-byte identical canonical GLB files", () => {
  for (const pair of PAIRS) {
    const oldPath = join(modelRoot, pair.duplicate);
    const canonicalPath = join(modelRoot, pair.canonical);
    assert.equal(statSync(oldPath).size, statSync(canonicalPath).size);
    assert.equal(sha256(oldPath), sha256(canonicalPath), pair.identity + " asset mismatch");
    const escapedId = pair.identity.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp('["\\']?' + escapedId + '["\\']?\\s*:\\s*\\{\\s*path:\\s*["\\']/models/' + pair.canonical.replace(".", "\\.") + '["\\']');
    assert.match(registry, pattern, pair.identity + " registry must retain the canonical exact-byte model");
  }
});

test("no stale duplicate filename references remain in runtime source", () => {
  const corpus = collectSource(sourceRoot).map(path => readFileSync(path, "utf8")).join("\n");
  for (const pair of PAIRS) {
    assert.equal(corpus.includes(pair.duplicate), false, pair.identity + " still loads duplicate file");
  }
});

test("original project model files remain present and bytewise equal", () => {
  // These checks cover source assets, not only generated build output.
  for (const pair of PAIRS) {
    assert.ok(statSync(join(modelRoot, pair.duplicate)).size > 5 * 1024 * 1024);
    assert.ok(statSync(join(modelRoot, pair.canonical)).size > 5 * 1024 * 1024);
  }
});
