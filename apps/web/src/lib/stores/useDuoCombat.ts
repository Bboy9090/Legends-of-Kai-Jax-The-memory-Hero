import { create } from "zustand";
import {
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
  tag: () => boolean;
  counter: (candidates: readonly CounterCandidate[]) => CounterAttemptResult;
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

/** Adventure-mode duo combat state (Kai/Jax tag team, elements, counters, combo strings). */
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
  tag: () => {
    const result = tagSwap(snapshot(get()));
    if (result.swapped) set(result.state);
    return result.swapped;
  },
  counter: (candidates) => {
    const result = attemptCounter(snapshot(get()), candidates);
    set(result.state);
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
