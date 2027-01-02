import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useDuoCombat } from '../../lib/stores/useDuoCombat';
import { DUO_TUNING, isCounterReady } from './duoCombat';
import { counterCandidates, executeCounter } from './duoRuntime';
import { useAdventure } from '../../lib/stores/useAdventure';
import { useRunner } from '../../lib/stores/useRunner';
import { useMissions } from '../../lib/stores/useMissions';
import { Mission1AdventureSession } from './Mission1AdventureSession';
import { EnemyStateMachine, createMemoryWisp, createRiftDrone } from './EnemyStateMachine';
import { isMission1Id } from './mission1Identity';

let session: Mission1AdventureSession | undefined;
beforeEach(() => {
  useAdventure.getState().reset();
  useRunner.setState({ completedStoryMissionIds: [], selectedCharacter: 'kai-jax', totalScore: 0 });
  useMissions.setState({ active: null, completedKeys: [], result: null, lastReward: null });
});
afterEach(() => session?.dispose());
function start() {
  useAdventure.getState().initAdventure('kai-jax', 'story_act1_m1', 'cross_point_arena');
  session = new Mission1AdventureSession('story_act1_m1');
  return session;
}

describe('Mission 1 adventure integration', () => {
  it('recognizes canonical and legacy mission identity without claiming other missions', () => {
    for (const id of ['story_act1_m1', 'mission1', 'm1', 'story_1']) expect(isMission1Id(id)).toBe(true);
    for (const id of ['story_act1_m2', 'training', null, undefined]) expect(isMission1Id(id)).toBe(false);
  });
  it('normal hits survive synchronization and count deaths once', () => {
    const runtime = start();
    expect(useAdventure.getState().damageEnemy('wisp-1', 10)).toBe(10);
    runtime.tick(0.016);
    expect(runtime.director.getEnemies()[0].stats.currentHealth).toBe(20);
    expect(useAdventure.getState().enemies[0].health).toBe(20);
    useAdventure.getState().damageEnemy('wisp-1', 50);
    useAdventure.getState().damageEnemy('wisp-1', 50);
    expect(useAdventure.getState().enemiesDefeated).toBe(1);
    useAdventure.getState().damageEnemy('wisp-2', 50);
    runtime.tick(0.016);
    expect(runtime.director.getCurrentWave()).toBe('WAVE_2');
    expect(useAdventure.getState().enemies.every(enemy => enemy.health > 0)).toBe(true);
  });
  it('completes every wave through the player damage entry and saves exactly once', () => {
    const runtime = start();
    let displayedWave = 1;
    for (const wave of ['WAVE_1', 'WAVE_2', 'WAVE_3', 'WAVE_4', 'ELITE', 'BOSS']) {
      expect(runtime.director.getCurrentWave()).toBe(wave);
      expect(useAdventure.getState().waveCount).toBe(displayedWave++);
      for (const enemy of useAdventure.getState().enemies) useAdventure.getState().damageEnemy(enemy.id, 10000, true);
      runtime.tick(0.016);
    }
    expect(runtime.director.getCurrentWave()).toBe('VICTORY');
    expect(useAdventure.getState().districtCompleted).toBe(true);
    expect(useRunner.getState().completedStoryMissionIds).toContain('story_act1_m1');
    expect(useMissions.getState().result).toBe('success');
    const score = useRunner.getState().totalScore;
    runtime.tick(0.05);
    expect(useRunner.getState().totalScore).toBe(score);
  });
  it('routes uppercut launch and airborne position through the Mission 1 simulation owner', () => {
    const runtime = start();
    expect(useAdventure.getState().damageEnemy('wisp-1', 15, true)).toBe(15);
    useAdventure.getState().launchEnemy('wisp-1', 1, 0, 6.2, 2.2);
    runtime.tick(0.016);
    const launched = runtime.director.getEnemies().find((enemy) => enemy.id === 'wisp-1');
    expect(launched?.position.y).toBeGreaterThan(0);
    expect(launched?.position.x).toBeGreaterThan(5);
    expect(useAdventure.getState().enemies.find((enemy) => enemy.id === 'wisp-1')?.airborneVelocityY).toBeGreaterThan(0);
    for (let frame = 0; frame < 60; frame++) runtime.tick(0.016);
    const landed = runtime.director.getEnemies().find((enemy) => enemy.id === 'wisp-1');
    expect(landed?.position.y).toBe(0);
    expect(useAdventure.getState().enemies.find((enemy) => enemy.id === 'wisp-1')?.airborneVelocityY).toBeUndefined();
  });

  it('rejects simulation and hits while paused or dead', () => {
    const runtime = start();
    const before = runtime.director.getEnemies();
    useAdventure.setState({ isPaused: true });
    useAdventure.getState().damageEnemy('wisp-1', 100);
    runtime.tick(0.05);
    expect(runtime.director.getEnemies()).toEqual(before);
    useAdventure.setState(state => ({ isPaused: false, player: { ...state.player, health: 0 } }));
    useAdventure.getState().damageEnemy('wisp-1', 100);
    runtime.tick(0.05);
    expect(runtime.director.getEnemies()).toEqual(before);
    expect(useRunner.getState().completedStoryMissionIds).toEqual([]);
  });
  it('routes enemy damage through player vulnerability and releases ownership on exit', () => {
    const runtime = start();
    useAdventure.getState().setPlayerPos(5, 0, 0);
    for (let frame = 0; frame < 30; frame++) runtime.tick(0.05);
    expect(useAdventure.getState().player.health).toBeLessThan(100);
    expect(useAdventure.getState().player.invulnTimer).toBe(0.42);
    runtime.dispose();
    expect(useAdventure.getState().encounterDamageHandler).toBeNull();
    expect(useAdventure.getState().encounterCounterHandler).toBeNull();
    expect(useAdventure.getState().encounterLaunchHandler).toBeNull();
    useAdventure.getState().initAdventure('jaxon', 'story_act1_m2', 'cross_point_arena');
    expect(useAdventure.getState().encounterDamageHandler).toBeNull();
    expect(useAdventure.getState().encounterCounterHandler).toBeNull();
    expect(useAdventure.getState().encounterLaunchHandler).toBeNull();
  });
  it('uses the director wind-up duration and interrupts one live attack before it can damage the player', () => {
    const runtime = start();
    useAdventure.getState().setPlayerPos(5, 0, -1);
    useAdventure.getState().setPlayerRot(0);
    const subject = () => runtime.director.getEnemies().find(enemy => enemy.id === 'wisp-1')!;
    for (let frame = 0; frame < 25 && !(subject().currentState === 'TELEGRAPH' && subject().stateTimerMs >= 50); frame++) runtime.tick(0.05);
    const before = subject();
    expect(before.currentState).toBe('TELEGRAPH');
    const visible = useAdventure.getState();
    expect(visible.enemies[0].telegraphDuration).toBe(before.stats.telegraphDurationMs / 1000);
    // At this point the actual 400ms wisp telegraph is open, unlike the former
    // render tier's generic 720ms guess.
    expect(before.stateTimerMs).toBe(50);
    expect(isCounterReady(useDuoCombat.getState(), counterCandidates(visible.enemies, visible.player))).toBe(true);
    const result = executeCounter();
    expect(result.verdict).toBe('success');
    expect(result.targetId).toBe('wisp-1');
    expect(subject().stats.currentHealth).toBe(before.stats.currentHealth - DUO_TUNING.counterDamage);
    expect(subject().currentState).toBe('STAGGER');
    expect(subject().counterStaggerDurationMs).toBe(DUO_TUNING.counterStunSec * 1000);
    expect(useAdventure.getState().enemies[0].aiState).toBe('stun');
    expect(useAdventure.getState().enemies[0].stunTimer).toBe(DUO_TUNING.counterStunSec);
    expect(useDuoCombat.getState().countersLanded).toBe(1);
    expect(useAdventure.getState().duoMeter).toBe(DUO_TUNING.meterPerCounter);
    // Explicitly expire player-side hitstop and invulnerability as the normal
    // controller clock would. Enemy interruption must work independently of them.
    useAdventure.getState().setHitStopTimer(0);
    useAdventure.getState().setInvulnTimer(0);
    for (let frame = 0; frame < 9; frame++) runtime.tick(0.05);
    expect(subject().currentState).toBe('STAGGER');
    expect(subject().stateTimerMs).toBe(450);
    expect(useAdventure.getState().player.health).toBe(visible.player.health);
    expect(runtime.director.drainPlayerDamage()).toEqual([]);
    expect(executeCounter().verdict).not.toBe('success');
    expect(useDuoCombat.getState().countersLanded).toBe(1);
  });

  it('rejects a stale render telegraph without damage, feedback success, combo, stun or meter', () => {
    const runtime = start();
    useAdventure.getState().setPlayerPos(5, 0, -1);
    useAdventure.getState().setPlayerRot(0);
    const before = runtime.director.getEnemies();
    expect(before[0].currentState).toBe('IDLE');
    // Deliberately stale projection fixture; never write to the director itself.
    useAdventure.setState(state => ({
      enemies: state.enemies.map(enemy => enemy.id === 'wisp-1'
        ? { ...enemy, aiState: 'telegraph', telegraphDuration: 0.4, telegraphTimer: 0.35 }
        : enemy),
    }));
    expect(executeCounter().verdict).toBe('no-target');
    expect(runtime.director.getEnemies()).toEqual(before);
    expect(useDuoCombat.getState().lastCounter).toBe('no-target');
    expect(useDuoCombat.getState().countersLanded).toBe(0);
    expect(useDuoCombat.getState().comboCount).toBe(0);
    expect(useAdventure.getState().duoMeter).toBe(0);
    expect(useAdventure.getState().player.invulnTimer).toBe(0);
    runtime.tick(0.05);
    expect(useAdventure.getState().enemies[0].aiState).not.toBe('stun');
  });

  it('propagates heavy damage to armor breaking', () => {
    const runtime = start();
    for (let wave = 0; wave < 2; wave++) {
      for (const enemy of useAdventure.getState().enemies) useAdventure.getState().damageEnemy(enemy.id, 10000, true);
      runtime.tick(0.016);
    }
    useAdventure.getState().damageEnemy('brute-1', 20, true);
    expect(runtime.director.getEnemies()[0].isArmorBroken).toBe(true);
  });
  it('rejects invalid damage and deltas', () => {
    const runtime = start();
    const before = runtime.director.getEnemies();
    for (const damage of [NaN, Infinity, -1, 0]) expect(runtime.applyDamage('wisp-1', damage, true)).toBeNull();
    for (const delta of [NaN, Infinity, -1, 0]) runtime.tick(delta);
    expect(runtime.director.getEnemies()).toEqual(before);
  });
  it('old disposed callbacks cannot affect or detach a replacement session', () => {
    const old = start(); old.dispose();
    const next = new Mission1AdventureSession('story_act1_m1'); session = next;
    old.dispose(); old.tick(0.05);
    expect(old.applyDamage('wisp-1', 1000)).toBeNull();
    useAdventure.getState().damageEnemy('wisp-1', 10);
    expect(next.director.getEnemies()[0].stats.currentHealth).toBe(20);
    expect(old.director.getEnemies()[0].stats.currentHealth).toBe(30);
  });
});

describe('enemy damage events', () => {
  const player = { x: 0, y: 0, z: 0 };
  it('emits one hit per melee attack and none when dodged or out of reach', () => {
    for (const [id, target, dodge, expected] of [
      ['hit', player, false, [5]],
      ['dodge', player, true, []],
      ['miss', { x: 20, y: 0, z: 0 }, false, []],
    ] as const) {
      const enemy = new EnemyStateMachine(createMemoryWisp(id, player));
      enemy.update(16, player); enemy.update(300, player); enemy.update(16, player);
      enemy.update(400, target, dodge);
      expect(enemy.drainPlayerDamage()).toEqual(expected);
      enemy.update(16, target);
      expect(enemy.drainPlayerDamage()).toEqual([]);
    }
  });
  it('emits projectile collision damage instead of only removing it', () => {
    const enemy = new EnemyStateMachine(createRiftDrone('drone', { x: 6, y: 0, z: 0 }));
    enemy.update(16, player); enemy.update(300, player); enemy.update(16, player); enemy.update(600, player);
    let damage = 0;
    for (let frame = 0; frame < 15; frame++) {
      enemy.update(50, player);
      damage += enemy.drainPlayerDamage().reduce((sum, amount) => sum + amount, 0);
    }
    expect(damage).toBeGreaterThan(0);
    expect(enemy.getEntity().activeProjectiles).toEqual([]);
  });
});
