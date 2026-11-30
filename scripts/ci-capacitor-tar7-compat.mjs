#!/usr/bin/env node
/**
 * Isolated CI compatibility probe for Capacitor 5 + patched node-tar 7.
 * This edits ONLY installed node_modules, never repository source or the lockfile.
 * Fail closed when the installed CLI layout differs; never downgrade tar.
 * Remove this probe when a supported Capacitor migration passes Android QA.
 */
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const templatePath = resolve(root, "apps/web/node_modules/@capacitor/cli/dist/util/template.js");
const cliRequire = createRequire(templatePath);
const cliInfo = JSON.parse(readFileSync(resolve(root, "apps/web/node_modules/@capacitor/cli/package.json"), "utf8"));
const tarInfo = cliRequire("tar/package.json");
const tar = cliRequire("tar");
if (!/^5\./.test(cliInfo.version) || !/^7\./.test(tarInfo.version)) {
  throw new Error(`Unsupported combination: Capacitor CLI ${cliInfo.version}, tar ${tarInfo.version}`);
}
// Require the reviewed patched tar floor, not a vulnerable earlier 7.x release.
const tarParts = tarInfo.version.split(".").map(Number);
if (tarParts.length < 3 || tarParts.some((part) => !Number.isInteger(part)) ||
    tarParts[0] !== 7 || tarParts[1] < 5 ||
    (tarParts[1] === 5 && tarParts[2] < 24)) {
  throw new Error(`Unqualified tar version ${tarInfo.version}; minimum reviewed version is 7.5.24`);
}
if (typeof tar.extract !== "function") {
  throw new Error("Patched tar does not export extract(); cannot perform safe compatibility probe");
}
const previous = readFileSync(templatePath, "utf8");
const needle = "tar_1.default.extract(";
if (previous.split(needle).length !== 2) {
  throw new Error("Expected one exact Capacitor CLI legacy tar call; source changed, refusing patch");
}
const patched = previous.replace(needle, "(tar_1.default ?? tar_1).extract(");
writeFileSync(templatePath, patched);
console.log(`Capacitor compatibility probe: CLI=${cliInfo.version} tar=${tarInfo.version}, one guarded node_modules-only call repaired`);
