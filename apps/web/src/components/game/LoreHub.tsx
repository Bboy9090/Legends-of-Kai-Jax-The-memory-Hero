import { useEffect, useRef, useState } from "react";
import "./LoreHub.css";
import { useRunner } from "../../lib/stores/useRunner";
import { Star, Zap, Swords, BookOpen, Skull, ChevronRight, ScrollText } from "../ui/icons";
import MoveListOverlay from "./MoveListOverlay";
import { CANON_TURNAROUNDS, canonArtSrc } from "./canon/CanonArt";

// Canon Kai-Jax (three-quarter view shows all three tails). See canon/CanonArt.tsx.
const HERO_IMAGE = canonArtSrc("kaijax", "three-quarter");

// A failed character image must never masquerade as branded or alternate art.
type ArchiveArtProps = {
  src?: string;
  alt: string;
  className: string;
  style?: React.CSSProperties;
  decorative?: boolean;
};
function ArchiveArt(props: ArchiveArtProps) {
  return <ArchiveArtImage key={props.src ?? "missing"} {...props} />;
}
function ArchiveArtImage({ src, alt, className, style, decorative }: ArchiveArtProps) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return <img src={src} alt={decorative ? "" : alt} className={className}
      style={style} onError={() => setFailed(true)} />;
  }
  // A purely decorative hero background can be omitted. Identity-bearing
  // portraits and gallery art carry an explicit, readable unavailable state.
  if (decorative) return null;
  return <div role="img" aria-label={`${alt} — artwork unavailable`} data-archive-art-unavailable
    className="w-full h-full flex flex-col gap-1 items-center justify-start bg-[#111827] text-slate-200 p-3 text-center">
    <span className="text-2xl font-black">{alt}</span>
    <span className="text-sm text-slate-300">Artwork unavailable</span>
  </div>;
}

interface TailData {
  id: number;
  name: string;
  element: string;
  color: string;
  description: string;
  signatureMove: string;
  primaryUse: string;
}

const TAILS: TailData[] = [
  { id: 1, name: "Bloodward", element: "Bloodward", color: "#FF3B30", description: "Kai's protective current: instinct, blood-memory, connection, and the refusal to abandon family.", signatureMove: "Bloodward Guard", primaryUse: "Protection" },
  { id: 2, name: "Storm Current", element: "Storm Current", color: "#64D2FF", description: "Jax's storm current: speed, pressure, displacement, and the force that breaks false systems.", signatureMove: "Storm Break", primaryUse: "Mobility" },
  { id: 3, name: "Memory Weave", element: "Memory Weave", color: "#FFD700", description: "Kai-Jax's own strand: independent memory, shared responsibility, and the third voice that belongs to neither brother.", signatureMove: "Memory Weave", primaryUse: "Synthesis" },
];

interface CharacterData {
  id: string;
  name: string;
  title: string;
  description: string;
  color: string;
  image: string;
  abilities: string[];
}

const CHARACTERS: CharacterData[] = [
  {
    id: "kai",
    name: "KAI",
    title: "The Bloodward Brother",
    description: "Kai is a distinct person within the shared body: instinctive, protective, connective, and tied to blood-memory.",
    color: "#FF3B30",
    image: canonArtSrc("kai"),
    abilities: ["Bloodward", "Web Mother Blood", "Memory Sense", "Protective Instinct"],
  },
  {
    id: "jax",
    name: "JAX",
    title: "The Storm Brother",
    description: "Jax is a distinct person within the shared body: precise, fast, storm-charged, and built to expose and break false systems.",
    color: "#64D2FF",
    image: canonArtSrc("jax"),
    abilities: ["Storm Current", "Storm Fang", "Displacement", "Pressure Control"],
  },
  {
    id: "kaijax",
    name: "KAI-JAX",
    title: "The Memory Hero",
    description: "Kai-Jax is the independent third person who shares one physical body with Kai and Jax. He is not a costume, power-up, or ownership claim.",
    color: "#2E2EFE",
    image: HERO_IMAGE,
    abilities: ["Memory Weave", "Shared Synthesis", "Independent Will", "Three-Voice Accord"],
  },
  {
    id: "boryn",
    name: "BORYN",
    title: "The Shield-Father",
    description: "The warm ember-orange father who raised and protected the brothers. Boryn's death is permanent; his memory remains a guide, never a resurrection.",
    color: "#FFD60A",
    image: canonArtSrc("boryn"),
    abilities: ["Beast Strength", "Guardian Instinct", "Pack Command", "Iron Hide"],
  },
  {
    id: "borax",
    name: "BORAX",
    title: "The Returning Fang",
    description: "Boryn's sworn brother, a Sabertooth lion trained beside him under Vharok, the Elder Fang. In Bloodward, Borax appears through myth, ancestral memories, flashbacks and Boryn's stories; he is alive, not a ghost or an active campaign mentor. Boryn's final telepathic call summons him to return and finish training Kai and Jax. In Storm Ronin: The Age of Law he becomes their chosen second father without replacing Boryn.",
    color: "#BF5AF2",
    image: canonArtSrc("borax"),
    abilities: ["Absolute Authority", "Armor Break", "Mentor's Eye", "Apex Strike"],
  },
];

// Approved 2026-11-28 canon turnaround sheets. The pre-canon wolf/fox lore paintings
// (public/images/lore/*.png) stay in the repo for history but are no longer shown.
const GALLERY_IMAGES = CANON_TURNAROUNDS;

const STORY_ACTS = [
  { act: 1, title: "The Awakening", subtitle: "The Memory Hero answers the first breach", region: "Cross Point / Bronx Sectors", color: "#FF3B30", narrative: "Kai-Jax awakens into a city under Rift pressure while Kai, Jax, and Kai-Jax remain distinct voices within one physical body. The first missions establish survival, memory, and the cost of protecting others.", bossTest: "Can three people share one body without erasing one another?" },
  { act: 2, title: "Fractured Light", subtitle: "Ashblock falls under Void pressure", region: "Ashblock / Rift Frontier", color: "#64D2FF", narrative: "The fight moves through Ashblock and the Memory Well. The three strands—Bloodward, Storm Current, and Memory Weave—become the visual language of cooperation without collapsing identity.", bossTest: "Can unity survive disagreement?" },
  { act: 3, title: "Unity's Dawn", subtitle: "The counter-attack reaches the Rift Citadel", region: "Rift Citadel / Ashen Expanse", color: "#BF5AF2", narrative: "Kai-Jax carries the conflict to the Citadel while the internal voices remain separate and accountable. Victory is framed as coordination and memory, not sovereign transformation.", bossTest: "Can power end a war without becoming a throne?" },
];

function Gamepad2Icon({ className, size = 24 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <line x1="6" y1="11" x2="10" y2="11" /><line x1="8" y1="9" x2="8" y2="13" />
      <line x1="15" y1="12" x2="15.01" y2="12" /><line x1="18" y1="10" x2="18.01" y2="10" />
      <path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1.11 0 2.08-.474 2.844-1.277l1.426-1.496A3.97 3.97 0 0 1 12 15c1.07 0 2.06.42 2.73 1.227l1.426 1.496C16.92 18.526 17.89 19 19 19a3 3 0 0 0 3-3c0-1.544-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z" />
    </svg>
  );
}

function FlameIcon({ className, size = 24 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
    </svg>
  );
}

function ShieldIcon({ className, size = 24 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

function WindIcon({ className, size = 24 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
      <path d="M9.6 4.6A2 2 0 1 1 11 8H2" />
      <path d="M12.6 19.4A2 2 0 1 0 14 16H2" />
    </svg>
  );
}

function DropletIcon({ className, size = 24 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z" />
    </svg>
  );
}

function LeafIcon({ className, size = 24 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M11 20A7 7 0 0 1 9.8 6.9C15.5 4.9 17 3.5 19 2c1 2 2 4.5 2 8 0 5.5-4.78 10-10 10z" />
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
    </svg>
  );
}

function SunIcon({ className, size = 24 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
}

function MenuIcon({ className, size = 24 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <line x1="4" x2="20" y1="12" y2="12" /><line x1="4" x2="20" y1="6" y2="6" /><line x1="4" x2="20" y1="18" y2="18" />
    </svg>
  );
}

function XIcon({ className, size = 24 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M18 6 6 18" /><path d="m6 6 12 12" />
    </svg>
  );
}

const ELEMENT_ICONS: Record<string, React.ComponentType<{className?: string; size?: number}>> = {
  Bloodward: ShieldIcon,
  "Storm Current": Zap,
  "Memory Weave": Star,
};

type Section = "home" | "characters" | "tails" | "story" | "combat" | "shards";

/** Player-facing labels. "tails" stays the internal id; Kai-Jax has exactly three tails. */
const SECTION_LABELS: Record<Section, string> = { home: "Home", characters: "Characters", tails: "Three Tails", story: "Story", combat: "Combat", shards: "Shards" };
const SECTIONS = Object.keys(SECTION_LABELS) as Section[];

const particles = Array.from({ length: 20 }, (_, i) => ({
  left: `${(i * 17 + 13) % 100}%`,
  delay: `${(i * 0.7) % 15}s`,
  color: ["#FF3B30", "#FFD60A", "#64D2FF", "#BF5AF2", "#2E2EFE"][i % 5],
}));

export default function LoreHub() {
  const [section, setSection] = useState<Section>("home");
  const [mobileOpen, setMobileOpen] = useState(false);
  const screen = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLElement>(null);
  const sectionToggle = useRef<HTMLButtonElement>(null);
  const focusOnSectionChange = useRef(false);
  const setGameState = useRunner((state) => state.setGameState);

  const focusContent = () => {
    if (screen.current) screen.current.scrollTop = 0;
    content.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (focusOnSectionChange.current) {
      focusOnSectionChange.current = false;
      focusContent();
    }
  }, [section]);

  const navigateTo = (next: Section) => {
    setMobileOpen(false);
    if (section === next) {
      focusContent();
    } else {
      focusOnSectionChange.current = true;
      setSection(next);
    }
  };

  const handlePlayGame = () => setGameState("menu");

  return (
    <div ref={screen} className="kj-lorehub kj-safe-screen" data-testid="lorehub-screen" style={{ background: "linear-gradient(to bottom, #050510, #0a0a1a, #050510)" }}>
      {particles.map((p, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="kj-lorehub-particle fixed w-1 h-1 rounded-full opacity-30 animate-pulse pointer-events-none"
          style={{ left: p.left, top: "-10px", backgroundColor: p.color, animationDelay: p.delay, animationDuration: "3s" }}
        />
      ))}

      <header className="kj-lorehub-header" data-testid="lorehub-header">
        <nav className="kj-lorehub-nav" aria-label="Legends Archive sections" onKeyDown={(event) => {
          if (event.key === "Escape" && mobileOpen) {
            event.preventDefault();
            setMobileOpen(false);
            sectionToggle.current?.focus();
          }
        }}>
          <div className="kj-lorehub-brand flex items-center gap-2">
            <span aria-hidden="true" className="w-8 h-8 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(46,46,254,0.2)", border: "1px solid rgba(46,46,254,0.5)" }}>
              <Star className="w-4 h-4 text-blue-400" />
            </span>
            <span className="font-black text-sm tracking-tight uppercase text-white whitespace-nowrap">KAI-JAX</span>
          </div>

          <button
            ref={sectionToggle}
            type="button"
            className="kj-lorehub-section-toggle"
            aria-label={mobileOpen ? "Close archive sections" : "Open archive sections"}
            aria-expanded={mobileOpen}
            aria-controls="lorehub-sections"
            onClick={() => setMobileOpen((open) => !open)}
          >
            <span aria-hidden="true">{mobileOpen ? <XIcon size={19} /> : <MenuIcon size={19} />}</span>
            <span>Sections</span>
          </button>

          <div className="kj-lorehub-section-nav" id="lorehub-sections" data-open={mobileOpen}>
            {SECTIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => navigateTo(item)}
                aria-current={section === item ? "page" : undefined}
                aria-controls="lorehub-content"
                className="kj-lorehub-nav-button"
              >
                {SECTION_LABELS[item]}
              </button>
            ))}
          </div>

          <button type="button" onClick={handlePlayGame} className="kj-lorehub-exit">
            Exit to Menu
          </button>
        </nav>
      </header>

      <main ref={content} id="lorehub-content" tabIndex={-1} aria-label={`${SECTION_LABELS[section]} archive content`} data-section={section}>
        {section === "home" && <HeroSection onNavigate={navigateTo} onPlayGame={handlePlayGame} />}
        {section === "characters" && <CharactersSection />}
        {section === "tails" && <TailsSection />}
        {section === "story" && <StorySection />}
        {section === "combat" && <CombatSection />}
        {section === "shards" && <ShardsSection />}
      </main>

      <footer className="kj-lorehub-footer text-center" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
        <h3 className="text-xl font-black text-white mb-2">
          LEGENDS OF <span className="text-blue-400">KAI-JAX</span>
        </h3>
        <p className="text-white/40 italic text-sm">"Forged in the Raging City. Crowned by Memory."</p>
        <p className="text-white/20 text-xs mt-3">Memory cannot be designed out of existence.</p>
      </footer>
    </div>
  );
}

function HeroSection({ onNavigate, onPlayGame }: { onNavigate: (s: Section) => void; onPlayGame: () => void }) {
  return (
    <section className="kj-lorehub-hero flex items-center justify-center relative">
      <div className="absolute inset-0 overflow-hidden">
        <ArchiveArt
          src={HERO_IMAGE}
          alt="Kai-Jax"
          decorative
          className="absolute right-0 top-1/2 -translate-y-1/2 h-[120%] w-auto object-contain opacity-25 md:opacity-40"
        />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to right, #050510 0%, rgba(5,5,16,0.8) 50%, transparent 100%)" }} />
      </div>

      <div className="kj-lorehub-hero-content max-w-7xl mx-auto px-4 relative z-10">
        <div className="max-w-3xl">
          <p className="kj-lorehub-hero-kicker text-blue-300 text-xs md:text-sm tracking-[0.3em] mb-4 uppercase">Forged in the Raging City</p>
          <h1 className="kj-lorehub-hero-title text-5xl md:text-7xl lg:text-8xl font-black mb-4 leading-none text-white">
            LEGENDS OF <br />
            <span className="text-transparent bg-clip-text" style={{ backgroundImage: "linear-gradient(to right, #FF3B30, #FFD60A, #64D2FF)" }}>
              KAI-JAX
            </span>
          </h1>
          <p className="kj-lorehub-hero-subtitle text-2xl md:text-3xl text-blue-400 font-black mb-6">THE MEMORY HERO</p>
          <p className="kj-lorehub-hero-quote text-white/80 text-lg md:text-xl max-w-xl mb-10 italic">
            "Survival without memory is extinction with better design."
          </p>

          <div className="kj-lorehub-hero-actions flex flex-wrap gap-4">
            <button
              onClick={onPlayGame}
              className="flex items-center justify-center gap-2 px-8 py-4 min-h-12 rounded-xl font-black text-base uppercase tracking-wider text-white transition-all duration-300 hover:scale-[1.03] active:scale-[0.98] whitespace-nowrap"
              style={{
                background: "linear-gradient(135deg, rgba(46,46,254,0.3), rgba(255,59,48,0.2))",
                border: "2px solid rgba(46,46,254,0.8)",
                boxShadow: "0 0 25px rgba(46,46,254,0.3)",
                minHeight: "48px",
              }}
              data-testid="lorehub-play-game-btn"
            >
              <Gamepad2Icon className="w-5 h-5" /> Play Game
            </button>
            <button
              onClick={() => onNavigate("characters")}
              className="flex items-center gap-2 px-6 py-3 min-h-11 rounded-lg font-bold text-sm text-white/80 transition-all hover:text-white hover:scale-[1.02] whitespace-nowrap"
              style={{ border: "1px solid rgba(255,255,255,0.15)", background: "rgba(255,255,255,0.05)", minHeight: "44px" }}
            >
              <Star className="w-4 h-4" /> Meet the Heroes
            </button>
            <button
              onClick={() => onNavigate("story")}
              className="flex items-center gap-2 px-6 py-3 min-h-11 rounded-lg font-bold text-sm text-white/80 transition-all hover:text-white hover:scale-[1.02] whitespace-nowrap"
              style={{ border: "1px solid rgba(255,59,48,0.3)", background: "rgba(255,59,48,0.05)", minHeight: "44px" }}
            >
              <FlameIcon className="w-4 h-4 text-red-400" /> Read the Saga
            </button>
            <button
              onClick={() => onNavigate("tails")}
              className="flex items-center gap-2 px-6 py-3 min-h-11 rounded-lg font-bold text-sm text-white/80 transition-all hover:text-white hover:scale-[1.02] whitespace-nowrap"
              style={{ border: "1px solid rgba(255,214,10,0.3)", background: "rgba(255,214,10,0.05)", minHeight: "44px" }}
            >
              <Zap className="w-4 h-4 text-yellow-400" /> Three Tails
            </button>
            <button
              onClick={() => onNavigate("combat")}
              className="flex items-center gap-2 px-6 py-3 min-h-11 rounded-lg font-bold text-sm text-white/80 transition-all hover:text-white hover:scale-[1.02] whitespace-nowrap"
              style={{ border: "1px solid rgba(0,242,255,0.3)", background: "rgba(0,242,255,0.05)", minHeight: "44px" }}
            >
              <Swords className="w-4 h-4 text-cyan-400" /> Combat
            </button>
          </div>
        </div>

      </div>
    </section>
  );
}

function CharactersSection() {
  return (
    <section className="kj-lorehub-section">
      <div className="max-w-7xl mx-auto px-4">
        <div className="kj-lorehub-section-heading text-center mb-16">
          <p className="text-purple-400 text-xs tracking-[0.3em] mb-3 uppercase">The Warriors</p>
          <h2 className="text-4xl md:text-5xl font-black text-white mb-3">
            MEET THE <span className="text-blue-400">LEGENDS</span>
          </h2>
          <p className="text-white/75 max-w-xl mx-auto text-sm">Two brothers before convergence. Three distinct persons within one body afterward.</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 mb-20">
          {CHARACTERS.map((char) => (
            <div
              key={char.id}
              className="rounded-xl overflow-hidden transition-all duration-300 hover:scale-[1.02]"
              style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${char.color}25` }}
            >
              <div className="aspect-square relative overflow-hidden" style={{ background: "rgba(0,0,0,0.4)" }}>
                <div className="w-full h-full" style={{ background: `radial-gradient(circle at 50% 40%, ${char.color}40, transparent 58%), linear-gradient(145deg, #080812, #111126)` }}>
                  <ArchiveArt src={char.image} alt={char.name} className="w-full h-full object-contain object-bottom pt-4" style={{ filter: `drop-shadow(0 0 14px ${char.color}66) drop-shadow(0 18px 22px rgba(0,0,0,.6))` }} />
                </div>
              </div>
              <div className="p-5">
                <h3 className="text-xl font-black text-white mb-1">{char.name}</h3>
                <p className="text-sm mb-2" style={{ color: char.color }}>{char.title}</p>
                <p className="text-white/50 text-sm mb-3 leading-relaxed">{char.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  {char.abilities.map((a, i) => (
                    <span key={i} className="text-xs px-2 py-0.5 rounded-full text-white/40" style={{ background: "rgba(255,255,255,0.05)" }}>{a}</span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-16">
          <div className="text-center mb-10">
            <p className="text-red-400 text-xs tracking-[0.3em] mb-3 uppercase">The Gallery</p>
            <h3 className="text-3xl font-black text-white mb-2">CHARACTER <span className="text-red-400">ART</span></h3>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {GALLERY_IMAGES.map((img) => (
              <div
                key={img.id}
                className="rounded-xl overflow-hidden group transition-all duration-300 hover:scale-[1.02]"
                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
              >
                <div className="aspect-video relative overflow-hidden">
                  <ArchiveArt src={img.url} alt={img.title} className="w-full h-full object-contain bg-[#c4c4c4] group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.7), transparent)" }} />
                </div>
                <div className="p-3">
                  <h4 className="text-sm font-bold text-blue-400">{img.title}</h4>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function TailsSection() {
  return (
    <section className="kj-lorehub-section" style={{ background: "rgba(0,0,0,0.2)" }}>
      <div className="max-w-7xl mx-auto px-4">
        <div className="kj-lorehub-section-heading text-center mb-16">
          <p className="text-yellow-400 text-xs tracking-[0.3em] mb-3 uppercase">Three Tails · One Body</p>
          <h2 className="text-4xl md:text-5xl font-black text-white mb-3">
            <span className="text-red-400">THREE</span> STRANDS OF <span className="text-blue-400">POWER</span>
          </h2>
          <p className="text-white/75 max-w-xl mx-auto text-sm">Kai-Jax has exactly three physical strands: Bloodward, Storm Current, and Memory Weave.</p>
          <p className="text-white/65 max-w-xl mx-auto text-xs mt-2" data-testid="energy-domains-note">The Nine Energy Domains are progression capabilities Kai-Jax unlocks, not tails.</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {TAILS.map((tail) => {
            const Icon = ELEMENT_ICONS[tail.element] || Star;
            return (
              <div
                key={tail.id}
                className="rounded-xl p-5 transition-all duration-300 hover:scale-[1.02]"
                style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${tail.color}20` }}
              >
                <div className="flex items-start justify-between mb-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center"
                    style={{ color: tail.color, background: `${tail.color}15`, boxShadow: `0 0 15px ${tail.color}30` }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-3xl font-black text-white/8">{tail.id.toString().padStart(2, "0")}</span>
                </div>
                <h3 className="text-lg font-black mb-1" style={{ color: tail.color }}>{tail.name}</h3>
                <p className="text-white/35 text-xs uppercase tracking-widest mb-2">
                  {tail.element} &middot; {tail.primaryUse}
                </p>
                <p className="text-white/50 text-sm mb-3">{tail.description}</p>
                <div className="pt-3" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                  <p className="text-xs text-white/25 uppercase tracking-widest mb-1">Signature Move</p>
                  <p className="text-sm font-bold" style={{ color: tail.color }}>{tail.signatureMove}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-14 text-center">
          <div
            className="max-w-xl mx-auto rounded-xl p-6"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,215,0,0.15)" }}
          >
            <p className="text-lg text-yellow-400 italic mb-2">The Three-Strand Accord</p>
            <p className="text-white/50 italic text-sm">
              "Three people. One body. No voice erased. Power means nothing if unity requires ownership."
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function StorySection() {
  const [expanded, setExpanded] = useState<number | null>(null);

  return (
    <section className="kj-lorehub-section">
      <div className="max-w-4xl mx-auto px-4">
        <div className="kj-lorehub-section-heading text-center mb-16">
          <p className="text-red-400 text-xs tracking-[0.3em] mb-3 uppercase">Legacy game adventure</p>
          <h2 className="text-4xl md:text-5xl font-black text-white mb-3">
            LEGACY <span className="text-blue-400">ADVENTURE</span>
          </h2>
          <p className="text-white/75 max-w-xl mx-auto text-sm">
            These three acts describe the earlier game adaptation, not the seven-volume novel timeline or proof of a qualified mobile release.
          </p>
          <button
            type="button"
            onClick={() => useRunner.getState().setGameState("flashback")}
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg border border-purple-400/40 bg-purple-500/10 px-5 py-3 text-xs font-bold uppercase tracking-[0.2em] text-purple-200 transition hover:bg-purple-500/20"
            data-testid="lorehub-flashback-gods"
          >
            Flashback · When the Gods Still Had Bodies
          </button>
        </div>

        <div className="space-y-4">
          {STORY_ACTS.map((act) => (
            <div
              key={act.act}
              className="rounded-xl overflow-hidden transition-all duration-300"
              style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${act.color}20` }}
            >
              <button
                type="button"
                id={`lorehub-act-${act.act}-toggle`}
                aria-expanded={expanded === act.act}
                aria-controls={`lorehub-act-${act.act}-detail`}
                className="kj-lorehub-act-toggle w-full p-5 text-left flex items-start justify-between"
                onClick={() => setExpanded(expanded === act.act ? null : act.act)}
              >
                <div>
                  <p className="text-white/30 text-xs uppercase tracking-widest mb-1">Act {act.act}</p>
                  <h3 className="text-xl font-black text-white mb-1">{act.title}</h3>
                  <p className="text-sm italic" style={{ color: `${act.color}CC` }}>{act.subtitle}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="text-xs px-2 py-1 rounded-full" style={{ background: `${act.color}15`, color: act.color }}>
                    Act {act.act}
                  </span>
                  <ChevronRight className={`w-5 h-5 text-white/30 transition-transform ${expanded === act.act ? "rotate-90" : ""}`} />
                </div>
              </button>

              <div id={`lorehub-act-${act.act}-detail`} aria-labelledby={`lorehub-act-${act.act}-toggle`} role="region" hidden={expanded !== act.act} className="px-5 pb-5" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                  <div className="pt-4">
                    <p className="text-white/40 text-xs mb-1">Region: <span className="text-white/60">{act.region}</span></p>
                    <p className="text-white/55 text-sm leading-relaxed mt-3">{act.narrative}</p>
                    <div className="mt-4 rounded-lg p-4" style={{ background: "rgba(0,0,0,0.3)" }}>
                      <p className="text-xs text-white/30 uppercase tracking-widest mb-1">Boss Philosophy Test</p>
                      <p className="text-sm font-bold" style={{ color: act.color }}>{act.bossTest}</p>
                    </div>
                  </div>
                </div>
            </div>
          ))}
        </div>

        <div className="mt-14 text-center">
          <div
            className="rounded-xl p-6 max-w-xl mx-auto"
            style={{ background: "rgba(46,46,254,0.05)", border: "1px solid rgba(46,46,254,0.15)" }}
          >
            <p className="text-blue-400 italic">"Three voices remain three. The body is shared; personhood is not."</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function CombatSection() {
  return (
    <section className="kj-lorehub-section px-4">
      <div className="max-w-4xl mx-auto">
        <div className="kj-lorehub-section-heading text-center mb-16">
          <p className="text-cyan-400 text-xs tracking-[0.3em] mb-3 uppercase">Mastery</p>
          <h2 className="text-4xl md:text-5xl font-black text-white mb-3">
            COMBAT <span className="text-cyan-400">DATA</span>
          </h2>
          <p className="text-white/75 max-w-xl mx-auto text-sm">
            Adventure and training controls. The command list reflects the current move table.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 items-start">
          <div className="space-y-6">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
              <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-400" /> Core Mechanics
              </h3>
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center shrink-0">
                    <Swords className="w-5 h-5 text-cyan-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-200">Cancelling</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Chain light strikes when timing and stamina permit. The command reference shows follow-up actions and their stamina costs.
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center shrink-0">
                    <Zap className="w-5 h-5 text-purple-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-200">Duo Meter</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Successful hits and counters build Duo Meter. At 100%, the command list identifies the partnered finisher.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
              <h3 className="text-xl font-bold text-white mb-4">Tactical Tips</h3>
              <ul className="space-y-3">
                <li className="flex gap-2 text-sm text-slate-400">
                  <span className="text-cyan-400 font-bold">•</span>
                  Time Dodge around enemy attacks, or answer a telegraphed wind-up with a counter.
                </li>
                <li className="flex gap-2 text-sm text-slate-400">
                  <span className="text-cyan-400 font-bold">•</span>
                  Heavy strikes have armor during the active attack; armor does not persist through recovery or a tag.
                </li>
                <li className="flex gap-2 text-sm text-slate-400">
                  <span className="text-cyan-400 font-bold">•</span>
                  Tag Kai or Jax to change the active brother, and use the move list for element and skill commands.
                </li>
              </ul>
            </div>
          </div>

          <div className="kj-lorehub-command-reference flex min-w-0 flex-col items-center">
             <p className="text-[10px] text-cyan-300 font-bold uppercase tracking-[0.3em] mb-4">Live Command Reference</p>
             <MoveListOverlay />
          </div>
        </div>
      </div>
    </section>
  );
}

function ShardsSection() {
  const shards = [
    { id: "s1", title: "The Fall of Sector-7", available: true, content: "The day the Raging City began its final decline. Kai and Jax were children then, hiding in the steam tunnels of the Ash District." },
    { id: "s2", title: "The Third Voice", available: true, content: "Kai-Jax is not a temporary fusion mode. He is the independent third person within the shared body, with memory and responsibility of his own." },
    { id: "s3", title: "Boryn's Secret", available: false, content: null },
    { id: "s4", title: "The Three-Strand Accord", available: false, content: null },
  ];

  return (
    <section className="kj-lorehub-section px-4">
      <div className="max-w-4xl mx-auto">
        <div className="kj-lorehub-section-heading text-center mb-16">
          <p className="text-purple-400 text-xs tracking-[0.3em] mb-3 uppercase">Archive</p>
          <h2 className="text-4xl md:text-5xl font-black text-white mb-3">
            MEMORY <span className="text-purple-400">SHARDS</span>
          </h2>
          <p className="text-white/75 max-w-xl mx-auto text-sm">
            Available archive excerpts and unavailable entries. This reference does not track mission rewards or character unlocks.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {shards.map((shard) => (
            <div
              key={shard.id}
              className={`p-6 rounded-2xl border-2 transition-all ${
                shard.available
                  ? "bg-white/5 border-purple-500/30"
                  : "bg-black/40 border-slate-700"
              }`}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${shard.available ? "bg-purple-500/20" : "bg-slate-800"}`}>
                  <ScrollText className={`w-4 h-4 ${shard.available ? "text-purple-400" : "text-slate-400"}`} />
                </div>
                <h3 className={`font-bold ${shard.available ? "text-white" : "text-slate-300"}`}>{shard.title}</h3>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed italic">
                {shard.available ? `"${shard.content}"` : "This archive excerpt is not currently available."}
              </p>
              {!shard.available && (
                <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-400 uppercase font-bold tracking-wide">
                  <Skull className="w-3 h-3" /> Excerpt unavailable
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
