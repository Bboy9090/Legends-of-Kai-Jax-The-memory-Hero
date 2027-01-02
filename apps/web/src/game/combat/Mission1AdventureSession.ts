import { useAdventure, type AdventureEnemy, type EnemyAIState } from '../../lib/stores/useAdventure';
import { useMissions } from '../../lib/stores/useMissions';
import { EncounterDirector, type MissionWave } from './EncounterDirector';
import type { EnemyContract, EnemyDamageResult } from './EnemyStateMachine';
import { isMission1Id } from './mission1Identity';
import { launchAirborne, stepAirborne, type AirborneMotion } from './airborneJuggle';
import { DUO_TUNING, isCounterWindowOpen, isTargetInFrontArc } from './duoCombat';
import { useDuoCombat } from '../../lib/stores/useDuoCombat';

const RENDER_AI_STATE: Record<EnemyContract['currentState'], EnemyAIState> = {
  IDLE: 'idle', DETECTION: 'chase', APPROACH: 'chase', RETREAT: 'retreat',
  TELEGRAPH: 'telegraph', ATTACK: 'attack', RECOVERY: 'idle', STAGGER: 'stun',
  DEATH: 'idle', TELEPORT: 'chase', PHASE_TRANSITION: 'idle',
};

const HUD_WAVE: Record<MissionWave, number> = {
  WAVE_1: 1, WAVE_2: 2, WAVE_3: 3, WAVE_4: 4, ELITE: 5, BOSS: 6, VICTORY: 6,
};

/** Single Mission 1 simulation owner; the adventure store is its render projection. */
export class Mission1AdventureSession {
  public readonly director = new EncounterDirector();
  private completed = false;
  private readonly airborneOverrides = new Map<string, AirborneMotion>();
  private readonly damageHandler = (id: string, amount: number, heavy: boolean): number => {
    return this.applyDamage(id, amount, heavy)?.damageDealt ?? 0;
  };
  private readonly counterHandler = (id: string): number => {
    const state = useAdventure.getState();
    if (!this.active || this.completed || state.isPaused || state.player.health <= 0 || state.duoFinisherTimer > 0) return 0;
    const enemy = this.director.getEnemies().find((candidate) => candidate.id === id && !candidate.isDead);
    // Revalidate against live director state, not possibly stale render data.
    if (!enemy || enemy.currentState !== 'TELEGRAPH' ||
        !isTargetInFrontArc(state.player, { posX: enemy.position.x, posZ: enemy.position.z }, DUO_TUNING.counterRange) ||
        !isCounterWindowOpen({
          telegraphTimer: enemy.stateTimerMs / 1000,
          telegraphDuration: enemy.stats.telegraphDurationMs / 1000,
        }, useDuoCombat.getState().partner)) return 0;
    const result = this.director.applyCounterToEnemy(id, DUO_TUNING.counterDamage, DUO_TUNING.counterStunSec * 1000);
    if (result?.triggeredDeath) useAdventure.setState((current) => ({ enemiesDefeated: current.enemiesDefeated + 1 }));
    this.publish();
    return result?.damageDealt ?? 0;
  };
  private readonly launchHandler = (
    id: string, directionX: number, directionZ: number, verticalVelocity: number, horizontalSpeed: number,
  ): void => {
    const enemy = this.director.getEnemies().find((candidate) => candidate.id === id && !candidate.isDead);
    if (!enemy) return;
    const current = this.airborneOverrides.get(id) ?? {
      posX: enemy.position.x, posY: enemy.position.y, posZ: enemy.position.z,
      velocityX: 0, velocityY: 0, velocityZ: 0, stunTimer: enemy.stats.staggerDurationMs / 1000,
    };
    const launched = launchAirborne(current, directionX, directionZ, verticalVelocity, horizontalSpeed);
    this.airborneOverrides.set(id, launched);
    this.director.setEnemyPosition(id, { x: launched.posX, y: launched.posY, z: launched.posZ });
  };

  constructor(missionId: string) {
    if (!isMission1Id(missionId)) throw new Error('Mission1AdventureSession requires Mission 1');
    useAdventure.setState({
      encounterDamageHandler: this.damageHandler,
      encounterCounterHandler: this.counterHandler,
      encounterLaunchHandler: this.launchHandler,
    });
    useMissions.getState().startMission('story', 'story_act1_m1');
    this.publish();
  }

  private get active(): boolean {
    const state = useAdventure.getState();
    return state.encounterDamageHandler === this.damageHandler && isMission1Id(state.missionId);
  }

  public applyDamage(id: string, amount: number, heavy = false): EnemyDamageResult | null {
    const state = useAdventure.getState();
    if (!this.active || this.completed || state.isPaused || state.player.health <= 0
      || !Number.isFinite(amount) || amount <= 0) return null;
    const before = this.director.getEnemies().find((enemy) => enemy.id === id);
    const result = this.director.applyDamageToEnemy(id, amount, heavy);
    if (before && !before.isDead && result?.triggeredDeath) {
      useAdventure.setState((current) => ({ enemiesDefeated: current.enemiesDefeated + 1 }));
    }
    this.publish();
    return result;
  }

  public tick(rawDelta: number): void {
    const initial = useAdventure.getState();
    if (!this.active || this.completed || initial.isPaused || initial.player.health <= 0) return;
    const dt = Number.isFinite(rawDelta) ? Math.max(0, Math.min(rawDelta, 0.05)) : 0;
    if (dt === 0 || initial.player.hitStopTimer > 0) return;

    const state = useAdventure.getState();
    const player = state.player;
    const scaledDt = dt * player.timeScale;
    this.director.update(scaledDt * 1000, {
      x: player.posX, y: player.posY, z: player.posZ,
    }, player.invulnTimer > 0);

    for (const [id, motion] of this.airborneOverrides) {
      const step = stepAirborne(motion, scaledDt);
      if (step.grounded) {
        this.airborneOverrides.delete(id);
      } else {
        this.airborneOverrides.set(id, step.motion);
      }
      this.director.setEnemyPosition(id, {
        x: step.motion.posX,
        y: step.motion.posY,
        z: step.motion.posZ,
      });
    }

    for (const damage of this.director.drainPlayerDamage()) {
      const current = useAdventure.getState();
      if (current.player.health <= 0) break;
      if (current.player.invulnTimer > 0) continue;
      current.damagePlayer(damage);
      current.setInvulnTimer(0.42);
    }
    this.publish();
    if (this.director.isMissionCompleted() && useAdventure.getState().player.health > 0) {
      this.completed = true;
      useMissions.getState().completeMission(true);
      useAdventure.setState({ districtCompleted: true });
    }
  }

  private publish(): void {
    const player = useAdventure.getState().player;
    const enemies: AdventureEnemy[] = this.director.getEnemies().map((enemy) => {
      const airborne = this.airborneOverrides.get(enemy.id);
      if (enemy.isDead) this.airborneOverrides.delete(enemy.id);
      return {
      id: enemy.id, fighterId: enemy.type.toLowerCase(),
      tier: enemy.type === 'VOID_STALKER_PRIME' ? 'boss2' : enemy.type === 'CORRUPTION_BRUTE' ? 'boss1' : 'minion1',
      posX: airborne?.posX ?? enemy.position.x, posY: airborne?.posY ?? enemy.position.y, posZ: airborne?.posZ ?? enemy.position.z,
      airborneVelocityX: airborne?.velocityX,
      airborneVelocityY: airborne?.velocityY,
      airborneVelocityZ: airborne?.velocityZ,
      rotY: Math.atan2(player.posX - enemy.position.x, player.posZ - enemy.position.z),
      health: enemy.stats.currentHealth, maxHealth: enemy.stats.maxHealth,
      isAggro: enemy.currentState !== 'IDLE', isAttacking: enemy.currentState === 'ATTACK',
      isDead: enemy.isDead, aiState: RENDER_AI_STATE[enemy.currentState],
      telegraphTimer: enemy.stateTimerMs / 1000,
      telegraphDuration: enemy.stats.telegraphDurationMs / 1000,
      patrolTargetX: enemy.position.x, patrolTargetZ: enemy.position.z,
      stunTimer: airborne?.stunTimer ?? (enemy.isStaggered ? Math.max(0, (enemy.counterStaggerDurationMs ?? enemy.stats.staggerDurationMs) - enemy.stateTimerMs) / 1000 : 0),
    };
    });
    useAdventure.setState({ enemies, waveCount: HUD_WAVE[this.director.getCurrentWave()] });
  }

  public dispose(): void {
    this.airborneOverrides.clear();
    const state = useAdventure.getState();
    if (state.encounterDamageHandler === this.damageHandler || state.encounterCounterHandler === this.counterHandler || state.encounterLaunchHandler === this.launchHandler) {
      useAdventure.setState({ encounterDamageHandler: null, encounterCounterHandler: null, encounterLaunchHandler: null });
    }
  }
}
