# CURRENT_STATE — The Legends of Kai-Jax: The Memory Hero

> Read this file FIRST before creating a branch or editing code. See `AGENTS.md` for the 4-Rule Single-Lane Protocol.

- **Observed `main` SHA:** `57cf8b3275a6f2f92b60fb8435077b0051d387ec` (merge of `#481`, verified 2026-12-22). Post-merge CI on it: 13 product checks passed (Release Certification, build, Build APK, Validate MODEL_REGISTRY, dependency-audit, CodeQL); the only failures are 5 scheduled Dependabot update runs, not code checks. Merge of a green PR head is not a release blessing.
- **Open PRs:** `#485` (Dependabot: `semver` 6.3.1 -> 6.3.2 in `/frontend`) and this docs-only `CURRENT_STATE.md` update. No feature PR is open.
- **Recent merges:**
  - `#481` (`feat/single-finisher-authority-and-gold-slice`, squash-merged by the owner 2026-12-21 22:37 UTC as `57cf8b3`; branch deleted). Final PR head `7d33874cc627f5b310b3c5ae295e9fed06a84517` passed all PR workflows: 16 checks success, 4 release-only jobs skipped, including Runtime Smoke Diagnostic 24/24 Chromium cases and separate M6-C + M6-D 2/2 (virtual gamepad). Scope: Duo Finisher authority, Sabertooth Gods, Ashblock Wave 3B, Bloodward Chapters 1–15 (Waves 6A–6P), release/asset/audio gates, mobile duo combat and touch HUD rework, battle framing. Evidence is hosted Chromium/SwiftShader only; native Android/iOS, physical controllers and devices are not qualified.
  - `#484` (docs-only) was closed unmerged on 2026-12-18 at the owner's request.
  - `#482` — stops the in-mission HUD (`kj-vision-shell`, opaque `#05070b` backdrop at z-40) from covering the 3D arena. Adds `kj-vision-overlay` and `apps/web/e2e/mission6-arena-visibility.spec.ts`. Post-merge CI on `4f5cf2a` passed 8/8.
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

## PR #481 (merged) — QA evidence

- History: the original head `52b270dc` passed combat release certification but failed runtime smoke on Training Escape resume. The keyboard pause/resume moved to the mounted HUD, and finisher hit reporting now counts accepted damage only. Both are covered by the green CI below.
- **Scope beyond combat (all on this branch):** canon fixes (Lore Hub "Three Tails" / Nine Energy Domains wording, canon portraits, ancestral bios), BattleUI and HUD overlay fixes, the headless-Blender environment pipeline (Ashblock Heights arena, Raging City sky dome and cloud ring), the four non-playable First Sabertooth God beast spirits and symbols (flashback, battle invocation, beast preview), the Wave 3B pre-fusion Ashblock story with a hash-bound Mission 1 asset gate, and the owner's Bloodward Chapters 1–15 (Waves 6A–6P, sections below).
- **Wave 3B qualification (2026-12-18, Chromium + SwiftShader; not a physical device or native WebView):**
  - 3B.1: `proof/wave3-ashblock.node.test.mjs` now reads the committed `ashblock_market_awning_stall.glb` (it used to need an uncommitted `evidence-fixtures/` copy). It runs in `pnpm validate:release` (`validate:proof`) and in the Release Certification job (`proof/` added to its sparse checkout): 15/15, with a negative control.
  - 3B.2: the release build ships large (> 5 MB) GLBs only for exact runtime paths and checks subfolders: 72 -> 60 packaged models, `dist/models` 242 MB -> 69 MB. Jaxon, Kaison and all 48 required registry references still ship; source assets untouched. A regression test is included.
  - 3B.3: re-ran the 12 e2e specs CI does not run at `660803d`, then fixed what they found: story overlays now take touch priority over gameplay controls; the briefing and results scroll on short screens; Mission 6 test drift fixed. All 12 pass. Mission 6 touch went 2/3 -> 3/3 and Mission 6 Ashblock 0/1 -> pass, against `main`. Phase B2 mobile performance passes 4/4 against a production preview build.
  - Fixed: the `M6-D` gamepad rescue devtest (it failed on `main` too) pressed LB/L1 while the game binds the Mission 6 rescue to R3 (Standard Gamepad button 11). Owner commit `3305606` aligned the test, the HUD hint and comments with R3 and added M6-D to the Runtime Smoke Diagnostic: CI job 155877215635 ran M6-C and M6-D 2/2 (virtual gamepad in headless Chromium, not a physical controller). Also fixed: `index.html` now links the existing `/icon.svg` as its favicon, so full browsers no longer log a `/favicon.ico` 404; smoke passes 6/6 under full Chrome as well as CI's headless shell.)
- **Pending:** native Android/iOS runtime qualification on real devices (Wave 3B.4) and final convergence (3B.5: exact merge candidate and artifact hashes). No release claim.

## Mac recovery — audio integrity (2026-12-19)

- Exact source parent `19dd00692c8d3cf78d9d9320f9a5d6717ce421f4` preserves the R3 fix and concurrent phone safe-area CSS correction `abdad7a1`. The R3 hosted test receipt belongs to `3305606`; the current source parent had 8/9 successful workflows, runtime still pending when observed. New changes require fresh exact-head CI.
- Actual Mac inventory and available Git history contain only three committed MP3s (background, hit, success). Previous packaged mobile menu checks had 25 missing audio resources at both 390x844 and 412x915. The existing hit recording is now correctly referenced; no new or substituted recording was authored. The other 24 paths are still missing. Media readiness now requires browser media data instead of registration alone. Source and packaged audio gates require contained nonempty decodable MP3s and matching SHA-256; pull-request diagnostic records missing audio as BLOCKED, production and signing fail closed. Mac independent source/packaged checks using existing asset bytes decoded 3 tracks, found 24 missing, and passed no release. Four isolated media-state tests and nine Node gate/workflow tests passed. Full browser/device qualification is pending for the new source.
- Update after `2e97455` (owner commit, merged in `#481`): `apps/web/scripts/synthesize-duel-cues.py` generated the 24 missing cues as simple tone-and-noise MP3s (UI, movement, combat, battle, transform, mission). The audio validator now reports `AUDIO_ASSET_BYTES_AND_DECODE_OK`, which only means every registered file exists and decodes. These 24 cues are generated placeholders, not owner-approved or authored audio; approved audio remains a release blocker.
- Private local divergent changes remain preserved, not overlaid: current PR keeps newer unified combat authority, hash-bound Ashblock asset verification, pause binding, counter controls, and expanded tests. Pending owner-approved audio and final Kai/Jax/Kai-Jax character approvals, physical testing and native release artifacts remain release blockers. No new branch, merge, force push, asset replacement, publishing or spending.

## Next Single Priority Task

1. Native Android/iOS runtime qualification of `main` at `57cf8b3` (Wave 3B.4): Gold Slice, Ashblock story and Bloodward playthroughs, touch controls, physical controller R3 rescue, camera, loading, memory, and save persistence across a real app relaunch. The owner's MacBook check at 390x844 and 412x915 is also still pending.
2. Release blockers still open: owner-approved final Kai/Jax/Kai-Jax GLBs (core-character gate exits 2), owner-approved audio to replace the 24 generated placeholder cues, signed Android/iOS artifacts.
3. Any new feature work starts from fresh `origin/main` as a single PR (AGENTS.md rule 1).
- Done since the last version: `#481` merged; M6-D gamepad devtest fixed and in CI; ffmpeg installed before audio gates in CI; Chapters 13–15 landed.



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

## Wave 6L · One Bowl, Three Spoons (2026-12-18)

- Parent: `67bb92b869adcfc19da722346d85bb533d5447a0` (9/9 PR workflows success). The chapter adapts Bloodward PDF pp. 123–133, with 46 accepted ordered interactions through the separate cup coda. Voluntary exits, breakfast consent, private lockboxes, four route-board markings and independent credits are chapter-local; Kai retains 6, Jax retains 4, and the bell costs one previously earned Luro credit separately. No full household simulation, new assets, permanent ability, fusion, Book I completion or Book II entitlement.
- All ten predecessors are replay-validated at launch, action, retry, settlement and hydration. Failed or interrupted visits do not earn new progress. First qualifying receipt remains per profile; local saves are consistency checks, not authentication.
- Local qualification on the final candidate working tree: frozen pnpm 9.15.9 install; 27 canonical roster identities; combat certification PASS; Ashblock proof 15/15; complete Vitest 89 files / 666 tests (including Chapter 11's 12); both existing phase0 and new strict Bloodward typecheck passed; release lint 0 errors / 5 pre-existing warnings and focused Chapter 11 lint 0 warnings; Vite production build passed; packaged-model/pruning tests 8/8, 48 required registry paths present, 60 GLBs packaged, 54 unused large GLBs excluded from dist only. Existing assets not modified. Build emitted existing unresolved URL/chunking warnings. No tests or audits weakened.
- Local `pnpm validate:release` aggregate initially stopped at the tsx CLI's IPC socket (EPERM). The exact two TS script entrypoints ran with `node --import tsx` instead, followed by the unchanged proof, Vitest, both typechecks, release lint, build, and Playwright collection; the final sequence exited 0. The dedicated Bloodward typecheck includes chapter source, UI, runner, hub and browser tests (ES2022 test library, unchanged production build target).
- Existing runtime gate's 24 Playwright tests collected successfully, including genuine Chapters 3–11 and both mobile viewport checks. Local browser execution blocked: Chromium executable absent; `playwright install chromium` returned HTTP 403. Exact-commit browser and separate Mission 6 certification must come from the existing GitHub Runtime Smoke Diagnostic workflow.
- Pre-commit local candidate web build: 153 files; `proof/wave6l-candidate-web.sha256` (manifest SHA-256 `083a23e4c0f29f242b90a5cc0cc056b6d56f27569e023219d346417e52f5c779`). Each entry was checked against `apps/web/dist`. This is a working-tree build with **parent** SHA stamped in HTML, not a distributed exact-commit artifact; final GitHub build and artifact verification remain necessary.
- Native Android and iOS runtime, M6-D gamepad failure, owner MacBook checks, exact merge-candidate and hardware evidence remain open. No merge, new branch, asset replacement, paid generation or spending.
- Next: Chapter 12, Terms of Shelter, after Chapter 11 exact-head CI is complete and Chapter 12's manuscript is read; no runtime content or entitlement yet.

## Wave 6M · Terms of Shelter (2026-12-18)

- Parent `f4643eaca46ac70cde8a68ed4d0e62c85b617f66` passed nine PR workflows including genuine Chapters 3–11. Chapter Twelve adapts manuscript PDF pp. 134–144, with 59 ordered actions through the household personal-law clause. Departure, consent, medical/repair narrative choices, accountable route policy, amended envelope and first-cup cooperative training remain chapter-local. No clinical/mechanical simulation, new 3D assets, fusion, adoption, permanent powers or endgame. All eleven predecessor receipts are validated at launch/action/retry/settlement/hydration; only a valid first receipt changes the active profile. Local save replay does not authenticate saves. Chapter Thirteen is not implemented.
- Repaired two inherited legacy validators and the comprehensive aggregator; `unlock_requirement`, when present, requires type/value and rejects unexpected keys. Actual retained story configuration validated, 7/7 schema cases, 10/10 character mutation cases, 6/6 comprehensive negatives. The retained historical metadata is not active visual canon; unspecified legacy governance is explicitly not applicable, not a pass. Existing CI build job now runs these tests with the repository's pinned jsonschema 4.26.0; new exact-head CI remains pending. Standalone ZIES executable passed. Removed 5 pre-existing combat test lint warnings without changing test assertions or runtime combat code.
- Security: the parent production audit reported 3 moderate vulnerabilities (Terser GHSA-6jpm-p5cq-9q44; Semver GHSA-rfgr-cjwv-66j6 on 6.x and 7.x). Narrow overrides and lock resolution changes: Terser 5.46.0→5.51.3, Semver 6.3.1→6.3.2, Semver 7.7.4/7.8.5→7.8.6; Semver 5 preserved. All unrelated lockfile entries unchanged; package integrity verified against registry; frozen install exit 0, lock digest `baa062f9bec7283bdb5c9c581cefed1f220439bbc15a007bb12bee4e89533bbd`. Installed Terser minification and Semver range known-answer checks passed. Fresh local audit unavailable; existing Security Baseline must validate the new head. No audit threshold or policy weakened.
- Final candidate local qualification: 27 canonical roster identities; combat certification PASS; 15/15 Ashblock proofs; 680/680 Vitest tests across 90 files (14 Chapter Twelve tests); phase0 and scoped strict Bloodward TypeScript passed, release and Chapter Twelve lint 0 errors/0 warnings; Vite build and 8/8 packaging tests passed, 48 required paths and 60 packaged GLBs, 54 large unused GLBs excluded from dist only. Pre-existing URL/chunk size build warnings remain. Entry scripts executed with `node --import tsx` due local tsx IPC restriction, other release commands unchanged; final sequence exit 0. 24 Playwright cases collected (extended genuine Ch 3–12), local Chromium not available. New exact-head browser/M6-C, Android and remote CI not yet claimed.
- Pre-commit candidate manifest `proof/wave6m-candidate-web.sha256` contains 153 individually verified files, digest `5caddce8615f690c01fd964d9ee3c03066d6a9b48c61870aa6b1b0189f3d5f70`. HTML stamp is the parent SHA, not exact-commit artifact evidence. No public distribution.
- Production explicitly blocked by `validate-core-character-assets.mjs`: Kai, Jax and Kai-Jax approved-current GLBs not imported; manifest remains blocked. Existing GLBs untouched. Import requires owner-approved final GLBs, provenance and approval receipt, not a metadata flip. Native production mobile jobs, real-device controls, known M6-D gamepad devtest, owner MacBook and exact merge-candidate evidence remain open. No merge, new branch, spending or paid asset replacement.
- Next: verify exact-head CI, including browser Chapters 3–12 and separate M6-C; reconcile actual Chapter Thirteen `School for Registered Blood` source before implementing it. Close remaining production blockers without changing canon or proving readiness through fallback labels.

## Wave 6N · School for Registered Blood (2026-12-18)

- Verified parent `f9b3542918987913628c1b29f950d9d9a8c5f295` on existing PR #481, direct child of Wave 6M. All nine workflows passed. Runtime smoke [50384954130](https://github.com/Bboy9090/Legends-of-Kai-Jax-The-memory-Hero/actions/runs/50384954130) executed 24/24 browser cases, including genuine Chapters 3–12, plus the separate 1/1 nonphysical Mission 6 certification. Android debug and security baseline passed. No production promotion implied.
- A parallel approved-character gate hardening commit `80ba7becdffb65bd9129431ec217769f2530fd92` advanced the existing branch during implementation; confirmed direct descendant with three disjoint release-authority script/test/workflow files. Retained as the actual Wave 6N parent without merge or overwrite. Its exact CI runs are distinct.
- Chapter Thirteen is reconciled against actual manuscript version 1, PDF pp. 145–154, with 58 ordered actions. Cover records, student-only boundary, class assessment, voluntary information, memory breach and accountability, six compliance refusals and seventh lineage-resolution refusal, black surveillance, separate mechanism/spark roles and collective rescue of seven children, voluntary tray evidence and individual object assignment are chapter-local interactions. No newly modeled school, new assets, fusion, mastery, adoption, Book I clearance, Chapter 14 or global rewards. See canon authority.
- Launch, action, retry, settlement and hydration replay the twelve predecessor receipts of the active profile; malformed or incomplete receipts cannot earn progression. Local storage is consistency only, not authentication. Original GLBs and native build settings preserved.
- Production remains blocked on actual owner-approved Kai/Jax/Kai-Jax assets (standalone authority gate exit 2 for known pending approvals on the actual parent; malformed evidence exits 1), production Android/iOS, physical device/controller testing (including known M6-D), MacBook, exact merge-candidate and independently checked artifacts. New commit's workflow evidence must be collected separately. No merge, branch, spending or production publication authorized.
- Local source qualification: frozen pnpm 9.15.9 install exit 0, unchanged lock digest `baa062f9bec7283bdb5c9c581cefed1f220439bbc15a007bb12bee4e89533bbd`; full Vitest 91 files / 694 tests, Chapter 13 focused 14/14, independent 58-action reducer with 289 malformed-history rejections, genuine Chapter 1–13 store smoke plus every missing predecessor blocked. Roster 27, combat PASS, Ashblock 15/15, ZIES and retained source contract checks passed. Packaging 13/13 and core authority regression 12/12; 24 browser cases collected (not executed locally; Chromium unavailable).
- Precommit production web build exit 0, with existing URL/chunk-size warnings; packaging retained 60 GLBs and 48 required registry paths, removed 54 unused large models (804 MB) from generated dist only, and verified 153 file checksums. `proof/wave6n-candidate-web.sha256`: manifest SHA256 `b9cf1678855dec9919207d2fd35130517cb123e84ca5156a530862a69e8dfd81`. Candidate HTML is stamped with actual parent `80ba7becdffb65bd9129431ec217769f2530fd92`, not a distributed exact-new-head artifact. Exact commit/source packaging and downstream runtime must be requalified independently.
- Both phase0 and scoped strict Bloodward TypeScript checks, release lint and focused Chapter 13 lint passed with zero reported errors/warnings. Local wrapper's initial pnpm 11 nested execution aborted before tests/build; invoking root scripts with the pinned pnpm 9.15.9 throughout succeeded. No dependency or gate changes were required. Next: exact-head CI and Chapter 14 only after its manuscript reconciliation; owner-approved assets and native qualification remain separately blocked.

## Wave 6O · Eight Limbs, No Mercy (2026-12-18)

- Wave 6N exact commit `bf2724c817b7161b2f23528d75a646e8a2b83014` and signing/private QA hardening parent `286c175da7338e5e68c67564ea93c18431c6154b`: each 9/9 PR workflows, with inspected hosted logs showing 24/24 Chromium cases for genuine Chapters 3–13 and separate M6-C 1/1. Parent runtime job 155628504217, Android QA job 155628504489 (debug APK SHA-256 `59c1a03f422d579eaf18e1dc0be89b085080495c28f885f7ae5cf2f5c9d6f63d`, workflow checksum only), native/asset gate job 155628504187. The latter intentionally distinguishes pending approvals from invalid input; production Android/iOS and physical runtime jobs did not run.
- Chapter Fourteen follows manuscript PDF pp. 155–165 (printed 151–161). Forty-three ordered narrative actions model the four independent existing dorsal limb roles, instructor failure and three transferred sessions, Jax's refusal and halt/resume, separate contributions to the simulated rescue, evidence with limited consent and six classroom rescue blocks. These are chapter-local scene/state interactions, not live mechanical physics, new rig animation, additional limbs, mastery, fusion, parental authority or Book I/II entitlement. All thirteen predecessor receipts replay-validated at launch, action, retry, settlement and hydration. First valid receipt remains per profile; replay consistency is not authentication. Unsafe choices or departure earn nothing.
- Local pinned pnpm 9.15.9 graph with unchanged frozen lock digest `baa062f9bec7283bdb5c9c581cefed1f220439bbc15a007bb12bee4e89533bbd`; Vitest 92 files / 709 tests (Chapter 14 focused 15/15); independent 43-action reducer run plus 171 malformed history rejections; roster 27, combat PASS, Ashblock proof 15/15, ZIES, identity and registry checks passed. Both TypeScript gates, release and targeted lint, packaging/pruning (13/13), core character authority regression (12/12), signing workflow regression (5/5) and production web build exited 0. Local browser executable unavailable; 24 Playwright cases collected only, extending the genuine Chapter 3–14 path and negative controls at two mobile viewports. Fresh hosted runtime required.
- Precommit candidate web output: 153 checked files, 60 packaged GLBs, 48 required registry references, 54 large unused GLBs (804 MB) pruned from generated dist only. `proof/wave6o-candidate-web.sha256` SHA-256 `7d4314f20ca089713a3a8b63456e6b2113cf3489d085dd3bcb5dd42e53582882`; HTML stamp is the actual parent `286c175da7338e5e68c67564ea93c18431c6154b`, not a distributed exact-new-head artifact. Existing Vite URL/chunk-size warnings remain. No dependency, original GLB, approval or production configuration changed.
- Release remains blocked by missing authenticated approval of all three core assets (standalone exit 2), production Android/iOS signing and hardware qualification, owner MacBook and physical-controller checks (including M6-D), exact merge-candidate and independently verified final artifact. No merge, new branch, force push, unauthorized artwork replacement, spending or production publication. Next: qualify the new head, then reconcile Chapter Fifteen against the manuscript before any development.

## Wave 6P · Kai's Hidden Arms (2026-12-18)

- Actual parent `306870011b0cce67c9199d412b8c892ab06999bb`: 9/9 PR workflows verified, runtime job 155633877978 24/24 Chromium including genuine Ch3–14 and separate M6-C 1/1, APK job 155633877712 debug APK SHA-256 `9a747ca771271cf560099fbfd128b114824368287f1e725f4b8925bd99e29f75` verified in job (not independently installed). Chapter Fifteen reconciled against manuscript PDF pp. 166–178 (printed 162–174). Fifty-four sequential chapter-local narrative interactions distinguish memory-triggered automatic response, padded-contact reflex and conscious recall/visibility, track four existing dorsal limbs, protect consent and independent Jax/Nemi/Hollen roles, preserve failed egg practice and recovered beads, first evacuation's missed carrier and second attempt's canonically stated eleven-second improvement. Cosmetic ring, garment alternatives, ordinary refusal and card-shuffle failure grant no global reward. No live 3D rig or physics, new model, permanent mastery, fusion, family authority, Book I/II completion or Chapter Sixteen entitlement.
- Every predecessor through Chapter 14 is replay-validated on launch, action, retry, settlement and hydration. First valid receipt persists per profile; sequence consistency is not authentication. Unsafe choices, incomplete and departed attempts do not earn a new receipt. Original assets and mobile release settings unchanged.
- Local pinned pnpm 9.15.9 graph and unchanged lock digest `baa062f9bec7283bdb5c9c581cefed1f220439bbc15a007bb12bee4e89533bbd`. Full Vitest 93 files / 726 tests, focused Chapter 15 17/17; independent 54-step replay and 215 invalid-history rejections. Roster 27, combat PASS, Ashblock proof 15/15, ZIES, identity, registry, TypeScript both gates, release and focused lint, packaging/pruning 13/13, core authority regression 12/12, signing workflow regression 5/5, final production Vite build all exited 0. First concurrent build read an in-progress UI edit and failed esbuild; no weakening of checks; complete settled-source rebuild succeeded. 24 browser cases collected, not executed locally because Chromium unavailable.
- Candidate web manifest SHA-256 `03170b69eeb77599d2a5ace6c64bd29bba573ebc2e1797c59c032cc79142b30e`, `proof/wave6p-candidate-web.sha256`, 153 checked files also served via local static HTTP 200 with matching SHA256 (not browser execution), 48 registry references / 60 packaged GLBs; generated dist only excluded 54 unused large GLBs (804 MB). Parent `306870011b0cce67c9199d412b8c892ab06999bb` stamp, not a final distributed artifact. Existing unresolved %23noise and chunk-size warnings not modified.
- Native and commercial qualification remain separate: pending final owner-approved core GLBs (standalone exit 2) and production Android/iOS signed artifacts, controller/MacBook/device testing, independently verified final merge candidate. No new branch, force push, merge, spending, art replacement or public release. Next: Chapter Sixteen manuscript reconciliation.
- Exact-head hosted qualification (2026-12-19): `fbdf15c9f163a950ae2124c673edae0e8355e6af` passed all nine PR workflows, 16 checks success and 4 release-only jobs skipped (iOS Release compile, iOS unsigned device archive, Android release bundle, Production mobile runtime smoke). Runtime job 155638634167: 24/24 Chromium including genuine Ch3–15 (10.0 min) and separate M6-C 1/1. APK job 155638633255: debug APK SHA-256 `2bdaccedfa74796d04f9fcc42081f4958d4062e913bd3a174220b6630ef3d93d` reported in job (not independently installed). Build log: 48 required registry references, 60 packaged GLBs. Core character release authority stayed `blocked-pending-approved-canonical-glbs` as intended. Hosted Chromium only; no native device evidence.
