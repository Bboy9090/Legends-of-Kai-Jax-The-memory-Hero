# Wave 4 — Borax canon and rig preflight (2026-12-17)

Source baseline: `89635f94bce799e2e26b5f7f9ee9c28b45bc27a2`, PR #481. Do not promote this pass to combat release certification until fresh exact-head CI and runtime checks pass.

## Canon and scope

- Borax — The Returning Fang; Sabertooth lion; living sworn brother of Boryn; raised under Vharok. Bloodward appearances are myth, historical flashback, ancestral memory and Boryn's stories. Boryn's final telepathic transmission calls Borax to return and complete the brothers' training in Storm Ronin: The Age of Law. Borax is their chosen second father, not Boryn's replacement.
- Web lore, character design, statistics, legend card, canon turnaround label and Android family material aligned. Vharok display name and historical role corrected without changing legacy internal identifier or substituting Borax art.
- Existing Versus default unlock unchanged; campaign Borax remains locked. No genuine Bloodward completion authority was identified in the inspected legacy 15-mission campaign. Do not manufacture a completion flag or unlock prematurely. Campaign unlock and Vharok's independent qualified portrait/GLB are blocked.
- Three physical tails and Nine Energy Domains remain the latest owner-locked canon. `README_CANON.md` still describes obsolete physical tail progression; it requires a separately reviewed schema/validator migration under its amendment process, not a silent isolated rewrite.

## Evidence and blockers

- Retrieved Git blob `9ce99b7fe4281d97bcd35847c200abb7de36d58f` of `apps/web/public/models/characters/borax_master.glb`; computed SHA-256 `49ca8b9a46c74650e0f2ba899db502de14d6c8e23191e48dd541b35515756622`.
- `python scripts/blender/audit_borax_rig.py apps/web/public/models/characters/borax_master.glb`: exit 0, 19 unique named animation clips, 29 joint references, 1 skin and 1 mesh. This parses metadata, not decoded geometry or motion.
- Negative cases: same-path candidate and invalid GLB header both exit 1.
- Blender 4.3.2 import failed because its addon lacks EXT_meshopt_compression support. Blender itself returned exit 0 despite Python traceback; no render was produced. Do not treat that process exit as success.
- Both nearly 20 MB LIONBORAX repository downloads failed with transport closed. No identifiable Borax task in the connected Meshy model listing; no generation or credit spend. Approved existing turnaround inspected: silver/white storm mane, sabertooth lion, dark navy robes, gold trim, single tail.
- Focused local Node 24 source/data assertions: 14 passed, including real imports of character design/stat data and type-erased Android family data, source assertions for lock and art labels. Full Vitest/build/runtime not run locally; no full checkout or dependencies.
- No GLB, animation, registry runtime path, unlock authority, combat stats or certified asset changed.

## Next action

Obtain the approved LIONBORAX source bytes and a compatible importer/decoder; inspect all candidate renders against approved turnaround. Preserve immutable master and output a separate candidate. Transfer weights only after source/target rest pose and bone compatibility are proven. Check exact clip metadata with the new preflight, then independently test decoded weights, sampled deformation and combat runtime for all 19 clips. Reject failures; never overwrite the certified master to test a candidate.
