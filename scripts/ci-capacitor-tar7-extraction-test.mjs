#!/usr/bin/env node
/** Exercise a real Capacitor template extraction with the patched tar module. */
import { createRequire } from "node:module";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import assert from "node:assert/strict";

const fromWeb = createRequire(resolve("apps/web/package.json"));
const cliPackagePath = fromWeb.resolve("@capacitor/cli/package.json");
const templatePath = resolve(dirname(cliPackagePath), "dist/util/template.js");
const requireFromCli = createRequire(templatePath);
const tar = requireFromCli("tar");
const { extractTemplate } = requireFromCli(templatePath);
const sandbox = await mkdtemp(join(tmpdir(), "kaijax-capacitor-qa-"));
try {
  const input = join(sandbox, "in");
  const output = join(sandbox, "out");
  const archive = join(sandbox, "template.tar.gz");
  await mkdir(input);
  const expected = "KAIJAX-CAPACITOR-ARCHIVE-EXTRACTION-OK\n";
  await writeFile(join(input, "marker.txt"), expected);
  await tar.create({ gzip: true, file: archive, cwd: input }, ["marker.txt"]);
  await extractTemplate(archive, output);
  assert.equal(await readFile(join(output, "marker.txt"), "utf8"), expected);
  console.log("CAPACITOR_TAR7_REAL_EXTRACTION_PASS");
} finally {
  await rm(sandbox, { recursive: true, force: true });
}
