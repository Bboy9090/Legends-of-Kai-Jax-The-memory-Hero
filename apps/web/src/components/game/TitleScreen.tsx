import React, { useEffect } from 'react';
import { useRunner } from '../../lib/stores/useRunner';
import { useAudio } from '../../lib/stores/useAudio';
import { Settings, UserCheck, Play } from 'lucide-react';
import { BRAND } from '../../lib/brand';
import { CanonFigure, CanonStormSky } from './canon/CanonArt';

function TitleHeroStage() {
  return (
    <div
      className="pointer-events-none absolute bottom-0 right-0 top-[7%] z-[4] hidden w-[58%] min-w-[560px] overflow-hidden lg:block"
      aria-hidden="true"
      data-testid="title-cinematic-hero-stage"
    >
      {/* Kai and Jax back-to-back above Raging City: violet memory on Kai's side, storm blue on Jax's. */}
      <CanonStormSky />
      {/* Three-quarter views: Jax faces left, Kai faces right, so Jax-left / Kai-right reads back-to-back. */}
      <div className="absolute bottom-[10%] left-[18%] h-[60%] w-[38%] rounded-full bg-[radial-gradient(circle,rgba(59,130,246,.26),transparent_64%)] blur-2xl" />
      <div className="absolute bottom-[10%] left-[50%] h-[60%] w-[38%] rounded-full bg-[radial-gradient(circle,rgba(168,85,247,.24),transparent_64%)] blur-2xl" />
      <CanonFigure id="jax" view="three-quarter" eager embers className="absolute bottom-[5%] left-[36%] h-[76%] xl:left-[24%] xl:h-[84%]" />
      <CanonFigure id="kai" view="three-quarter" eager embers className="absolute bottom-[5%] left-[60%] h-[78%] xl:left-[50%] xl:h-[86%]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_68%_40%,rgba(157,78,221,.12),transparent_28%),linear-gradient(90deg,transparent_0%,rgba(2,3,7,.02)_54%,rgba(2,3,7,.16)_100%)]" />
      <div className="absolute inset-x-[8%] bottom-[6%] h-24 rounded-[50%] bg-purple-500/10 blur-3xl" />
    </div>
  );
}

/** Phones/tablet portrait: Jax and Kai back-to-back beneath the logo and the ENTER button. */
function TitleHeroStagePortrait() {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[6%] z-[4] h-[42%] lg:hidden" aria-hidden="true" data-testid="title-portrait-hero-stage">
      <CanonStormSky />
      <div className="absolute bottom-0 left-[6%] h-[80%] w-[48%] rounded-full bg-[radial-gradient(circle,rgba(59,130,246,.26),transparent_64%)] blur-2xl" />
      <div className="absolute bottom-0 right-[6%] h-[80%] w-[48%] rounded-full bg-[radial-gradient(circle,rgba(168,85,247,.24),transparent_64%)] blur-2xl" />
      <CanonFigure id="jax" view="three-quarter" eager embers className="absolute bottom-0 right-[50%] h-[96%] max-w-[49%] translate-x-[6%]" />
      <CanonFigure id="kai" view="three-quarter" eager embers className="absolute bottom-0 left-[50%] h-full max-w-[49%] -translate-x-[6%]" />
    </div>
  );
}

export default function TitleScreen() {
  const { setGameState } = useRunner();
  const { playVictory } = useAudio();

  const handleStart = () => {
    playVictory();
    setGameState('menu');
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      handleStart();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const releaseVersion = import.meta.env.VITE_RELEASE_VERSION || 'dev';
  const releaseSha = (import.meta.env.VITE_RELEASE_SHA || 'local').slice(0, 7);

  return (
    <div
      data-testid="title-screen"
      className="kj-vision-shell kj-vision-city-vignette fixed inset-0 z-50 overflow-hidden select-none"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_73%_22%,rgba(128,58,180,.20),transparent_24%),linear-gradient(180deg,rgba(0,0,0,.04),rgba(0,0,0,.54))]" />
      <div className="absolute right-[9%] top-[12%] h-[56vh] w-[36vw] min-w-[320px] rounded-full bg-[radial-gradient(circle,rgba(185,112,255,.18),rgba(78,24,118,.04)_45%,transparent_72%)] blur-[1px]" />
      <div className="absolute right-[12%] top-[5%] h-[42vh] w-[34vw] rounded-full border border-purple-300/[0.035] bg-[radial-gradient(circle,rgba(196,150,255,.11),rgba(84,39,130,.025)_48%,transparent_72%)] shadow-[0_0_120px_rgba(157,78,221,.09)]" aria-hidden />
      <div className="absolute right-[22%] top-[4%] text-[min(20vw,240px)] leading-none text-purple-200/[0.055] drop-shadow-[0_0_45px_rgba(168,85,247,.18)]" aria-hidden>
        ✦
      </div>

      <TitleHeroStage />
      <TitleHeroStagePortrait />

      <header className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-10">
        <div className="kj-vision-panel px-4 py-2 text-[10px] uppercase tracking-[0.22em] text-[var(--kj-muted)]">
          <span data-testid="title-release-metadata">VER. {releaseVersion} | BUILD {releaseSha}</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setGameState('settings')}
            className="kj-vision-button flex min-h-11 min-w-11 items-center justify-center gap-2 px-4 py-2 text-xs"
            aria-label="Settings — open settings"
          >
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">Settings</span>
          </button>
          <button
            onClick={() => setGameState('save-slots')}
            className="kj-vision-button flex min-h-11 min-w-11 items-center justify-center gap-2 px-4 py-2 text-xs"
            aria-label="Profile — switch profile"
          >
            <UserCheck className="h-4 w-4" />
            <span className="hidden sm:inline">Profile</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 flex h-[calc(100vh-112px)] items-start pt-[6vh] lg:items-center lg:pt-0 px-7 sm:px-12 md:px-[7vw]">
        <section className="max-w-[660px] -translate-y-[3vh] md:max-w-[48vw]">
          <div className="mb-4 flex items-center gap-3 text-[11px] uppercase tracking-[0.48em] text-[var(--kj-gold)]">
            <span className="h-px w-16 bg-[var(--kj-gold-dim)]" />
            Legends of
          </div>

          <h1
            className="kj-vision-title text-[min(17.5vw,clamp(68px,10vw,160px))] font-black leading-[0.78]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            KAI<span className="text-purple-400 drop-shadow-[0_0_16px_rgba(192,132,252,.9)]">✦</span>JAX
          </h1>

          <div className="kj-vision-divider my-5 max-w-xl" />

          <h2 className="kj-vision-subtitle text-[clamp(18px,2.4vw,36px)]">
            The Memory Hero
          </h2>

          <p className="mt-7 max-w-xl text-sm tracking-[0.12em] text-[#d4bd91] sm:text-base">
            {BRAND.shortTagline}
          </p>

          <div className="mt-10 max-w-xl">
            <button
              type="button"
              data-testid="title-begin-button"
              onClick={handleStart}
              className="kj-vision-button group flex min-h-14 w-full items-center justify-between px-6 py-4 text-sm sm:text-base"
              aria-label="Begin Legends of Kai-Jax"
            >
              <span className="flex items-center gap-3">
                <Play className="h-4 w-4 fill-current text-purple-300" aria-hidden />
                Enter the Raging City
              </span>
              <span className="text-[10px] tracking-[0.24em] text-[#9f9180]">ENTER / SPACE</span>
            </button>
          </div>
        </section>
      </main>

      <footer className="absolute bottom-4 left-6 right-6 z-10 flex items-end justify-between text-[10px] uppercase tracking-[0.2em] text-[#8e8578] sm:left-10 sm:right-10">
        <span>Memory is currency. Blood remembers.</span>
        <span>Raging City Saga</span>
      </footer>
    </div>
  );
}
