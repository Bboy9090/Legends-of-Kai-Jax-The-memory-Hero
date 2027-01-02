import { useDuoCombat } from "../../../lib/stores/useDuoCombat";
import {
  DUO_TUNING,
  ELEMENTAL_FORCES,
  ELEMENT_PROFILES,
  PARTNER_PROFILES,
} from "../../../game/combat/duoCombat";
import { ELEMENT_PRESENTATION, signatureAbilityFor } from "../../../game/combat/duoAbilities";

/** Duo Meter, active brother, elemental force, combo string and counter feedback. */
export default function DuoCombatHUD({ showKeys, inFlow = false, counterReady = false }: { showKeys: boolean; inFlow?: boolean; counterReady?: boolean }) {
  const partner = useDuoCombat((s) => s.partner);
  const element = useDuoCombat((s) => s.element);
  const meter = useDuoCombat((s) => s.meter);
  const comboCount = useDuoCombat((s) => s.comboCount);
  const lastString = useDuoCombat((s) => s.lastString);
  const lastAbility = useDuoCombat((s) => s.lastAbility);
  const lastCounter = useDuoCombat((s) => s.lastCounter);
  const tagCooldown = useDuoCombat((s) => s.tagCooldown);
  const tagAssist = useDuoCombat((s) => s.tagAssistTimer);

  const meterPct = Math.round((meter / DUO_TUNING.meterMax) * 100);
  const ready = meter >= DUO_TUNING.meterMax;
  const el = ELEMENT_PROFILES[element];
  const signature = signatureAbilityFor(partner, element);

  return (
    <div
      data-testid="duo-combat-hud"
      data-partner={partner}
      data-element={element}
      data-meter={Math.round(meter)}
      data-combo={comboCount}
      data-finisher-ready={ready ? "true" : "false"}
      data-last-counter={lastCounter ?? ""}
      data-counter-ready={counterReady ? "true" : "false"}
      data-divine-source={ELEMENT_PRESENTATION[element].divineSource}
      data-signature-ability={signature.id}
      data-last-ability={lastAbility ?? ""}
      className={`kj-vision-hud p-2.5 text-slate-100 pointer-events-none ${inFlow ? "adventure-training-card" : "absolute left-4 top-44 w-[min(240px,44vw)]"}`}
    >
      <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-[0.14em]">
        <span data-testid="duo-active-partner" className={partner === "kai" ? "text-amber-300" : "text-sky-300"}>
          {PARTNER_PROFILES[partner].label}
          {tagAssist > 0 && <span className="ml-1 text-emerald-300">TAG-IN</span>}
        </span>
        <span className="text-slate-400">
          {tagCooldown > 0 ? `tag ${tagCooldown.toFixed(1)}s` : showKeys ? "T tag" : "tag ready"}
        </span>
      </div>

      <div className="mt-1.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">
        Duo Meter {ready && <span className="ml-1 text-yellow-300 animate-pulse">FINISHER READY{showKeys ? " (R)" : ""}</span>}
      </div>
      <div className="mt-0.5 h-2 rounded-full bg-slate-800 overflow-hidden" role="meter" aria-label="Duo Meter" aria-valuenow={meterPct} aria-valuemin={0} aria-valuemax={100}>
        <div
          className="h-full rounded-full transition-all duration-200"
          style={{
            width: `${meterPct}%`,
            background: ready ? "linear-gradient(90deg,#fbbf24,#fde68a)" : "linear-gradient(90deg,#f59e0b,#38bdf8)",
          }}
        />
      </div>

      <div className="mt-2 grid grid-cols-2 gap-1" aria-label="Elemental force">
        {ELEMENTAL_FORCES.map((id, i) => {
          const active = id === element;
          const profile = ELEMENT_PROFILES[id];
          return (
            <span
              key={id}
              data-testid={`duo-element-${id}`}
              className="rounded px-1 py-0.5 text-center text-[9px] font-bold uppercase whitespace-nowrap overflow-hidden text-ellipsis"
              style={{
                color: active ? "#0b0b0b" : profile.color,
                background: active ? profile.color : "rgba(0,0,0,0.35)",
                border: `1px solid ${profile.color}66`,
              }}
            >
              {showKeys ? `${i + 1} ` : ""}{profile.label}
            </span>
          );
        })}
      </div>

      <div data-testid="duo-channeling" className="mt-2 rounded border px-2 py-1" style={{ borderColor: `${el.color}66` }}>
        <div className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">
          Channeling · <span style={{ color: el.color }}>{el.label}</span>
        </div>
        <div data-testid="duo-signature-ability" className="text-[12px] font-black leading-tight" style={{ color: el.color }}>
          {signature.name}
        </div>
        <div className="text-[9px] text-slate-500">Signature ability{showKeys ? " · L" : ""}</div>
      </div>

      {comboCount > 1 && (
        <div className="mt-2 text-[11px] font-black" style={{ color: el.color }}>
          {comboCount} HITS
        </div>
      )}
      {lastString && (
        <div data-testid="duo-combo-string" className="text-[11px] font-black uppercase tracking-wider text-yellow-200">
          {lastString}
        </div>
      )}
      {lastAbility && (
        <div data-testid="duo-ability-feedback" className="text-[11px] font-black uppercase tracking-wider text-cyan-100">
          {lastAbility}!
        </div>
      )}
      {(lastCounter === "early" || lastCounter === "no-target" || lastCounter === "success") && (
        <div data-testid="duo-counter-feedback" className="text-[10px] font-bold uppercase text-slate-400">
          {lastCounter === "early" ? "Too early" : lastCounter === "success" ? "Counter landed" : "Nothing to counter"}
        </div>
      )}
    </div>
  );
}
