import fs from "node:fs";
import path from "node:path";

const appRoot = process.cwd();
const srcRoot = path.join(appRoot, "src");
const distDir = path.join(appRoot, "dist");
const modelsDir = path.join(distDir, "models");
const PROTECTED_GROUPS = new Set(["characters", "enemies", "worlds"]);
const LARGE_MODEL_BYTES = 5 * 1024 * 1024;

function collectTextFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectTextFiles(full));
      continue;
    }
    if (/\.(ts|tsx|js|jsx|json|css|html)$/.test(entry.name)) out.push(full);
  }
  return out;
}

// Validate both write-path ancestors before considering any deletions. lstat
// deliberately detects dangling links too; existsSync alone follows them.
function realDirectory(dir) {
  try {
    const stat = fs.lstatSync(dir);
    if (stat.isSymbolicLink() || !stat.isDirectory()) {
      throw new Error(`[release-assets] Expected real directory: ${dir}`);
    }
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

if (!realDirectory(distDir) || !realDirectory(modelsDir)) {
  console.log("[release-assets] No dist/models directory; nothing to prune.");
  process.exit(0);
}

const sourceCorpus = collectTextFiles(srcRoot)
  .map((file) => fs.readFileSync(file, "utf8"))
  .join("\n");

let removedBytes = 0;
let keptBytes = 0;
let removedCount = 0;
let keptCount = 0;

function collectModels(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`[release-assets] Symlink in model directory: ${full}`);
    if (entry.isDirectory()) out.push(...collectModels(full));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".glb")) out.push(full);
  }
  return out;
}

/**
 * Outside the approved verifier groups, a large model ships only when runtime source names its exact path,
 * "models/<relative path>.glb" (registry, arena and component paths). Substrings of other
 * names or ordinary words never count (e.g. "boss", "vil", or a file whose name prefixes
 * another file's). Every model under dist/models is checked, including subfolders.
 * The only template that builds "/models/${id}.glb" is the legacy, unimported
 * src/components/game/AdventureArena.tsx, and every id it maps resolves to a literal path.
 */
function isReferenced(rel) {
  const needle = `models/${rel}`;
  // A literal path must start/end at a path or token boundary. Query/hash
  // suffixes are allowed; extensions such as .glb.bak are not. The closing
  // brace before a path supports template literals using a base URL.
  for (let at = sourceCorpus.indexOf(needle); at !== -1; at = sourceCorpus.indexOf(needle, at + needle.length)) {
    const before = sourceCorpus[at - 1] ?? "";
    const after = sourceCorpus[at + needle.length] ?? "";
    if ((!before || /[/"'`\s}]/.test(before)) &&
        (!after || /["'`\s?#),;\]}]/.test(after))) return true;
  }
  return false;
}

for (const full of collectModels(modelsDir)) {
  const rel = path.relative(modelsDir, full).split(path.sep).join("/");
  const stat = fs.statSync(full);

  // Preserve the independent verifier’s approved groups and all small models.
  // Other large models ship only when runtime source names their exact path.
  if (stat.size > LARGE_MODEL_BYTES && !PROTECTED_GROUPS.has(rel.split("/")[0]) && !isReferenced(rel)) {
    fs.unlinkSync(full);
    removedBytes += stat.size;
    removedCount += 1;
    console.log(`[release-assets] pruned unused large model: ${rel} (${(stat.size / 1024 / 1024).toFixed(2)} MB)`);
  } else {
    keptBytes += stat.size;
    keptCount += 1;
  }
}

console.log(
  `[release-assets] models kept=${keptCount} pruned=${removedCount} keptMB=${(keptBytes / 1024 / 1024).toFixed(2)} removedMB=${(removedBytes / 1024 / 1024).toFixed(2)}`
);
