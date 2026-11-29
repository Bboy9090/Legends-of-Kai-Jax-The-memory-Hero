import { describe, it, expect, beforeEach } from 'vitest';
import {
  EnemyStateMachine,
  createMemoryWisp,
  createRiftDrone,
  EnemyContract,
  Position3D,
} from './EnemyStateMachine';

describe('EnemyStateMachine (KJ-007A)', () => {
  let wisp: EnemyContract;
  let ai: EnemyStateMachine;
  const playerPos: Position3D = { x: 0, y: 0, z: 0 };

  beforeEach(() => {
    // Memory Wisp placed at (10, 0, 0)
    wisp = createMemoryWisp('wisp-1', { x: 10, y: 0, z: 0 });
    ai = new EnemyStateMachine(wisp);
  });

  it('starts in IDLE state', () => {
    expect(ai.getEntity().currentState).toBe('IDLE');
    expect(ai.getEntity().isDead).toBe(false);
  });

  it('transitions from IDLE to DETECTION when player enters detection radius', () => {
    // Detection radius is 8.0, place player at (7, 0, 0)
    const closePlayer: Position3D = { x: 7, y: 0, z: 0 };
    const state = ai.update(16, closePlayer);
    expect(state).toBe('DETECTION');
  });

  it('transitions from DETECTION to APPROACH after detection timer elapses', () => {
    const closePlayer: Position3D = { x: 7, y: 0, z: 0 };
    ai.update(16, closePlayer); // enters DETECTION
    const state = ai.update(300, closePlayer); // 300ms elapsed
    expect(state).toBe('APPROACH');
  });

  it('moves towards player in APPROACH state', () => {
    const startX = ai.getEntity().position.x;
    const closePlayer: Position3D = { x: 5, y: 0, z: 0 };

    ai.update(16, closePlayer); // IDLE -> DETECTION
    ai.update(300, closePlayer); // DETECTION -> APPROACH
    ai.update(100, closePlayer); // Move step

    expect(ai.getEntity().position.x).toBeLessThan(startX);
  });

  it('transitions from APPROACH to TELEGRAPH when within attack range', () => {
    const closeWisp = createMemoryWisp('wisp-2', { x: 2, y: 0, z: 0 });
    const meleeAi = new EnemyStateMachine(closeWisp);
    const meleePlayer: Position3D = { x: 1.0, y: 0, z: 0 };
    meleeAi.update(16, meleePlayer); // IDLE -> DETECTION
    meleeAi.update(300, meleePlayer); // DETECTION -> APPROACH
    const state = meleeAi.update(16, meleePlayer); // APPROACH -> TELEGRAPH
    expect(state).toBe('TELEGRAPH');
  });

  it('queues melee player damage once when a telegraphed attack connects', () => {
    const meleeAi = new EnemyStateMachine(createMemoryWisp('melee-wisp', { x: 1, y: 0, z: 0 }));
    meleeAi.update(16, playerPos); // IDLE -> DETECTION
    meleeAi.update(300, playerPos); // DETECTION -> APPROACH
    meleeAi.update(16, playerPos); // APPROACH -> TELEGRAPH
    meleeAi.update(400, playerPos); // TELEGRAPH -> ATTACK + hit

    expect(meleeAi.consumePlayerDamage()).toBe(5);
    expect(meleeAi.consumePlayerDamage()).toBe(0);
  });

  it('does not queue melee damage while the player is dodging', () => {
    const meleeAi = new EnemyStateMachine(createMemoryWisp('dodge-wisp', { x: 1, y: 0, z: 0 }));
    meleeAi.update(16, playerPos);
    meleeAi.update(300, playerPos);
    meleeAi.update(16, playerPos);
    meleeAi.update(400, playerPos, true);

    expect(meleeAi.consumePlayerDamage()).toBe(0);
  });

  it('queues Rift Drone projectile damage when the projectile reaches the player', () => {
    const droneAi = new EnemyStateMachine(createRiftDrone('drone-test', { x: 6, y: 0, z: 0 }));
    droneAi.update(16, playerPos); // IDLE -> DETECTION
    droneAi.update(300, playerPos); // DETECTION -> APPROACH
    droneAi.update(16, playerPos); // APPROACH -> TELEGRAPH
    droneAi.update(600, playerPos); // TELEGRAPH -> ATTACK + projectile

    for (let i = 0; i < 10; i += 1) droneAi.update(100, playerPos);

    expect(droneAi.consumePlayerDamage()).toBe(8);
    expect(droneAi.getEntity().activeProjectiles).toHaveLength(0);
  });

  it('triggers single-hit damage and stagger', () => {
    const result = ai.applySingleHitDamage(15);
    expect(result.damageDealt).toBe(15);
    expect(result.remainingHealth).toBe(15);
    expect(result.triggeredStagger).toBe(true);
    expect(result.nextState).toBe('STAGGER');
  });

  it('triggers death and encounter advancement state when health reaches zero', () => {
    const result = ai.applySingleHitDamage(30);
    expect(result.remainingHealth).toBe(0);
    expect(result.triggeredDeath).toBe(true);
    expect(result.nextState).toBe('DEATH');
    expect(ai.getEntity().isDead).toBe(true);
  });
});
