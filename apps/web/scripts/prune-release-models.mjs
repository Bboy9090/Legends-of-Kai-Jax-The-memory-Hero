import fs from "node:fs";
import path from "node:path";

const appRoot = process.cwd();
const srcRoot = path.join(appRoot, "src");
const modelsDir = path.join(appRoot, "dist", "models");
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

if (!fs.existsSync(modelsDir)) {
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
    if (entry.isDirectory()) out.push(...collectModels(full));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".glb")) out.push(full);
  }
  return out;
}

/**
 * A large model ships only when runtime source names its exact path,
 * "models/<relative path>.glb" (registry, arena and component paths). Substrings of other
 * names or ordinary words never count (e.g. "boss", "vil", or a file whose name prefixes
 * another file's). Every model under dist/models is checked, including subfolders.
 * The only template that builds "/models/${id}.glb" is the legacy, unimported
 * src/components/game/AdventureArena.tsx, and every id it maps resolves to a literal path.
 */
function isReferenced(rel) {
  return sourceCorpus.includes(`models/${rel}`);
}

for (const full of collectModels(modelsDir)) {
  const rel = path.relative(modelsDir, full).split(path.sep).join("/");
  const stat = fs.statSync(full);

  // Keep all small models. Large models ship only when runtime source references them.
  if (stat.size > LARGE_MODEL_BYTES && !isReferenced(rel)) {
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
