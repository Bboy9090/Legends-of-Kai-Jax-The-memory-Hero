import * as THREE from 'three';

export interface ActiveShockwave {
  mesh: THREE.Mesh;
  elapsed: number;
  duration: number;
  maxRadius: number;
}

/**
 * Zero-asset procedural WebAudio synthesizer for Kai-Jax high-impact combat cues:
 * metallic parry rings, armor-shatter booms, duo synergy links, and final-second
 * boss armor-reform warning ticks. Fails silently in headless/restricted contexts.
 */
export class KaiJaxCombatAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(mute: boolean): void {
    this.muted = mute;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private synthTone(
    type: OscillatorType,
    startHz: number,
    endHz: number,
    durationSec: number,
    peakGain: number,
    delaySec = 0
  ): void {
    const ac = this.ensureContext();
    if (!ac) return;
    try {
      const t0 = ac.currentTime + Math.max(0, delaySec);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startHz, t0);
      if (endHz !== startHz) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, endHz), t0 + durationSec);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peakGain, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + durationSec + 0.02);
    } catch {
      // Ignore audio errors on headless/restricted drivers
    }
  }

  public playParryRing(): void {
    this.synthTone('triangle', 1480, 2217.5, 0.14, 0.12, 0);
    this.synthTone('sine', 2960, 1975.5, 0.18, 0.07, 0.02);
  }

  public playArmorBreak(): void {
    this.synthTone('sawtooth', 165, 36, 0.34, 0.2, 0);
    this.synthTone('square', 523.25, 261.63, 0.16, 0.09, 0.03);
  }

  public playSynergyLink(isAerialFollowUp = false): void {
    if (isAerialFollowUp) {
      this.synthTone('triangle', 659.25, 1318.5, 0.11, 0.11, 0);
      this.synthTone('sawtooth', 987.77, 1567.98, 0.12, 0.08, 0.05);
    } else {
      this.synthTone('sawtooth', 440, 880, 0.12, 0.12, 0);
      this.synthTone('triangle', 880, 1174.66, 0.13, 0.1, 0.04);
    }
  }

  public playArmorReformTick(urgencyBucket: number): void {
    const pitch = 580 + Math.max(0, 4 - urgencyBucket) * 110;
    this.synthTone('square', pitch, pitch * 1.12, 0.055, 0.075, 0);
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

/**
 * Combat feedback director: 35–55ms combat hit-stop, radial ground shockwaves,
 * subtle armor-break camera zoom pulse, and escalating final-1.0s boss armor-reform ticks.
 */
export class CombatFeedbackDirector {
  public readonly audio = new KaiJaxCombatAudio();
  private hitStopRemainingSec = 0;
  private armorBreakZoomPulse = 0;
  private shockwaves: ActiveShockwave[] = [];
  private lastArmorTickBucket = -1;

  public setMuted(muted: boolean): void {
    this.audio.setMuted(muted);
  }

  /** Trigger brief combat freeze (35–55ms) on high-impact synergy or armor shatter */
  public triggerHitStop(durationMs: number): void {
    const clampedSec = Math.max(0.025, Math.min(0.075, durationMs / 1000));
    this.hitStopRemainingSec = Math.max(this.hitStopRemainingSec, clampedSec);
  }

  /** Trigger subtle camera zoom-in pulse on boss armor break */
  public triggerArmorBreakPulse(scene: THREE.Scene, origin: THREE.Vector3): void {
    this.triggerHitStop(55);
    this.armorBreakZoomPulse = 1.0;
    this.audio.playArmorBreak();
    this.spawnShockwave(scene, origin, 0xfacc15, 5.4, 0.42);
  }

  public triggerParryFeedback(scene: THREE.Scene, origin: THREE.Vector3): void {
    this.triggerHitStop(40);
    this.audio.playParryRing();
    this.spawnShockwave(scene, origin, 0xd4af37, 3.6, 0.28);
  }

  public triggerSynergyFeedback(
    scene: THREE.Scene,
    origin: THREE.Vector3,
    isAerialFollowUp: boolean
  ): void {
    this.triggerHitStop(isAerialFollowUp ? 38 : 50);
    this.audio.playSynergyLink(isAerialFollowUp);
    this.spawnShockwave(scene, origin, isAerialFollowUp ? 0x38bdf8 : 0xf97316, 4.4, 0.34);
  }

  /** Returns scaled delta time (0 during hit-stop, normal dt otherwise) */
  public consumeSimulationDelta(rawDt: number): number {
    if (this.hitStopRemainingSec > 0) {
      this.hitStopRemainingSec = Math.max(0, this.hitStopRemainingSec - rawDt);
      return 0;
    }
    return rawDt;
  }

  /** Returns current subtle camera zoom offset in meters (0 when idle) */
  public getCameraZoomOffset(): number {
    return this.armorBreakZoomPulse * 1.15;
  }

  /** Spawn expanding radial shockwave ring on the ground plane */
  public spawnShockwave(
    scene: THREE.Scene,
    origin: THREE.Vector3,
    hexColor: number,
    maxRadius = 4.5,
    duration = 0.36
  ): void {
    const geom = new THREE.RingGeometry(0.28, 0.52, 32);
    geom.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: hexColor,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(origin.x, origin.y + 0.06, origin.z);
    scene.add(mesh);
    this.shockwaves.push({ mesh, elapsed: 0, duration, maxRadius });
  }

  /** Advance shockwaves, camera zoom decay, and emit final-1.0s boss armor-reform warning ticks */
  public updateVisuals(
    scene: THREE.Scene,
    rawDt: number,
    bossStaggerRemainingSec: number,
    onArmorReformTick?: (bucket: number) => void
  ): void {
    this.armorBreakZoomPulse = THREE.MathUtils.damp(this.armorBreakZoomPulse, 0, 5.5, rawDt);

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.elapsed += rawDt;
      const t = Math.min(1, sw.elapsed / sw.duration);
      const scale = 1 + t * sw.maxRadius;
      sw.mesh.scale.set(scale, 1, scale);
      (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.88;

      if (t >= 1) {
        scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        (sw.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
      }
    }

    // Escalating warning tick during the final 1.0s before boss armor reforms
    if (bossStaggerRemainingSec > 0 && bossStaggerRemainingSec <= 1.0) {
      const bucket = Math.ceil(bossStaggerRemainingSec * 4);
      if (bucket !== this.lastArmorTickBucket) {
        this.lastArmorTickBucket = bucket;
        this.audio.playArmorReformTick(bucket);
        onArmorReformTick?.(bucket);
      }
    } else {
      this.lastArmorTickBucket = -1;
    }
  }

  public dispose(scene: THREE.Scene): void {
    for (const sw of this.shockwaves) {
      scene.remove(sw.mesh);
      sw.mesh.geometry.dispose();
      (sw.mesh.material as THREE.Material).dispose();
    }
    this.shockwaves = [];
    this.audio.dispose();
  }
}
