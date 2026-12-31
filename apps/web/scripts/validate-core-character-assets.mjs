#!/usr/bin/env node
import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const ids = ["kai", "jax", "kai-jax"];
const approvedState = "approved-current";
const pendingState = "blocked-pending-approved-assets";

export function registryPath(registry, id) {
  // The registry uses literal path-first records. Fail closed if that contract
  // changes: a release receipt must name the actual runtime path, not a decoy.
  const key = id === "kai-jax" ? '["\']kai-jax["\']' : `(?:${id}|["']${id}["'])`;
  const matches = [...registry.matchAll(new RegExp(
    `^\\s*${key}\\s*:\\s*\\{\\s*path\\s*:\\s*(["'])([^"'\\r\\n]+)\\1`, "gm",
  ))];
  if (matches.length !== 1 || !/^\/models\/characters\/[a-z0-9][a-z0-9_-]*\.glb$/.test(matches[0][2])) {
    throw new Error(`missing or noncanonical registry path for ${id}`);
  }
  return matches[0][2];
}

export function readRegularAsset(appRoot, path) {
  // Only the canonical literal paths above can reach this helper. Refuse
  // symlinks at every component, including public and the models directory.
  const parts = ["public", ...path.slice(1).split("/")];
  let file = appRoot;
  for (let i = 0; i < parts.length; i++) {
    file = join(file, parts[i]);
    const stat = lstatSync(file);
    if (stat.isSymbolicLink() || (i === parts.length - 1 ? !stat.isFile() : !stat.isDirectory())) {
      throw new Error(`not a regular contained asset: ${path}`);
    }
  }
  return readFileSync(file);
}

export function inspectRiggedGlb(bytes) {
  if (bytes.length < 20 || bytes.toString("ascii", 0, 4) !== "glTF" ||
      bytes.readUInt32LE(4) !== 2 || bytes.readUInt32LE(8) !== bytes.length) {
    throw new Error("invalid GLB header or length");
  }
  let json;
  let binLength = 0;
  for (let offset = 12; offset < bytes.length;) {
    if (offset + 8 > bytes.length) throw new Error("truncated GLB chunk header");
    const length = bytes.readUInt32LE(offset);
    const type = bytes.readUInt32LE(offset + 4);
    const end = offset + 8 + length;
    if (length % 4 !== 0 || end > bytes.length) throw new Error("invalid GLB chunk length");
    if (offset === 12 && type !== 0x4e4f534a) throw new Error("missing first JSON chunk");
    if (type === 0x4e4f534a) {
      if (json !== undefined) throw new Error("duplicate GLB JSON chunk");
      json = JSON.parse(bytes.toString("utf8", offset + 8, end));
    } else if (type === 0x004e4942) {
      if (binLength || !length) throw new Error("duplicate or empty GLB BIN chunk");
      binLength = length;
    }
    offset = end;
  }
  if (json?.asset?.version !== "2.0" || !binLength ||
      !Array.isArray(json.buffers) || !json.buffers.length ||
      !Number.isSafeInteger(json.buffers[0]?.byteLength) ||
      json.buffers[0].byteLength <= 0 || json.buffers[0].byteLength > binLength ||
      binLength - json.buffers[0].byteLength > 3 || json.buffers[0].uri !== undefined) {
    throw new Error("GLB lacks valid embedded geometry buffer");
  }
  const externalResource = (item) => item?.uri !== undefined &&
    (typeof item.uri !== "string" || !item.uri.startsWith("data:"));
  if (json.buffers.some(externalResource) || (json.images ?? []).some(externalResource)) {
    throw new Error("GLB depends on external resources");
  }
  const index = (value, array) => Number.isInteger(value) && value >= 0 && value < (array?.length ?? 0);
  const skinnedMesh = Array.isArray(json.nodes) && json.nodes.some(node => {
    if (!index(node.mesh, json.meshes) || !index(node.skin, json.skins)) return false;
    const skin = json.skins[node.skin];
    const mesh = json.meshes[node.mesh];
    return Array.isArray(skin.joints) && skin.joints.length > 0 &&
      skin.joints.every(joint => index(joint, json.nodes)) &&
      Array.isArray(mesh.primitives) && mesh.primitives.some(primitive =>
        index(primitive.attributes?.POSITION, json.accessors) &&
        index(primitive.attributes?.JOINTS_0, json.accessors) &&
        index(primitive.attributes?.WEIGHTS_0, json.accessors));
  });
  const animated = Array.isArray(json.animations) && json.animations.some(animation =>
    Array.isArray(animation.channels) && animation.channels.some(channel =>
      index(channel.sampler, animation.samplers) && index(channel.target?.node, json.nodes) &&
      index(animation.samplers[channel.sampler]?.input, json.accessors) &&
      index(animation.samplers[channel.sampler]?.output, json.accessors)));
  if (!skinnedMesh || !animated) throw new Error("GLB lacks skinned geometry or animation channels");
}

export function validateCoreCharacterAssets(appRoot = root) {
  let manifest, registry;
  try {
    manifest = JSON.parse(readFileSync(join(appRoot, "src/assets/core-character-assets.release.json"), "utf8"));
    registry = readFileSync(join(appRoot, "src/assets/modelRegistry.ts"), "utf8");
  } catch (error) {
    console.error("[asset-authority] invalid manifest or registry:", error.message);
    return 1;
  }
  if (manifest?.schemaVersion !== 1 ||
      ![approvedState, pendingState].includes(manifest.releaseAuthority) ||
      !manifest.characters || typeof manifest.characters !== "object" || Array.isArray(manifest.characters)) {
    console.error("[asset-authority] invalid manifest schema or authority state");
    return 1;
  }

  let invalid = false;
  let pending = false;
  const paths = new Set();
  const digests = new Set();
  for (const id of ids) {
    try {
      const expectedPath = registryPath(registry, id);
      if (id === "kai-jax" &&
          ["kai_jax", "kaijax"].some(alias => registryPath(registry, alias) !== expectedPath)) {
        throw new Error("fused identity aliases do not match the canonical runtime path");
      }
      if (paths.has(expectedPath)) throw new Error("core identities reuse a runtime asset path");
      paths.add(expectedPath);
      const entry = manifest.characters[id];
      if (!entry || typeof entry.approved !== "boolean") throw new Error("missing entry or invalid approved flag");
      if (!entry.approved) {
        pending = true;
        console.error(`[asset-authority] ${id}: BLOCKED — approved asset not imported`);
        continue;
      }
      if (entry.path !== expectedPath) throw new Error("approval path differs from runtime registry");
      if (typeof entry.sha256 !== "string" || !/^[0-9a-f]{64}$/i.test(entry.sha256)) {
        throw new Error("invalid SHA-256");
      }
      for (const field of ["provenance", "approvalReceipt"]) {
        if (typeof entry[field] !== "string" || !entry[field].trim()) throw new Error(`missing required field ${field}`);
      }
      const bytes = readRegularAsset(appRoot, expectedPath);
      const digest = createHash("sha256").update(bytes).digest("hex");
      if (digest !== entry.sha256.toLowerCase()) throw new Error("SHA-256 mismatch");
      if (digests.has(digest)) throw new Error("core identities reuse identical asset bytes");
      inspectRiggedGlb(bytes);
      digests.add(digest);
      console.log(`[asset-authority] ${id}: STRUCTURE_AND_HASH_PASS ${digest}`);
    } catch (error) {
      invalid = true;
      console.error(`[asset-authority] ${id}: INVALID — ${error.message}`);
    }
  }

  if (invalid || (pending && manifest.releaseAuthority === approvedState)) {
    if (pending && manifest.releaseAuthority === approvedState) {
      console.error("[asset-authority] approved-current contradicts pending entries");
    }
    return 1;
  }
  if (pending || manifest.releaseAuthority === pendingState) {
    console.error("[asset-authority] BLOCKED — release approval incomplete");
    return 2;
  }
  // This is structural and SHA verification of declared receipts, not proof of
  // human approval, rendered anatomy, animation fidelity, or native gameplay.
  console.log("[asset-authority] declared core assets structurally verified");
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = validateCoreCharacterAssets();
}
