import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { execSync } from "child_process";

// Exact-head identity: stamp the git commit the bundle was built from so a
// native WebView (or a packaged APK) can be proven to serve THIS head's frontend.
function resolveSourceSha(): string {
  const fromEnv = process.env.KAIJAX_SOURCE_SHA?.trim();
  if (fromEnv) return fromEnv;
  try {
    return execSync("git rev-parse HEAD", { cwd: __dirname, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "unknown";
  }
}

function sourceShaMeta() {
  return {
    name: "kai-jax-source-sha",
    apply: "build" as const,
    transformIndexHtml() {
      return [{ tag: "meta", attrs: { name: "kai-jax-source-sha", content: resolveSourceSha() }, injectTo: "head" as const }];
    },
  };
}

export default defineConfig({
  plugins: [react(), sourceShaMeta()],
  base: "/",
  resolve: {
    extensions: [".mjs", ".js", ".mts", ".ts", ".jsx", ".tsx", ".json"],
    dedupe: ["react", "react-dom", "@react-three/fiber"],
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@beast-kin/engine": path.resolve(__dirname, "../../packages/engine/src"),
      "@beast-kin/characters": path.resolve(__dirname, "../../packages/characters/src"),
      "@beast-kin/shared": path.resolve(__dirname, "../../packages/shared/src"),
    },
  },
  server: {
    port: 3000,
    host: true,
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: path.resolve(__dirname, "index.html"),
      },
    },
  },
  assetsInclude: ["**/*.gltf", "**/*.glb", "**/*.mp3", "**/*.ogg", "**/*.wav"],
});
