import { useBattle } from "../../lib/stores/useBattle";

// Camera shake belongs to the 3D scene. Keep HUD and fighter silhouettes clear.
export default function ScreenEffects() {
  const flash = useBattle(s => s.screenFlash);
  const combo = useBattle(s => s.comboCount);
  const fighting = useBattle(s => s.battlePhase === "fighting");
  const dread = useBattle(s => s.playerDread > 80);
  if (!fighting) return null;
  return (
    <div className="fixed inset-0 pointer-events-none z-10 motion-reduce:hidden">
      {dread && <div className="absolute inset-0" style={{boxShadow:"inset 0 0 30px #9d4edd55"}} />}
      {flash && <div className="absolute inset-0" style={{
        boxShadow: "inset 0 0 55px 4px " + flash,
        animation: "duelImpact 150ms ease-out both",
      }} />}
      {combo >= 5 && combo % 5 === 0 && <div key={combo} className="absolute inset-0"
        style={{boxShadow:"inset 0 0 32px #ffd700",animation:"duelImpact 220ms ease-out both"}} />}
      <style>{'@keyframes duelImpact { from { opacity:.32 } to { opacity:0 } }'}</style>
    </div>
  );
}
