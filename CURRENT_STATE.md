# CURRENT_STATE — The Legends of Kai-Jax: The Memory Hero

> Read this file FIRST before creating a branch or editing code. See `AGENTS.md` for the 4-Rule Single-Lane Protocol.

- **Blessed `main` SHA:** `56a43c6` (merge of `#483`, 2026-12-11, after `#482` at `4f5cf2a`). Previously `56138626` (2026-12-07, after `#478` and `#479`).
- **Active gameplay PR:** [#481](https://github.com/Bboy9090/Legends-of-Kai-Jax-The-memory-Hero/pull/481) (`feat/single-finisher-authority-and-gold-slice`), open and unmerged. Verified 2026-12-16 at `7f7a62a6f946932df09a2b42265de5a332b8fe53`, 23 commits ahead of `main` at `56a43c6`, zero behind. The #482 HUD overlay is already present on this candidate. Re-fetch both refs before resuming; do not merge `main` back in or reopen #482 based on an older checkpoint.
- **Recent merges:**
  - `#483` — `CURRENT_STATE.md` update for `#482`. Merged at head `6e99b07`. One CodeQL JavaScript/TypeScript analysis was still running at merge time; its result is not yet recorded.
  - `#482` — stops the in-mission HUD (`kj-vision-shell`, opaque `#05070b` backdrop at z-40) from covering the 3D arena. Adds `kj-vision-overlay`. Adds `apps/web/e2e/mission6-arena-visibility.spec.ts`. Verified in headless Chromium at 390x844 and 412x915 with the counter cue open. Not verified on native WebView or touch devices. `pnpm build` and `pnpm test` (478/478) passed on the branch head. Post-merge CI on `main` has not been checked yet.
- **Playable Build Status:**
  - `apps/web` (React + Vite + Three.js 3D Game Client): primary playable build on `main`.
  - Includes PR `#458` + `#478` (mobile legal footer/support) + `#479` (Unified Duo Combat certification + 5 runtime combat/HUD fixes; 16 CI checks green including `Combat Release Certification`, `Runtime Smoke Diagnostic`, and `Build Android APK`).
  - All 8 sculpted biome `.glb` worlds (`urban_ashblock.glb`, `cosmic_glitch_station.glb`, `fire_lava_fortress.glb`, `mystic_memory_nexus.glb`, `nature_elder_temple.glb`, `storm_skyforge_plateau.glb`, `tech_cross_point.glb`, `void_rift_citadel.glb`), `ashblock_courtyard_stronghold_arena.glb`, `WorldMeshBackdrop.tsx`, `arenaRegistry.ts`, and `scripts/build_kaijax_world_meshes.py` are **already landed on `main`** (verified identical to `feat/duo-combo-master-rigs-villains-and-3d-worlds-20261129`).

## Canon & Visual Lock (Do Not Regress)

Per the Beast-Kin canon pack (`kai_jax_vertical_teaser_production_pack_v2.md`):

- **Series Title:** *The Legends of Kai-Jax: The Memory Hero*
- **Setting / DNA:** **Raging City** (Bronx-inspired urban grit, vertical rooftops, neon ashblock districts, fluid movement).
- **Pre-Fusion Protagonists (Two Separate Feline Sabertooth Brothers — NO human anime boys, round hedgehogs, or wolf mascots):**
  - **Kai:** pale ash/silver anthropomorphic feline sabertooth, violet eyes, violet-black memory-web markings, ember accents, twin brow horn-crests, modern white/purple street-techwear, **exactly 4 independent articulated dorsal spider limbs**.
  - **Jax:** charcoal/obsidian anthropomorphic feline sabertooth, electric-blue eyes, silver-blue lightning channels, **7 distinct storm-mane crests**, modern black/cobalt streetwear.
  - **Boryn:** orange-and-black striped sabertooth father-warrior, weathered leather/iron harness, burnt-orange cloth.
- **Unified / Spectral Form (`Kai-Jax`):**
  - **Exactly 3 physical/translucent tails** (Ember Memory, Storm Current, Memory Weave).
  - **Nine Energy Domains** are a **progression system**, **NOT** nine tails. Older `KAI_JAX_VISUAL_GUIDE.md` / hedgehog / nine-tail phrasing must **never** override Beast-Kin canon.

## Next Single Priority Task

Use the existing #481 branch. Re-fetch and choose the exact Android debug APK from the selected candidate. At the verified checkpoint, [APK CI](https://github.com/Bboy9090/Legends-of-Kai-Jax-The-memory-Hero/actions/runs/49818122198) and [browser runtime](https://github.com/Bboy9090/Legends-of-Kai-Jax-The-memory-Hero/actions/runs/49818121950) passed. The [mobile workflow](https://github.com/Bboy9090/Legends-of-Kai-Jax-The-memory-Hero/actions/runs/49818121976) skipped production mobile runtime, Android release bundle, and both iOS jobs. This is not physical-device or release proof.

Verify downloaded APK checksum and debug signer, then run Campaign → Mission 1 on a named Android device with touch. Capture visible arena and counter cue, both boss phases, victory, campaign return, and a full app quit/relaunch restoring the completion badge. Record iOS, pinned character import, and signed-distribution gates independently. Do not replace canon assets, open a duplicate gameplay PR, or merge from this documentation update.
