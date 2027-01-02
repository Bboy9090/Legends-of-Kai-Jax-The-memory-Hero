import { useEffect, useRef, useState } from "react";
import { useAdventure } from "../../../lib/stores/useAdventure";
import { useTouchInput } from "../../../lib/stores/useTouchInput";
import { isTouchDevice, hapticFeedback } from "../../../lib/touchUtils";

/**
 * On-screen touch controls for Adventure Mode (Training Arena + Story
 * Missions). This is the ONLY UI that writes into `useTouchInput` -
 * AdventurePlayerController already reads joystickX/Y, isJoystickActive,
 * and consumeAttacks() every frame; this component just drives those
 * Combat actions are consumed by AdventurePlayerController:
 * strike/heavy/uppercut/skill, dodge, counter, tag, element, pizza, and Duo finisher.
 */

import { useDuoCombat } from "../../../lib/stores/useDuoCombat";
import { ELEMENTAL_FORCES, ELEMENT_PROFILES, DUO_TUNING } from "../../../game/combat/duoCombat";
const JOYSTICK_RADIUS = 44;

// Touch presses execute immediately in the non-passive native touchstart
// handlers below. Keep their preventDefault() behavior, and reject an
// explicitly touch-derived compatibility click even if it still arrives
// after the frame has consumed the queued attack. Do not reject all
// nonzero-detail clicks: a mouse or pen on a hybrid device is real input.
type AdventureButtonClick = {
  detail: number;
  pointerType?: string;
  sourceCapabilities?: { firesTouchEvents?: boolean } | null;
};

export function activateAdventureButtonClick(
  event: AdventureButtonClick,
  activate: () => void,
): void {
  if (event.pointerType === "touch" || event.sourceCapabilities?.firesTouchEvents) return;
  activate();
}

// AdventurePlayerController's window keydown handler treats Space as dodge.
// On a focused touch button, keep the native Enter/Space button activation
// but stop that keydown from also becoming a global combat command.
// Deliberately leave keyup alone so the controller can release held keys.
export function preserveAdventureButtonKeyboardActivation(
  event: Pick<KeyboardEvent, "key" | "code" | "stopPropagation">,
): void {
  if (event.key === " " || event.key === "Enter" || event.code === "Space") {
    event.stopPropagation();
  }
}

function releaseAllTouchInput() {
  useTouchInput.getState().releaseJoystick();
  useTouchInput.getState().consumeAttacks();
}

function Joystick() {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const touchIdRef = useRef<number | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const base = baseRef.current;
    if (!base) return;

    const setKnobOffset = (dx: number, dy: number) => {
      const knob = knobRef.current;
      if (knob) knob.style.transform = `translate(${dx}px, ${dy}px)`;
    };

    const updateFromTouch = (touch: Touch) => {
      const rect = base.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      let dx = touch.clientX - centerX;
      let dy = touch.clientY - centerY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > JOYSTICK_RADIUS) {
        dx = (dx / dist) * JOYSTICK_RADIUS;
        dy = (dy / dist) * JOYSTICK_RADIUS;
      }
      setKnobOffset(dx, dy);
      useTouchInput.getState().setJoystick(dx / JOYSTICK_RADIUS, dy / JOYSTICK_RADIUS, true);
    };

    const release = () => {
      touchIdRef.current = null;
      setActive(false);
      setKnobOffset(0, 0);
      useTouchInput.getState().releaseJoystick();
    };

    const onStart = (e: TouchEvent) => {
      if (touchIdRef.current !== null) return;
      const touch = e.changedTouches[0];
      if (!touch) return;
      e.preventDefault();
      touchIdRef.current = touch.identifier;
      setActive(true);
      updateFromTouch(touch);
    };

    const onMove = (e: TouchEvent) => {
      if (touchIdRef.current === null) return;
      const touch = Array.from(e.touches).find((t) => t.identifier === touchIdRef.current);
      if (!touch) return;
      e.preventDefault();
      updateFromTouch(touch);
    };

    const onEnd = (e: TouchEvent) => {
      if (touchIdRef.current === null) return;
      const ended = Array.from(e.changedTouches).some((t) => t.identifier === touchIdRef.current);
      if (!ended) return;
      e.preventDefault();
      release();
    };

    base.addEventListener("touchstart", onStart, { passive: false });
    base.addEventListener("touchmove", onMove, { passive: false });
    base.addEventListener("touchend", onEnd, { passive: false });
    base.addEventListener("touchcancel", onEnd, { passive: false });

    return () => {
      base.removeEventListener("touchstart", onStart);
      base.removeEventListener("touchmove", onMove);
      base.removeEventListener("touchend", onEnd);
      base.removeEventListener("touchcancel", onEnd);
      release();
    };
  }, []);

  return (
    <div
      ref={baseRef}
      data-testid="touch-joystick"
      className="pointer-events-auto touch-none select-none rounded-full flex items-center justify-center"
      style={{
        width: 112,
        height: 112,
        background: "radial-gradient(circle, rgba(25,18,31,0.78), rgba(2,3,6,0.52))",
        border: `2px solid rgba(198,155,85,${active ? 0.8 : 0.42})`,
        WebkitUserSelect: "none",
        WebkitTouchCallout: "none",
      }}
    >
      <div
        ref={knobRef}
        className="rounded-full"
        style={{
          width: 52,
          height: 52,
          background: `rgba(157,78,221,${active ? 0.68 : 0.42})`,
          border: "2px solid rgba(240,207,135,0.82)",
          transition: active ? "none" : "transform 120ms ease-out",
        }}
      />
    </div>
  );
}

function TouchButton({
  action,
  label,
  size = 64,
  color,
  haptic = "light",
  style,
}: {
  action: "attack" | "heavy" | "skill" | "dodge" | "uppercut" | "counter" | "tag" | "element" | "pizza" | "finisher";
  label: string;
  size?: number;
  color: string;
  haptic?: "light" | "medium" | "heavy";
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const touchIdRef = useRef<number | null>(null);
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onStart = (e: TouchEvent) => {
      if (touchIdRef.current !== null) return;
      const touch = e.changedTouches[0];
      if (!touch) return;
      e.preventDefault();
      touchIdRef.current = touch.identifier;
      setPressed(true);
      useTouchInput.getState().queueAttack(action);
      hapticFeedback(haptic);
    };

    const onEnd = (e: TouchEvent) => {
      if (touchIdRef.current === null) return;
      const ended = Array.from(e.changedTouches).some((t) => t.identifier === touchIdRef.current);
      if (!ended) return;
      e.preventDefault();
      touchIdRef.current = null;
      setPressed(false);
    };

    el.addEventListener("touchstart", onStart, { passive: false });
    el.addEventListener("touchend", onEnd, { passive: false });
    el.addEventListener("touchcancel", onEnd, { passive: false });

    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
      touchIdRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action]);

  return (
    <button
      ref={ref}
      type="button"
      data-testid={`touch-${action}`}
      aria-label={label}
      onClick={(event) => activateAdventureButtonClick(event.nativeEvent, () => {
        useTouchInput.getState().queueAttack(action);
        hapticFeedback(haptic);
      })}
      className="pointer-events-auto touch-none select-none rounded-full font-black text-white flex items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
      style={{
        width: size,
        height: size,
        background: color,
        opacity: pressed ? 0.75 : 0.92,
        transform: pressed ? "scale(0.93)" : "scale(1)",
        border: "2px solid rgba(198,155,85,0.72)",
        boxShadow: "0 0 0 3px rgba(0,0,0,.28), 0 4px 18px rgba(0,0,0,.55), inset 0 0 18px rgba(255,255,255,.06)",
        transition: "transform 80ms ease-out, opacity 80ms ease-out",
        WebkitUserSelect: "none",
        WebkitTouchCallout: "none",
        ...style,
      }}
    >
      <span style={{ fontSize: size >= 60 ? 13 : 11 }}>{label}</span>
    </button>
  );
}

function PauseButton() {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onStart = (e: TouchEvent) => {
      e.preventDefault();
      useAdventure.getState().togglePause();
      hapticFeedback("light");
    };
    el.addEventListener("touchstart", onStart, { passive: false });
    return () => el.removeEventListener("touchstart", onStart);
  }, []);

  return (
    <button
      ref={ref}
      type="button"
      data-testid="touch-pause"
      aria-label="Pause"
      onClick={(event) => activateAdventureButtonClick(event.nativeEvent, () => {
        useAdventure.getState().togglePause();
        hapticFeedback("light");
      })}
      className="pointer-events-auto touch-none select-none rounded-full flex items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
      style={{
        width: 44,
        height: 44,
        background: "rgba(0,0,0,0.55)",
        border: "2px solid rgba(255,255,255,0.3)",
        WebkitUserSelect: "none",
        WebkitTouchCallout: "none",
      }}
    >
      <span style={{ fontSize: 16, color: "white" }}>❚❚</span>
    </button>
  );
}

export default function AdventureTouchControls() {
  const [wheel,setWheel]=useState(false);
  const duo=useAdventure(s=>s.duoEnabled);
  const pizza=useAdventure(s=>s.nearbyPizzaId);
  const ready=useDuoCombat(s=>s.meter>=DUO_TUNING.meterMax);
  const element=useDuoCombat(s=>s.element);
  const isPaused = useAdventure((s) => s.isPaused);
  const [touchCapable] = useState(() => isTouchDevice());

  // Safety net: whenever this whole control set unmounts (leaving
  // Adventure Mode entirely), make sure no touch input is left "stuck" on.
  useEffect(() => {
    return () => releaseAllTouchInput();
  }, []);

  // Safety net: a backgrounded tab may never deliver touchend/touchcancel
  // for an in-progress drag or press.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) releaseAllTouchInput();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(()=>{if(isPaused)setWheel(false)},[isPaused]);
  if (!touchCapable) return null;
  // While paused, unmount the interactive layer entirely so it can't sit
  // under (or leak input past) the pause overlay - each control's own
  // cleanup below releases any touch it was mid-tracking.
  if (isPaused) return null;

  return <div className="duel-input" onKeyDown={preserveAdventureButtonKeyboardActivation}>
    <div className="duel-stick"><Joystick /></div>
    <div className="duel-actions">
      <TouchButton action="dodge" label="Dodge" size={56} color="#154b68"/>
      <TouchButton action="skill" label="Skill" size={56} color="#59368c"/>
      <TouchButton action="heavy" label="Heavy" size={56} color="#763725" haptic="medium"/>
      <TouchButton action="attack" label="Strike" size={56} color="#975514" haptic="medium"/>
    </div>
    <div className="duel-tools">
      <TouchButton action="uppercut" label="Lift" size={46} color="#543827"/>
      <TouchButton action="counter" label="Parry" size={46} color="#0b5461"/>
      {duo && <TouchButton action="tag" label="Tag" size={46} color="#153d70"/>}
      {duo && <button className="duel-element" style={{borderColor:ELEMENT_PROFILES[element].color}}
        data-testid="touch-element" aria-expanded={wheel} aria-label="Choose element" onClick={()=>setWheel(!wheel)}>{ELEMENT_PROFILES[element].label}</button>}
    </div>
    <div className="duel-pickups">
      {duo && pizza && <TouchButton action="pizza" label="Pizza" size={48} color="#985019"/>}
      {duo && ready && <TouchButton action="finisher" label="Fusion" size={48} color="#814493" haptic="heavy"/>}
    </div>
    {wheel && duo && <div className="duel-wheel" role="group" aria-label="Element selection">
      {ELEMENTAL_FORCES.map((force,i)=><button key={force} style={{borderColor:ELEMENT_PROFILES[force].color,
        left:72+Math.sin(i*Math.PI/2)*66,top:72-Math.cos(i*Math.PI/2)*66}}
        aria-pressed={element===force} onClick={()=>{
          useDuoCombat.getState().setElement(force);
          useAdventure.setState({activeElement:force});
          setWheel(false);
        }}>{ELEMENT_PROFILES[force].label}</button>)}
      <button style={{left:72,top:72}} aria-label="Close" onClick={()=>setWheel(false)}>×</button>
    </div>}
    <div className="duel-stop"><PauseButton /></div>
  </div>;
}
