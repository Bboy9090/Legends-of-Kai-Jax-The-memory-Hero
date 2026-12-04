# Kai-Jax identity conflict reconciliation and browser evidence — 2026-12-04

Status: **source and actual Chrome browser verified**; **native Android exact-head and touch-combat NOT QUALIFIED**.

## Lineage and conflict
- Original PR #454 head: `c92af899b2353ac58d74e5497f58413d2dde0def`, based on `f3667f8d`. Updated PR #452 target: `ab6fde4835c714f5b12bf2d16386848b2ae3c86a`.
- `git merge-tree` originally reported conflict in `.github/workflows/native-webview-identity-qa.yml`: both branches removed a blocked artifact uploader, but only PR #454 retained exact-head script/package checks and the stale-upgrade workflow.
- In **isolated** `qa/kai-identity-reconcile-20261204`, replayed all five PR #454 commits on the latest PR #452 base, retaining the latter's explicit runner-only screenshot disclosure and the former's clean/stale-upgrade identity checks. No original PR branch rewritten, no protected branch merged.
- Reconciled functional source head before evidence: `6456a10f516f4869b62786d3e04adafa2b13eb54`. Base is an ancestor; `git merge-tree --write-tree` reports no conflicts.
- The original PR #454 native CI has startup failure on its current head; **no hosted native emulator run was executed on this candidate**. Clean/stale upgrade and installed native identity remain unverified on this rebased head.

## Source and actual browser receipts on 6456a10f
- `python3 scripts/test-ci-verify-apk-web-identity.py`: **PASS** positive + eight deliberate negative mismatches, including wrong SHA, script hash, missing file and non-ZIP input.
- Python compile of the identity scripts: **PASS**. `bash -n scripts/ci-android-emulator-smoke.sh`: **PASS**.
- `pnpm install --filter './apps/web...' --frozen-lockfile --offline --ignore-scripts`: **PASS**, 901 packages reused from local store, zero downloaded.
- `KAIJAX_SOURCE_SHA=6456a10f... pnpm --dir apps/web run build`: **PASS**, Vite 6.4.6, bundle source meta stamped exact full SHA. Warnings: unresolved `#noise` reference and 2 MB main JS chunk. Build prune report: 51 models retained (~633 MB), 38 pruned (~547 MB). These are build receipts, not launch performance or model runtime proof.
- Served the built app from isolated local Vite preview on port 5199 and opened it in **real Chrome 158 headless (1280×720)**; HTTP 200, title `Legends of Kai-Jax: The Memory Hero`, DOM source marker exact `6456a10f...`, canvas present, **no page exceptions**.
- Actual on-screen `Enter the Raging City` button click moved from title to main campaign menu. Menu shows Story, Missions, Training, Combat Arena, Legends Archive, Customize, Options and more. This verifies a browser menu transition only, not mission completion.
- `title-real-browser-6456a10f.png`: unedited Chrome screenshot, 1280×720, SHA-256 `41ae21bfc59de1c02d01b63972a2dc2da5f0c73d11cb02896da73cd1a55c7922`.
- `menu-real-browser-6456a10f.png`: unedited Chrome screenshot after button click, 1280×720, SHA-256 `13ae272748bd2de7214ec48278a379e05218ea3d21c5d6ad0b5557a0a5a0b61f`.
- Visual finding: at this viewport the title and menu typographic hierarchy are oversized/left-edge crowded; menus extend below the visible 720px region. These are not presentation-quality sign-off screenshots.

## Invariants and limitations
- Do not confuse browser screenshots with native Android emulator screenshots or GLB gameplay. An installed local Kai-Jax APK predates these December branches (installed November 16); it was NOT used as evidence.
- No physical-device / native STRIKE-to-enemy HP test performed on reconciled source. No new source-to-native APK identity requalification, stale WebView upgrade proof, store signing or release approval.
- This evidence-only commit changes the branch commit SHA **after** the `6456a10f` build and screenshots. A CI test on the final branch head must freshly rebuild and stamp its exact new SHA; screenshots remain attributed to their actual earlier source.
- Source art, character assets, canon and original PRs untouched. No merge or production deployment.
