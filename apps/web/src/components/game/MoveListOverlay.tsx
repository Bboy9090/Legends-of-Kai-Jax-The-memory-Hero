import { MOVES } from "../../game/combat/moveData";
import { DODGE } from "../../game/tuning/adventureTuning";
import type { DuoPartner, ElementalForce } from "../../game/combat/duoCombat";
import {
  COUNTER_ABILITIES,
  DUO_FINISHER_ABILITY,
  elementDisplayName,
  signatureAbilityFor,
} from "../../game/combat/duoAbilities";


export interface MoveInfo {
  name: string;
  command: string;
  description: string;
  stamina: number;
  type: 'light' | 'heavy' | 'special' | 'ultimate';
}

/**
 * Command list shown in missions (Tab) and the Lore Hub. Every row is a real
 * adventure-mode action; stamina comes from the live move table. With a
 * partner/element it shows the exact signature/counter names that will fire.
 */
export function buildTrainingMoves(partner?: DuoPartner, element?: ElementalForce): MoveInfo[] {
  const signature = partner && element
    ? `${signatureAbilityFor(partner, element).name} (${elementDisplayName(element)})`
    : "Signature Ability";
  const counter = partner ? COUNTER_ABILITIES[partner].name : "Counter";
  return [
    { name: "Light Combo 1", command: "J (x1)", description: "Quick slash.", stamina: MOVES.light1.staminaCost, type: 'light' },
    { name: "Light Combo 2", command: "J, J", description: "Follow-up strike.", stamina: MOVES.light2.staminaCost, type: 'light' },
    { name: "Light Combo 3", command: "J, J, J", description: "Third hit; completes Triple Strike.", stamina: MOVES.light3.staminaCost, type: 'light' },
    { name: "Heavy Strike", command: "K", description: "Powerful smash with super armor.", stamina: MOVES.heavy.staminaCost, type: 'heavy' },
    { name: "Uppercut", command: "U", description: "Launcher; chains after a light hit.", stamina: MOVES.uppercut.staminaCost, type: 'heavy' },
    { name: signature, command: "L", description: "The active brother's own ability for the channeled element.", stamina: MOVES.skill.staminaCost, type: 'special' },
    { name: counter, command: "F", description: "Answer an enemy wind-up when its overhead cue flashes.", stamina: 0, type: 'special' },
    { name: "Dodge", command: "Space", description: "Quick dash with i-frames.", stamina: DODGE.staminaCost, type: 'special' },
    { name: "Tag Kai / Jax", command: "T", description: "Swap brothers; the next hit gets a tag-in bonus.", stamina: 0, type: 'special' },
    { name: "Channel Element", command: "1-4 / G", description: "EMBER, STORM, FERAL or MEMORY.", stamina: 0, type: 'special' },
    { name: DUO_FINISHER_ABILITY.name, command: "R · Duo Meter 100%", description: "Kai-Jax duo finisher; hits every enemy nearby.", stamina: 0, type: 'ultimate' },
  ];
}

export const TRAINING_MOVES: MoveInfo[] = buildTrainingMoves();

export default function MoveListOverlay({ partner, element }: { partner?: DuoPartner; element?: ElementalForce } = {}) {
  const moves = buildTrainingMoves(partner, element);
  return (
    <div className="bg-black/80 backdrop-blur-md border border-cyan-500/30 rounded-2xl p-6 w-80 shadow-[0_0_40px_rgba(6,182,212,0.15)]">
      <h3 className="text-cyan-400 font-black tracking-widest text-sm mb-4 uppercase flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
        Command List
      </h3>
      <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
        {moves.map((move, i) => (
          <div key={i} className="group border-b border-white/5 pb-3 last:border-0">
            <div className="flex justify-between items-start mb-1">
              <span className="text-white font-bold text-xs uppercase tracking-tight">{move.name}</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono border border-white/5">
                {move.command}
              </span>
            </div>
            <p className="text-[10px] text-slate-500 leading-relaxed group-hover:text-slate-300 transition-colors">
              {move.description}
            </p>
            <div className="flex gap-2 mt-1.5">
               <span className={`text-[8px] px-1.5 py-0.5 rounded uppercase font-bold ${
                 move.type === 'ultimate' ? 'bg-amber-500/20 text-amber-400' :
                 move.type === 'heavy' ? 'bg-red-500/20 text-red-400' :
                 'bg-cyan-500/20 text-cyan-400'
               }`}>
                 {move.type}
               </span>
               {move.stamina > 0 && (
                 <span className="text-[8px] text-slate-600 font-mono">STAMINA: {move.stamina}</span>
               )}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[9px] text-slate-600 italic text-center">
        Practice these forms to unlock hidden resonance.
      </p>
    </div>
  );
}
