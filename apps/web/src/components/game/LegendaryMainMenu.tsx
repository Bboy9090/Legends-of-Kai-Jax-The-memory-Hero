import React, { useState, useEffect, useRef } from 'react';
import '../../styles/bronx_grit.css';
import '../../styles/legendary-effects.css';
import { CanonFigure, CanonStormSky } from './canon/CanonArt';
import { useRunner } from '../../lib/stores/useRunner';
import { useAdventure } from '../../lib/stores/useAdventure';
import { ALL_STORY_MISSIONS } from '../../lib/story_missions';


/**
 * ⚡ LEGENDS OF KAI-JAX: THE MEMORY HERO ⚡
 * MEMORY HERO / RAGING CITY MAIN MENU
 *
 * Production goals:
 * - cinematic city-first composition
 * - ornate gold / violet interface hierarchy
 * - controller, keyboard and pointer navigation
 * - real profile/save behavior preserved
 * - no fake loading delay or decorative prototype canvas competing with the approved visual direction
 */

interface MenuItem {
  id: string;
  label: string;
  sublabel?: string;
  icon?: string;
  action: () => void;
  disabled?: boolean;
  legendary?: boolean;
}

const LegendaryMainMenu: React.FC = () => {
  const [selectedIndex, setSelectedIndex] = useState(0); // Continue is the primary Raging City path
  const [compactMenu, setCompactMenu] = useState(() => typeof window !== 'undefined' && window.innerWidth < 1024);
  const menuButtons = useRef<Array<HTMLButtonElement | null>>([]);
  const profileChange = useRef<HTMLButtonElement>(null);
  const profileDialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 1023px)');
    const sync = () => setCompactMenu(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  const [memoryShards, setMemoryShards] = useState<Array<{
    id: number;
    x: number;
    y: number;
    size: number;
    color: string;
    delay: number;
    type: 'velocity' | 'shield' | 'ghost';
  }>>([]);
  const [showProfileSelect, setShowProfileSelect] = useState(false);

  const profiles = useRunner((s) => s.profiles);
  const activeProfileIndex = useRunner((s) => s.activeProfileIndex);
  const switchProfile = useRunner((s) => s.switchProfile);
  const setGameState = useRunner((s) => s.setGameState);
  const setTrainingSession = useRunner((s) => s.setTrainingSession);

  // Safety guard for hydration
  if (!profiles || !profiles.length) {
    return <div className="bg-[#050508] w-full h-screen flex items-center justify-center text-white/20 font-mono">HYDRATING ARCHIVE...</div>;
  }


  const profile = profiles[activeProfileIndex];
  const hasProgress =
    profile.completedStoryMissionIds.length > 0 ||
    profile.campaignCompletedNodes.length > 0 ||
    profile.totalScore > 0;

  // Required Main Menu items
  const menuItems: MenuItem[] = [
    {
      id: 'continue',
      label: 'CONTINUE',
      sublabel: hasProgress ? 'Open the campaign map' : 'Open the story hub',
      action: () => {
        setGameState(hasProgress ? 'campaign-map' : 'story-hub');
      },
      legendary: true
    },
    {
      id: 'story',
      label: 'STORY',
      sublabel: 'The Raging City Campaign Map',
      action: () => setGameState('story-hub')
    },
    {
      id: 'missions',
      label: 'MISSIONS',
      sublabel: 'Browse the legacy 15-mission adventure',
      action: () => setGameState('campaign-map')
    },
    {
      id: 'training',
      label: 'TRAINING',
      sublabel: 'Practice moves & combos',
      action: () => {
        const characterId = useRunner.getState().selectedCharacter || 'kai-jax';
        useAdventure.getState().initAdventure(characterId, null, 'open-world');
        setTrainingSession(true);
        setGameState('adventure');
      }
    },
    {
      id: 'versus',
      label: 'COMBAT ARENA',
      sublabel: '1v1 Versus battle mode',
      action: () => setGameState('versus-select')
    },
    {
      id: 'codex',
      label: 'LEGENDS ARCHIVE',
      sublabel: 'Lore, Factions & Codex',
      action: () => setGameState('lore-hub')
    },
    {
      id: 'customize',
      label: 'CUSTOMIZE',
      sublabel: 'Character outfits & variants',
      action: () => setGameState('customization')
    },
    {
      id: 'options',
      label: 'OPTIONS',
      sublabel: 'Audio, Video & Controls',
      action: () => setGameState('settings')
    },
    {
      id: 'abilities',
      label: 'EXTRAS',
      sublabel: 'Combat ability reference',
      action: () => setGameState('abilities')
    },
    {
      id: 'credits',
      label: 'CREDITS',
      sublabel: 'Development team',
      action: () => setGameState('credits')
    },
    {
      id: 'quit',
      label: 'EXIT GAME',
      sublabel: 'Exit to title screen',
      action: () => setGameState('title')
    },
  ];

  // Profile selection has its own focus scope. Escape restores the opener.
  useEffect(() => {
    if (showProfileSelect) profileDialog.current?.querySelector('button')?.focus();
  }, [showProfileSelect]);

  // Keyboard navigation. Native activation of focused buttons and links takes
  // precedence over the global menu shortcut (especially profile and legal links).
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showProfileSelect || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target instanceof HTMLElement ? e.target : null;
      const focusedMenuIndex = menuButtons.current.findIndex(button => button === target);
      if (target?.closest('button, a, input, select, textarea, [contenteditable]') && focusedMenuIndex < 0) return;
      if ((e.key === 'Enter' || e.key === ' ') && focusedMenuIndex >= 0) return;
      const moveFocus = (index: number) => {
        menuButtons.current[index]?.focus({ preventScroll: true });
        menuButtons.current[index]?.scrollIntoView({ block: 'nearest' });
      };
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        const next = (selectedIndex - 1 + menuItems.length) % menuItems.length;
        setSelectedIndex(next);
        moveFocus(next);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        const next = (selectedIndex + 1) % menuItems.length;
        setSelectedIndex(next);
        moveFocus(next);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const item = menuItems[selectedIndex];
        if (item && !item.disabled) {
          item.action();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndex, menuItems, showProfileSelect]);

  const renderProfileSelect = () => (
    <div ref={profileDialog} role="dialog" aria-modal="true" aria-labelledby="profile-dialog-title"
      className="kj-profile-dialog fixed inset-0 z-[100] overflow-y-auto bg-black/95 backdrop-blur-xl"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault(); setShowProfileSelect(false); profileChange.current?.focus(); return;
        }
        if (e.key !== 'Tab') return;
        const buttons = Array.from(e.currentTarget.querySelectorAll('button'));
        const first = buttons[0], last = buttons[buttons.length - 1];
        if (e.shiftKey && document.activeElement === first) {e.preventDefault(); last?.focus();}
        else if (!e.shiftKey && document.activeElement === last) {e.preventDefault(); first?.focus();}
      }}>
      <div className="kj-profile-content mx-auto max-w-4xl w-full p-5 sm:p-8">
        <h3 id="profile-dialog-title" className="text-god-tier text-3xl mb-8 text-center">SELECT MEMORY PROFILE</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {profiles.map((profile, i) => (
            <button
              key={i}
              onClick={() => {
                switchProfile(i);
                setShowProfileSelect(false);
                setGameState('story-hub');
              }}
              className={`group relative p-6 rounded-xl border-2 transition-all hover:scale-105 ${
                i === activeProfileIndex ? 'border-legendary-gold bg-legendary-gold/10' : 'border-white/10 bg-white/5'
              }`}
            >
              <div className="text-xs font-mono mb-2 opacity-50 uppercase">Slot 0{i + 1}</div>
              <div className="text-2xl font-black mb-4 group-hover:text-legendary-cyan">
                {profile.totalScore > 0 ? `LEVEL ${Math.floor(profile.totalScore / 1000) + 1}` : 'EMPTY ECHO'}
              </div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Story: {profile.completedStoryMissionIds.length} / {ALL_STORY_MISSIONS.length}
              </div>
              <div className="mt-4 pt-4 border-t border-white/10 text-xs text-legendary-gold opacity-0 group-hover:opacity-100 transition-opacity">
                LOAD MEMORY →
              </div>
            </button>
          ))}
        </div>
        <button 
          onClick={() => {setShowProfileSelect(false); profileChange.current?.focus();}}
          className="mt-12 block mx-auto text-xs uppercase tracking-[0.4em] opacity-50 hover:opacity-100 transition-opacity"
        >
          [ ESCAPE TO MENU ]
        </button>
      </div>
    </div>
  );


  return (
    <div data-testid="main-menu" className="kj-vision-shell kj-vision-city-vignette kj-safe-screen relative h-[100dvh] w-full overflow-y-auto sm:overflow-hidden">
      {showProfileSelect && renderProfileSelect()}
      
      {!compactMenu && (
        <div className="pointer-events-none absolute inset-y-0 right-0 z-[2] w-[58%] overflow-hidden" aria-hidden="true">
          {/* Kai and Jax overlooking Raging City (back views), distant lightning over the skyline. */}
          <CanonStormSky />
          <CanonFigure id="kai" view="back" embers className="absolute bottom-[3%] right-[33%] h-[70%]" />
          <CanonFigure id="jax" view="back" embers className="absolute bottom-[3%] right-[12%] h-[68%]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_72%_42%,rgba(157,78,221,.16),transparent_28%),linear-gradient(90deg,rgba(2,3,7,.92),rgba(2,3,7,.08)_50%,rgba(2,3,7,.3))]" />
          <div className="kj-vision-panel absolute right-[4%] top-[9%] w-[min(360px,32vw)] p-4 text-left">
            <div className="text-[9px] uppercase tracking-[0.28em] text-[#a58a61]">Chapter I · Ashblock Heights</div>
            <div className="mt-2 text-base uppercase tracking-[0.12em] text-[#efe3cc]">The City Bites Back</div>
            <div className="mt-1 text-[10px] uppercase tracking-[0.16em] text-purple-300/80">Current Form · Kai-Jax</div>
            <div className="mt-3 flex items-center gap-3 text-[9px] uppercase tracking-[0.16em] text-[#817666]">
              <span className="text-[#c69b55]">Memory Hero</span>
              <span>•</span>
              <span>Raging City</span>
            </div>
          </div>
        </div>
      )}

      {compactMenu && (
        /* Phones/tablets: the menu list fills the screen, so the brothers sit behind it as a dimmed,
           fixed backdrop (never above the buttons; menu panels keep their own backgrounds). */
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[1] h-[56%] overflow-hidden opacity-45" aria-hidden="true" data-testid="menu-portrait-hero-stage">
          <CanonFigure id="kai" view="back" aura={false} className="absolute bottom-0 right-[30%] h-[92%] max-w-[46%]" />
          <CanonFigure id="jax" view="back" aura={false} className="absolute bottom-0 right-[2%] h-[90%] max-w-[44%]" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(3,4,8,.65),rgba(3,4,8,.1)_40%,rgba(3,4,8,.35))]" />
        </div>
      )}

      {/* Main Content */}
      <div className="kj-menu-content relative z-10 flex min-h-full w-full max-w-[760px] flex-col items-start gap-4 px-4 pb-6 pt-2 sm:h-full sm:justify-between sm:p-8 lg:w-[46%] lg:min-w-[650px] lg:p-12">
        
        {/* Logo - Top Center with Legendary Effects */}
        <div className="kj-menu-heading w-full text-left sm:mt-8 lg:mt-10">
          <h1 
            className="kj-vision-title mb-2 max-w-full text-[clamp(1.15rem,5.1vw,2.15rem)] leading-[0.92] tracking-[0.06em] sm:text-5xl sm:leading-none sm:tracking-[0.13em] lg:text-7xl"
          >
            LEGENDS OF KAI-JAX
          </h1>
          <h2 className="font-bold mb-3 text-[clamp(0.85rem,4vw,1.25rem)] tracking-[0.18em] text-white sm:text-2xl lg:text-4xl">
            THE MEMORY HERO
          </h2>
          <div className="kj-menu-tagline mt-3 flex max-w-[680px] items-center gap-2 sm:mt-6 sm:gap-3">
            <div className="hidden h-0.5 w-12 bg-gradient-to-r from-transparent via-legendary-gold to-transparent sm:block lg:w-24" />
            <div className="flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-legendary-purple animate-pulse" />
              <span className="w-2 h-2 rounded-full bg-legendary-cyan animate-pulse" style={{ animationDelay: '0.2s' }} />
              <span className="w-2 h-2 rounded-full bg-legendary-gold animate-pulse" style={{ animationDelay: '0.4s' }} />
            </div>
            <p className="max-w-[30rem] text-[9px] font-bold uppercase leading-relaxed tracking-[0.18em] text-legendary-gold sm:text-xs sm:tracking-[0.3em] lg:text-sm">
              FORGED IN THE RAGING CITY. CROWNED BY MEMORY.
            </p>
            <div className="hidden sm:flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-legendary-gold animate-pulse" style={{ animationDelay: '0.4s' }} />
              <span className="w-2 h-2 rounded-full bg-legendary-cyan animate-pulse" style={{ animationDelay: '0.2s' }} />
              <span className="w-2 h-2 rounded-full bg-legendary-purple animate-pulse" />
            </div>
            <div className="hidden h-0.5 w-12 bg-gradient-to-r from-transparent via-legendary-gold to-transparent sm:block lg:w-24" />
          </div>

          {/* Profile Quick Switcher */}
          <div className="kj-menu-profile kj-vision-panel mt-3 flex w-full max-w-md flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 sm:mt-4 sm:inline-flex sm:w-auto sm:px-4">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Active Profile:</span>
            <button 
              ref={profileChange} onClick={() => setShowProfileSelect(true)} aria-haspopup="dialog"
              className="min-h-11 text-xs font-bold text-cyan-400 hover:text-white transition-colors flex items-center gap-2"
            >
              SLOT 0{activeProfileIndex + 1} • {profiles[activeProfileIndex].totalScore > 0 ? `LVL ${Math.floor(profiles[activeProfileIndex].totalScore / 1000) + 1}` : 'EMPTY'}
              <span className="text-slate-600">[CHANGE]</span>
            </button>
          </div>
        </div>

        {/* Menu Items - Center Vertical */}
        <div className="kj-menu-actions kj-vision-panel flex w-full max-w-md flex-col gap-0.5 p-1.5 sm:mb-10 sm:gap-1 sm:p-2 lg:mb-16">
          {menuItems.map((item, index) => {
            const isSelected = index === selectedIndex;

            return (
              <button
                key={item.id}
                ref={(element) => {menuButtons.current[index] = element;}}
                data-menu-action={item.id}
                onFocus={() => setSelectedIndex(index)}
                onClick={() => !item.disabled && item.action()}
                onMouseEnter={() => !item.disabled && setSelectedIndex(index)}
                disabled={item.disabled}
                className={`kj-vision-button relative w-full px-3 py-2 text-left group sm:px-5 sm:py-3 ${item.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                data-active={isSelected}
              >
                {/* Selection indicator */}
                {isSelected && (
                  <div 
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r"
                    style={{
                      background: item.legendary 
                        ? 'linear-gradient(180deg, #ffd700, #00d9ff)'
                        : '#00d9ff',
                      boxShadow: item.legendary
                        ? '0 0 10px rgba(255, 215, 0, 0.8)'
                        : '0 0 10px rgba(0, 217, 255, 0.8)',
                    }}
                  />
                )}
                
                <div className="flex items-center justify-between">
                  <div>
                    <span
                      className="text-sm font-bold uppercase tracking-[0.08em] sm:text-base sm:tracking-wider lg:text-lg"
                      style={{
                        color: item.legendary && isSelected ? '#ffd700' : '#ffffff',
                        textShadow: item.legendary && isSelected
                          ? '0 0 10px rgba(255, 215, 0, 0.5)'
                          : '0 1px 3px rgba(0, 0, 0, 0.9)',
                      }}
                    >
                      {item.label}
                    </span>
                    {item.sublabel && (
                      <p className="mt-0.5 text-[10px] leading-tight tracking-wide sm:text-xs" style={{ color: '#cbd5e1', textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}>
                        {item.sublabel}
                      </p>
                    )}
                  </div>
                  
                  {isSelected && (
                    <div 
                      className="kj-menu-arrow text-xl lg:text-2xl"
                      style={{
                        color: item.legendary ? '#ffd700' : '#00d9ff',
                      }}
                    >
                      →
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="kj-menu-footer mt-4 block text-center sm:mb-6 lg:mb-8">
          <p className="text-mono-small text-neutral-600 uppercase tracking-[0.2em] text-xs">
            WE TAKE. WE HOLD. WE HUNT. THIS IS OUR CITY.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 mt-3 sm:gap-6 sm:mt-4">
            <a
              href="/privacy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-neutral-400 hover:text-white transition-colors text-[11px] uppercase tracking-widest"
            >
              Privacy Policy
            </a>
            <a
              href="/terms.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-neutral-400 hover:text-white transition-colors text-[11px] uppercase tracking-widest"
            >
              Terms of Service
            </a>
            <a
              href="mailto:support@bluephoenixstudios.com"
              className="text-neutral-400 hover:text-white transition-colors text-[11px] uppercase tracking-widest"
            >
              Support
            </a>
          </div>
          <p className="text-neutral-700 text-[10px] mt-3 uppercase tracking-widest">
            THE MEMORY HERO — RELEASE VISION
          </p>
        </div>
      </div>

      {/* Grit Filter Overlay */}
      <div className="grit-filter" style={{ zIndex: 50 }} />

      {/* Controls hint */}
      <div className="kj-menu-hint absolute bottom-4 right-4 z-40 hidden sm:block">
        <div className="bg-neutral-900/50 backdrop-blur-sm rounded px-3 py-1.5 border border-white/10">
          <p className="text-neutral-500 text-xs">
            ↑↓ Navigate • Enter Select
          </p>
        </div>
      </div>
    </div>
  );
};

export default LegendaryMainMenu;
