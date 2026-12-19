/**
 * ULTIMATE ENTERTAINMENT ENTERPRISES PRESENTS
 * SOUND EFFECTS SYSTEM
 * Enhanced sound effects for legendary experience
 */

import { getAssetPath } from './assetPath';

export interface SoundEffect {
  name: string;
  path: string;
  volume: number;
  playbackRate?: number;
}

export const SOUND_EFFECTS: Record<string, SoundEffect> = {
  // UI Sounds
  menuClick: {
    name: 'Menu Click',
    path: '/sounds/ui/click.mp3',
    volume: 0.5,
    playbackRate: 1.0,
  },
  menuHover: {
    name: 'Menu Hover',
    path: '/sounds/ui/hover.mp3',
    volume: 0.3,
    playbackRate: 1.0,
  },
  menuSelect: {
    name: 'Menu Select',
    path: '/sounds/ui/select.mp3',
    volume: 0.6,
    playbackRate: 1.0,
  },
  menuBack: {
    name: 'Menu Back',
    path: '/sounds/ui/back.mp3',
    volume: 0.4,
    playbackRate: 1.0,
  },
  
  // Combat Sounds
  punch: {
    name: 'Punch',
    path: '/sounds/combat/punch.mp3',
    volume: 0.6,
    playbackRate: 1.1,
  },
  kick: {
    name: 'Kick',
    path: '/sounds/combat/kick.mp3',
    volume: 0.7,
    playbackRate: 0.9,
  },
  special: {
    name: 'Special Attack',
    path: '/sounds/combat/special.mp3',
    volume: 0.8,
    playbackRate: 1.0,
  },
  hit: {
    name: 'Hit',
    // Reuse the existing project hit recording (also used by App.tsx).
    path: '/sounds/hit.mp3',
    volume: 0.6,
    playbackRate: 0.9 + Math.random() * 0.2,
  },
  block: {
    name: 'Block',
    path: '/sounds/combat/block.mp3',
    volume: 0.5,
    playbackRate: 1.0,
  },
  dodge: {
    name: 'Dodge',
    path: '/sounds/combat/dodge.mp3',
    volume: 0.4,
    playbackRate: 1.2,
  },
  
  // Movement Sounds
  jump: {
    name: 'Jump',
    path: '/sounds/movement/jump.mp3',
    volume: 0.3,
    playbackRate: 1.0,
  },
  dash: {
    name: 'Dash',
    path: '/sounds/movement/dash.mp3',
    volume: 0.4,
    playbackRate: 1.1,
  },
  land: {
    name: 'Land',
    path: '/sounds/movement/land.mp3',
    volume: 0.3,
    playbackRate: 0.9,
  },
  
  // Battle Events
  taunt: {
    name: 'Taunt',
    path: '/sounds/battle/taunt.mp3',
    volume: 0.5,
    playbackRate: 1.0,
  },
  smirk: {
    name: 'Smirk',
    path: '/sounds/battle/smirk.mp3',
    volume: 0.4,
    playbackRate: 1.0,
  },
  encourage: {
    name: 'Encourage',
    path: '/sounds/battle/encourage.mp3',
    volume: 0.5,
    playbackRate: 1.0,
  },
  ko: {
    name: 'KO',
    path: '/sounds/battle/ko.mp3',
    volume: 0.8,
    playbackRate: 1.0,
  },
  victory: {
    name: 'Victory',
    path: '/sounds/battle/victory.mp3',
    volume: 0.7,
    playbackRate: 1.0,
  },
  defeat: {
    name: 'Defeat',
    path: '/sounds/battle/defeat.mp3',
    volume: 0.6,
    playbackRate: 1.0,
  },
  
  // Transformation
  transform: {
    name: 'Transform',
    path: '/sounds/transform/transform.mp3',
    volume: 0.8,
    playbackRate: 1.0,
  },
  fusion: {
    name: 'Fusion',
    path: '/sounds/transform/fusion.mp3',
    volume: 0.9,
    playbackRate: 1.0,
  },
  
  // Mission/UI
  missionStart: {
    name: 'Mission Start',
    path: '/sounds/mission/start.mp3',
    volume: 0.7,
    playbackRate: 1.0,
  },
  missionComplete: {
    name: 'Mission Complete',
    path: '/sounds/mission/complete.mp3',
    volume: 0.8,
    playbackRate: 1.0,
  },
  unlock: {
    name: 'Unlock',
    path: '/sounds/ui/unlock.mp3',
    volume: 0.6,
    playbackRate: 1.0,
  },
  error: {
    name: 'Error',
    path: '/sounds/ui/error.mp3',
    volume: 0.5,
    playbackRate: 1.0,
  },
};

export class SoundManager {
  private sounds: Map<string, HTMLAudioElement> = new Map();
  private isMuted: boolean = false;

  async loadSound(key: string, sound: SoundEffect): Promise<boolean> {
    try {
      const audio = new Audio();
      audio.volume = sound.volume;
      audio.preload = 'auto';
      this.sounds.set(key, audio);
      // Creating an element or assigning src is not proof the media exists.
      return await new Promise<boolean>((resolve) => {
        let timer: ReturnType<typeof setTimeout>;
        const finish = (loaded: boolean) => {
          clearTimeout(timer);
          audio.removeEventListener('canplay', ready);
          audio.removeEventListener('error', failed);
          if (!loaded) console.warn(`Audio unavailable: ${key} (${sound.path})`);
          resolve(loaded);
        };
        const ready = () => finish(!audio.error && audio.readyState >= 2);
        const failed = () => finish(false);
        audio.addEventListener('canplay', ready, { once: true });
        audio.addEventListener('error', failed, { once: true });
        // Mobile browsers may defer preload; never report that as success.
        timer = setTimeout(failed, 10000);
        try {
          audio.src = getAssetPath(sound.path);
        } catch {
          failed();
        }
      });
    } catch (error) {
      console.warn(`Failed to load sound ${key}:`, error);
      return false;
    }
  }

  async loadAllSounds(): Promise<{ ready: string[]; unavailable: string[] }> {
    const results = await Promise.all(Object.entries(SOUND_EFFECTS).map(
      async ([key, sound]) => ({ key, ready: await this.loadSound(key, sound) })
    ));
    return {
      ready: results.filter(result => result.ready).map(result => result.key),
      unavailable: results.filter(result => !result.ready).map(result => result.key),
    };
  }

  play(key: string, options?: { volume?: number; playbackRate?: number }): void {
    if (this.isMuted) return;

    const sound = this.sounds.get(key);
    if (!sound || sound.error) {
      console.warn(`Sound ${key} unavailable`);
      return;
    }

    try {
      const clone = sound.cloneNode() as HTMLAudioElement;
      if (options?.volume !== undefined) clone.volume = options.volume;
      if (options?.playbackRate !== undefined) clone.playbackRate = options.playbackRate;
      clone.play().catch((error) => {
        if (error.name !== 'NotAllowedError') {
          console.warn(`Failed to play sound ${key}:`, error);
        }
      });
    } catch (error) {
      console.error(`Error playing sound ${key}:`, error);
    }
  }

  setMuted(muted: boolean): void {
    this.isMuted = muted;
  }

  isSoundLoaded(key: string): boolean {
    const sound = this.sounds.get(key);
    return Boolean(sound && !sound.error && sound.readyState >= 2);
  }
}

export const soundManager = new SoundManager();

// Auto-load sounds on initialization
if (typeof window !== 'undefined') {
  soundManager.loadAllSounds().then(({ unavailable }) => {
    if (unavailable.length) console.warn("Audio preload incomplete:", unavailable);
  }).catch(console.error);
}
