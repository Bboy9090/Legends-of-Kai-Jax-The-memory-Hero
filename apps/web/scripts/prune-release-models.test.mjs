import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, existsSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const SCRIPT = resolve("apps/web/scripts/prune-release-models.mjs");
const LARGE = 6 * 1024 * 1024;

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "kai-jax-prune-"));
  mkdirSync(join(root, "src"), { recursive: true });
  mkdirSync(join(root, "dist", "models"), { recursive: true });
  const put = (relative, length) => {
    const full = join(root, relative);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, Buffer.alloc(length, 0x42));
    return full;
  };
  return { root, put };
}

test("nested test exports are pruned while referenced assets and source art remain", () => {
  const { root, put } = fixture();
  try {
    const unreferenced = put("dist/models/test-exports/duplicate.glb", LARGE);
    const rootUsed = put("dist/models/canonical-player.glb", LARGE);
    const nestedUsed = put("dist/models/optional/scene-key.glb", LARGE);
    const rootUnused = put("dist/models/orphan.glb", LARGE);
    const small = put("dist/models/optional/small.glb", 512);
    const originalArt = put("public/models/test-exports/duplicate.glb", LARGE);
    writeFileSync(join(root, "src", "registry.ts"),
      'const player = "/models/canonical-player.glb"; const level = "/models/optional/scene-key.glb";');
    const run = spawnSync(process.execPath, [SCRIPT], { cwd: root, encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr || run.stdout);
    assert.equal(existsSync(unreferenced), false);
    assert.equal(existsSync(rootUnused), false);
    assert.equal(existsSync(rootUsed), true);
    assert.equal(existsSync(nestedUsed), true);
    assert.equal(existsSync(small), true);
    assert.equal(existsSync(originalArt), true);
    assert.equal(statSync(originalArt).size, LARGE);
    assert.match(run.stdout, /nestedPruned=1/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("same basename at root must not protect an unreferenced nested test copy", () => {
  const { root, put } = fixture();
  try {
    const rootAsset = put("dist/models/reused-model.glb", LARGE);
    const nestedCopy = put("dist/models/old-tests/reused-model.glb", LARGE);
    writeFileSync(join(root, "src", "registry.ts"), 'const root = "/models/reused-model.glb";');
    const run = spawnSync(process.execPath, [SCRIPT], { cwd: root, encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr || run.stdout);
    assert.equal(existsSync(rootAsset), true);
    assert.equal(existsSync(nestedCopy), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("no generated model directory is an explicit safe no-op", () => {
  const root = mkdtempSync(join(tmpdir(), "kai-jax-empty-"));
  try {
    const run = spawnSync(process.execPath, [SCRIPT], { cwd: root, encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr || run.stdout);
    assert.match(run.stdout, /nothing to prune/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
