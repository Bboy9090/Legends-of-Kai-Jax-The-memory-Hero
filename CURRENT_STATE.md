# CURRENT_STATE — The Legends of Kai-Jax: The Memory Hero

> Read this file FIRST before creating a branch or editing code. See `AGENTS.md` for the 4-Rule Single-Lane Protocol.

- **Blessed `main` SHA:** `208a146a` (verified after merging `#478`, `#479`, and `#480`)
- **Active Feature/Fix PR:** `feat/single-finisher-authority-and-gold-slice` (unifying Duo Finisher execution under `duoRuntime.executeFinisher` so controller and `useAdventure.executeDuoFinisher` share one meter spend, range/damage/stun rule, and invulnerability window)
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

## Active PR #481 — QA evidence

- Original exact head `52b270dc`: combat release certification passed, but runtime smoke failed on Training Escape resume (16/17 browser cases passed; subsequent Mission 6 run skipped).
- Reviewer changes move keyboard pause/resume to the mounted HUD, independent of canvas frames; retain gamepad Start and nearby pizza key routing. Finisher hit reporting now includes only accepted damage, without overwriting director-owned reactions.
- Local evidence on the corrected candidate: both targeted baseline regressions reproduced before repair; 31 combat/store test files, 226 tests passed; original combat validator and phase-0 typecheck passed.
- **Pending:** exact-head browser smoke, full Mission 6 completion, full packaged build and native device/runtime qualification. No new release claim.

## Next Single Priority Task

1. Run interactive Playwright & native Android/iOS runtime qualification (`Gold Slice` playthrough + HUD/combat capture) directly off `origin/main`.
2. Any fixes found land on **one** PR branch off `origin/main` (no parallel branches).
