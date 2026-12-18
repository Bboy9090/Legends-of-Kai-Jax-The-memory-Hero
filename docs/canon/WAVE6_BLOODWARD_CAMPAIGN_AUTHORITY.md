# Wave 6A — Bloodward campaign authority (game adaptation)
Source baseline: PR #481, `2a76a4e694529c880c8cff96be3113fdf0b4327f`.
Narrative reference: creator's October 13, 2026 `Bloodward_Latest_Canon_Manuscript.pdf` (TOC PDF pages 3–4; finale pages 522–531), plus latest owner game directive in this wave and Wave 4. The manuscript is not modified or redistributed here.

## Scope and release truth

The 15 existing missions (Convergence → Fractured Light → Unity's Dawn) are a legacy adventure, not the publication's Bloodward story. Their save IDs remain stable. The separately implemented `ashblock_story_m1` is a pre-fusion Kai/Boryn preview; it is not a claim of an adapted whole book or a specific chapter. The preview must not satisfy Book I completion. A legacy completion ribbon, all fifteen legacy mission IDs, or generic story loot must never unlock Borax's endgame story availability. Versus/Training roster policy is separate and unchanged.

## Chapter adaptation sequence (planning, not playable levels)

These ranges follow the actual 50-chapter manuscript contents. Grouping is a proposed game adaptation, not a claim that the levels, objectives, cutscenes, or assets exist.

| Source sequence | Adaptation scope | Status |
|---|---|---|
| Prologue: When the Gods Still Had Bodies | Ulgorr, the Architect and First Sabertooths establish the ancient threat | Not qualified as campaign |
| Ch 1–6: Two Cubs Nobody Claimed → The Last Warning | Separate Kai and Jax, early survival and Boryn's involvement | Not implemented |
| Ch 7–12: Fire, Food, and Fangs → Terms of Shelter | Boryn's chosen parenthood and household | Not implemented |
| Ch 13–20: School for Registered Blood → Father Is a Daily Verb | School, individual powers, Fang Syndicate pressure, family | Not implemented as a full sequence |
| Ch 21–30: Rumor of the Storm Ronin → The Lie Boryn Can No Longer Carry | Myth, memories, Vharok, Night of Broken Fangs, Boryn's past | Not implemented |
| Ch 31–39: The Covenant Names Them → The Message Inside the Fang | Covenant pressure, refuge, convergence threat and the message | Not implemented |
| Ch 40–47: Where Ashblock Makes Its Stand → The Gate That Needed a Body | Civilian protection, Ashblock stand, engine, Boryn's sacrifice | Not implemented |
| Ch 48–50: The Day After Father → Your Father Was My Brother | Grief, final message, transition into the Age of Law | Adaptation change required; not implemented |

The October manuscript physically introduces Borax in chapters 49–50. The newer owner game direction explicitly reserves his physical return for Book II. Adapt the game only: no living Borax actor in Book I's current timeline; preserve historical echoes and the living brother in the story. The novel remains unchanged. Do not claim these scripts are shipped.

## Finale and transition proposal (not a runtime cutscene)

- Boryn's last protection objective is resolved by its actual mission system; his death is permanent. Kai and Jax retain agency.
- In the closing scene Boryn's final telepathic transmission reaches his living sworn brother. Draft adaptation dialogue: “Borax. If you can hear me, come home. Finish what I could not teach them. Do not choose between them. Let them choose their own path.”
- Borax receives the call off-screen. End Book I after the genuine final mission and its narrative settlement, not after an unrelated legacy result.
- Book II: Storm Ronin: The Age of Law opens with Borax's physical return. His relationship with Kai and Jax is earned, not inherited command. The Returning Fang can enter endgame story play only after this real, profile-scoped Book I progression exists and its settlement is independently qualified.
- No false completion flag, placeholder unlock, or cinematics on the legacy epilogue.

## Runtime integrity in this pass

Shared legacy access now requires every earlier mission, accepting exact legacy story-prefixed IDs but not UEE/roam substitutes. Both mission lists, briefing and direct story scene launch enforce the same rule. Only currently qualified story hero cards can enter the legacy adventure. Ashblock preview retains its fixed Kai scene and its own real completion path. The 15 legacy IDs and saves are not erased; sparse saves cannot skip forward until gaps are cleared. The duplicate App settlement write is removed; the mission store owns story reward/completion settlement. Developer-only M6 browser fixtures explicitly seed prerequisites before exercising M6 without pretending the preceding missions were played.

Anatomy lock: exactly three physical/translucent tails; Nine Energy Domains are progression, not anatomy. Do not rewrite the older README_CANON/schema/asset lockfiles piecemeal (they still describe 3→9 tails and have a formal amendment process). Physical rendered-tail verification and coordinated schema migration are unresolved.

## Required next gate

Author and qualify playable Book I mission content against this sequence, including actual finale objectives and the transmission. Build a separate profile-scoped Bloodward progression contract using real mission identities and outcomes; negative tests must reject preview/legacy completion, unknown/out-of-order IDs, failure, cross-profile leakage and duplicate settlement. Only then implement and qualify Book II and campaign Borax access. Native and full exact-head browser qualification remain mandatory.
