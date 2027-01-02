import React, { useMemo } from 'react';
import { ArrowLeft, LockKeyhole } from 'lucide-react';
import { CanonFigure, type CanonId, type CanonView } from './canon/CanonArt';
import { useRunner } from '../../lib/stores/useRunner';

type LegendCard = {
  id: string;
  name: string;
  subtitle: string;
  role: string;
  accent: string;
  locked?: boolean;
  mentor?: boolean;
  traits: string[];
  /** Canon cut-out from the approved 2026-11-28 turnarounds. */
  canon: CanonId;
  canonView?: CanonView;
};

const LEGENDS: LegendCard[] = [
  {
    id: 'boryn',
    name: 'BORYN',
    subtitle: 'THE SHIELD',
    role: 'FATHER · IN MEMORY',
    accent: '#d97732',
    canon: 'boryn',
    locked: true,
    mentor: true,
    traits: ['Protection', 'Blood Memory', 'Legacy'],
  },
  {
    id: 'kai',
    name: 'KAI',
    subtitle: 'MEMORY-WEB HEIR',
    role: 'PLAYABLE LEGEND',
    accent: '#c76cff',
    canon: 'kai',
    traits: ['Memory-Web', 'Venom Strike', 'Rescue Utility'],
  },
  {
    id: 'jax',
    name: 'JAX',
    subtitle: 'STORM FANG',
    role: 'PLAYABLE LEGEND',
    accent: '#5aaeff',
    canon: 'jax',
    traits: ['Storm Pressure', 'Speed', 'Disrupt'],
  },
  {
    id: 'kai-jax',
    name: 'KAI-JAX',
    subtitle: 'MEMORY HERO',
    role: 'PLAYABLE LEGEND',
    accent: '#efc76d',
    canon: 'kaijax',
    canonView: 'three-quarter',
    traits: ['Memory Form', 'Memory Resistance', 'Synergy'],
  },
  {
    id: 'borax',
    name: 'BORAX',
    subtitle: 'THE RETURNING FANG',
    role: 'SECOND FATHER',
    accent: '#9dc6ff',
    canon: 'borax',
    locked: true,
    mentor: true,
    traits: ['Discipline', 'Mentorship', 'Authority'],
  },
];

export default function LegendSelectScreen() {
  const selectedCharacter = useRunner((s) => s.selectedCharacter);
  const setCharacter = useRunner((s) => s.setCharacter);
  const setGameState = useRunner((s) => s.setGameState);

  const active = useMemo(
    () => LEGENDS.find((legend) => legend.id === selectedCharacter)
      ?? LEGENDS.find((legend) => legend.id === 'kai-jax')!,
    [selectedCharacter],
  );

  const confirm = () => {
    if (active.locked) return;
    setCharacter(active.id);
    setGameState('mission-select');
  };

  return (
    <div data-layout="legend-select" className="kj-vision-shell kj-safe-screen fixed inset-0 z-50 flex h-[100dvh] flex-col overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(2,3,7,.28),rgba(2,3,7,.72)),url('/models/ruined_city_bg.jpg')] bg-cover bg-center" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_24%,rgba(157,78,221,.18),transparent_32%),linear-gradient(90deg,rgba(0,0,0,.72),transparent_28%,transparent_72%,rgba(0,0,0,.72))]" />

      <header className="kj-legend-header relative z-10 grid grid-cols-[auto_1fr] items-start gap-3 border-b border-[#7d6136]/55 px-3 pb-3 pt-1 sm:flex sm:items-center sm:justify-between sm:px-8 sm:py-4">
        <button
          type="button"
          onClick={() => setGameState('story-hub')}
          className="kj-vision-button kj-touch-target flex items-center gap-1.5 px-3 py-2 text-[9px] sm:gap-2 sm:px-4 sm:text-[10px]"
        >
          <ArrowLeft className="h-4 w-4" />
          Story Hub
        </button>

        <div className="min-w-0 text-center">
          <div className="text-[8px] uppercase tracking-[0.28em] text-[#9f8762] sm:text-[10px] sm:tracking-[0.45em]">Adventure Mode</div>
          <h1 className="kj-vision-title mt-1 text-[clamp(1.45rem,7vw,2.2rem)] leading-none tracking-[0.08em] sm:text-5xl sm:tracking-[0.13em]">Character Select</h1>
          <div className="kj-vision-subtitle mt-1 text-[8px] leading-snug tracking-[0.18em] sm:mt-2 sm:text-xs sm:tracking-[0.32em]">Choose Your Hero · The Raging City Awaits</div>
        </div>

        <div className="hidden text-right text-[9px] uppercase tracking-[0.24em] text-[#8b806f] sm:block">
          <div>Story Mode</div>
          <div className="mt-1 text-[#c8af82]">Memory Hero</div>
        </div>
      </header>

      <main className="kj-legend-main relative z-10 flex min-h-0 flex-1 flex-col px-3 pb-24 pt-3 sm:h-[calc(100vh-152px)] sm:px-6 sm:py-4">
        <div className="kj-mobile-legend-strip mx-auto flex h-full w-full max-w-[1540px] snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden pb-2 sm:grid sm:snap-none sm:grid-cols-[minmax(105px,.58fr)_repeat(3,minmax(0,1fr))_minmax(105px,.58fr)] sm:overflow-visible sm:pb-0 lg:gap-4">
          {LEGENDS.map((legend) => {
            const selected = legend.id === active.id;
            return (
              <button
                key={legend.id}
                type="button"
                disabled={legend.locked}
                onClick={() => setCharacter(legend.id)}
                aria-pressed={selected}
                className={
                  'group relative flex w-[72vw] max-w-[290px] shrink-0 snap-center flex-col overflow-hidden border bg-black/55 text-left transition sm:w-auto sm:max-w-none sm:shrink sm:snap-align-none ' +
                  (legend.locked
                    ? 'cursor-default opacity-72'
                    : 'hover:-translate-y-1 hover:bg-black/70')
                }
                style={{
                  borderColor: selected ? legend.accent : 'rgba(122,96,53,.52)',
                  boxShadow: selected ? `0 0 32px ${legend.accent}44, inset 0 0 40px ${legend.accent}12` : 'none',
                }}
              >
                <div
                  className="relative min-h-0 flex-1 overflow-hidden"
                  style={{
                    background: `
                      radial-gradient(circle at 50% 30%, ${legend.accent}30, transparent 38%),
                      linear-gradient(180deg, rgba(2,3,7,.18), rgba(2,3,7,.34) 48%, rgba(2,3,7,.9)),
                      url('/models/ruined_city_bg.jpg') center/cover
                    `,
                  }}
                >
                  <CanonFigure
                    id={legend.canon}
                    view={legend.canonView ?? 'front'}
                    eager
                    embers={selected}
                    className={
                      'absolute bottom-[3%] left-1/2 h-[92%] max-w-[96%] -translate-x-1/2 ' +
                      (legend.locked ? 'opacity-60 saturate-[.7]' : '')
                    }
                  />
                  <div className="absolute inset-x-0 bottom-0 h-[22%] bg-[linear-gradient(180deg,transparent,rgba(0,0,0,.9))]" />

                  {legend.locked ? (
                    <div className="absolute left-1/2 top-[54%] flex -translate-x-1/2 items-center gap-2 border border-[#9d835b]/50 bg-black/75 px-3 py-1.5 text-[9px] uppercase tracking-[0.22em] text-[#b7a17d]">
                      <LockKeyhole className="h-3 w-3" />
                      {legend.id === "borax" ? "Campaign locked" : "Story Mentor"}
                    </div>
                  ) : null}
                </div>

                <div className="kj-legend-card-details relative border-t border-[#735c39]/45 bg-[linear-gradient(180deg,rgba(10,10,14,.96),rgba(3,4,7,.99))] p-3 sm:p-4">
                  <div className="text-[8px] uppercase tracking-[0.24em] text-[#817665]">{legend.role}</div>
                  <div className="mt-1 text-[clamp(17px,2vw,30px)] tracking-[0.12em] text-[#efe5cf]">{legend.name}</div>
                  <div className="mt-1 text-[8px] uppercase tracking-[0.18em]" style={{ color: legend.accent }}>{legend.subtitle}</div>

                  <div className="mt-2 space-y-1 border-t border-white/5 pt-2 sm:mt-4 sm:space-y-1.5 sm:pt-3">
                    {legend.traits.map((trait) => (
                      <div key={trait} className="flex items-center gap-2 text-[8px] uppercase tracking-[0.12em] text-[#9a9081]">
                        <span className="text-[10px]" style={{ color: legend.accent }}>✦</span>
                        <span>{trait}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="kj-legend-actions fixed inset-x-3 bottom-[max(calc(env(safe-area-inset-bottom)+64px),72px)] z-40 mx-auto flex max-w-[900px] items-center justify-between gap-2 border border-[#735c39]/70 bg-[#05070bf2] p-2 shadow-[0_-10px_30px_rgba(0,0,0,.55)] backdrop-blur-md sm:static sm:mt-3 sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:backdrop-blur-none">
          <button
            type="button"
            onClick={() => setGameState('story-hub')}
            className="kj-vision-button kj-touch-target min-w-0 flex-1 px-4 py-2.5 text-[10px] sm:min-w-36 sm:flex-none sm:px-6 sm:py-3 sm:text-xs"
          >
            Back
          </button>

          <div className="hidden text-center text-[9px] uppercase tracking-[0.25em] text-[#8f806b] md:block">
            Selected · <span style={{ color: active.accent }}>{active.name}</span>
          </div>

          <button
            type="button"
            disabled={active.locked}
            onClick={confirm}
            data-testid="legend-select-confirm"
            aria-label={`Confirm ${active.name} and continue to missions`}
            className="kj-vision-button kj-touch-target min-w-0 flex-[1.4] px-4 py-2.5 text-[10px] disabled:cursor-not-allowed disabled:opacity-40 sm:min-w-44 sm:flex-none sm:px-8 sm:py-3 sm:text-xs"
            style={{ borderColor: active.locked ? undefined : active.accent }}
          >
            Confirm Legend
          </button>
        </div>
      </main>
    </div>
  );
}
