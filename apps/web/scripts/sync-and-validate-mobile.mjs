import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const webRoot = resolve(import.meta.dirname, "..");
const distDir = resolve(webRoot, "dist");
const iosPublicDir = resolve(webRoot, "ios", "App", "App", "public");
const androidPublicDir = resolve(webRoot, "android", "app", "src", "main", "assets", "public");

if (!existsSync(resolve(distDir, "index.html"))) {
  throw new Error(`Missing production web build at ${distDir}. Run pnpm build first.`);
}

for (const dest of [iosPublicDir, androidPublicDir]) {
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  cpSync(distDir, dest, { recursive: true });
  if (!existsSync(resolve(dest, "index.html"))) {
    throw new Error(`Sync verification failed: missing ${dest}/index.html`);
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
const gradleVars = readFileSync(resolve(webRoot, "android", "variables.gradle"), "utf8");
if (!gradleVars.includes("minSdkVersion = 26") || !gradleVars.includes("targetSdkVersion = 36")) {
  throw new Error("Android variables.gradle missing Play API 26..36 compatibility baseline.");
}

console.log("Dual-Platform Mobile Sync & Store Compliance Verified:");
console.log(`  - Apple iOS copy  : ${iosPublicDir}`);
console.log(`  - Google Android  : ${androidPublicDir}`);
