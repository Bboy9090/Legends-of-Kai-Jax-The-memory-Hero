import { advanceSchool, newSchoolRun, schoolComplete, readChapterThirteenReceipt, SCHOOL_RULESET, type SchoolRun, type ChapterThirteenReceipt } from "../bloodwardChapterThirteen";
import { advanceTraining, newTrainingRun, trainingComplete, readChapterFourteenReceipt, TRAINING_RULESET, type TrainingRun, type ChapterFourteenReceipt } from "../bloodwardChapterFourteen";
import { advanceHiddenArms, newHiddenArmsRun, hiddenArmsComplete, readChapterFifteenReceipt, HIDDEN_ARMS_RULESET, type HiddenArmsRun, type ChapterFifteenReceipt } from "../bloodwardChapterFifteen";
import { advanceShelter, newShelterRun, shelterComplete, readChapterTwelveReceipt, SHELTER_RULESET, type ShelterRun, type ChapterTwelveReceipt } from "../bloodwardChapterTwelve";
import { advanceHousehold, newHouseholdRun, householdComplete, readChapterElevenReceipt, HOUSEHOLD_RULESET, type HouseholdRun, type ChapterElevenReceipt } from "../bloodwardChapterEleven";
import { advanceLoft, newLoftRun, loftComplete, readChapterTenReceipt, LOFT_RULESET, type LoftRun, type ChapterTenReceipt } from "../bloodwardChapterTen";
import { advanceDrill, newDrillRun, drillComplete, readChapterNineReceipt, DRILL_RULESET, type DrillRun, type ChapterNineReceipt } from "../bloodwardChapterNine";
import { advanceOath, newOathRun, oathComplete, readChapterEightReceipt, OATH_RULESET, type OathRun, type ChapterEightReceipt } from "../bloodwardChapterEight";
import { advanceCamp, newCampRun, campComplete, readChapterSevenReceipt, CAMP_RULESET, type CampRun, type ChapterSevenReceipt } from "../bloodwardChapterSeven";
import { advanceWarning, newWarningRun, warningComplete, readChapterSixReceipt, WARNING_RULESET, type WarningRun, type ChapterSixReceipt } from "../bloodwardChapterSix";
import { advanceHighRoad, newHighRoadRun, highRoadComplete, readChapterFiveReceipt, HIGH_ROAD_RULESET, type HighRoadRun, type ChapterFiveReceipt } from "../bloodwardChapterFive";
import { advanceRescue, newRescueRun, rescueComplete, readChapterFourReceipt, RESCUE_RULESET, type RescueRun, type ChapterFourReceipt } from "../bloodwardChapterFour";
import { advanceHearing, newHearingRun, hearingComplete, readChapterThreeReceipt, HEARING_RULESET, type HearingRun, type ChapterThreeReceipt } from "../bloodwardChapterThree";
import { advanceCourtyard, newCourtyardRun, readChapterTwoReceipt, COURTYARD_RULESET, type CourtyardRun, type BattleAction, type ChapterTwoReceipt } from "../bloodwardChapterTwo";
import { advanceChapterOne, isChapterOneReceipt, newChapterOneRun, type ChapterOneRun } from "../bloodwardChapterOne";
import { isArchivedCharacter } from "../archivedCharacterIds";
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";

export type GameState =
  | "boot-accessibility"
  | "title"
  | "lore-hub"
  | "menu"
  | "save-slots"
  | "story-hub"
  | "bloodward-chapter-one"
  | "bloodward-chapter-two"
  | "bloodward-chapter-three"
  | "bloodward-chapter-four"
  | "bloodward-chapter-thirteen"
  | "bloodward-chapter-fourteen"
  | "bloodward-chapter-fifteen"
  | "bloodward-chapter-twelve"
  | "bloodward-chapter-eleven"
  | "bloodward-chapter-ten"
  | "bloodward-chapter-nine"
  | "bloodward-chapter-eight"
  | "bloodward-chapter-seven"
  | "bloodward-chapter-six"
  | "bloodward-chapter-five"
  | "campaign-map"
  | "district-select"
  | "story-mode-select"
  | "story-mode"
  | "mission-select"
  | "versus-select"
  | "character-select"
  | "customization"
  | "beast-preview"
  | "adventure"
  | "controller-test"
  | "abilities"
  | "settings"
  | "credits"
  | "codex"
  | "flashback"
  | "playing";

/** Campaign node id. Order: start → districts → final boss. */
export type CampaignNodeId =
  | "start"
  | "district-1"
  | "district-2"
  | "district-3"
  | "mid-boss"
  | "district-4"
  | "district-5"
  | "final-boss";

interface ProfileData {
  totalScore: number;
  campaignCompletedNodes: CampaignNodeId[];
  completedStoryMissionIds: string[];
  storyLoot: string[];
  completedRoamDistrictIds: string[];
  unlockedUpgrades: string[];
  lastPlayedTitle: string | null;
  bloodwardChapterOneReceipt: string[] | null;
  bloodwardChapterTwoReceipt: ChapterTwoReceipt | null;
  bloodwardChapterThreeReceipt: ChapterThreeReceipt | null;
  bloodwardChapterFourReceipt: ChapterFourReceipt | null;
  bloodwardChapterThirteenReceipt: ChapterThirteenReceipt | null;
  bloodwardChapterFourteenReceipt: ChapterFourteenReceipt | null;
  bloodwardChapterFifteenReceipt: ChapterFifteenReceipt | null;
  bloodwardChapterTwelveReceipt: ChapterTwelveReceipt | null;
  bloodwardChapterElevenReceipt: ChapterElevenReceipt | null;
  bloodwardChapterTenReceipt: ChapterTenReceipt | null;
  bloodwardChapterNineReceipt: ChapterNineReceipt | null;
  bloodwardChapterEightReceipt: ChapterEightReceipt | null;
  bloodwardChapterSevenReceipt: ChapterSevenReceipt | null;
  bloodwardChapterSixReceipt: ChapterSixReceipt | null;
  bloodwardChapterFiveReceipt: ChapterFiveReceipt | null;
}

interface RunnerState {
  // Runtime State (Reset on app launch, not per-profile)
  gameState: GameState;
  selectedCharacter: string | null;
  activeStoryMissionId: string | null;
  trainingSession: boolean;
  bloodwardChapterOneRun: ChapterOneRun | null;
  bloodwardChapterTwoRun: CourtyardRun | null;
  bloodwardChapterThreeRun: HearingRun | null;
  bloodwardChapterFourRun: RescueRun | null;
  bloodwardChapterThirteenRun: SchoolRun | null;
  bloodwardChapterFourteenRun: TrainingRun | null;
  bloodwardChapterFifteenRun: HiddenArmsRun | null;
  bloodwardChapterTwelveRun: ShelterRun | null;
  bloodwardChapterElevenRun: HouseholdRun | null;
  bloodwardChapterTenRun: LoftRun | null;
  bloodwardChapterNineRun: DrillRun | null;
  bloodwardChapterEightRun: OathRun | null;
  bloodwardChapterSevenRun: CampRun | null;
  bloodwardChapterSixRun: WarningRun | null;
  bloodwardChapterFiveRun: HighRoadRun | null;
  startBloodwardChapterThirteen: () => void;
  startBloodwardChapterFourteen: () => void;
  startBloodwardChapterFifteen: () => void;
  startBloodwardChapterTwelve: () => void;
  startBloodwardChapterEleven: () => void;
  startBloodwardChapterTen: () => void;
  startBloodwardChapterNine: () => void;
  startBloodwardChapterEight: () => void;
  startBloodwardChapterSeven: () => void;
  startBloodwardChapterSix: () => void;
  startBloodwardChapterFive: () => void;
  actBloodwardChapterThirteen: (action: string) => void;
  actBloodwardChapterFourteen: (action: string) => void;
  actBloodwardChapterFifteen: (action: string) => void;
  actBloodwardChapterTwelve: (action: string) => void;
  actBloodwardChapterEleven: (action: string) => void;
  actBloodwardChapterTen: (action: string) => void;
  actBloodwardChapterNine: (action: string) => void;
  actBloodwardChapterEight: (action: string) => void;
  actBloodwardChapterSeven: (action: string) => void;
  actBloodwardChapterSix: (action: string) => void;
  actBloodwardChapterFive: (action: string) => void;
  retryBloodwardChapterThirteen: () => void;
  retryBloodwardChapterFourteen: () => void;
  retryBloodwardChapterFifteen: () => void;
  retryBloodwardChapterTwelve: () => void;
  retryBloodwardChapterEleven: () => void;
  retryBloodwardChapterTen: () => void;
  retryBloodwardChapterNine: () => void;
  retryBloodwardChapterEight: () => void;
  retryBloodwardChapterSeven: () => void;
  retryBloodwardChapterSix: () => void;
  retryBloodwardChapterFive: () => void;
  startBloodwardChapterFour: () => void;
  actBloodwardChapterFour: (action: string) => void;
  retryBloodwardChapterFour: () => void;
  startBloodwardChapterThree: () => void;
  actBloodwardChapterThree: (action: string) => void;
  retryBloodwardChapterThree: () => void;
  startBloodwardChapterTwo: () => void;
  actBloodwardChapterTwo: (action: BattleAction) => void;
  retryBloodwardChapterTwo: () => void;
  startBloodwardChapterOne: () => void;
  chooseBloodwardChapterOne: (choiceId: string) => void;
  retryBloodwardChapterOne: () => void;
  
  // Persistent Profile Management
  activeProfileIndex: number;
  profiles: [ProfileData, ProfileData, ProfileData];

  // Actions
  setGameState: (s: GameState) => void;
  setCharacter: (id: string | null) => void;
  setTrainingSession: (v: boolean) => void;
  setActiveStoryMission: (id: string | null) => void;
  addScore: (points: number) => void;
  
  // Profile Actions
  switchProfile: (index: number) => void;
  resetProfile: (index: number) => void;
  
  // Progress (Maps to active profile)
  totalScore: number;
  campaignCompletedNodes: CampaignNodeId[];
  completedStoryMissionIds: string[];
  storyLoot: string[];
  completedRoamDistrictIds: string[];
  unlockedUpgrades: string[];
  setCampaignCompleted: (nodeId: CampaignNodeId) => void;
  setMissionCompleted: (missionKey: string) => void;
  grantStoryLoot: (loot: string[]) => void;
  /** First-clear score, completion, and unique loot share one profile write. */
  settleStoryClear: (missionId: string, points: number, loot: string[], title: string) => boolean;
  setLastPlayedTitle: (title: string | null) => void;
  setRoamDistrictCompleted: (districtKey: string) => void;
}

const DEFAULT_PROFILE: ProfileData = {
  totalScore: 0,
  campaignCompletedNodes: [],
  completedStoryMissionIds: [],
  storyLoot: [],
  completedRoamDistrictIds: [],
  unlockedUpgrades: [],
  lastPlayedTitle: null,
  bloodwardChapterOneReceipt: null,
  bloodwardChapterTwoReceipt: null,
  bloodwardChapterThreeReceipt: null,
  bloodwardChapterFourReceipt: null,
  bloodwardChapterThirteenReceipt: null,
  bloodwardChapterFourteenReceipt: null,
  bloodwardChapterFifteenReceipt: null,
  bloodwardChapterTwelveReceipt: null,
  bloodwardChapterElevenReceipt: null,
  bloodwardChapterTenReceipt: null,
  bloodwardChapterNineReceipt: null,
  bloodwardChapterEightReceipt: null,
  bloodwardChapterSevenReceipt: null,
  bloodwardChapterSixReceipt: null,
  bloodwardChapterFiveReceipt: null,
};

const RUNNER_SAVE_VERSION = 1;
const RUNNER_BACKUP_SUFFIX = "-backup";

const runnerStorage: StateStorage = {
  getItem: (name) => {
    try {
      const primary = localStorage.getItem(name);
      if (primary) {
        try {
          JSON.parse(primary);
          return primary;
        } catch {
          console.warn("[Save] Primary runner profile is corrupted; trying backup");
        }
      }

      const backup = localStorage.getItem(`${name}${RUNNER_BACKUP_SUFFIX}`);
      if (!backup) return null;

      try {
        JSON.parse(backup);
        return backup;
      } catch {
        console.error("[Save] Runner profile backup is also corrupted");
        return null;
      }
    } catch (error) {
      console.error("[Save] Unable to read runner profile", error);
      return null;
    }
  },

  setItem: (name, value) => {
    try {
      const previous = localStorage.getItem(name);
      if (previous) {
        try {
          JSON.parse(previous);
          localStorage.setItem(`${name}${RUNNER_BACKUP_SUFFIX}`, previous);
        } catch {
          // Never preserve a known-bad primary over the last good backup.
        }
      }
      localStorage.setItem(name, value);
    } catch (error) {
      console.error("[Save] Unable to persist runner profile", error);
    }
  },

  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
      localStorage.removeItem(`${name}${RUNNER_BACKUP_SUFFIX}`);
    } catch (error) {
      console.error("[Save] Unable to clear runner profile", error);
    }
  },
};

/** One shared Chapter 11 gate: replay all ten predecessor receipts, never legacy IDs. */
export function hasBloodwardThroughTen(profile: Partial<ProfileData> | undefined): boolean {
  return Boolean(profile &&
    isChapterOneReceipt(profile.bloodwardChapterOneReceipt) &&
    readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) &&
    readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) &&
    readChapterFourReceipt(profile.bloodwardChapterFourReceipt) &&
    readChapterFiveReceipt(profile.bloodwardChapterFiveReceipt) &&
    readChapterSixReceipt(profile.bloodwardChapterSixReceipt) &&
    readChapterSevenReceipt(profile.bloodwardChapterSevenReceipt) &&
    readChapterEightReceipt(profile.bloodwardChapterEightReceipt) &&
    readChapterNineReceipt(profile.bloodwardChapterNineReceipt) &&
    readChapterTenReceipt(profile.bloodwardChapterTenReceipt));
}

/** Chapter 12 requires every preceding same-profile receipt, including Chapter 11. */
export function hasBloodwardThroughEleven(profile: Partial<ProfileData> | undefined): boolean {
  return Boolean(profile && hasBloodwardThroughTen(profile) && readChapterElevenReceipt(profile.bloodwardChapterElevenReceipt));
}

/** Chapter 13 requires all twelve preceding replay-valid receipts on this profile. */
export function hasBloodwardThroughTwelve(profile: Partial<ProfileData> | undefined): boolean {
  return Boolean(profile && hasBloodwardThroughEleven(profile) && readChapterTwelveReceipt(profile.bloodwardChapterTwelveReceipt));
}

/** Chapter 14 requires all thirteen preceding replay-valid receipts on this profile. */
export function hasBloodwardThroughThirteen(profile: Partial<ProfileData> | undefined): boolean {
  return Boolean(profile && hasBloodwardThroughTwelve(profile) && readChapterThirteenReceipt(profile.bloodwardChapterThirteenReceipt));
}

/** Chapter 15 requires all fourteen preceding replay-valid receipts on this profile. */
export function hasBloodwardThroughFourteen(profile: Partial<ProfileData> | undefined): boolean {
  return Boolean(profile && hasBloodwardThroughThirteen(profile) && readChapterFourteenReceipt(profile.bloodwardChapterFourteenReceipt));
}

function normalizeProfile(profile?: Partial<ProfileData>): ProfileData {
  return {
    totalScore: Number.isFinite(profile?.totalScore) ? Number(profile?.totalScore) : 0,
    campaignCompletedNodes: Array.isArray(profile?.campaignCompletedNodes) ? profile!.campaignCompletedNodes! : [],
    completedStoryMissionIds: Array.isArray(profile?.completedStoryMissionIds) ? profile!.completedStoryMissionIds! : [],
    storyLoot: Array.isArray(profile?.storyLoot)
      ? [...new Set(profile.storyLoot.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0))]
      : [],
    completedRoamDistrictIds: Array.isArray(profile?.completedRoamDistrictIds) ? profile!.completedRoamDistrictIds! : [],
    unlockedUpgrades: Array.isArray(profile?.unlockedUpgrades) ? profile!.unlockedUpgrades! : [],
    bloodwardChapterOneReceipt: Array.isArray(profile?.bloodwardChapterOneReceipt) && isChapterOneReceipt(profile.bloodwardChapterOneReceipt) ? [...profile.bloodwardChapterOneReceipt] : null,
    bloodwardChapterTwoReceipt: isChapterOneReceipt(profile?.bloodwardChapterOneReceipt) ? readChapterTwoReceipt(profile?.bloodwardChapterTwoReceipt) : null,
    bloodwardChapterThreeReceipt: isChapterOneReceipt(profile?.bloodwardChapterOneReceipt) && readChapterTwoReceipt(profile?.bloodwardChapterTwoReceipt) ? readChapterThreeReceipt(profile?.bloodwardChapterThreeReceipt) : null,
    bloodwardChapterFourReceipt: isChapterOneReceipt(profile?.bloodwardChapterOneReceipt) && readChapterTwoReceipt(profile?.bloodwardChapterTwoReceipt) && readChapterThreeReceipt(profile?.bloodwardChapterThreeReceipt) ? readChapterFourReceipt(profile?.bloodwardChapterFourReceipt) : null,
    bloodwardChapterThirteenReceipt: hasBloodwardThroughTwelve(profile) ? readChapterThirteenReceipt(profile?.bloodwardChapterThirteenReceipt) : null,
    bloodwardChapterFourteenReceipt: hasBloodwardThroughThirteen(profile) ? readChapterFourteenReceipt(profile?.bloodwardChapterFourteenReceipt) : null,
    bloodwardChapterFifteenReceipt: hasBloodwardThroughFourteen(profile) ? readChapterFifteenReceipt(profile?.bloodwardChapterFifteenReceipt) : null,
    bloodwardChapterTwelveReceipt: hasBloodwardThroughEleven(profile) ? readChapterTwelveReceipt(profile?.bloodwardChapterTwelveReceipt) : null,
    bloodwardChapterElevenReceipt: hasBloodwardThroughTen(profile) ? readChapterElevenReceipt(profile?.bloodwardChapterElevenReceipt) : null,
    bloodwardChapterTenReceipt: isChapterOneReceipt(profile?.bloodwardChapterOneReceipt) && readChapterTwoReceipt(profile?.bloodwardChapterTwoReceipt) && readChapterThreeReceipt(profile?.bloodwardChapterThreeReceipt) && readChapterFourReceipt(profile?.bloodwardChapterFourReceipt) && readChapterFiveReceipt(profile?.bloodwardChapterFiveReceipt) && readChapterSixReceipt(profile?.bloodwardChapterSixReceipt) && readChapterSevenReceipt(profile?.bloodwardChapterSevenReceipt) && readChapterEightReceipt(profile?.bloodwardChapterEightReceipt) && readChapterNineReceipt(profile?.bloodwardChapterNineReceipt) ? readChapterTenReceipt(profile?.bloodwardChapterTenReceipt) : null,
    bloodwardChapterNineReceipt: isChapterOneReceipt(profile?.bloodwardChapterOneReceipt) && readChapterTwoReceipt(profile?.bloodwardChapterTwoReceipt) && readChapterThreeReceipt(profile?.bloodwardChapterThreeReceipt) && readChapterFourReceipt(profile?.bloodwardChapterFourReceipt) && readChapterFiveReceipt(profile?.bloodwardChapterFiveReceipt) && readChapterSixReceipt(profile?.bloodwardChapterSixReceipt) && readChapterSevenReceipt(profile?.bloodwardChapterSevenReceipt) && readChapterEightReceipt(profile?.bloodwardChapterEightReceipt) ? readChapterNineReceipt(profile?.bloodwardChapterNineReceipt) : null,
    bloodwardChapterEightReceipt: isChapterOneReceipt(profile?.bloodwardChapterOneReceipt) && readChapterTwoReceipt(profile?.bloodwardChapterTwoReceipt) && readChapterThreeReceipt(profile?.bloodwardChapterThreeReceipt) && readChapterFourReceipt(profile?.bloodwardChapterFourReceipt) && readChapterFiveReceipt(profile?.bloodwardChapterFiveReceipt) && readChapterSixReceipt(profile?.bloodwardChapterSixReceipt) && readChapterSevenReceipt(profile?.bloodwardChapterSevenReceipt) ? readChapterEightReceipt(profile?.bloodwardChapterEightReceipt) : null,
    bloodwardChapterSevenReceipt: isChapterOneReceipt(profile?.bloodwardChapterOneReceipt) && readChapterTwoReceipt(profile?.bloodwardChapterTwoReceipt) && readChapterThreeReceipt(profile?.bloodwardChapterThreeReceipt) && readChapterFourReceipt(profile?.bloodwardChapterFourReceipt) && readChapterFiveReceipt(profile?.bloodwardChapterFiveReceipt) && readChapterSixReceipt(profile?.bloodwardChapterSixReceipt) ? readChapterSevenReceipt(profile?.bloodwardChapterSevenReceipt) : null,
    bloodwardChapterSixReceipt: isChapterOneReceipt(profile?.bloodwardChapterOneReceipt) && readChapterTwoReceipt(profile?.bloodwardChapterTwoReceipt) && readChapterThreeReceipt(profile?.bloodwardChapterThreeReceipt) && readChapterFourReceipt(profile?.bloodwardChapterFourReceipt) && readChapterFiveReceipt(profile?.bloodwardChapterFiveReceipt) ? readChapterSixReceipt(profile?.bloodwardChapterSixReceipt) : null,
    bloodwardChapterFiveReceipt: isChapterOneReceipt(profile?.bloodwardChapterOneReceipt) && readChapterTwoReceipt(profile?.bloodwardChapterTwoReceipt) && readChapterThreeReceipt(profile?.bloodwardChapterThreeReceipt) && readChapterFourReceipt(profile?.bloodwardChapterFourReceipt) ? readChapterFiveReceipt(profile?.bloodwardChapterFiveReceipt) : null,
    lastPlayedTitle: typeof profile?.lastPlayedTitle === "string" ? profile.lastPlayedTitle : null,
  };
}


const CAMPAIGN_ORDER: CampaignNodeId[] = [
  "start",
  "district-1",
  "district-2",
  "district-3",
  "mid-boss",
  "district-4",
  "district-5",
  "final-boss",
];

export function getNextCampaignNode(id: CampaignNodeId): CampaignNodeId | null {
  const i = CAMPAIGN_ORDER.indexOf(id);
  return i >= 0 && i < CAMPAIGN_ORDER.length - 1 ? CAMPAIGN_ORDER[i + 1] : null;
}

export function isCampaignNodeUnlocked(completed: CampaignNodeId[], nodeId: CampaignNodeId): boolean {
  if (nodeId === "start") return true;
  const i = CAMPAIGN_ORDER.indexOf(nodeId);
  const prev = i > 0 ? CAMPAIGN_ORDER[i - 1] : null;
  return prev !== null && completed.includes(prev);
}

export const useRunner = create<RunnerState>()(
  persist(
    (set, get) => ({
      // Runtime Initial
      gameState: "title",
      selectedCharacter: "kai-jax",
      activeStoryMissionId: null,
      trainingSession: false,
      bloodwardChapterOneRun: null,
      bloodwardChapterTwoRun: null,
      bloodwardChapterThreeRun: null,
      bloodwardChapterFourRun: null,
      bloodwardChapterThirteenRun: null,
      bloodwardChapterFourteenRun: null,
      bloodwardChapterFifteenRun: null,
      bloodwardChapterTwelveRun: null,
      bloodwardChapterElevenRun: null,
      bloodwardChapterTenRun: null,
      bloodwardChapterNineRun: null,
      bloodwardChapterEightRun: null,
      bloodwardChapterSevenRun: null,
      bloodwardChapterSixRun: null,
      bloodwardChapterFiveRun: null,
      
      // Profiles Initial
      activeProfileIndex: 0,
      profiles: [
        { ...DEFAULT_PROFILE },
        { ...DEFAULT_PROFILE },
        { ...DEFAULT_PROFILE }
      ],

      // Progress Initial (Mirrors profile[0])
      totalScore: 0,
      campaignCompletedNodes: [],
      completedStoryMissionIds: [],
      storyLoot: [],
      completedRoamDistrictIds: [],
      unlockedUpgrades: [],

      setGameState: (gameState) =>
        set({
          gameState,
          ...(gameState !== "bloodward-chapter-one" ? { bloodwardChapterOneRun: null } : {}),
          ...(gameState !== "bloodward-chapter-two" ? { bloodwardChapterTwoRun: null } : {}),
          ...(gameState !== "bloodward-chapter-three" ? { bloodwardChapterThreeRun: null } : {}),
          ...(gameState !== "bloodward-chapter-four" ? { bloodwardChapterFourRun: null } : {}),
          ...(gameState !== "bloodward-chapter-thirteen" ? { bloodwardChapterThirteenRun: null } : {}),
          ...(gameState !== "bloodward-chapter-fourteen" ? { bloodwardChapterFourteenRun: null } : {}),
          ...(gameState !== "bloodward-chapter-fifteen" ? { bloodwardChapterFifteenRun: null } : {}),
          ...(gameState !== "bloodward-chapter-twelve" ? { bloodwardChapterTwelveRun: null } : {}),
          ...(gameState !== "bloodward-chapter-eleven" ? { bloodwardChapterElevenRun: null } : {}),
          ...(gameState !== "bloodward-chapter-ten" ? { bloodwardChapterTenRun: null } : {}),
          ...(gameState !== "bloodward-chapter-nine" ? { bloodwardChapterNineRun: null } : {}),
          ...(gameState !== "bloodward-chapter-eight" ? { bloodwardChapterEightRun: null } : {}),
          ...(gameState !== "bloodward-chapter-seven" ? { bloodwardChapterSevenRun: null } : {}),
          ...(gameState !== "bloodward-chapter-six" ? { bloodwardChapterSixRun: null } : {}),
          ...(gameState !== "bloodward-chapter-five" ? { bloodwardChapterFiveRun: null } : {}),
          ...(!["playing", "adventure"].includes(gameState) ? { trainingSession: false } : {}),
        }),
      startBloodwardChapterFifteen: () => {
        const { gameState, profiles, activeProfileIndex } = get();
        if (gameState !== "story-hub" || !hasBloodwardThroughFourteen(profiles[activeProfileIndex])) return;
        set({ gameState: "bloodward-chapter-fifteen", bloodwardChapterFifteenRun: newHiddenArmsRun(),
          selectedCharacter: "kai", activeStoryMissionId: null, trainingSession: false });
      },
      actBloodwardChapterFifteen: (action) => {
        const { gameState, bloodwardChapterFifteenRun: run, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "bloodward-chapter-fifteen" || !run || !hasBloodwardThroughFourteen(profile)) return;
        const next = advanceHiddenArms(run, action);
        if (next === run) return;
        if (hiddenArmsComplete(next) && !readChapterFifteenReceipt(profile.bloodwardChapterFifteenReceipt)) {
          const receipt = readChapterFifteenReceipt({ ruleset: HIDDEN_ARMS_RULESET, actions: next.actions });
          if (!receipt) return;
          const updated = [...profiles] as RunnerState["profiles"];
          updated[activeProfileIndex] = { ...profile, bloodwardChapterFifteenReceipt: receipt };
          set({ profiles: updated, bloodwardChapterFifteenRun: next });
        } else set({ bloodwardChapterFifteenRun: next });
      },
      retryBloodwardChapterFifteen: () => {
        const { gameState, bloodwardChapterFifteenRun, profiles, activeProfileIndex } = get();
        if (gameState === "bloodward-chapter-fifteen" && bloodwardChapterFifteenRun?.phase === "defeat" &&
          hasBloodwardThroughFourteen(profiles[activeProfileIndex])) set({ bloodwardChapterFifteenRun: newHiddenArmsRun() });
      },
      startBloodwardChapterFourteen: () => {
        const { gameState, profiles, activeProfileIndex } = get();
        if (gameState !== "story-hub" || !hasBloodwardThroughThirteen(profiles[activeProfileIndex])) return;
        set({ gameState: "bloodward-chapter-fourteen", bloodwardChapterFourteenRun: newTrainingRun(),
          selectedCharacter: "kai", activeStoryMissionId: null, trainingSession: false });
      },
      actBloodwardChapterFourteen: (action) => {
        const { gameState, bloodwardChapterFourteenRun: run, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "bloodward-chapter-fourteen" || !run || !hasBloodwardThroughThirteen(profile)) return;
        const next = advanceTraining(run, action);
        if (next === run) return;
        if (trainingComplete(next) && !readChapterFourteenReceipt(profile.bloodwardChapterFourteenReceipt)) {
          const receipt = readChapterFourteenReceipt({ ruleset: TRAINING_RULESET, actions: next.actions });
          if (!receipt) return;
          const updated = [...profiles] as RunnerState["profiles"];
          updated[activeProfileIndex] = { ...profile, bloodwardChapterFourteenReceipt: receipt };
          set({ profiles: updated, bloodwardChapterFourteenRun: next });
        } else set({ bloodwardChapterFourteenRun: next });
      },
      retryBloodwardChapterFourteen: () => {
        const { gameState, bloodwardChapterFourteenRun, profiles, activeProfileIndex } = get();
        if (gameState === "bloodward-chapter-fourteen" && bloodwardChapterFourteenRun?.phase === "defeat" &&
          hasBloodwardThroughThirteen(profiles[activeProfileIndex])) set({ bloodwardChapterFourteenRun: newTrainingRun() });
      },
      startBloodwardChapterThirteen: () => {
        const { gameState, profiles, activeProfileIndex } = get();
        if (gameState !== "story-hub" || !hasBloodwardThroughTwelve(profiles[activeProfileIndex])) return;
        set({ gameState: "bloodward-chapter-thirteen", bloodwardChapterThirteenRun: newSchoolRun(),
          selectedCharacter: "kai", activeStoryMissionId: null, trainingSession: false });
      },
      actBloodwardChapterThirteen: (action) => {
        const { gameState, bloodwardChapterThirteenRun: run, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "bloodward-chapter-thirteen" || !run || !hasBloodwardThroughTwelve(profile)) return;
        const next = advanceSchool(run, action);
        if (next === run) return;
        if (schoolComplete(next) && !readChapterThirteenReceipt(profile.bloodwardChapterThirteenReceipt)) {
          const receipt = readChapterThirteenReceipt({ ruleset: SCHOOL_RULESET, actions: next.actions });
          if (!receipt) return;
          const updated = [...profiles] as RunnerState["profiles"];
          updated[activeProfileIndex] = { ...profile, bloodwardChapterThirteenReceipt: receipt };
          set({ profiles: updated, bloodwardChapterThirteenRun: next });
        } else set({ bloodwardChapterThirteenRun: next });
      },
      retryBloodwardChapterThirteen: () => {
        const { gameState, bloodwardChapterThirteenRun, profiles, activeProfileIndex } = get();
        if (gameState === "bloodward-chapter-thirteen" && bloodwardChapterThirteenRun?.phase === "defeat" &&
          hasBloodwardThroughTwelve(profiles[activeProfileIndex])) set({ bloodwardChapterThirteenRun: newSchoolRun() });
      },
      startBloodwardChapterTwelve: () => {
        const { gameState, profiles, activeProfileIndex } = get();
        if (gameState !== "story-hub" || !hasBloodwardThroughEleven(profiles[activeProfileIndex])) return;
        set({ gameState: "bloodward-chapter-twelve", bloodwardChapterTwelveRun: newShelterRun(),
          selectedCharacter: "kai", activeStoryMissionId: null, trainingSession: false });
      },
      actBloodwardChapterTwelve: (action) => {
        const { gameState, bloodwardChapterTwelveRun: run, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "bloodward-chapter-twelve" || !run || !hasBloodwardThroughEleven(profile)) return;
        const next = advanceShelter(run, action);
        if (next === run) return;
        if (shelterComplete(next) && !readChapterTwelveReceipt(profile.bloodwardChapterTwelveReceipt)) {
          const receipt = readChapterTwelveReceipt({ ruleset: SHELTER_RULESET, actions: next.actions });
          if (!receipt) return;
          const updated = [...profiles] as RunnerState["profiles"];
          updated[activeProfileIndex] = { ...profile, bloodwardChapterTwelveReceipt: receipt };
          set({ profiles: updated, bloodwardChapterTwelveRun: next });
        } else set({ bloodwardChapterTwelveRun: next });
      },
      retryBloodwardChapterTwelve: () => {
        const { gameState, bloodwardChapterTwelveRun, profiles, activeProfileIndex } = get();
        if (gameState === "bloodward-chapter-twelve" && bloodwardChapterTwelveRun?.phase === "defeat" &&
          hasBloodwardThroughEleven(profiles[activeProfileIndex])) set({ bloodwardChapterTwelveRun: newShelterRun() });
      },
      startBloodwardChapterEleven: () => {
        const { gameState, profiles, activeProfileIndex } = get();
        if (gameState !== "story-hub" || !hasBloodwardThroughTen(profiles[activeProfileIndex])) return;
        set({ gameState: "bloodward-chapter-eleven", bloodwardChapterElevenRun: newHouseholdRun(),
          selectedCharacter: "kai", activeStoryMissionId: null, trainingSession: false });
      },
      actBloodwardChapterEleven: (action) => {
        const { gameState, bloodwardChapterElevenRun: run, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "bloodward-chapter-eleven" || !run || !hasBloodwardThroughTen(profile)) return;
        const next = advanceHousehold(run, action);
        if (next === run) return;
        if (householdComplete(next) && !readChapterElevenReceipt(profile.bloodwardChapterElevenReceipt)) {
          const receipt = readChapterElevenReceipt({ ruleset: HOUSEHOLD_RULESET, actions: next.actions });
          if (!receipt) return;
          const updated = [...profiles] as RunnerState["profiles"];
          updated[activeProfileIndex] = { ...profile, bloodwardChapterElevenReceipt: receipt };
          set({ profiles: updated, bloodwardChapterElevenRun: next });
        } else set({ bloodwardChapterElevenRun: next });
      },
      retryBloodwardChapterEleven: () => {
        const { gameState, bloodwardChapterElevenRun, profiles, activeProfileIndex } = get();
        if (gameState === "bloodward-chapter-eleven" && bloodwardChapterElevenRun?.phase === "defeat" &&
          hasBloodwardThroughTen(profiles[activeProfileIndex])) set({ bloodwardChapterElevenRun: newHouseholdRun() });
      },
      startBloodwardChapterTen: () => {
        const { gameState, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "story-hub" || !isChapterOneReceipt(profile.bloodwardChapterOneReceipt) || !readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) || !readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) || !readChapterFourReceipt(profile.bloodwardChapterFourReceipt) || !readChapterFiveReceipt(profile.bloodwardChapterFiveReceipt) || !readChapterSixReceipt(profile.bloodwardChapterSixReceipt) || !readChapterSevenReceipt(profile.bloodwardChapterSevenReceipt) || !readChapterEightReceipt(profile.bloodwardChapterEightReceipt) || !readChapterNineReceipt(profile.bloodwardChapterNineReceipt)) return;
        set({ gameState: "bloodward-chapter-ten", bloodwardChapterTenRun: newLoftRun(),
          selectedCharacter: "kai", activeStoryMissionId: null, trainingSession: false });
      },
      actBloodwardChapterTen: (action) => {
        const { gameState, bloodwardChapterTenRun: run, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "bloodward-chapter-ten" || !run || !isChapterOneReceipt(profile.bloodwardChapterOneReceipt) || !readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) || !readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) || !readChapterFourReceipt(profile.bloodwardChapterFourReceipt) || !readChapterFiveReceipt(profile.bloodwardChapterFiveReceipt) || !readChapterSixReceipt(profile.bloodwardChapterSixReceipt) || !readChapterSevenReceipt(profile.bloodwardChapterSevenReceipt) || !readChapterEightReceipt(profile.bloodwardChapterEightReceipt) || !readChapterNineReceipt(profile.bloodwardChapterNineReceipt)) return;
        const next = advanceLoft(run, action);
        if (next === run) return;
        if (loftComplete(next) && !profile.bloodwardChapterTenReceipt) {
          const receipt = readChapterTenReceipt({ ruleset: LOFT_RULESET, actions: next.actions });
          if (!receipt) return;
          const updated = [...profiles] as RunnerState["profiles"];
          updated[activeProfileIndex] = { ...profile, bloodwardChapterTenReceipt: receipt };
          set({ profiles: updated, bloodwardChapterTenRun: next });
        } else set({ bloodwardChapterTenRun: next });
      },
      retryBloodwardChapterTen: () => {
        const { gameState, bloodwardChapterTenRun, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState === "bloodward-chapter-ten" && bloodwardChapterTenRun?.phase === "defeat" &&
          isChapterOneReceipt(profile.bloodwardChapterOneReceipt) && readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) && readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) && readChapterFourReceipt(profile.bloodwardChapterFourReceipt) && readChapterFiveReceipt(profile.bloodwardChapterFiveReceipt) && readChapterSixReceipt(profile.bloodwardChapterSixReceipt) && readChapterSevenReceipt(profile.bloodwardChapterSevenReceipt) && readChapterEightReceipt(profile.bloodwardChapterEightReceipt) && readChapterNineReceipt(profile.bloodwardChapterNineReceipt)) set({ bloodwardChapterTenRun: newLoftRun() });
      },
      startBloodwardChapterNine: () => {
        const { gameState, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "story-hub" || !isChapterOneReceipt(profile.bloodwardChapterOneReceipt) || !readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) || !readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) || !readChapterFourReceipt(profile.bloodwardChapterFourReceipt) || !readChapterFiveReceipt(profile.bloodwardChapterFiveReceipt) || !readChapterSixReceipt(profile.bloodwardChapterSixReceipt) || !readChapterSevenReceipt(profile.bloodwardChapterSevenReceipt) || !readChapterEightReceipt(profile.bloodwardChapterEightReceipt)) return;
        set({ gameState: "bloodward-chapter-nine", bloodwardChapterNineRun: newDrillRun(),
          selectedCharacter: "kai", activeStoryMissionId: null, trainingSession: false });
      },
      actBloodwardChapterNine: (action) => {
        const { gameState, bloodwardChapterNineRun: run, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "bloodward-chapter-nine" || !run || !isChapterOneReceipt(profile.bloodwardChapterOneReceipt) || !readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) || !readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) || !readChapterFourReceipt(profile.bloodwardChapterFourReceipt) || !readChapterFiveReceipt(profile.bloodwardChapterFiveReceipt) || !readChapterSixReceipt(profile.bloodwardChapterSixReceipt) || !readChapterSevenReceipt(profile.bloodwardChapterSevenReceipt) || !readChapterEightReceipt(profile.bloodwardChapterEightReceipt)) return;
        const next = advanceDrill(run, action);
        if (next === run) return;
        if (drillComplete(next) && !profile.bloodwardChapterNineReceipt) {
          const receipt = readChapterNineReceipt({ ruleset: DRILL_RULESET, actions: next.actions });
          if (!receipt) return;
          const updated = [...profiles] as RunnerState["profiles"];
          updated[activeProfileIndex] = { ...profile, bloodwardChapterNineReceipt: receipt };
          set({ profiles: updated, bloodwardChapterNineRun: next });
        } else set({ bloodwardChapterNineRun: next });
      },
      retryBloodwardChapterNine: () => {
        const { gameState, bloodwardChapterNineRun, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState === "bloodward-chapter-nine" && bloodwardChapterNineRun?.phase === "defeat" &&
          isChapterOneReceipt(profile.bloodwardChapterOneReceipt) && readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) && readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) && readChapterFourReceipt(profile.bloodwardChapterFourReceipt) && readChapterFiveReceipt(profile.bloodwardChapterFiveReceipt) && readChapterSixReceipt(profile.bloodwardChapterSixReceipt) && readChapterSevenReceipt(profile.bloodwardChapterSevenReceipt) && readChapterEightReceipt(profile.bloodwardChapterEightReceipt)) set({ bloodwardChapterNineRun: newDrillRun() });
      },
      startBloodwardChapterEight: () => {
        const { gameState, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "story-hub" || !isChapterOneReceipt(profile.bloodwardChapterOneReceipt) || !readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) || !readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) || !readChapterFourReceipt(profile.bloodwardChapterFourReceipt) || !readChapterFiveReceipt(profile.bloodwardChapterFiveReceipt) || !readChapterSixReceipt(profile.bloodwardChapterSixReceipt) || !readChapterSevenReceipt(profile.bloodwardChapterSevenReceipt)) return;
        set({ gameState: "bloodward-chapter-eight", bloodwardChapterEightRun: newOathRun(),
          selectedCharacter: "kai", activeStoryMissionId: null, trainingSession: false });
      },
      actBloodwardChapterEight: (action) => {
        const { gameState, bloodwardChapterEightRun: run, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "bloodward-chapter-eight" || !run || !isChapterOneReceipt(profile.bloodwardChapterOneReceipt) || !readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) || !readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) || !readChapterFourReceipt(profile.bloodwardChapterFourReceipt) || !readChapterFiveReceipt(profile.bloodwardChapterFiveReceipt) || !readChapterSixReceipt(profile.bloodwardChapterSixReceipt) || !readChapterSevenReceipt(profile.bloodwardChapterSevenReceipt)) return;
        const next = advanceOath(run, action);
        if (next === run) return;
        if (oathComplete(next) && !profile.bloodwardChapterEightReceipt) {
          const receipt = readChapterEightReceipt({ ruleset: OATH_RULESET, actions: next.actions });
          if (!receipt) return;
          const updated = [...profiles] as RunnerState["profiles"];
          updated[activeProfileIndex] = { ...profile, bloodwardChapterEightReceipt: receipt };
          set({ profiles: updated, bloodwardChapterEightRun: next });
        } else set({ bloodwardChapterEightRun: next });
      },
      retryBloodwardChapterEight: () => {
        const { gameState, bloodwardChapterEightRun, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState === "bloodward-chapter-eight" && bloodwardChapterEightRun?.phase === "defeat" &&
          isChapterOneReceipt(profile.bloodwardChapterOneReceipt) && readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) && readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) && readChapterFourReceipt(profile.bloodwardChapterFourReceipt) && readChapterFiveReceipt(profile.bloodwardChapterFiveReceipt) && readChapterSixReceipt(profile.bloodwardChapterSixReceipt) && readChapterSevenReceipt(profile.bloodwardChapterSevenReceipt)) set({ bloodwardChapterEightRun: newOathRun() });
      },
      startBloodwardChapterSeven: () => {
        const { gameState, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "story-hub" || !isChapterOneReceipt(profile.bloodwardChapterOneReceipt) || !readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) || !readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) || !readChapterFourReceipt(profile.bloodwardChapterFourReceipt) || !readChapterFiveReceipt(profile.bloodwardChapterFiveReceipt) || !readChapterSixReceipt(profile.bloodwardChapterSixReceipt)) return;
        set({ gameState: "bloodward-chapter-seven", bloodwardChapterSevenRun: newCampRun(),
          selectedCharacter: "kai", activeStoryMissionId: null, trainingSession: false });
      },
      actBloodwardChapterSeven: (action) => {
        const { gameState, bloodwardChapterSevenRun: run, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "bloodward-chapter-seven" || !run || !isChapterOneReceipt(profile.bloodwardChapterOneReceipt) || !readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) || !readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) || !readChapterFourReceipt(profile.bloodwardChapterFourReceipt) || !readChapterFiveReceipt(profile.bloodwardChapterFiveReceipt) || !readChapterSixReceipt(profile.bloodwardChapterSixReceipt)) return;
        const next = advanceCamp(run, action);
        if (next === run) return;
        if (campComplete(next) && !profile.bloodwardChapterSevenReceipt) {
          const receipt = readChapterSevenReceipt({ ruleset: CAMP_RULESET, actions: next.actions });
          if (!receipt) return;
          const updated = [...profiles] as RunnerState["profiles"];
          updated[activeProfileIndex] = { ...profile, bloodwardChapterSevenReceipt: receipt };
          set({ profiles: updated, bloodwardChapterSevenRun: next });
        } else set({ bloodwardChapterSevenRun: next });
      },
      retryBloodwardChapterSeven: () => {
        const { gameState, bloodwardChapterSevenRun, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState === "bloodward-chapter-seven" && bloodwardChapterSevenRun?.phase === "defeat" &&
          isChapterOneReceipt(profile.bloodwardChapterOneReceipt) && readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) && readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) && readChapterFourReceipt(profile.bloodwardChapterFourReceipt) && readChapterFiveReceipt(profile.bloodwardChapterFiveReceipt) && readChapterSixReceipt(profile.bloodwardChapterSixReceipt)) set({ bloodwardChapterSevenRun: newCampRun() });
      },
      startBloodwardChapterSix: () => {
        const { gameState, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "story-hub" || !isChapterOneReceipt(profile.bloodwardChapterOneReceipt) || !readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) || !readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) || !readChapterFourReceipt(profile.bloodwardChapterFourReceipt) || !readChapterFiveReceipt(profile.bloodwardChapterFiveReceipt)) return;
        set({ gameState: "bloodward-chapter-six", bloodwardChapterSixRun: newWarningRun(),
          selectedCharacter: "kai", activeStoryMissionId: null, trainingSession: false });
      },
      actBloodwardChapterSix: (action) => {
        const { gameState, bloodwardChapterSixRun: run, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "bloodward-chapter-six" || !run || !isChapterOneReceipt(profile.bloodwardChapterOneReceipt) || !readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) || !readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) || !readChapterFourReceipt(profile.bloodwardChapterFourReceipt) || !readChapterFiveReceipt(profile.bloodwardChapterFiveReceipt)) return;
        const next = advanceWarning(run, action);
        if (next === run) return;
        if (warningComplete(next) && !profile.bloodwardChapterSixReceipt) {
          const receipt = readChapterSixReceipt({ ruleset: WARNING_RULESET, actions: next.actions });
          if (!receipt) return;
          const updated = [...profiles] as RunnerState["profiles"];
          updated[activeProfileIndex] = { ...profile, bloodwardChapterSixReceipt: receipt };
          set({ profiles: updated, bloodwardChapterSixRun: next });
        } else set({ bloodwardChapterSixRun: next });
      },
      retryBloodwardChapterSix: () => {
        const { gameState, bloodwardChapterSixRun, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState === "bloodward-chapter-six" && bloodwardChapterSixRun?.phase === "defeat" &&
          isChapterOneReceipt(profile.bloodwardChapterOneReceipt) && readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) && readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) && readChapterFourReceipt(profile.bloodwardChapterFourReceipt) && readChapterFiveReceipt(profile.bloodwardChapterFiveReceipt)) set({ bloodwardChapterSixRun: newWarningRun() });
      },
      startBloodwardChapterFive: () => {
        const { gameState, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "story-hub" || !isChapterOneReceipt(profile.bloodwardChapterOneReceipt) || !readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) || !readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) || !readChapterFourReceipt(profile.bloodwardChapterFourReceipt)) return;
        set({ gameState: "bloodward-chapter-five", bloodwardChapterFiveRun: newHighRoadRun(),
          selectedCharacter: "kai", activeStoryMissionId: null, trainingSession: false });
      },
      actBloodwardChapterFive: (action) => {
        const { gameState, bloodwardChapterFiveRun: run, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "bloodward-chapter-five" || !run || !isChapterOneReceipt(profile.bloodwardChapterOneReceipt) || !readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) || !readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) || !readChapterFourReceipt(profile.bloodwardChapterFourReceipt)) return;
        const next = advanceHighRoad(run, action);
        if (next === run) return;
        if (highRoadComplete(next) && !profile.bloodwardChapterFiveReceipt) {
          const receipt = readChapterFiveReceipt({ ruleset: HIGH_ROAD_RULESET, actions: next.actions });
          if (!receipt) return;
          const updated = [...profiles] as RunnerState["profiles"];
          updated[activeProfileIndex] = { ...profile, bloodwardChapterFiveReceipt: receipt };
          set({ profiles: updated, bloodwardChapterFiveRun: next });
        } else set({ bloodwardChapterFiveRun: next });
      },
      retryBloodwardChapterFive: () => {
        const { gameState, bloodwardChapterFiveRun, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState === "bloodward-chapter-five" && bloodwardChapterFiveRun?.phase === "defeat" &&
          isChapterOneReceipt(profile.bloodwardChapterOneReceipt) && readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) && readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt) && readChapterFourReceipt(profile.bloodwardChapterFourReceipt)) set({ bloodwardChapterFiveRun: newHighRoadRun() });
      },
      startBloodwardChapterFour: () => {
        const { gameState, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "story-hub" || !isChapterOneReceipt(profile.bloodwardChapterOneReceipt) || !readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) || !readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt)) return;
        set({ gameState: "bloodward-chapter-four", bloodwardChapterFourRun: newRescueRun(),
          selectedCharacter: "kai", activeStoryMissionId: null, trainingSession: false });
      },
      actBloodwardChapterFour: (action) => {
        const { gameState, bloodwardChapterFourRun: run, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "bloodward-chapter-four" || !run || !isChapterOneReceipt(profile.bloodwardChapterOneReceipt) || !readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) || !readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt)) return;
        const next = advanceRescue(run, action);
        if (next === run) return;
        if (rescueComplete(next) && !profile.bloodwardChapterFourReceipt) {
          const receipt = readChapterFourReceipt({ ruleset: RESCUE_RULESET, actions: next.actions });
          if (!receipt) return;
          const updated = [...profiles] as RunnerState["profiles"];
          updated[activeProfileIndex] = { ...profile, bloodwardChapterFourReceipt: receipt };
          set({ profiles: updated, bloodwardChapterFourRun: next });
        } else set({ bloodwardChapterFourRun: next });
      },
      retryBloodwardChapterFour: () => {
        const { gameState, bloodwardChapterFourRun, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState === "bloodward-chapter-four" && bloodwardChapterFourRun?.phase === "defeat" &&
          isChapterOneReceipt(profile.bloodwardChapterOneReceipt) && readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt) && readChapterThreeReceipt(profile.bloodwardChapterThreeReceipt)) set({ bloodwardChapterFourRun: newRescueRun() });
      },
      startBloodwardChapterThree: () => {
        const { gameState, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "story-hub" || !isChapterOneReceipt(profile.bloodwardChapterOneReceipt) || !readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt)) return;
        set({ gameState: "bloodward-chapter-three", bloodwardChapterThreeRun: newHearingRun(),
          selectedCharacter: "kai", activeStoryMissionId: null, trainingSession: false });
      },
      actBloodwardChapterThree: (action) => {
        const { gameState, bloodwardChapterThreeRun: run, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState !== "bloodward-chapter-three" || !run || !isChapterOneReceipt(profile.bloodwardChapterOneReceipt) || !readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt)) return;
        const next = advanceHearing(run, action);
        if (next === run) return;
        if (hearingComplete(next) && !profile.bloodwardChapterThreeReceipt) {
          const receipt = readChapterThreeReceipt({ ruleset: HEARING_RULESET, actions: next.actions });
          if (!receipt) return;
          const updated = [...profiles] as RunnerState["profiles"];
          updated[activeProfileIndex] = { ...profile, bloodwardChapterThreeReceipt: receipt };
          set({ profiles: updated, bloodwardChapterThreeRun: next });
        } else set({ bloodwardChapterThreeRun: next });
      },
      retryBloodwardChapterThree: () => {
        const { gameState, bloodwardChapterThreeRun, profiles, activeProfileIndex } = get();
        const profile = profiles[activeProfileIndex];
        if (gameState === "bloodward-chapter-three" && bloodwardChapterThreeRun?.failure &&
            isChapterOneReceipt(profile.bloodwardChapterOneReceipt) && readChapterTwoReceipt(profile.bloodwardChapterTwoReceipt)) set({ bloodwardChapterThreeRun: newHearingRun() });
      },
      startBloodwardChapterTwo: () => {
        const { gameState, profiles, activeProfileIndex } = get();
        if (gameState !== "story-hub" || !isChapterOneReceipt(profiles[activeProfileIndex].bloodwardChapterOneReceipt)) return;
        set({ gameState: "bloodward-chapter-two", bloodwardChapterTwoRun: newCourtyardRun(),
          selectedCharacter: "jax", activeStoryMissionId: null, trainingSession: false });
      },
      actBloodwardChapterTwo: (action) => {
        const { gameState, bloodwardChapterTwoRun: run, profiles, activeProfileIndex } = get();
        if (gameState !== "bloodward-chapter-two" || !run || !isChapterOneReceipt(profiles[activeProfileIndex].bloodwardChapterOneReceipt)) return;
        const next = advanceCourtyard(run, action);
        if (next === run) return;
        if (next.phase === "complete" && !profiles[activeProfileIndex].bloodwardChapterTwoReceipt) {
          const receipt = readChapterTwoReceipt({ ruleset: COURTYARD_RULESET, actions: next.actions });
          if (!receipt) return;
          const updated = [...profiles] as RunnerState["profiles"];
          updated[activeProfileIndex] = { ...updated[activeProfileIndex], bloodwardChapterTwoReceipt: receipt };
          set({ profiles: updated, bloodwardChapterTwoRun: next });
        } else set({ bloodwardChapterTwoRun: next });
      },
      retryBloodwardChapterTwo: () => {
        const { gameState, bloodwardChapterTwoRun, profiles, activeProfileIndex } = get();
        if (gameState === "bloodward-chapter-two" && bloodwardChapterTwoRun?.phase === "defeat" &&
            isChapterOneReceipt(profiles[activeProfileIndex].bloodwardChapterOneReceipt)) set({ bloodwardChapterTwoRun: newCourtyardRun() });
      },
      startBloodwardChapterOne: () => {
        if (get().gameState !== "story-hub") return;
        set({ gameState: "bloodward-chapter-one", bloodwardChapterOneRun: newChapterOneRun(),
          selectedCharacter: "kai-jax", activeStoryMissionId: null, trainingSession: false });
      },
      chooseBloodwardChapterOne: (choiceId) => {
        const { gameState, bloodwardChapterOneRun: run, profiles, activeProfileIndex } = get();
        if (gameState !== "bloodward-chapter-one" || !run) return;
        const next = advanceChapterOne(run, choiceId);
        if (next === run) return;
        if (isChapterOneReceipt(next.choices) && !profiles[activeProfileIndex].bloodwardChapterOneReceipt) {
          const updated = [...profiles] as RunnerState["profiles"];
          updated[activeProfileIndex] = { ...updated[activeProfileIndex], bloodwardChapterOneReceipt: [...next.choices] };
          set({ bloodwardChapterOneRun: next, profiles: updated });
        } else {
          set({ bloodwardChapterOneRun: next });
        }
      },
      retryBloodwardChapterOne: () => {
        if (get().gameState === "bloodward-chapter-one" && get().bloodwardChapterOneRun?.failure) {
          set({ bloodwardChapterOneRun: newChapterOneRun() });
        }
      },
      setTrainingSession: (trainingSession) => set({ trainingSession }),
      setCharacter: (selectedCharacter) => {
        if (selectedCharacter !== null && isArchivedCharacter(selectedCharacter)) return;
        set({ selectedCharacter });
      },
      setActiveStoryMission: (activeStoryMissionId) => set({ activeStoryMissionId }),
      
      addScore: (points) => {
        const { totalScore, activeProfileIndex, profiles } = get();
        const newScore = totalScore + points;
        const newProfiles = [...profiles] as [ProfileData, ProfileData, ProfileData];
        newProfiles[activeProfileIndex] = { ...newProfiles[activeProfileIndex], totalScore: newScore };
        set({ totalScore: newScore, profiles: newProfiles });
      },

      setCampaignCompleted: (nodeId) => {
        const { campaignCompletedNodes, activeProfileIndex, profiles } = get();
        if (campaignCompletedNodes.includes(nodeId)) return;
        
        const newNodes = [...campaignCompletedNodes, nodeId];
        const newProfiles = [...profiles] as [ProfileData, ProfileData, ProfileData];
        newProfiles[activeProfileIndex] = { ...newProfiles[activeProfileIndex], campaignCompletedNodes: newNodes };
        
        set({
          campaignCompletedNodes: newNodes,
          profiles: newProfiles,
        });
      },

      setMissionCompleted: (missionKey) => {
        const { completedStoryMissionIds, activeProfileIndex, profiles } = get();
        if (completedStoryMissionIds.includes(missionKey)) return;
        
        const newKeys = [...completedStoryMissionIds, missionKey];
        const newProfiles = [...profiles] as [ProfileData, ProfileData, ProfileData];
        newProfiles[activeProfileIndex] = { ...newProfiles[activeProfileIndex], completedStoryMissionIds: newKeys };
        
        set({
          completedStoryMissionIds: newKeys,
          profiles: newProfiles,
        });
      },

      settleStoryClear: (missionId, points, loot, title) => {
        const { totalScore, completedStoryMissionIds, storyLoot, activeProfileIndex, profiles } = get();
        if (completedStoryMissionIds.some(id => id === missionId || id === `story:${missionId}`)) return false;
        if (!missionId || !Number.isSafeInteger(points) || points < 0 ||
            !Number.isSafeInteger(totalScore + points)) return false;
        const nextScore = totalScore + points;
        const nextKeys = [...completedStoryMissionIds, missionId];
        const nextLoot = [...new Set([...storyLoot, ...loot.filter(item => typeof item === "string" && item.trim().length > 0)])];
        const nextProfiles = [...profiles] as [ProfileData, ProfileData, ProfileData];
        nextProfiles[activeProfileIndex] = {
          ...nextProfiles[activeProfileIndex], totalScore: nextScore,
          completedStoryMissionIds: nextKeys, storyLoot: nextLoot, lastPlayedTitle: title,
        };
        set({ totalScore: nextScore, completedStoryMissionIds: nextKeys, storyLoot: nextLoot, profiles: nextProfiles });
        return true;
      },

      // Unique permanent loot is owned by the active save profile, not the transient result overlay.
      grantStoryLoot: (loot) => {
        const { storyLoot, activeProfileIndex, profiles } = get();
        const nextLoot = [...new Set([...storyLoot, ...loot.filter((item) => typeof item === "string" && item.trim().length > 0)])];
        if (nextLoot.length === storyLoot.length) return;
        const newProfiles = [...profiles] as [ProfileData, ProfileData, ProfileData];
        newProfiles[activeProfileIndex] = { ...newProfiles[activeProfileIndex], storyLoot: nextLoot };
        set({ storyLoot: nextLoot, profiles: newProfiles });
      },

      setLastPlayedTitle: (lastPlayedTitle) => {
        const { activeProfileIndex, profiles } = get();
        const newProfiles = [...profiles] as [ProfileData, ProfileData, ProfileData];
        newProfiles[activeProfileIndex] = { ...newProfiles[activeProfileIndex], lastPlayedTitle };
        set({ profiles: newProfiles });
      },

      setRoamDistrictCompleted: (districtKey) => {
        const { completedRoamDistrictIds, activeProfileIndex, profiles } = get();
        if (completedRoamDistrictIds.includes(districtKey)) return;
        
        const newKeys = [...completedRoamDistrictIds, districtKey];
        const newProfiles = [...profiles] as [ProfileData, ProfileData, ProfileData];
        newProfiles[activeProfileIndex] = { ...newProfiles[activeProfileIndex], completedRoamDistrictIds: newKeys };
        
        set({
          completedRoamDistrictIds: newKeys,
          profiles: newProfiles,
        });
      },

      switchProfile: (index) => {
        const { profiles } = get();
        if (!Number.isInteger(index) || index < 0 || index >= profiles.length) return;
        const targetProfile = profiles[index];
        set({
          activeProfileIndex: index,
          bloodwardChapterOneRun: null,
          bloodwardChapterTwoRun: null,
          bloodwardChapterThreeRun: null,
          bloodwardChapterFourRun: null,
          bloodwardChapterThirteenRun: null,
          bloodwardChapterFourteenRun: null,
          bloodwardChapterFifteenRun: null,
          bloodwardChapterTwelveRun: null,
          bloodwardChapterElevenRun: null,
          bloodwardChapterTenRun: null,
          bloodwardChapterNineRun: null,
          bloodwardChapterEightRun: null,
          bloodwardChapterSevenRun: null,
          bloodwardChapterSixRun: null,
          bloodwardChapterFiveRun: null,
          ...(["bloodward-chapter-one", "bloodward-chapter-two", "bloodward-chapter-three", "bloodward-chapter-four", "bloodward-chapter-five", "bloodward-chapter-six", "bloodward-chapter-seven", "bloodward-chapter-eight", "bloodward-chapter-nine", "bloodward-chapter-ten", "bloodward-chapter-eleven", "bloodward-chapter-twelve", "bloodward-chapter-thirteen", "bloodward-chapter-fourteen", "bloodward-chapter-fifteen"].includes(get().gameState) ? { gameState: "story-hub" as const } : {}),
          totalScore: targetProfile.totalScore,
          campaignCompletedNodes: targetProfile.campaignCompletedNodes,
          completedStoryMissionIds: targetProfile.completedStoryMissionIds || [],
          storyLoot: targetProfile.storyLoot || [],
          completedRoamDistrictIds: targetProfile.completedRoamDistrictIds || [],
          unlockedUpgrades: targetProfile.unlockedUpgrades,
          // Runtime mission/session context must never leak between save slots.
          activeStoryMissionId: null,
          trainingSession: false,
          selectedCharacter: "kai-jax",
        });
      },

      resetProfile: (index) => {
        if (!Number.isInteger(index) || index < 0 || index >= get().profiles.length) return;
        const newProfiles = [...get().profiles] as [ProfileData, ProfileData, ProfileData];
        newProfiles[index] = { ...DEFAULT_PROFILE };
        
        if (get().activeProfileIndex === index) {
          set({
            profiles: newProfiles,
            bloodwardChapterOneRun: null,
            bloodwardChapterTwoRun: null,
            bloodwardChapterThreeRun: null,
            bloodwardChapterFourRun: null,
            bloodwardChapterThirteenRun: null,
            bloodwardChapterFourteenRun: null,
            bloodwardChapterFifteenRun: null,
            bloodwardChapterTwelveRun: null,
            bloodwardChapterElevenRun: null,
            bloodwardChapterTenRun: null,
            bloodwardChapterNineRun: null,
            bloodwardChapterEightRun: null,
            bloodwardChapterSevenRun: null,
            bloodwardChapterSixRun: null,
            bloodwardChapterFiveRun: null,
            ...(["bloodward-chapter-one", "bloodward-chapter-two", "bloodward-chapter-three", "bloodward-chapter-four", "bloodward-chapter-five", "bloodward-chapter-six", "bloodward-chapter-seven", "bloodward-chapter-eight", "bloodward-chapter-nine", "bloodward-chapter-ten", "bloodward-chapter-eleven", "bloodward-chapter-twelve", "bloodward-chapter-thirteen", "bloodward-chapter-fourteen", "bloodward-chapter-fifteen"].includes(get().gameState) ? { gameState: "story-hub" as const } : {}),
            totalScore: DEFAULT_PROFILE.totalScore,
            campaignCompletedNodes: DEFAULT_PROFILE.campaignCompletedNodes,
            completedStoryMissionIds: DEFAULT_PROFILE.completedStoryMissionIds,
            storyLoot: DEFAULT_PROFILE.storyLoot,
            completedRoamDistrictIds: DEFAULT_PROFILE.completedRoamDistrictIds,
            unlockedUpgrades: DEFAULT_PROFILE.unlockedUpgrades,
          });
        } else {
          set({ profiles: newProfiles });
        }
      }
    }),
    {
      name: "kai-jax-save",
      version: RUNNER_SAVE_VERSION,
      storage: createJSONStorage(() => runnerStorage),
      migrate: (persisted) => persisted as RunnerState,
      partialize: (state) => ({
        activeProfileIndex: state.activeProfileIndex,
        profiles: state.profiles,
      }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<RunnerState>;
        const rawProfiles = Array.isArray(saved.profiles) ? saved.profiles : [];
        const profiles = [
          normalizeProfile(rawProfiles[0]),
          normalizeProfile(rawProfiles[1]),
          normalizeProfile(rawProfiles[2]),
        ] as [ProfileData, ProfileData, ProfileData];

        const activeProfileIndex =
          typeof saved.activeProfileIndex === "number" &&
          Number.isInteger(saved.activeProfileIndex) &&
          saved.activeProfileIndex >= 0 &&
          saved.activeProfileIndex < profiles.length
            ? saved.activeProfileIndex
            : 0;
        const active = profiles[activeProfileIndex];

        // Screen/runtime state intentionally resets every app launch. Persisted
        // saves carry profile progression only; an old saved gameState must
        // never bypass the cinematic intro -> title -> main-menu launch path.
        return {
          ...current,
          profiles,
          activeProfileIndex,
          totalScore: active.totalScore,
          campaignCompletedNodes: active.campaignCompletedNodes,
          completedStoryMissionIds: active.completedStoryMissionIds,
          storyLoot: active.storyLoot,
          completedRoamDistrictIds: active.completedRoamDistrictIds,
          unlockedUpgrades: active.unlockedUpgrades,
          gameState: "title",
          bloodwardChapterOneRun: null,
          bloodwardChapterTwoRun: null,
          bloodwardChapterThreeRun: null,
          bloodwardChapterFourRun: null,
          bloodwardChapterThirteenRun: null,
          bloodwardChapterFourteenRun: null,
          bloodwardChapterFifteenRun: null,
          bloodwardChapterTwelveRun: null,
          bloodwardChapterElevenRun: null,
          bloodwardChapterTenRun: null,
          bloodwardChapterNineRun: null,
          bloodwardChapterEightRun: null,
          bloodwardChapterSevenRun: null,
          bloodwardChapterSixRun: null,
          bloodwardChapterFiveRun: null,
          selectedCharacter: "kai-jax",
          activeStoryMissionId: null,
          trainingSession: false,
        };
      },
    }
  )
);

/** Read the actual primary save, never the in-memory store or fallback backup.
 * A swallowed quota/permission error must not look like a committed reward. */
export function isStoryClearDurable(missionId: string): boolean {
  try {
    const { activeProfileIndex, profiles } = useRunner.getState();
    const expected = profiles[activeProfileIndex];
    const raw = localStorage.getItem("kai-jax-save");
    if (!raw || !expected.completedStoryMissionIds.some(id => id === missionId || id === `story:${missionId}`)) return false;
    const saved = JSON.parse(raw).state;
    return saved.activeProfileIndex === activeProfileIndex &&
      JSON.stringify(saved.profiles?.[activeProfileIndex]) === JSON.stringify(expected);
  } catch { return false; }
}

/** Retry the same in-memory profile snapshot; never grant the reward again. */
export function retryStoryClearSave(missionId: string): boolean {
  if (!useRunner.getState().completedStoryMissionIds.some(id => id === missionId || id === `story:${missionId}`)) return false;
  useRunner.setState({ profiles: useRunner.getState().profiles });
  return isStoryClearDurable(missionId);
}

// Expose for cross-store access without circular imports
if (typeof window !== 'undefined') {
  (window as any).runnerStore = useRunner;
}





