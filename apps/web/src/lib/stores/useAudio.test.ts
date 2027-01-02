import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAudio } from './useAudio';

function makeTrack() {
  return {
    currentTime: 5,
    paused: true,
    play: vi.fn(function (this: { paused: boolean }) {
      this.paused = false;
      return Promise.resolve();
    }),
    pause: vi.fn(function (this: { paused: boolean }) {
      this.paused = true;
    }),
  } as unknown as HTMLAudioElement;
}

afterEach(() => {
  useAudio.setState({
    backgroundMusic: null,
    battleMusic: null,
    bossMusic: null,
    hitSound: null,
    successSound: null,
    isMuted: false,
  });
});

describe('useAudio music switching', () => {
  it('startBattleMusic plays battleMusic and pauses bossMusic', () => {
    const battle = makeTrack();
    const boss = makeTrack();
    useAudio.setState({ battleMusic: battle, bossMusic: boss, isMuted: false });

    useAudio.getState().startBattleMusic();

    expect(boss.pause).toHaveBeenCalledOnce();
    expect(battle.currentTime).toBe(0);
    expect(battle.play).toHaveBeenCalledOnce();
  });

  it('startBossMusic plays bossMusic and pauses battleMusic', () => {
    const battle = makeTrack();
    const boss = makeTrack();
    useAudio.setState({ battleMusic: battle, bossMusic: boss, isMuted: false });

    useAudio.getState().startBossMusic();

    expect(battle.pause).toHaveBeenCalledOnce();
    expect(boss.currentTime).toBe(0);
    expect(boss.play).toHaveBeenCalledOnce();
  });

  it('combat music pauses the menu anthem so two tracks never overlap', () => {
    const bg = makeTrack();
    const battle = makeTrack();
    const boss = makeTrack();
    useAudio.setState({ backgroundMusic: bg, battleMusic: battle, bossMusic: boss, isMuted: false });

    useAudio.getState().startBattleMusic();
    expect(bg.pause).toHaveBeenCalledTimes(1);
    useAudio.getState().startBossMusic();
    expect(bg.pause).toHaveBeenCalledTimes(2);
  });

  it('setMuted(true) pauses backgroundMusic, battleMusic, and bossMusic', () => {
    const bg = makeTrack();
    const battle = makeTrack();
    const boss = makeTrack();
    useAudio.setState({ backgroundMusic: bg, battleMusic: battle, bossMusic: boss, isMuted: false });

    useAudio.getState().setMuted(true);

    expect(bg.pause).toHaveBeenCalledOnce();
    expect(battle.pause).toHaveBeenCalledOnce();
    expect(boss.pause).toHaveBeenCalledOnce();
    expect(useAudio.getState().isMuted).toBe(true);
  });
});

// Both SettingsMenu and BootAccessibilityScreen invoke this exact store action.
it('master mute toggle pauses active tracks, blocks effects and permits explicit playback after unmute', () => {
  const tracks = [makeTrack(), makeTrack(), makeTrack(), makeTrack(), makeTrack()];
  const [backgroundMusic, battleMusic, bossMusic, hitSound, successSound] = tracks;
  useAudio.setState({backgroundMusic,battleMusic,bossMusic,hitSound,successSound,isMuted:false});
  useAudio.getState().toggleMute();
  expect(useAudio.getState().isMuted).toBe(true);
  for (const track of tracks) expect(track.pause).toHaveBeenCalledOnce();
  useAudio.getState().playHit();
  useAudio.getState().playVictory();
  expect(hitSound.play).not.toHaveBeenCalled();
  expect(successSound.play).not.toHaveBeenCalled();
  useAudio.getState().toggleMute();
  expect(useAudio.getState().isMuted).toBe(false);
  for (const track of tracks) expect(track.play).not.toHaveBeenCalled();
  useAudio.getState().playHit();
  expect(hitSound.play).toHaveBeenCalledOnce();
});
