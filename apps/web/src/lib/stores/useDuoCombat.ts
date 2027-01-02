import { create } from "zustand";
import {
  DUO_TUNING,
  ELEMENTAL_FORCES,
  addDuoMeter,
  attemptCounter,
  initialDuoState,
  registerAttackHit,
  registerPlayerHit,
  switchElement,
  tagSwap,
  tickDuo,
  tryFinisher,
  type AttackHitResult,
  type AttackToken,
  type CounterAttemptResult,
  type CounterCandidate,
  type DuoCombatState,
  type DuoPartner,
  type ElementalForce,
} from "../../game/combat/duoCombat";

interface DuoCombatStore extends DuoCombatState {
  reset: (partner?: DuoPartner) => void;
  tick: (dtSec: number) => void;
  attackHit: (token: AttackToken, hitCount: number) => AttackHitResult;
  playerHit: () => void;
  switchElement: (target?: ElementalForce) => boolean;
  setElement: (element: ElementalForce) => void;
  setPartner: (partner: DuoPartner, withAssist?: boolean) => void;
  addMeter: (amount: number) => number;
  tag: () => boolean;
  counter: (candidates: readonly CounterCandidate[], applyHit: (id: string) => boolean) => CounterAttemptResult;
  finisher: () => boolean;
}

function snapshot(s: DuoCombatStore): DuoCombatState {
  return {
    partner: s.partner,
    element: s.element,
    comboCount: s.comboCount,
    comboTimer: s.comboTimer,
    sequence: s.sequence,
    lastString: s.lastString,
    lastAbility: s.lastAbility,
    meter: s.meter,
    tagCooldown: s.tagCooldown,
    tagAssistTimer: s.tagAssistTimer,
    elementCooldown: s.elementCooldown,
    counterLockout: s.counterLockout,
    lastCounter: s.lastCounter,
    feedbackTimer: s.feedbackTimer,
    countersLanded: s.countersLanded,
    finishersFired: s.finishersFired,
  };
}

/** Single adventure-mode duo combat state authority (Kai/Jax tag team, elements, counters, combo strings, meter). */
export const useDuoCombat = create<DuoCombatStore>((set, get) => ({
  ...initialDuoState(),
  reset: (partner) => set(initialDuoState(partner)),
  tick: (dtSec) => {
    const cur = snapshot(get());
    const next = tickDuo(cur, dtSec);
    if (next !== cur) set(next);
  },
  attackHit: (token, hitCount) => {
    const result = registerAttackHit(snapshot(get()), token, hitCount);
    set(result.state);
    return result;
  },
  playerHit: () => set(registerPlayerHit(snapshot(get()))),
  switchElement: (target) => {
    const result = switchElement(snapshot(get()), target);
    if (result.switched) set(result.state);
    return result.switched;
  },
  setElement: (element) => {
    if (!ELEMENTAL_FORCES.includes(element)) return;
    set({ element });
  },
  setPartner: (partner, withAssist = true) => {
    set({
      partner,
      tagCooldown: withAssist ? DUO_TUNING.tagCooldownSec : get().tagCooldown,
      tagAssistTimer: withAssist ? DUO_TUNING.tagAssistSec : get().tagAssistTimer,
    });
  },
  addMeter: (amount) => {
    const next = addDuoMeter(get().meter, amount);
    set({ meter: next });
    return next;
  },
  tag: () => {
    const result = tagSwap(snapshot(get()));
    if (result.swapped) set(result.state);
    return result.swapped;
  },
  counter: (candidates, applyHit) => {
    const before = snapshot(get());
    let result = attemptCounter(before, candidates);
    // Rewards are committed only when the actual encounter owner confirms the hit.
    if (result.verdict === "success" && result.targetId && !applyHit(result.targetId)) {
      result = attemptCounter(before, []);
    }
    if (result.state !== before) set(result.state);
    return result;
  },
  finisher: () => {
    const result = tryFinisher(snapshot(get()));
    if (result.fired) set(result.state);
    return result.fired;
  },
}));

// Same dev/QA exposure pattern as useAdventure.
if (typeof window !== "undefined") (window as unknown as { useDuoCombat?: typeof useDuoCombat }).useDuoCombat = useDuoCombat;
