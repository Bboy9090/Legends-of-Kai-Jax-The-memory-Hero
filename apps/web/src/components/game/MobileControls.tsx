import { useEffect, useRef, type PointerEvent } from "react";
import { useBattle } from "../../lib/stores/useBattle";
import { useTouchInput, type TouchAction } from "../../lib/stores/useTouchInput";
import { isTouchDevice } from "../../lib/touchUtils";

type Control = TouchAction | "left" | "right";

export default function MobileControls() {
  const fighting = useBattle(s => s.battlePhase === 'fighting');
  const ultimate = useBattle(s => s.playerOverdrive >= s.maxOverdrive &&
    (s.playerTransformed || ["kai-jax", "kaijax", "kai_jax", "kai", "jax", "boryn"].includes(s.playerFighterId)));
  const horizontal = useRef(new Map<number, number>());

  function syncDirection() {
    const input = useTouchInput.getState();
    const held = [...horizontal.current.values()];
    if (held.length) input.setJoystick(held[held.length - 1], 0, true);
    else input.releaseJoystick();
  }

  useEffect(() => {
    const reset = () => {
      horizontal.current.clear();
      useTouchInput.getState().releaseJoystick();
      useTouchInput.setState({pendingAttacks: []});
    };
    window.addEventListener("blur", reset);
    window.addEventListener("orientationchange", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      window.removeEventListener("blur", reset);
      window.removeEventListener("orientationchange", reset);
      document.removeEventListener("visibilitychange", reset);
      reset();
    };
  }, [fighting]);

  if (!fighting || !(isTouchDevice() || window.matchMedia("(pointer: coarse)").matches)) return null;

  const release = (e: PointerEvent<HTMLButtonElement>) => {
    if (horizontal.current.delete(e.pointerId)) syncDirection();
  };

  const button = (action: Control, label: string, color = "#253652") => (
    <button
      type="button" aria-label={action} data-testid={"duel-" + action}
      disabled={action === "ultimate" && !ultimate}
      className="select-none touch-none rounded-full font-bold text-white border border-[#dbbc84]/75 shadow-md active:scale-95 disabled:opacity-50"
      style={{width:"var(--pad)", height:"var(--pad)", backgroundColor:color, fontSize:12, WebkitTouchCallout:"none"}}
      onPointerDown={e => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        if (action === "left" || action === "right") {
          horizontal.current.set(e.pointerId, action === "left" ? -1 : 1);
          syncDirection();
        } else useTouchInput.getState().queueAttack(action);
      }}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
    >{label}</button>
  );

  return (
    <div className="fixed inset-0 pointer-events-none z-40 font-sans [--pad:clamp(46px,7vmax,62px)]">
      <div className="absolute grid grid-cols-2 gap-2 pointer-events-auto"
        style={{left:"max(12px,env(safe-area-inset-left))",bottom:"max(12px,env(safe-area-inset-bottom))"}}>
        {button("jump","Jump")}
        {button("ultimate","Ult","#965709")}
        {button("left","◀")}
        {button("right","▶")}
      </div>
      <div className="absolute grid grid-cols-2 gap-2 pointer-events-auto"
        style={{right:"max(12px,env(safe-area-inset-right))",bottom:"max(12px,env(safe-area-inset-bottom))"}}>
        {button("dodge","Dodge","#12485c")}
        {button("special","Skill","#532a74")}
        {button("kick","Kick","#723b24")}
        {button("punch","Punch","#96501b")}
      </div>
    </div>
  );
}
