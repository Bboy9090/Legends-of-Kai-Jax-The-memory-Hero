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
| Ch 1–6: Two Cubs Nobody Claimed → The Last Warning | Separate Kai and Jax, early survival and Boryn's involvement | Chapters 1–6 implemented as scoped interactive narrative/tactical encounters (see Wave 6B–6G below) |
| Ch 7–12: Fire, Food, and Fangs → Terms of Shelter | Boryn's developing caregiver relationship and household | Chapters 7–12 interactive encounters implemented; no Book I completion |
| Ch 13–20: School for Registered Blood → Father Is a Daily Verb | School, individual powers, Fang Syndicate pressure, family | Chapter 13 interactive narrative encounter; 14–20 not implemented |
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



## Wave 6B — Chapter 1 playable narrative encounter

Manuscript source: Chapter 1, PDF pages 18–26 (printed 14–22), ending before the courtyard confrontation in Chapter 2. The shipped Story Hub now offers a separate Chapter 1 encounter: clean the blocked third-line pump filter, repair the seal and pressure mechanism, return Tamar's bracelet through Luro, use the exterior route to recover belongings, then follow Brask toward the courtyard. Each decision has an objective and a failure state; failures require retry, and unknown or out-of-order choices do not advance. This is a compact interactive narrative adaptation using existing background art, not a 3D cub combat level, not the complete chapter prose, and not a fully implemented campaign.

The runner owns its transient session and stores a validated ordered choice receipt for Chapter 1 in the active profile only. The existing save envelope is backward compatible; missing or malformed receipts normalize to null. Switching/resetting profiles or leaving the scene invalidates an unfinished session; replay does not add duplicate progress. Local save data is not a tamper-proof server entitlement. Legacy missions, Ashblock preview, campaign nodes, Versus/Training, and character art/rigs are unchanged. No Book I completion marker or Book II/Borax unlock exists yet.

Verification: ten focused unit/store tests passed locally with the exact fetched parent source and reused installed dependencies. Added a Playwright scenario using the shipped title, Story Hub, failure/retry, five successful decisions, finish, and browser reload. Browser execution and full packaged build are not locally qualified; exact-head CI and native qualification remain required. Next content gate: Chapter 2, The Other Stray, including the actual courtyard confrontation and its independently verified objective settlement; preserve Chapter 1 prerequisite and the manuscript's separate cub identities.



## Wave 6C — The Other Stray (playable courtyard tactics)

Source: manuscript Chapter 2, PDF pp. 27–36 (printed 23–32). Jax is introduced separately, under the service stair. His decision to enter is voluntary. The courtyard has exactly five distinct opponents: Brask, Tell, two shelter hyenas, and the horned cub. Kai and Jax have independent stamina, enemy attacks are telegraphed, and every accepted player action updates the battle state. Kai's silk setup interrupts an incoming attacker and opens a paired counter for Jax. Solo attacks cannot finish Brask's guarded stance. No adult hero models, fused form, advanced domain unlocks, or new mesh are introduced. The fight is nonlethal and turn-based, using the existing Story Hub presentation; this is not a 3D cub arena or a full prose adaptation.

Victory requires all five opponents subdued, both cubs still standing, and at least one paired counter. Losing either cub or walking away fails the attempt and permits a fresh retry. Ossa's separate witness statements settle the chapter only after battle victory; the council judgment is reserved for Chapter 3. A versioned action receipt is replayed against the actual battle reducer on save load and settlement. Invalid actions, out-of-order settlement, defeat, missing Chapter 1 receipt and cross-profile runtime carryover cannot award Chapter 2. Replays preserve existing earned receipt without duplicate rewards. This is local-client progression integrity, not anti-cheat or cryptographic proof of play.

Qualification: exact Wave 6B parent had 8/9 workflows passing; Runtime Smoke Diagnostic still running when checked. Local focused unit/store tests 19/19 (Chapter 1 and 2), strict focused typecheck exit 0, 11 campaign Playwright cases collected. New browser case uses title/Story Hub, actual prerequisite actions, two defeat paths, real combat clicks, witness settlement and reload. Local Chromium executable unavailable; no browser, full build, physical device or release claim on the new head until authoritative evidence exists.

Next content gate: Chapter 3, Shame for Winning (council judgment, consequences, exclusion, consent and shelter). Keep Book I completion and Returning Fang locked; no legacy progression substitutes.



## Wave 6D — Shame for Winning (council hearing and exile)

Source: manuscript Chapter 3, PDF pp. 37–47 (printed 33–43). This playable 12-objective narrative encounter follows the shelter council, Pell's consent-based care, Officer Dren's disputed account, Matron Ossa's ruling, the wrapped tooth and licensed-examiner requirement, departure together, Low Hearth route selection, proximity resonance observations, the shared chalk route mark, equal division of four remaining rolls, uncertain scarf/track search, and the smoke at Low Hearth. The council exclusion is unavoidable in the canon route: there is no invented legal victory or reversal. Memory impressions are distinguished from direct testimony; no domain mastery, fused form, additional tails, physical adult-model substitutions, or confirmed child rescue is awarded.

The Story Hub and runner require valid Chapter 1 and replay-validated Chapter 2 receipts. Chapter 3 has a versioned ordered interaction receipt, replayed at settlement and on profile hydration. It cannot be earned by incomplete, malformed, out-of-order, failed or predecessor-less actions. Exit, active reset and profile switch invalidate transient attempts; replay retains the earned receipt. Exclusion, custody, route agreement, distance observation and provisions are in the chapter's own interaction state, not a new global 3D shelter-access/inventory simulation. The chapter receipt records the outcome for later continuity; no global world mutation is claimed.

Qualification: exact parent `38ea6a6e7394829fe651a9427ea2361802b0aa08` (the other agent's touch-overlay fixes, direct descendant of Wave 6C) had 9/9 PR workflows successful. Local focused tests 40/40 across Chapters 1–3, strict scoped typecheck exit 0, 12 campaign Playwright cases collected; new case uses actual title and all three chapter interactions, verifies failure, resonance, exclusion, rations and reload. Local Chromium unavailable, so new exact-head browser/CI and native qualification remain pending. No full Book I flag, Returning Fang unlock, new branches, merges or paid generation.

Next: Chapter 4, The Village That Screamed Once. Begin at Low Hearth's crest and independently qualify its survivor-oriented encounter. Do not equate the Chapter 3 approach with rescue or village completion.



## Wave 6E — The Village That Screamed Once (Low Hearth rescue)

Source: manuscript Chapter 4, PDF pp. 48–57 (printed 44–53); Chapter 5 opening PDF pp. 58–60 confirms that final family evacuation is still unresolved. This tactical encounter begins at the overlook, introduces the white-masked collectors and grafted rhinoceros/reptilian/fang-mantled giants in narrative, and implements independent Kai/Jax stamina, collector balance and restraint, beam bracing/lifting, route marking, decoy/chain redirection, support and escort mechanics, Tamo's release, cart liberation, enforcer chain disruption, and the last defensive stand. The normal route requires 25 accepted actions; premature lifts or escorts cannot progress, direct giant attacks deplete stamina rather than win, and either cub's exhaustion fails the attempt. No unapproved adult or substitute meshes are used. This is turn-based rescue within the existing Story Hub, not a new fully animated 3D village.

The encounter distinguishes four family members freed and moved toward the channel, three waiting survivors directed south, three stall children escorted to the channel, Tamo freed and directed, and three cart children freed. These are discrete encounter objectives, not a claim that fourteen distinct villagers survived or that the evacuation finished; individual overlap and final outcomes are not confirmed by Chapter 4. The orange-white intervention ends the danger beat; the cubs cannot defeat the giant, and the warrior's identity/battle and the family's final evacuation remain for Chapter 5. No premature fusion or domain mastery.

A versioned action receipt is replayed at settlement and on save load. Both cubs must remain standing and all rescue/coordination objectives and intervention must be reached. Chapter 1–3 receipts are required; isolated, malformed, partial, defeated, reordered and trailing actions cannot settle. Exit, profile switch and reset invalidate transient runs; replay preserves existing progress. No legacy completion, full Book I completion, or Returning Fang unlock is conferred.

Verification: parent `db72c5d714c273d8e3c4b1825c6cf3b9515e3bde` 8/9 workflows success with Runtime Smoke Diagnostic still in progress at check. Local 51/51 Vitest cases across Chapters 1–4, strict scoped typecheck exit 0. Extended the existing genuine Chapter 3 browser playthrough through Chapter 4 with lock, defeat/retry, all 25 actions, independent known-answer stamina (Kai 24/82, Jax 29/88), outcome, and reload checks; 12 campaign cases collected, local Chromium unavailable. New exact-head runtime, full CI and native qualification pending. No spending, new branches, merges or asset changes.

Next: Chapter 5, Take the High Road — the warrior intervenes, the family must actually clear the drainage opening, and the cubs' high-road escape remains independently earned.



## Wave 6F — Take the High Road (Boryn intervention and containment)

Source: manuscript Chapter 5, PDF pp. 58–68 (printed 54–64). The tiger interrupts the giant, then the cubs see the still-endangered family. Tactical actions actually reduce giant guard and collector balance, anchor the cart, bind the collector, protect the failing masonry, intercept hooks instead of chasing a finishing strike, and combine separate silk/ember and pressure support. The family physically clears the drainage opening in the encounter state only when joint support reaches the required threshold. Mara's passage is covered, the hinge is observed without following the intrusive memory, Boryn strikes the seam, and Kai/Jax must contain the names and blast before the giant falls. Each hero has an independently calculated chapter-local effort reserve; it is not healed stamina, a new permanent move unlock, domain mastery, or a global combat change.

The hunter signal is unavoidable and not presented as prevented. Mara identifies Boryn; names and boundaries remain distinct. The manuscript's refusal and coerced northbound departure are explicitly preserved in the narrative settlement; the user cannot choose or score violence against the cubs, and rescue does not equal consent, trust, adoption or completed escape from the next hunting party. The chapter ends on Boryn's northbound departure, not a new traversable high-road map. The childhood rooftop-game coda is summarized as a memory, not a new playable mode. No fusion, new tails or unapproved models.

The successful known-answer route has 22 accepted actions and independent effort 18/44 Kai, 19/48 Jax, 50/100 Boryn. Ch 1–4 receipts are required; the fifth versioned receipt replays actual actions at settlement and hydration. Premature actions, pursuit, partial outcomes, missing prior receipts, failure and cross-profile carryover cannot clear the chapter. Retry, reload and replay are supported without legacy rewards or fabricated Book I/Book II entitlement.

Verification: parent `9f02ee99ebacc5c9a149e2acf67248e8e4ac6420` 8/9 workflows success with Runtime Smoke Diagnostic in progress at check. Local 62/62 focused Vitest across Chapters 1–5, strict scoped typecheck exit 0, 12 campaign Playwright cases collected. Extended existing genuine chapter browser route through defeat/retry, dual wall support, family clearance, containment, earned northbound settlement and reload. Local Chromium unavailable; exact new-head browser/full CI/native qualification pending. No new branches, merges, spending or assets.

Next: Chapter 6, The Last Warning. Preserve the unresolved pursuit and the boys' distrust; no premature fatherhood or manufactured campaign completion.

## Wave 6G · The Last Warning

Bloodward manuscript PDF pages 69–78. Sixty breaths signal the boys to leave before Boryn returns. The junction uses an adapted tactical allocation of one web and two pressure bursts. The deadline is narrative, not a real-time timer. Borax appears only through imitation and memory. The coat lesson frames the limits of Kai’s reading. Jax identifies the chalk and challenges Boryn’s authority. The rear guard assignment lasts until the chamber. Boryn shields both boys and matches their pace without gaining parental authority.

Chapter Six requires the entire predecessor chain on launch, action, retry and hydration. The first successful route persists per profile. Interrupted and defeated attempts award nothing. No fusion, new domains, Book I completion or Returning Fang unlock.

## Wave 6H · Fire, Food, and Fangs

Bloodward_Latest_Canon_Manuscript.pdf pages 79–89. The meal, shared cup, hidden food and temporary training agreement preserve the boys’ agency. Boryn names himself without assuming parental authority. Affinities describe potential only. No permanent power grants, fusion or endgame unlocks.

Routekeepers adapts the seven displaced chips among twelve perimeter markers into a nine-swap puzzle. The swap limit and terrain clues are gameplay choices. After restoring the alarm, Jax replaces the red wheel and Kai declines a memory reading. Kai marks the root crawlspace and Jax the uphill brush. Both observations earn Boryn’s praise.

## Wave 6I · The Brother He Does Not Name

Bloodward_Latest_Canon_Manuscript.pdf pages 90–99. Boryn acknowledges striking the boys was wrong. The boys retain refusal, emergency review and bodily boundaries. Vharok’s training and the mill raid explain the division without declaring Borax dead or introducing him physically. The broken ceremonial fang invokes mutual return.

Silent travel starts at the third attempt. Both observations are required in either order. Alarm assembly adapts the cord exercise into six ring placements and adjustable spacing. Full spacing cycles cancel in the recorded history. Successful settlement requires Kai’s wrist line and Jax’s one-finger gap. No fusion, parental authority, permanent mastery or endgame entitlement is awarded.

## Wave 6J · Sharp Early Morning

Bloodward_Latest_Canon_Manuscript.pdf pages 100–110. Kai maintains warmth and independent limb positions. Jax learns to limit displacement. Both scout the toll house and shift Boryn only half a step. Cooperation frees the injured pup without killing a hound. Kai releases Jax after the dream.

The ravine models two handspans and two stages of pressure release. The pressure scale is a gameplay abstraction. Boryn crosses last and acknowledges his assumption. No fusion, permanent mastery, Book I completion or entitlement follows.

## Wave 6K · The Loft With an Unlocked Door

Bloodward_Latest_Canon_Manuscript.pdf pages 111–121. Kai and Jax give their own names and withhold lineage. Venn reports thirty-two survivors. Clothing choices are narrative interactions with no replacement assets. The loft visit requires a safety survey and household rules covering privacy, waking, consent and stopping training.

Kai can leave without penalty or a new receipt. To follow the manuscript, return voluntarily, admit Venn, engage the bolt, verify it holds and release it. Each boy arranges his belongings. Kai checks the exit again before moving his blanket six inches closer. No formal adoption, campaign completion or endgame unlock.

## Wave 6L · One Bowl, Three Spoons

Source: creator's October 13, 2026 `Bloodward_Latest_Canon_Manuscript.pdf`, PDF pp. 123–133 (printed pp. 119–129). Part II (p. 122) remains within Book I. Chapter 12 begins on p. 134 and is outside this adaptation.

The encounter makes the unlocked exit, voluntary shared breakfast, Venn's help, individual bowls, the locked drawer, route-board agreement, jacket reinforcement, personal market purchases, private lockboxes, room arrangements, separate evening meal and further cup-selection coda interactive. Boryn's food tasting is a narrative reassurance request, not a proof of safety. His brother's storm-marked token remains inside the locked drawer; no identity or historical revelation is accelerated. The Covenant marking is a household agreement, not simulated surveillance.

Kai and Jax independently receive eight fictional household credits. Jax spends four on his toy train; Kai spends two on violet glass. The brass bell costs one previously earned Luro credit, tracked separately without inventing a prior balance. Personal items and locks belong to the separate boys; Boryn does not inspect the boxes or seize belongings. Jax's unidentified object remains unidentified. The final cup choices and Kai's recognition of ownership conclude the chapter without formal adoption, fusion, domain mastery or a Book I/endgame unlock.

The chapter uses the existing Bloodward 2D interactive narrative presentation and existing background. Chapter-local state is not a persistent global inventory, economy or 3D market simulation. Launch, action, retry, settlement and hydration replay all ten preceding same-profile receipts. Leaving, failure, malformed histories, missing predecessors, replay and profile transitions cannot create new credit or transfer progress. Local receipt replay verifies consistency, not authenticity. The next gate is Chapter 12: Terms of Shelter, only after validation of its source; no Chapter 12 content or launch is added here.


## Wave 6M · Terms of Shelter

Source: creator's `Bloodward_Latest_Canon_Manuscript.pdf`, version 1 (October 13, 2026), PDF pp. 134–144 (printed pp. 130–140). Chapter 13 starts on PDF p. 145, outside this wave. Adaptation uses chapter-local interactive narrative and choice mechanics, not literal household law enforcement, medical simulation, actual surveillance, combat or 3D traversal.

Boryn releases Jax's ankle and corrects his attempt to wake him by touch. Nightmares do not grant permission; actual emergency exceptions remain narrow. The household records laws, exceptions, consequences and the right to appeal, with privacy, bedroom knocking, stopping training, and a household-known emergency blade only. Route and return are required; purpose may be refused (amber), active pursuit is red, surveillance overrides with black. Kai and Jax retain independent decisions.

Tamo's care and shelter are consent-based; the household is asked before visitors enter, privacy and voluntary departure remain intact, and Boryn truthfully discloses his lack of license. Kai's repaired valve receives three narrative test interactions, not a real-world repair certification. Boryn's own route declaration, request rather than command and revised contingency instructions make the laws apply to him as well. No adult inherits automatic authority to separate Kai and Jax. The separated floor-drill attempts fail; cooperation earns only the first cup, with inconsistent performance and improving explanations. Individual body, room, memory and name rules require unanimity to create and can be suspended by that person.

The first valid Chapter 12 receipt is profile-scoped and all eleven predecessor receipts are replay-validated before launch, action, retry, settlement and hydration. Completion does not grant permanent power, adoption, fusion, Book II access, Borax story authority or Book I clearance. Local receipt replay verifies consistency, not authenticity. Source artwork/GLBs are unchanged; approved-current character release assets remain a separate owner-approval gate. Chapter 13, School for Registered Blood, is reserved for source reconciliation and a later wave.

## Wave 6N · School for Registered Blood

Authority: creator's `Bloodward_Latest_Canon_Manuscript.pdf`, version 1, PDF pp. 145–154 (printed pp. 141–150). Chapter Fourteen opens on PDF p. 155 and is excluded. The school sequence is an interactive narrative adaptation, not new 3D geometry, a real device intrusion, a clinical assessment, or a global institutional simulation.

The provisional documents are protective cover records, not the boys' identities. Lessa Quill's prior permission is acknowledged; the documented bird guardian is not Jax's real mother. Kai warns Boryn amber at the intake; Boryn backs down. Kai receives provisional placement; Jax's separate reader response and Kai's fang response expose four symbols and terminal failure, not a new move. Nemi intervenes; Boryn respects the student-only threshold and fourth-bell promise. The lineage class exposes unreliable appeals; Kai corrects two diagrams; Jax redirects his assessment toward rail routes.

Nemi shares seven chosen names and the Ironvein route, not invented names. Kai reads the list without permission, withdraws, and does not treat the discovery as absolution. Jax rejects six compliance statements and the seventh lineage-resolution request; only three original prompts are quoted in the manuscript. The narrow discharge and alarm are fictional narrative consequences, not transferable technical instructions. Boryn enters through the unlocked entrance; black Covenant surveillance overrides amber. Nemi removes the relay and promises documentation and continued teaching. The van rescue uses Kai's mechanism-only memory and Jax's separate spark, with Boryn's signal, Venn, Tamo's mother, four neighbors and public witnesses. Seven children escape, the van leaves empty, and expulsion is threatened rather than resolved. No lone-hero victory or end of the Covenant.

The shared lunch table and tray-code sequence preserves Hollen's objection to high-compliance classification, Kai touching only his own tray, separate D-L labels, voluntary tray contributions (9, 14, 26), and names/facts restored to codes. Nemi confirms evidence, not universal victory. Kai amends the household memory law: necessity must be explained and good results do not erase the cost. The later name game preserves refusal and Kai's correction of Seli's entry. The object exercise preserves Jax's refusal and Kai voluntarily sharing his repaired blue cup without inferred debt, ownership or formal adoption. The manuscript's retrospective 'later destroyed the compliance scanner' line appears after the already narrated event; the adaptation follows printed scene order without adding a second destruction or silently changing the prose.

All twelve predecessor receipts are replay-validated before launch, action, retry, settlement and hydration. First valid receipt is profile-scoped, with incomplete/failed/interrupted attempts rejected. Receipt replay is local consistency, not authentication. No asset changes, permanent abilities, fusion, Book I completion, Chapter Fourteen entitlement or unrelated game rewards.

## Wave 6O — Eight Limbs, No Mercy

Source: creator's Bloodward_Latest_Canon_Manuscript.pdf v1, SHA-256 `dcdad844a220f6022483bc32ce91a6ae275c607990c3459c61164a6158f99334`, PDF pp. 155–165 (printed 151–161). Chapter Fifteen starts on PDF p. 166 and is not adapted here.

The twelve bell chains and three markers are a fixed narrative training encounter. Boryn changes the rules after movement begins, denies Kai's appeal, disregards the stop call and injures Kai; these are presented as Boryn's failures, not rewarded player decisions. Jax has a separate displacement limitation and backs Kai's stop. Kai independently anchors two dorsal limbs, shields Jax with one and catches the chain with the fourth. This is four dorsal limbs in addition to his ordinary limbs, not eight dorsal limbs, fusion or a permanent combat unlock. Memory pressure reflects the scene's distress, not intentional mind control or mastery. Boryn records the failure and relinquishes instructor control for three sessions. The boys' exit is voluntary, and apology cannot substitute for safe behavior.

The disclosed mechanism is dismantled; flags/cloth, visible floor marks, shorter arcs and padding replace misleading signals and concealed force. Auntie Venn challenges the difference between procedural repair and emotional harm. Kett's public crossing has no winner: shared load, Jax refusing a web tether, an alternative route and an immediate stop until Jax elects to resume. Boryn's history with Vharok and Borax is a recollection only. The rescue-weight exercise uses two beam tests, separate load distribution and anchor movement, and all three leaving safely. The text revisits Boryn's mechanism repair and student-led sessions out of chronological order; the adaptation follows printed scene order without creating a second spring or additional undocumented rescue. Kai offers the single spring to Nemi as evidence; consent is limited to that object. The classroom simulation moves the table and uses Kai's two stabilizing limbs to permit the collective passage of six wooden civilian blocks. These are narrative/tactical interactions, not actual chain physics, rig animation, a real school rescue or a new map.

All thirteen predecessor receipts must be replay-valid for the active profile before launch, action, retry, settlement or hydration. First complete receipt persists, with no global rewards or endgame entitlement. A saved action history verifies local consistency only, not identity or provenance of the saver. No route grants fusion, permanent power mastery, parental authority, Book I/II completion or Chapter Fifteen entitlement. Original art and release approvals are unchanged.

## Wave 6P — Kai's Hidden Arms

Authority: creator's `Bloodward_Latest_Canon_Manuscript.pdf` v1, SHA-256 `dcdad844a220f6022483bc32ce91a6ae275c607990c3459c61164a6158f99334`, PDF pp. 166–178 (printed pp. 162–174). Chapter Sixteen begins on PDF p. 179 and is outside this adaptation.

Nemi reopens Civic School while the transfer program is suspended, not ended. Siva's private fitting requires locked door, drawn curtains and Kai's permission; Boryn stays outside the screen unless invited. The concealed, quick-release and open garments reflect distinct privacy, readiness and pride choices, not interchangeable appearance unlocks or newly modeled outfits. Kai wears the concealed jacket first and retains the open one. The broken stair beam falls beneath Senn; the room's memory and involuntary response unfurl Kai's existing four dorsal limbs. Two anchor separately while the lower pair jointly support the broken section and Senn. Kai offers his ordinary hand, Jax independently pulls her toward the landing, Nemi clears the class and Kai lowers the broken beam. Hollen's accusation is contradicted by rot. Senn's apology and Kai's boundary preserve consent; ordinary lunch inclusion is not automatic friendship or universal acceptance.

Boryn asks before examining, accepts Kai's decision to wait until home, and Jax covers a scanning lens. The private fictional assessment reports stress swelling with no fracture. The upper pair reaches and threads; the lower pair braces, carries load and heat. The Myrr'Kai shell and Pyraxis warmth are equal inheritance, not new exclusive powers. Siva's reinforcement and joint jacket work remain narrated, not replacements of approved game assets. The four-egg exercise fails through pressure, panic heat and wind/missed placement. A light distraction is explicitly consented to; a lower limb reflex nearly strikes Boryn, then Kai consciously calls it back. A second attempt is chosen voluntarily. Wooden beads can slip and be recovered. Four separate limbs move independently enough, not perfectly; no durable mastery or new combat move is granted.

Kai elects to wear Siva's open garment and holds separate everyday objects; disclosure to Hollen is optional in principle and chosen here, not owed. The first evacuation drill has independent roles: Kai braces and distributes four tasks, Jax carefully releases hinge pressure, Hollen carries the dummy's legs. The first pass leaves the pet carrier; the second is necessary. Siva's wing-coat lesson is about accommodation, not granting Kai any new anatomy. Boryn accepts Kai's green-route refusal of company. One silver ring is cosmetic, with no mechanical bonus. On the second evacuation Hollen carries medicine and carrier, Jax opens the route and Kai carries the dummy while bracing the ceiling; eleven seconds faster is the manuscript outcome, not measured live player performance. No claim that all six possessions are saved. Card shuffling fails. Kai chooses visibility and can decline ordinary requests without punishment; no obligation to prove usefulness.

The ordered narrative/tactical interaction slots model conscious, fear/reflex and environmental-memory responses and temporary roles only. They do not simulate physical chain/beam physics, diagnose injuries, create new GLBs or garment models, grant permanent mastery, fusion, parenthood, Book I/II completion or chapter sixteen entitlement. All fourteen predecessor receipts must replay and validate on the active profile before launch, act, retry, settlement and hydration. First complete receipt persists without global rewards. Local receipt consistency does not authenticate who supplied a save. Prior original character and production approvals remain unchanged.
