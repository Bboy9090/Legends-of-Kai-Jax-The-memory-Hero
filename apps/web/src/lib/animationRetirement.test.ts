import { describe, expect, it } from 'vitest';
import { AnimationClip, AnimationMixer, Group, VectorKeyframeTrack } from 'three';
import { AnimationFadeRetirement } from './animationClips';

function fixture() {
  const group = new Group();
  const mixer = new AnimationMixer(group);
  const outgoing = new AnimationFadeRetirement<ReturnType<AnimationMixer['clipAction']>>();
  const action = (name: string, x: number) => mixer.clipAction(
    new AnimationClip(name, 1, [new VectorKeyframeTrack('.position', [0, 1], [0, 0, 0, x, 0, 0])])
  );
  return { mixer, outgoing, action };
}

describe('R246 real mixer fade retirement', () => {
  it('proves the old plain fade leaves a zero-weight action scheduled', () => {
    const { mixer, action } = fixture();
    const a = action('old', 1).play();
    action('new', 2).play();
    a.fadeOut(.1);
    mixer.update(.2);
    expect(a.getEffectiveWeight()).toBe(0);
    expect(a.isScheduled()).toBe(true);
    expect(mixer.stats.actions.inUse).toBe(2);
  });

  it('preserves the outgoing fade before its deadline and stops it afterward', () => {
    const { mixer, outgoing, action } = fixture();
    const a = action('old', 1).play();
    const b = action('new', 2).play();
    outgoing.retire(a, .1);
    mixer.update(.05);
    outgoing.update();
    expect(a.getEffectiveWeight()).toBeCloseTo(.5);
    expect(a.isScheduled()).toBe(true);
    mixer.update(.06);
    outgoing.update();
    expect(a.isScheduled()).toBe(false);
    expect(b.isScheduled()).toBe(true);
    expect(mixer.stats.actions.inUse).toBe(1);
  });

  it('does not prune a fade while the mixer is paused', () => {
    const { mixer, outgoing, action } = fixture();
    const a = action('old', 1).play();
    outgoing.retire(a, .12);
    mixer.timeScale = 0;
    mixer.update(5);
    outgoing.update();
    expect(a.isScheduled()).toBe(true);
    mixer.timeScale = 1;
    mixer.update(.13);
    outgoing.update();
    expect(a.isScheduled()).toBe(false);
  });

  it('cancels retirement on reuse and respects the next independent fade deadline', () => {
    const { mixer, outgoing, action } = fixture();
    const a = action('reused', 1).play();
    const b = action('other', 2).play();
    outgoing.retire(a, .12);
    mixer.update(.04);
    outgoing.cancel(a);
    a.reset().play();
    mixer.update(.04);
    outgoing.retire(a, .2);
    mixer.update(.06); // first retirement deadline has elapsed
    outgoing.update();
    expect(a.isScheduled()).toBe(true);
    expect(a.getEffectiveWeight()).toBeGreaterThan(0);
    mixer.update(.15);
    outgoing.update();
    expect(a.isScheduled()).toBe(false);
    expect(b.isScheduled()).toBe(true);
  });

  it('does not retain live zero-weight actions across repeated combat transitions', () => {
    const { mixer, outgoing, action } = fixture();
    const clips = [action('light', 1), action('heavy', 2), action('special', 3)];
    let active = clips[0].play();
    for (let i = 1; i <= 100; i++) {
      const next = clips[i % clips.length];
      outgoing.cancel(next);
      outgoing.retire(active, .1);
      active = next.reset().play();
      mixer.update(.11);
      outgoing.update();
      expect(mixer.stats.actions.inUse).toBe(1);
      expect(active.isScheduled()).toBe(true);
    }
  });

  it('clears retired actions when switching to an immediate fallback', () => {
    const { mixer, outgoing, action } = fixture();
    const a = action('outgoing', 1).play();
    const b = action('current', 2).play();
    outgoing.retire(a, .2);
    outgoing.stopAll();
    expect(a.isScheduled()).toBe(false);
    expect(b.isScheduled()).toBe(true);
    mixer.update(.5);
    outgoing.update();
    expect(mixer.stats.actions.inUse).toBe(1);
  });
});

describe('R260 real mixer rapid attack transitions', () => {
  function start(f: ReturnType<typeof fixture>, action: ReturnType<AnimationMixer['clipAction']>) {
    f.outgoing.cancel(action);
    action.reset();
    f.outgoing.fadeIn(action, .1);
    return action.play();
  }

  it('fades from the partially sampled strike, not from full gain', () => {
    const f = fixture();
    const a = start(f, f.action('light', 1));
    f.mixer.update(.02);
    expect(a.getEffectiveWeight()).toBeCloseTo(.2);
    f.outgoing.retire(a, .1);
    start(f, f.action('heavy', 2));
    f.mixer.update(.001);
    f.outgoing.update();
    expect(a.getEffectiveWeight()).toBeCloseTo(.198, 3);
    // The fixture uses linear 0-to-x keyframes over one second.
    const expectedMovingPose = .021 * .198 + (.001 * 2) * .01;
    expect((f.mixer.getRoot() as Group).position.x).toBeCloseTo(expectedMovingPose, 7);
    f.mixer.update(.049);
    f.outgoing.update();
    expect(a.getEffectiveWeight()).toBeCloseTo(.1);
    f.mixer.update(.051);
    f.outgoing.update();
    expect(a.isScheduled()).toBe(false);
  });

  it('a strike superseded before any mixer tick remains invisible', () => {
    const f = fixture();
    const a = start(f, f.action('light', 1));
    f.outgoing.retire(a, .1);
    const b = start(f, f.action('heavy', 2));
    f.mixer.update(.001);
    f.outgoing.update();
    expect(a.getEffectiveWeight()).toBe(0);
    expect(b.getEffectiveWeight()).toBeCloseTo(.01);
    // Only the incoming action contributes: time * endpoint * weight.
    const expectedMovingPose = (.001 * 2) * .01;
    expect((f.mixer.getRoot() as Group).position.x).toBeCloseTo(expectedMovingPose, 7);
    f.mixer.update(.1);
    f.outgoing.update();
    expect(a.isScheduled()).toBe(false);
  });

  it('restores the full authored weight upon later reuse', () => {
    const f = fixture();
    const a = start(f, f.action('light', 1));
    f.mixer.update(.025);
    f.outgoing.retire(a, .1);
    f.mixer.update(.11);
    f.outgoing.update();
    expect(a.isScheduled()).toBe(false);
    start(f, a);
    f.mixer.update(.05);
    expect(a.getEffectiveWeight()).toBeCloseTo(.5);
    f.mixer.update(.06);
    expect(a.getEffectiveWeight()).toBe(1);
    expect(a.isScheduled()).toBe(true);
  });

  it('preserves the ordinary linear crossfade for a fully visible strike', () => {
    const f = fixture();
    const a = start(f, f.action('light', 1));
    f.mixer.update(.11);
    expect(a.getEffectiveWeight()).toBe(1);
    f.outgoing.retire(a, .1);
    const b = start(f, f.action('heavy', 2));
    f.mixer.update(.04);
    f.outgoing.update();
    expect(a.getEffectiveWeight()).toBeCloseTo(.6);
    expect(b.getEffectiveWeight()).toBeCloseTo(.4);
    f.mixer.update(.061);
    f.outgoing.update();
    expect(a.isScheduled()).toBe(false);
    expect(b.getEffectiveWeight()).toBe(1);
  });
});

describe('R265 visible cached action re-entry', () => {
  function constantFixture() {
    const group = new Group();
    const mixer = new AnimationMixer(group);
    const outgoing = new AnimationFadeRetirement<ReturnType<AnimationMixer['clipAction']>>();
    const action = (name: string, x: number) => mixer.clipAction(new AnimationClip(name, 1,
      [new VectorKeyframeTrack('.position', [0, 1], [x, 0, 0, x, 0, 0])]));
    let active: ReturnType<AnimationMixer['clipAction']> | null = null;
    const start = (next: ReturnType<AnimationMixer['clipAction']>) => {
      const gain = next.isScheduled() ? next.getEffectiveWeight() : 0;
      outgoing.cancel(next);
      if (active && active !== next) outgoing.retire(active, .1);
      next.reset();
      outgoing.fadeIn(next, .1, gain);
      next.play();
      active = next;
    };
    const tick = (delta: number) => {
      outgoing.prepareFrame(delta);
      mixer.update(delta);
      outgoing.update();
    };
    return { group, mixer, action, start, tick };
  }

  it('preserves mixed pose when an outgoing cached clip is selected again', () => {
    const f = constantFixture();
    const a = f.action('light', 1), b = f.action('heavy', 2);
    f.start(a); f.tick(.11); f.start(b); f.tick(.04);
    expect(f.group.position.x).toBeCloseTo(1.4, 3);
    f.start(a); f.tick(.001);
    expect(a.getEffectiveWeight()).toBeCloseTo(.604, 3);
    expect(b.getEffectiveWeight()).toBeCloseTo(.396, 3);
    expect(f.group.position.x).toBeCloseTo(1.396, 3);
    f.tick(.11);
    expect(a.getEffectiveWeight()).toBe(1);
    expect(b.isScheduled()).toBe(false);
  });

  it('retains full gain on same active clip retrigger', () => {
    const f = constantFixture();
    const a = f.action('light', 1);
    f.start(a); f.tick(.11); f.start(a); f.tick(.001);
    expect(a.getEffectiveWeight()).toBe(1);
    expect(f.group.position.x).toBeCloseTo(1, 3);
  });

  it('does not advance a re-entry ramp while the mixer is paused', () => {
    const f = constantFixture();
    const a = f.action('light', 1), b = f.action('heavy', 2);
    f.start(a); f.tick(.11); f.start(b); f.tick(.04); f.start(a);
    f.mixer.timeScale = 0; f.tick(5);
    expect(a.getEffectiveWeight()).toBeCloseTo(.6, 3);
    expect(f.group.position.x).toBeCloseTo(1.4, 3);
    f.mixer.timeScale = 1; f.tick(.05);
    expect(a.getEffectiveWeight()).toBeCloseTo(.8, 3);
    expect(b.getEffectiveWeight()).toBeCloseTo(.2, 3);
    f.tick(.055);
    expect(a.getEffectiveWeight()).toBe(1);
    expect(b.isScheduled()).toBe(false);
  });

  it('cancels an unfinished re-entry ramp when the action is retired again', () => {
    const f = constantFixture();
    const a = f.action('light', 1), b = f.action('heavy', 2), c = f.action('skill', 3);
    f.start(a); f.tick(.11); f.start(b); f.tick(.04); f.start(a); f.tick(.02);
    expect(a.getEffectiveWeight()).toBeCloseTo(.68, 3);
    f.start(c); f.tick(.02);
    expect(a.getEffectiveWeight()).toBeCloseTo(.544, 3);
    f.tick(.09);
    expect(a.isScheduled()).toBe(false);
    expect(b.isScheduled()).toBe(false);
    expect(c.getEffectiveWeight()).toBe(1);
  });

  it('fresh and fully retired actions still fade in from zero', () => {
    const f = constantFixture();
    const a = f.action('light', 1), b = f.action('heavy', 2);
    f.start(a); f.tick(.02);
    expect(a.getEffectiveWeight()).toBeCloseTo(.2, 3);
    f.start(b); f.tick(.12);
    expect(a.isScheduled()).toBe(false);
    f.start(a); f.tick(.02);
    expect(a.getEffectiveWeight()).toBeCloseTo(.2, 3);
  });
});
