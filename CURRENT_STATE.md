# CURRENT_STATE — The Legends of Kai-Jax: The Memory Hero

> Read this file FIRST before creating a branch or editing code. See `AGENTS.md` for the 4-Rule Single-Lane Protocol.

- **Observed `main` SHA:** `56a43c6cf458dbc2c4f4885056703f72eb5b52a3` (2026-12-17 verification). Prior documented blessed baseline: `4f5cf2a` (merge of `#482`). No new blessing implied.
- **Open Feature/Fix PRs:** `1` — `#481` (`feat/single-finisher-authority-and-gold-slice`, Wave 6B follows `f05d82d19f80812ae975f3c5ea242ef47c2dc514`), open and unmerged. GitHub reported mergeable at the Wave 6A parent; no merge authorized.
- **Recent merges:**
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

## Active PR #481 — QA evidence

- Original exact head `52b270dc`: combat release certification passed, but runtime smoke failed on Training Escape resume (16/17 browser cases passed; subsequent Mission 6 run skipped).
- Reviewer changes move keyboard pause/resume to the mounted HUD, independent of canvas frames; retain gamepad Start and nearby pizza key routing. Finisher hit reporting now includes only accepted damage, without overwriting director-owned reactions.
- Local evidence on the corrected candidate: both targeted baseline regressions reproduced before repair; 31 combat/store test files, 226 tests passed; original combat validator and phase-0 typecheck passed.
- **Pending:** exact-head browser smoke, full Mission 6 completion, full packaged build and native device/runtime qualification. No new release claim.

## Next Single Priority Task

1. Check post-merge CI on `main` at `4f5cf2a`.
2. Reconcile `#481` with `main` (merge `main` into its branch or close it). Do not open a second feature PR while `#481` is open.
3. Native Android/iOS runtime qualification (`Gold Slice` playthrough + HUD/combat capture) directly off `origin/main`. Owner's MacBook check at 390x844 and 412x915 is still pending.
4. Known same-pattern issue, not yet verified or fixed: `apps/web/src/components/game/BattleUI.tsx` (around line 915) uses `kj-vision-shell fixed inset-0` over the battle canvas. Check it with the same probe before changing it.
5. Any fixes found land on **one** PR branch off `origin/main` (no parallel branches).



## Wave 6 status (2026-12-17)

- Exact Wave 6A parent `f05d82d19f80812ae975f3c5ea242ef47c2dc514`: all nine PR workflows completed successfully, including Runtime Smoke Diagnostic and Build Android APK.
- Wave 6B: a playable five-objective Chapter 1 narrative encounter, distinct from the Ashblock preview and legacy fifteen-mission route; profile-scoped ordered receipt, replay and retry. Ten focused tests passed locally. Exact new-head CI and browser/native evidence remain pending.
- Canon source and next gate: `docs/canon/WAVE6_BLOODWARD_CAMPAIGN_AUTHORITY.md`. Chapter 2 was subsequently implemented in Wave 6C below; genuine Book I completion, Boryn's transmission, Book II transition and Returning Fang endgame access remain unimplemented. Versus/Training are unchanged. No merges, branches, paid generation or fabricated unlocks.



## Wave 6C status (2026-12-17)

- PR #481 parent `ae363ce579873f9d548a33dfac88b578f32e6453`: 8/9 GitHub workflows successful, Runtime Smoke Diagnostic still running when checked. Main observed unchanged at `56a43c6cf458dbc2c4f4885056703f72eb5b52a3`.
- Chapter Two: The Other Stray now runs as a separate tactical turn-based encounter with five distinct opponents, independent Kai/Jax stamina, telegraphed retaliation, silk setup and paired counter, failure/retry, and post-victory witness settlement. Chapter One receipt is required; Chapter Two receipt validity is replayed on load.
- Focused checks: 19/19 Vitest, strict scoped typecheck successful, 11 Playwright campaign tests collected (not run locally). New-head full CI/browser/native qualification pending. No 3D cub model or rig claim, asset modifications, Book I completion, Book II transition, Borax endgame unlock, merge, new branch or paid generation.
- Next: Chapter 3, Shame for Winning. Maintain the chapter-specific progression contract, preserve separate cub identities, and qualify the new exact head before any release.



## Wave 6D status (2026-12-17)

- Exact parent `38ea6a6e7394829fe651a9427ea2361802b0aa08`: 9/9 PR workflows succeeded; retains another agent's mobile story-overlay/short-screen improvements atop Wave 6C. Separate docs-only PR #484 exists; no merge or branch operation performed on it.
- Chapter Three: Shame for Winning is a 12-objective interactive narrative encounter requiring genuine Chapter 1 and 2 receipts. Council exclusion, wrapped tooth, uncertain memory, shared route and rations, and the approach to Low Hearth are preserved. A versioned per-profile receipt is replay-validated; no global 3D shelter simulation, domain mastery or full Book I completion is claimed.
- Local focused checks: 40/40 tests across Chapters 1–3; scoped strict typecheck successful; 12 campaign browser cases collected (local Chromium unavailable). New exact-head full CI, browser and native qualification pending.
- Next: Chapter 4, The Village That Screamed Once. No merge, new branch, paid generation or unauthorized asset changes.



## Wave 6E status (2026-12-17)

- Exact parent `db72c5d714c273d8e3c4b1825c6cf3b9515e3bde`: 8/9 workflows succeeded; Runtime Smoke Diagnostic running at verification.
- Chapter Four: The Village That Screamed Once is a turn-based tactical rescue with independent stamina, collector balance, bracing, civilian liberation/direction, coordination, defeat/retry and last stand. It preserves the manuscript's unresolved evacuation and giant encounter; the orange-white intervention closes the chapter, not a cub victory over the giant. Completion requires three valid predecessor receipts; new receipt replayed on hydration.
- Local 51/51 focused tests, scoped strict typecheck exit 0; 12 campaign browser cases collected (extended real progression through Chapter 4). Chromium unavailable locally. No new-head runtime/full CI or native qualification yet; no 3D village/model claim, new assets, merges, branches, paid generation, or fabricated Book I/Borax unlock.
- Next: Chapter 5, Take the High Road. Separate docs-only PR #484 remains untouched.



## Wave 6F status (2026-12-17)

- Exact parent `9f02ee99ebacc5c9a149e2acf67248e8e4ac6420`: 8/9 workflows succeeded; Runtime Smoke Diagnostic running at verification.
- Chapter Five: Take the High Road now supports a 22-action tactical protection/containment route, independent Kai/Jax/Boryn effort, joint wall support and family clearance, giant containment, unavoidable hunter signal, Boryn's introduction and canonical coerced northbound departure. No full high-road 3D traversal, trust/adoption, fusion or domain mastery claimed. Four predecessor receipts are required; the fifth receipt replays accepted actions on hydration.
- Local 62/62 focused tests, scoped typecheck exit 0; 12 campaign browser cases collected (extended real progression through Chapter 5). Local Chromium unavailable. New exact-head CI, browser and native qualification pending; no new assets, merge, branch, spending or fabricated unlock.
- Next: Chapter 6, The Last Warning. Separate docs-only PR #484 untouched.

## Wave 6G · The Last Warning (2026-12-17)

Chapter Six requires all five prior receipts. A choice-based pursuit ends after 18 accepted actions including defense of three lanes, memory boundaries and the northbound escape. Reload replays the saved route. Local saves provide consistency checks only and cannot authenticate who supplied a valid action history.

65 focused tests passed and scoped strict TypeScript passed. Playwright collected 12 cases. Local Chromium executable missing. Full browser, CI and native qualification pending. No new assets or campaign entitlement.

## Wave 6H · Fire, Food, and Fangs (2026-12-17)

Chapter Seven requires the six preceding receipts. The player must restore the camp alarm, respect the memorial and find both escape routes. The first complete route persists per profile. Replaying saved actions checks consistency but cannot authenticate local saves.

69/69 focused Vitest cases passed. Scoped strict TypeScript passed. Playwright collected 12 campaign cases. Browser execution pending on the new head. No native or full 3D qualification claimed.

## Wave 6I · The Brother He Does Not Name (2026-12-17)

Chapter Eight validates seven earlier receipts before training. Both checkpoint signals, a safe bypass and two distinct working alarms are required. First clearance persists per profile. Local history replay checks consistency only.

74/74 focused Vitest cases passed and scoped strict TypeScript exited 0. Playwright collected 12 cases. Local Chromium binary missing. Exact-head browser and native qualification remain pending.

## Wave 6J · Sharp Early Morning (2026-12-17)

Chapter Nine requires eight preceding receipts and 27 accepted actions through Boryn’s debrief. The tactical drills use choices, contact checks and rope state. No real-time 3D traversal or new assets. The first valid history persists per profile. Local history checks cannot authenticate a save.

79/79 focused tests passed. Scoped strict TypeScript passed. Playwright collected 12 campaign cases. Browser smoke passed on the earlier Chapter Six and Seven commits. Exact Chapter Nine browser and native qualification remain pending.

## Wave 6K · The Loft With an Unlocked Door (2026-12-17)

Chapter Ten requires all nine earlier receipts. The visit ends separately on voluntary departure, a broken agreement or completion. Only the 23-action completed route earns the first per-profile receipt. Local replay verifies consistency, not save authenticity.

85/85 focused chapter tests passed. Scoped strict TypeScript exited 0. Playwright collected 12 campaign cases including the extended through-Chapter-Ten journey. Local Chromium binary missing. New-head runtime and native verification pending.
