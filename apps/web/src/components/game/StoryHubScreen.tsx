import React, { useMemo, useState } from 'react';
import { CanonFigure, canonArtSrc } from './canon/CanonArt';
import { hasBloodwardThroughFourteen, hasBloodwardThroughThirteen, hasBloodwardThroughTwelve, hasBloodwardThroughEleven, hasBloodwardThroughTen, useRunner } from '../../lib/stores/useRunner';
import { CHAPTER_ONE_TITLE, isChapterOneReceipt } from '../../lib/bloodwardChapterOne';
import { CHAPTER_TWO_TITLE, readChapterTwoReceipt } from '../../lib/bloodwardChapterTwo';
import { CHAPTER_THREE_TITLE, readChapterThreeReceipt } from '../../lib/bloodwardChapterThree';
import { CHAPTER_FOUR_TITLE, readChapterFourReceipt } from '../../lib/bloodwardChapterFour';
import { CHAPTER_THIRTEEN_TITLE, readChapterThirteenReceipt } from '../../lib/bloodwardChapterThirteen';
import { CHAPTER_FOURTEEN_TITLE, readChapterFourteenReceipt } from '../../lib/bloodwardChapterFourteen';
import { CHAPTER_FIFTEEN_TITLE, readChapterFifteenReceipt } from '../../lib/bloodwardChapterFifteen';
import { CHAPTER_TWELVE_TITLE, readChapterTwelveReceipt } from '../../lib/bloodwardChapterTwelve';
import { CHAPTER_ELEVEN_TITLE, readChapterElevenReceipt } from '../../lib/bloodwardChapterEleven';
import { CHAPTER_TEN_TITLE, readChapterTenReceipt } from '../../lib/bloodwardChapterTen';
import { CHAPTER_NINE_TITLE, readChapterNineReceipt } from '../../lib/bloodwardChapterNine';
import { CHAPTER_EIGHT_TITLE, readChapterEightReceipt } from '../../lib/bloodwardChapterEight';
import { CHAPTER_SEVEN_TITLE, readChapterSevenReceipt } from '../../lib/bloodwardChapterSeven';
import { CHAPTER_SIX_TITLE, readChapterSixReceipt } from '../../lib/bloodwardChapterSix';
import { CHAPTER_FIVE_TITLE, readChapterFiveReceipt } from '../../lib/bloodwardChapterFive';
import { ASHBLOCK_STORY_MISSION, ALL_STORY_MISSIONS } from '../../lib/story_missions';
import { normalizeStoryCompletionIds, validateMissionUnlockState } from '../../lib/campaignProgression';
import { ArrowLeft, LockKeyhole, MapPin, Shield, Skull, Sparkles, Zap } from 'lucide-react';

interface DistrictInfo {
  id: string;
  name: string;
  threat: 'LOW' | 'MEDIUM' | 'HIGH' | 'EXTREME';
  faction: string;
  description: string;
  color: string;
  x: number;
  y: number;
  reward: string;
}

const DISTRICTS: DistrictInfo[] = [
  { id: 'ashblock-heights', name: 'ASHBLOCK HEIGHTS', threat: 'HIGH', faction: 'FANG SYNDICATE', description: 'Rooftop territory ruled by Syndicate Enforcers and heavy war machines.', color: '#f6b94b', x: 26, y: 35, reward: 'Memory Fragment' },
  { id: 'ironvein-wards', name: 'IRONVEIN WARDS', threat: 'HIGH', faction: 'ANTI-SABERTOOTH COVENANT', description: 'Foundry wards where memory essence is cut, catalogued, and weaponized.', color: '#73b7ff', x: 52, y: 42, reward: 'Covenant Intel' },
  { id: 'skyfall-spines', name: 'SKYFALL SPINES', threat: 'EXTREME', faction: 'MEMORY CULT', description: 'Vertical shrine district wrapped around the city’s living lightning spine.', color: '#d46cff', x: 75, y: 48, reward: 'Royal Memory' },
  { id: 'sector-7', name: 'SECTOR-7', threat: 'MEDIUM', faction: 'INDEPENDENTS', description: 'Refugee lanes, old tech, and hidden routes beneath the syndicate grid.', color: '#55e6c1', x: 67, y: 72, reward: 'Safehouse Key' },
  { id: 'storm-ronin-sanctum', name: 'STORM RONIN SANCTUM', threat: 'HIGH', faction: 'RONIN ORDER', description: 'A memory shrine hidden below the old city, guarded by ancestral trials.', color: '#d8d8d8', x: 39, y: 71, reward: 'Storm Seal' },
];

export default function StoryHubScreen() {
  const {
    setGameState,
    setActiveStoryMission,
    selectedCharacter,
    setCharacter,
    totalScore,
    activeProfileIndex,
    completedStoryMissionIds,
    profiles,
    startBloodwardChapterOne,
    startBloodwardChapterTwo,
    startBloodwardChapterThree,
    startBloodwardChapterFour,
    startBloodwardChapterThirteen,
    startBloodwardChapterFourteen,
    startBloodwardChapterFifteen,
    startBloodwardChapterTwelve,
    startBloodwardChapterEleven,
    startBloodwardChapterTen,
    startBloodwardChapterNine,
    startBloodwardChapterEight,
    startBloodwardChapterSeven,
    startBloodwardChapterSix,
    startBloodwardChapterFive,
  } = useRunner();
  const chapterOneCleared = isChapterOneReceipt(profiles[activeProfileIndex].bloodwardChapterOneReceipt);
  const chapterTwoCleared = chapterOneCleared && Boolean(readChapterTwoReceipt(profiles[activeProfileIndex].bloodwardChapterTwoReceipt));
  const chapterThreeCleared = chapterTwoCleared && Boolean(readChapterThreeReceipt(profiles[activeProfileIndex].bloodwardChapterThreeReceipt));
  const chapterFourCleared = chapterThreeCleared && Boolean(readChapterFourReceipt(profiles[activeProfileIndex].bloodwardChapterFourReceipt));
  const chapterFiveCleared = chapterFourCleared && Boolean(readChapterFiveReceipt(profiles[activeProfileIndex].bloodwardChapterFiveReceipt));
  const chapterSixCleared = chapterFiveCleared && Boolean(readChapterSixReceipt(profiles[activeProfileIndex].bloodwardChapterSixReceipt));
  const chapterSevenCleared = chapterSixCleared && Boolean(readChapterSevenReceipt(profiles[activeProfileIndex].bloodwardChapterSevenReceipt));
  const chapterEightCleared = chapterSevenCleared && Boolean(readChapterEightReceipt(profiles[activeProfileIndex].bloodwardChapterEightReceipt));
  const chapterNineCleared = chapterEightCleared && Boolean(readChapterNineReceipt(profiles[activeProfileIndex].bloodwardChapterNineReceipt));
  const chapterTenCleared = chapterNineCleared && Boolean(readChapterTenReceipt(profiles[activeProfileIndex].bloodwardChapterTenReceipt));
  const chapterElevenUnlocked = hasBloodwardThroughTen(profiles[activeProfileIndex]);
  const chapterElevenCleared = chapterElevenUnlocked && Boolean(readChapterElevenReceipt(profiles[activeProfileIndex].bloodwardChapterElevenReceipt));
  const chapterTwelveUnlocked = hasBloodwardThroughEleven(profiles[activeProfileIndex]);
  const chapterTwelveCleared = chapterTwelveUnlocked && Boolean(readChapterTwelveReceipt(profiles[activeProfileIndex].bloodwardChapterTwelveReceipt));
  const chapterThirteenUnlocked = hasBloodwardThroughTwelve(profiles[activeProfileIndex]);
  const chapterThirteenCleared = chapterThirteenUnlocked && Boolean(readChapterThirteenReceipt(profiles[activeProfileIndex].bloodwardChapterThirteenReceipt));
  const chapterFourteenUnlocked = hasBloodwardThroughThirteen(profiles[activeProfileIndex]);
  const chapterFourteenCleared = chapterFourteenUnlocked && Boolean(readChapterFourteenReceipt(profiles[activeProfileIndex].bloodwardChapterFourteenReceipt));
  const chapterFifteenUnlocked = hasBloodwardThroughFourteen(profiles[activeProfileIndex]);
  const chapterFifteenCleared = chapterFifteenUnlocked && Boolean(readChapterFifteenReceipt(profiles[activeProfileIndex].bloodwardChapterFifteenReceipt));
  const [selectedDistrict, setSelectedDistrict] = useState(DISTRICTS[0]);
  const profileLevel = Math.max(1, Math.floor(totalScore / 1000) + 1);

  const routes = useMemo(() => DISTRICTS.slice(0, -1).map((district, index) => ({
    from: district,
    to: DISTRICTS[index + 1],
  })), []);

  const handleEnterMission = (id: string) => {
    const access = validateMissionUnlockState(id, completedStoryMissionIds);
    if (!access.isUnlocked || !access.mission) return;
    setActiveStoryMission(access.mission.id);
    setGameState('character-select');
  };

  const completed = normalizeStoryCompletionIds(completedStoryMissionIds);
  const nextMission = ALL_STORY_MISSIONS.find((mission) =>
    validateMissionUnlockState(mission.id, completedStoryMissionIds).isUnlocked &&
    !completed.has(mission.id)
  ) ?? ALL_STORY_MISSIONS[0];

  return (
    <div className="kj-vision-shell kj-safe-screen fixed inset-0 z-50 overflow-y-auto sm:overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(2,3,7,.25),rgba(2,3,7,.62)),url('/models/ruined_city_bg.jpg')] bg-cover bg-center" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_52%_38%,rgba(154,72,220,.13),transparent_26%),linear-gradient(90deg,rgba(3,4,8,.72),transparent_26%,transparent_72%,rgba(3,4,8,.78))]" />

      <header className="relative z-10 mx-3 mt-1 flex items-center justify-between border-b border-[#7d6136]/55 px-2 pb-3 sm:mx-5 sm:mt-4 sm:px-4 sm:pb-4">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <button onClick={() => setGameState('menu')} className="kj-vision-button p-3" aria-label="Back to main menu">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="text-[10px] uppercase tracking-[0.42em] text-[#9c8764]">Legends of Kai-Jax</div>
            <h1 className="kj-vision-title mt-1 text-[clamp(1.25rem,6vw,2rem)] leading-tight tracking-[0.08em] sm:text-4xl sm:tracking-[0.13em]">Story Hub — The Raging City</h1>
          </div>
        </div>
        <div className="hidden items-center gap-4 text-[10px] uppercase tracking-[0.22em] text-[#a79372] md:flex">
          <span>Profile 0{activeProfileIndex + 1}</span>
          <span>Lv. {profileLevel}</span>
          <span className="h-1.5 w-28 overflow-hidden rounded-full bg-black/70">
            <span
              className="block h-full bg-purple-500"
              style={{ width: `${Math.min(100, totalScore % 1000 / 10)}%` }}
            />
          </span>
          <span>{totalScore.toLocaleString()} Memory Score</span>
        </div>
      </header>

      <main className="relative z-10 grid min-h-0 grid-cols-1 gap-3 p-3 pb-8 sm:h-[calc(100vh-96px)] sm:gap-4 sm:p-5 lg:grid-cols-[320px_1fr_280px]">
        <aside className="kj-vision-panel flex flex-col p-4 sm:overflow-hidden">
          <div className="mb-4 border border-[#8b6e3d]/45 bg-black/45 p-3">
            <div className="text-[10px] uppercase tracking-[0.28em] text-[#ab976f]">Selected District</div>
            <h2 className="mt-2 text-2xl uppercase tracking-[0.12em] text-[#efcf91]">{selectedDistrict.name}</h2>
          </div>

          <div className="mb-4">
            <button type="button" data-mission-id={ASHBLOCK_STORY_MISSION.id}
              data-testid="ashblock-play"
              className="kj-vision-button min-h-11 w-full px-3 py-3 text-left text-sm font-semibold"
              onClick={() => { setActiveStoryMission(ASHBLOCK_STORY_MISSION.id); setGameState("story-mode"); }}>
              {completed.has(ASHBLOCK_STORY_MISSION.id) ? "Replay" : "Play"} {ASHBLOCK_STORY_MISSION.title}
            </button>
            <p className="mt-2 text-xs text-[#a48c65]">3D combat preview · Kai · three encounters. Full Book I campaign is not yet available.</p>
          </div>
          <div className="space-y-4">
            <div>
              <div className="text-[10px] uppercase tracking-[0.25em] text-[#8d806d]">Main Quest</div>
              <div className="mt-1 text-lg uppercase tracking-[0.08em] text-white">The City Bites Back</div>
              <p className="mt-2 text-sm leading-6 text-[#bbb0a0]">{selectedDistrict.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="kj-vision-hud p-3"><div className="text-[#8f816d]">Threat</div><div className="mt-1 text-rose-300">{selectedDistrict.threat}</div></div>
              <div className="kj-vision-hud p-3"><div className="text-[#8f816d]">Faction</div><div className="mt-1 truncate text-purple-300">{selectedDistrict.faction}</div></div>
            </div>

            <div>
              <div className="mb-2 text-[10px] uppercase tracking-[0.25em] text-[#8d806d]">Rewards</div>
              {['Memory Fragment', 'Energy Domain XP', selectedDistrict.reward].map((reward, index) => (
                <div key={`reward-${index}-${reward}`} className="flex items-center gap-2 border-t border-white/5 py-2 text-sm text-[#d6c9b5]">
                  {index === 0 ? <Sparkles className="h-4 w-4 text-purple-300" /> : index === 1 ? <Zap className="h-4 w-4 text-blue-300" /> : <Shield className="h-4 w-4 text-amber-300" />}
                  {reward}
                </div>
              ))}
            </div>
          </div>

          <button onClick={() => handleEnterMission(nextMission.id)} className="kj-vision-button mt-auto px-4 py-3 text-xs">
            View Legacy Quest Details
          </button>
        </aside>

        <section className="relative min-h-[360px] overflow-hidden border border-[#7b5f34]/55 bg-black/25 sm:min-h-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(157,78,221,.08),transparent_58%)]" />
          {/* Ancestral anchors: Boryn (ember, the Shield) and Borax (gold, the Law) watch over the city map. */}
          <div className="pointer-events-none absolute inset-0 hidden sm:block" aria-hidden="true">
            <div className="absolute bottom-0 left-0 h-[70%] w-[40%] bg-[radial-gradient(ellipse_at_30%_80%,rgba(249,115,22,.16),transparent_62%)]" />
            <div className="absolute bottom-0 right-0 h-[70%] w-[40%] bg-[radial-gradient(ellipse_at_70%_80%,rgba(212,166,74,.15),transparent_62%)]" />
            <CanonFigure id="boryn" aura={false} className="absolute bottom-0 left-[1%] h-[62%] opacity-[.38]" />
            <CanonFigure id="borax" aura={false} className="absolute bottom-0 right-[1%] h-[62%] opacity-[.34]" />
          </div>

          <svg className="absolute inset-0 h-full w-full opacity-75" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            {routes.map(({ from, to }) => (
              <line key={from.id} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={from.color} strokeWidth="0.35" strokeDasharray="1 1.6" />
            ))}
          </svg>

          {DISTRICTS.map((district) => {
            const active = district.id === selectedDistrict.id;
            return (
              <button
                key={district.id}
                onClick={() => setSelectedDistrict(district)}
                data-active={active}
                className="kj-vision-node absolute min-w-[150px] -translate-x-1/2 -translate-y-1/2 px-3 py-2 text-left transition hover:scale-105"
                style={{ left: `${district.x}%`, top: `${district.y}%`, color: district.color }}
              >
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rotate-45 border border-current bg-black/70"><MapPin className="h-3.5 w-3.5 -rotate-45" /></span>
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.18em]">{district.name}</div>
                    <div className="mt-1 text-[9px] text-[#8f877b]">{district.threat}</div>
                  </div>
                </div>
              </button>
            );
          })}

          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-[10px] uppercase tracking-[0.35em] text-[#a78c61]">
            We take. We hold. We hunt. This is our city.
          </div>
        </section>

        <aside className="flex flex-col gap-3 sm:gap-4">
          <div className="kj-vision-panel p-4">
            <div className="text-center text-[10px] uppercase tracking-[0.3em] text-[#a48c65]">Your Legends</div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                ['kai', 'KAI', '#c76cff', 'MEMORY-WEB HEIR', canonArtSrc('kai'), 'center 4%'],
                ['jax', 'JAX', '#5aaeff', 'STORM FANG', canonArtSrc('jax'), 'center 4%'],
                ['kai-jax', 'KAI-JAX', '#efc76d', 'MEMORY HERO', canonArtSrc('kaijax', 'three-quarter'), 'center 4%'],
              ].map(([id, name, color, subtitle, image, imagePosition]) => {
                const active = selectedCharacter === id
                  || (id === 'kai-jax' && ['kaijax', 'kai_jax'].includes(selectedCharacter ?? ''));
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCharacter(id)}
                    aria-pressed={active}
                    className="border bg-black/45 p-2 text-center transition hover:-translate-y-0.5"
                    style={{
                      borderColor: active ? color : 'rgba(115,92,57,.55)',
                      boxShadow: active ? `0 0 20px ${color}33` : 'none',
                    }}
                  >
                    <div
                      className="mx-auto mb-2 h-20 w-full overflow-hidden border bg-black/60"
                      style={{
                        borderColor: `${color}66`,
                        boxShadow: `inset 0 0 18px ${color}33`,
                        // Upper-body crop of the canon cut-out over the city, with the hero's own light.
                        backgroundImage: `linear-gradient(180deg,transparent 45%,rgba(2,3,7,.82)),url('${image}'),radial-gradient(circle at 50% 40%,${color}38,transparent 62%),url('/models/ruined_city_bg.jpg')`,
                        backgroundSize: 'cover, auto 230%, cover, cover',
                        backgroundPosition: `center, ${imagePosition}, center, center`,
                        backgroundRepeat: 'no-repeat',
                      }}
                      aria-hidden="true"
                    />
                    <div className="text-[9px] tracking-[0.12em]" style={{ color }}>{name}</div>
                    <div className="mt-1 text-[7px] tracking-[0.08em] text-[#817768]">{subtitle}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="kj-vision-panel max-h-72 overflow-y-auto p-4" data-testid="campaign-mission-list">
            <div className="mb-3 text-[10px] uppercase tracking-[0.28em] text-[#a48c65]">Legacy Campaign Missions</div>
            {ALL_STORY_MISSIONS.map((mission) => {
              const access = validateMissionUnlockState(mission.id, completedStoryMissionIds);
              return (
                <button key={mission.id} type="button" data-mission-id={mission.id}
                  disabled={!access.isUnlocked} onClick={() => handleEnterMission(mission.id)}
                  title={access.reason ?? mission.description}
                  className="mb-2 flex w-full items-center gap-2 border border-[#735a35]/50 bg-black/40 p-2 text-left text-xs text-white disabled:cursor-not-allowed disabled:opacity-40">
                  {!access.isUnlocked && <LockKeyhole className="h-3 w-3 shrink-0" />}
                  <span>{mission.missionNumber}. {mission.title}</span>
                </button>
              );
            })}
            <details className="mt-4 border-t border-[#735a35]/50 pt-3" data-testid="bloodward-narrative-archive">
              <summary className="min-h-11 cursor-pointer rounded p-2 text-xs font-semibold text-amber-200" data-testid="bloodward-archive-toggle">Bloodward · optional Book I narrative archive</summary>
              <p className="mb-3 text-xs text-[#a48c65]">Read the archived story chapters separately from the playable combat missions.</p>
              <button type="button" data-testid="bloodward-chapter-one-launch"
                className="mb-2 w-full border border-amber-500/60 bg-black/40 p-2 text-left text-xs text-amber-200"
                onClick={startBloodwardChapterOne}>
                Chapter 1: {CHAPTER_ONE_TITLE}{chapterOneCleared ? " · Cleared — Replay" : ""}
              </button>
              <button type="button" data-testid="bloodward-chapter-two-launch" disabled={!chapterOneCleared}
                className="mb-2 w-full border border-amber-500/60 bg-black/40 p-2 text-left text-xs text-amber-200 disabled:opacity-40"
                onClick={startBloodwardChapterTwo}>
                Chapter 2: {CHAPTER_TWO_TITLE}{chapterTwoCleared ? " · Cleared — Replay" : !chapterOneCleared ? " · Complete Chapter 1 first" : ""}
              </button>
              <button type="button" data-testid="bloodward-chapter-three-launch" disabled={!chapterTwoCleared}
                className="mb-2 w-full border border-amber-500/60 bg-black/40 p-2 text-left text-xs text-amber-200 disabled:opacity-40"
                onClick={startBloodwardChapterThree}>
                Chapter 3: {CHAPTER_THREE_TITLE}{chapterThreeCleared ? " · Cleared — Replay" : !chapterTwoCleared ? " · Complete Chapter 2 first" : ""}
              </button>
              <button type="button" data-testid="bloodward-chapter-four-launch" disabled={!chapterThreeCleared}
                className="mb-2 w-full border border-amber-500/60 bg-black/40 p-2 text-left text-xs text-amber-200 disabled:opacity-40"
                onClick={startBloodwardChapterFour}>
                Chapter 4: {CHAPTER_FOUR_TITLE}{chapterFourCleared ? " · Cleared — Replay" : !chapterThreeCleared ? " · Complete Chapter 3 first" : ""}
              </button>
              <button type="button" data-testid="bloodward-chapter-five-launch" disabled={!chapterFourCleared}
                className="mb-2 w-full border border-amber-500/60 bg-black/40 p-2 text-left text-xs text-amber-200 disabled:opacity-40"
                onClick={startBloodwardChapterFive}>
                Chapter 5: {CHAPTER_FIVE_TITLE}{chapterFiveCleared ? " · Cleared — Replay" : !chapterFourCleared ? " · Complete Chapter 4 first" : ""}
              </button>
              <button type="button" data-testid="bloodward-chapter-six-launch" disabled={!chapterFiveCleared}
                className="mb-2 w-full border border-amber-500/60 bg-black/40 p-2 text-left text-xs text-amber-200 disabled:opacity-40"
                onClick={startBloodwardChapterSix}>
                Chapter 6: {CHAPTER_SIX_TITLE}{chapterSixCleared ? " · Cleared — Replay" : !chapterFiveCleared ? " · Complete Chapter 5 first" : ""}
              </button>
              <button type="button" data-testid="bloodward-chapter-seven-launch" disabled={!chapterSixCleared}
                className="mb-2 w-full border border-amber-500/60 bg-black/40 p-2 text-left text-xs text-amber-200 disabled:opacity-40"
                onClick={startBloodwardChapterSeven}>
                Chapter 7: {CHAPTER_SEVEN_TITLE}{chapterSevenCleared ? " · Cleared — Replay" : !chapterSixCleared ? " · Complete Chapter 6 first" : ""}
              </button>
              <button type="button" data-testid="bloodward-chapter-eight-launch" disabled={!chapterSevenCleared}
                className="mb-2 w-full border border-amber-500/60 bg-black/40 p-2 text-left text-xs text-amber-200 disabled:opacity-40"
                onClick={startBloodwardChapterEight}>
                Chapter 8: {CHAPTER_EIGHT_TITLE}{chapterEightCleared ? " · Cleared — Replay" : !chapterSevenCleared ? " · Complete Chapter 7 first" : ""}
              </button>
              <button type="button" data-testid="bloodward-chapter-nine-launch" disabled={!chapterEightCleared}
                className="mb-2 w-full border border-amber-500/60 bg-black/40 p-2 text-left text-xs text-amber-200 disabled:opacity-40"
                onClick={startBloodwardChapterNine}>
                Chapter 9: {CHAPTER_NINE_TITLE}{chapterNineCleared ? " · Cleared — Replay" : !chapterEightCleared ? " · Complete Chapter 8 first" : ""}
              </button>
              <button type="button" data-testid="bloodward-chapter-ten-launch" disabled={!chapterNineCleared}
                className="mb-2 w-full border border-amber-500/60 bg-black/40 p-2 text-left text-xs text-amber-200 disabled:opacity-40"
                onClick={startBloodwardChapterTen}>
                Chapter 10: {CHAPTER_TEN_TITLE}{chapterTenCleared ? " · Cleared — Replay" : !chapterNineCleared ? " · Complete Chapter 9 first" : ""}
              </button>
              <button type="button" data-testid="bloodward-chapter-eleven-launch" disabled={!chapterElevenUnlocked}
                className="mb-2 w-full border border-amber-500/60 bg-black/40 p-2 text-left text-xs text-amber-200 disabled:opacity-40"
                onClick={startBloodwardChapterEleven}>
                Chapter 11: {CHAPTER_ELEVEN_TITLE}{chapterElevenCleared ? " · Cleared — Replay" : !chapterElevenUnlocked ? " · Complete Chapter 10 first" : ""}
              </button>
              <button type="button" data-testid="bloodward-chapter-twelve-launch" disabled={!chapterTwelveUnlocked}
                className="mb-2 w-full border border-amber-500/60 bg-black/40 p-2 text-left text-xs text-amber-200 disabled:opacity-40"
                onClick={startBloodwardChapterTwelve}>
                Chapter 12: {CHAPTER_TWELVE_TITLE}{chapterTwelveCleared ? " · Cleared — Replay" : !chapterTwelveUnlocked ? " · Complete Chapter 11 first" : ""}
              </button>
              <button type="button" data-testid="bloodward-chapter-thirteen-launch" disabled={!chapterThirteenUnlocked}
                className="mb-2 w-full border border-amber-500/60 bg-black/40 p-2 text-left text-xs text-amber-200 disabled:opacity-40"
                onClick={startBloodwardChapterThirteen}>
                Chapter 13: {CHAPTER_THIRTEEN_TITLE}{chapterThirteenCleared ? " · Cleared — Replay" : !chapterThirteenUnlocked ? " · Complete Chapter 12 first" : ""}
              </button>
              <button type="button" data-testid="bloodward-chapter-fourteen-launch" disabled={!chapterFourteenUnlocked}
                className="mb-2 w-full border border-amber-500/60 bg-black/40 p-2 text-left text-xs text-amber-200 disabled:opacity-40"
                onClick={startBloodwardChapterFourteen}>
                Chapter 14: {CHAPTER_FOURTEEN_TITLE}{chapterFourteenCleared ? " · Cleared — Replay" : !chapterFourteenUnlocked ? " · Complete Chapter 13 first" : ""}
              </button>
              <button type="button" data-testid="bloodward-chapter-fifteen-launch" disabled={!chapterFifteenUnlocked}
                className="mb-2 w-full border border-amber-500/60 bg-black/40 p-2 text-left text-xs text-amber-200 disabled:opacity-40"
                onClick={startBloodwardChapterFifteen}>
                Chapter 15: {CHAPTER_FIFTEEN_TITLE}{chapterFifteenCleared ? " · Cleared — Replay" : !chapterFifteenUnlocked ? " · Complete Chapter 14 first" : ""}
              </button>
            </details>
          </div>
          <div className="kj-vision-panel flex-1 p-4">
            <div className="text-[10px] uppercase tracking-[0.28em] text-[#a48c65]">Map Legend</div>
            <div className="mt-4 space-y-3 text-xs text-[#cfc1aa]">
              <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-blue-300" /> Side Missions</div>
              <div className="flex items-center gap-2"><Skull className="h-4 w-4 text-rose-400" /> Boss Missions</div>
              <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-purple-300" /> Memory Sites</div>
              <div className="flex items-center gap-2"><Shield className="h-4 w-4 text-emerald-300" /> Safe Houses</div>
              <div className="flex items-center gap-2"><LockKeyhole className="h-4 w-4 text-[#927c59]" /> Locked Path</div>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}





