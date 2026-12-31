import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { AnimationStateMachine } from './AnimationStateMachine';
import { findAnimationClip } from './GLBAnimationConfig';

const clip = (name: string, duration: number, offset = 1) =>
  new THREE.AnimationClip(name, duration, [
    new THREE.NumberKeyframeTrack('.position[x]', [0, duration], [0, offset]),
  ]);

function fixture() {
  const root = new THREE.Group();
  const mixer = new THREE.AnimationMixer(root);
  const idle = clip('idle', 0.5);
  const punch = clip('punch', 0.4, 2);
  const kick = clip('kick', 0.7, 3);
  const machine = new AnimationStateMachine(mixer, [idle, punch, kick]);
  return { root, mixer, idle, punch, kick, machine };
}

describe('legacy animation contract (actual Three.js mixer)', () => {
  it('starts the initial idle action and continues looping', () => {
    const { mixer, idle, machine } = fixture();
    expect(machine.setState('idle')).toBe(true);
    expect(mixer.clipAction(idle).isRunning()).toBe(true);
    machine.update(1.25);
    expect(mixer.clipAction(idle).isRunning()).toBe(true);
  });

  it('completes the exact one shot once, restores idle, and does not react to another action finishing', () => {
    const { mixer, machine } = fixture();
    const complete = vi.fn();
    const unrelated = mixer.clipAction(clip('external', 0.1)).setLoop(THREE.LoopOnce, 1);
    unrelated.play();
    expect(machine.playOnce('punch', complete)).toBe(true);
    machine.update(0.15);
    expect(complete).not.toHaveBeenCalled();
    expect(machine.getCurrentState()).toBe('punch');
    machine.update(0.35);
    expect(complete).toHaveBeenCalledTimes(1);
    expect(machine.getCurrentState()).toBe('idle');
    machine.update(1);
    expect(complete).toHaveBeenCalledTimes(1);
  });

  it('cancels pending completion when a different animation supersedes it or stopAll is called', () => {
    const { machine } = fixture();
    const old = vi.fn();
    const next = vi.fn();
    expect(machine.playOnce('punch', old)).toBe(true);
    machine.update(0.1);
    expect(machine.playOnce('kick', next)).toBe(true);
    machine.update(0.5);
    expect(old).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
    machine.stopAll();
    machine.update(1);
    expect(next).not.toHaveBeenCalled();
    expect(old).not.toHaveBeenCalled();
  });

  it('returns an explicit false for an absent authored state; cannot claim it played', () => {
    const { machine } = fixture();
    const complete = vi.fn();
    machine.setState('idle');
    expect(machine.playOnce('special', complete)).toBe(false);
    expect(machine.setState('special')).toBe(false);
    machine.update(1);
    expect(complete).not.toHaveBeenCalled();
    expect(machine.getCurrentState()).toBe('idle');
  });

  it('matches actual named clips without substituting another clip for an absent motion', () => {
    const actual = clip('PUNCH', 0.5);
    expect(findAnimationClip([actual], 'punch')).toBe(actual);
    expect(findAnimationClip([actual], 'dodge')).toBeUndefined();
  });
});
