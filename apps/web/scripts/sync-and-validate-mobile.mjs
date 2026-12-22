import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { relative, resolve } from "node:path";

const webRoot = resolve(import.meta.dirname, "..");
const distDir = resolve(webRoot, "dist");
const iosPublicDir = resolve(webRoot, "ios", "App", "App", "public");
const androidPublicDir = resolve(webRoot, "android", "app", "src", "main", "assets", "public");

if (!existsSync(resolve(distDir, "index.html"))) {
  throw new Error(`Missing production web build at ${distDir}. Run pnpm build first.`);
}

function sha256File(filePath) {
  return createHash("sha256").update(readFileSync(filePath)).digest("hex");
}

function collectCriticalFiles(rootDir) {
  const files = ["index.html"];
  const assetsDir = resolve(rootDir, "assets");
  if (existsSync(assetsDir)) {
    const stack = [assetsDir];
    while (stack.length > 0) {
      const current = stack.pop();
      for (const entry of readdirSync(current, { withFileTypes: true })) {
        const full = resolve(current, entry.name);
        if (entry.isDirectory()) {
          stack.push(full);
        } else if (entry.isFile() && /\.(js|css|wasm|woff2?)$/i.test(entry.name)) {
          files.push(relative(rootDir, full));
        }
      }
    }
  }
  return files.sort();
}

for (const dest of [iosPublicDir, androidPublicDir]) {
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  cpSync(distDir, dest, { recursive: true });
  if (!existsSync(resolve(dest, "index.html"))) {
    throw new Error(`Sync verification failed: missing ${dest}/index.html`);
  }
}

const referenceFiles = collectCriticalFiles(distDir);
for (const rel of referenceFiles) {
  const srcPath = resolve(distDir, rel);
  const expectedDigest = sha256File(srcPath);
  const expectedSize = statSync(srcPath).size;
  for (const dest of [iosPublicDir, androidPublicDir]) {
    const targetPath = resolve(dest, rel);
    if (!existsSync(targetPath)) {
      throw new Error(`Parity failure: missing ${rel} in ${dest}`);
    }
    if (statSync(targetPath).size !== expectedSize || sha256File(targetPath) !== expectedDigest) {
      throw new Error(`Checksum mismatch for ${rel} in ${dest}`);
    }
  }
}

const infoPlist = readFileSync(resolve(webRoot, "ios", "App", "App", "Info.plist"), "utf8");
if (!infoPlist.includes("ITSAppUsesNonExemptEncryption")) {
  throw new Error("Apple Info.plist missing ITSAppUsesNonExemptEncryption compliance declaration.");
}
const privacyManifest = readFileSync(resolve(webRoot, "ios", "App", "App", "PrivacyInfo.xcprivacy"), "utf8");
if (!privacyManifest.includes("NSPrivacyAccessedAPICategoryUserDefaults")) {
  throw new Error("Apple PrivacyInfo.xcprivacy missing Required Reason API declaration.");
}

const androidManifest = readFileSync(resolve(webRoot, "android", "app", "src", "main", "AndroidManifest.xml"), "utf8");
if (!androidManifest.includes('android:usesCleartextTraffic="false"')) {
  throw new Error("AndroidManifest.xml missing usesCleartextTraffic=false hardening.");
}
// Landscape lock, as in the original Android build: duel framing needs width.
if (!androidManifest.includes('android:screenOrientation="sensorLandscape"')) {
  throw new Error("AndroidManifest.xml MainActivity must stay locked to sensorLandscape.");
}
const iphoneOrientations = infoPlist.match(/<key>UISupportedInterfaceOrientations<\/key>\s*<array>([\s\S]*?)<\/array>/)?.[1] ?? "";
if (/Portrait/.test(iphoneOrientations) || !/LandscapeLeft/.test(iphoneOrientations)) {
  throw new Error("Info.plist iPhone orientations must be landscape only.");
}
const gradleVars = readFileSync(resolve(webRoot, "android", "variables.gradle"), "utf8");
if (!gradleVars.includes("minSdkVersion = 26") || !gradleVars.includes("targetSdkVersion = 36")) {
  throw new Error("Android variables.gradle missing Play API 26..36 compatibility baseline.");
}

console.log(`Dual-Platform Mobile Sync & SHA-256 Parity Verified (${referenceFiles.length} bundle assets, index.html sha256=${sha256File(resolve(distDir, "index.html")).slice(0, 12)}):`);
console.log(`  - Apple iOS copy  : ${iosPublicDir}`);
console.log(`  - Google Android  : ${androidPublicDir}`);
