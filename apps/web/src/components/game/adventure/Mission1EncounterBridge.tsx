import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAdventure, type EnemyAIState } from '../../../lib/stores/useAdventure';
import { EncounterDirector, type MissionWave } from '../../../game/combat/EncounterDirector';
import type { EnemyAIState as DirectorEnemyAIState } from '../../../game/combat/EnemyStateMachine';
import { useRunner } from '../../../lib/stores/useRunner';

const MISSION_1_IDS = new Set(['story_act1_m1', 'm1', 'story_1']);

export function isGoldSliceMission1Id(id: string | null | undefined): boolean {
  return typeof id === 'string' && MISSION_1_IDS.has(id);
}

function toAdventureAIState(state: DirectorEnemyAIState): EnemyAIState {
  switch (state) {
    case 'IDLE':
      return 'idle';
    case 'DETECTION':
    case 'APPROACH':
      return 'chase';
    case 'RETREAT':
      return 'retreat';
    case 'TELEGRAPH':
    case 'TELEPORT':
    case 'PHASE_TRANSITION':
      return 'telegraph';
    case 'ATTACK':
      return 'attack';
    case 'STAGGER':
      return 'stun';
    case 'RECOVERY':
    case 'DEATH':
    default:
      return 'idle';
  }
}

function waveNumber(wave: MissionWave): number {
  switch (wave) {
    case 'WAVE_1': return 1;
    case 'WAVE_2': return 2;
    case 'WAVE_3': return 3;
    case 'WAVE_4': return 4;
    case 'ELITE': return 5;
    case 'BOSS': return 6;
    case 'VICTORY': return 7;
  }
}

export function Mission1EncounterBridge() {
  const directorRef = useRef<EncounterDirector | null>(null);
  const activeMissionId = useRunner((s) => s.activeStoryMissionId);
  const adventureMissionId = useAdventure((s) => s.missionId);

  useEffect(() => {
    if (!isGoldSliceMission1Id(activeMissionId) || !isGoldSliceMission1Id(adventureMissionId)) {
      return;
    }

    const director = new EncounterDirector();
    directorRef.current = director;

    useAdventure.getState().setEnemyDamageHandler((enemyId, damage, isHeavyAttack) => {
      if (directorRef.current !== director) return false;
      return director.applyDamageToEnemy(enemyId, damage, isHeavyAttack) !== null;
    });

    console.log('[Mission1EncounterBridge] EncounterDirector owns Mission 1 combat runtime');

    return () => {
      if (directorRef.current === director) {
        directorRef.current = null;
        useAdventure.getState().setEnemyDamageHandler(null);
        console.log('[Mission1EncounterBridge] Released Mission 1 combat runtime');
      }
    };
  }, [activeMissionId, adventureMissionId]);

  useFrame((_, rawDelta) => {
    const director = directorRef.current;
    if (!director) return;

    const adv = useAdventure.getState();
    if (adv.isPaused) {
      director.pause();
      return;
    }

    director.resume();

    const deltaMs = Math.min(rawDelta, 0.05) * 1000;
    const playerPos = {
      x: adv.player.posX,
      y: adv.player.posY,
      z: adv.player.posZ,
    };
    const isPlayerDodging = adv.player.invulnTimer > 0;

    director.update(deltaMs, playerPos, isPlayerDodging);

    const incomingDamage = director.consumePlayerDamage();
    if (incomingDamage > 0) {
      adv.damagePlayer(incomingDamage);
    }

    const runtimeEnemies = director.getEnemies();
    const currentWave = director.getCurrentWave();

    useAdventure.setState({
      enemies: runtimeEnemies.map((e) => ({
        id: e.id,
        fighterId: e.type.toLowerCase().replace(/_/g, '-'),
        tier:
          e.type === 'VOID_STALKER_PRIME'
            ? 'boss2'
            : e.type === 'CORRUPTION_BRUTE'
              ? 'boss1'
              : 'minion1',
        posX: e.position.x,
        posY: e.position.y,
        posZ: e.position.z,
        rotY: 0,
        health: e.stats.currentHealth,
        maxHealth: e.stats.maxHealth,
        isAggro: e.currentState !== 'IDLE',
        isAttacking: e.currentState === 'ATTACK',
        isDead: e.isDead,
        aiState: toAdventureAIState(e.currentState),
        telegraphTimer: e.stateTimerMs / 1000,
        patrolTargetX: e.position.x,
        patrolTargetZ: e.position.z,
        stunTimer: e.isStaggered ? e.stats.staggerDurationMs / 1000 : 0,
        bossPhase: e.bossPhase,
        armor: e.stats.armor,
        maxArmor: e.stats.maxArmor,
        isArmorBroken: e.isArmorBroken,
        projectiles: e.activeProjectiles
          .filter((p) => p.active)
          .map((p) => ({ id: p.id, posX: p.position.x, posY: p.position.y, posZ: p.position.z })),
      })),
      waveCount: waveNumber(currentWave),
    });

    if (director.isMissionCompleted() && !adv.districtCompleted) {
      console.log('[Mission1EncounterBridge] Mission 1 EncounterDirector completed');
      useAdventure.setState({ districtCompleted: true });
    }
  });

  return null;
}

export default Mission1EncounterBridge;
