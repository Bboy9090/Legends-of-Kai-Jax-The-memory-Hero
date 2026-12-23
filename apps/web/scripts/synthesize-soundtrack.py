"""Generate the original instrumental soundtrack for
The Legends of Kai-Jax: The Memory Hero.

Every note, chord progression, rhythm and sound here is composed and synthesized
from scratch in this file: no samples, no lyrics, and no melodies, hooks or chord
sequences taken from any existing song or artist. The style brief is a mix of
90s dance/workout energy, driving rock guitars and martial-arts percussion and
flute, but the material itself is original.

Each track is a full arrangement (about 1:45 to 2:05) rather than a short loop:
intro, verse, build (snare roll + riser), chorus hook, breakdown, second chorus
and an outro that leads back into the intro, so the in-game loop is seamless.

  menu_anthem.mp3     "Raging City Anthem"    122 BPM, D minor  (menus/story/select)
  battle_rush.mp3     "Ashblock Strike Rush"  136 BPM, E minor  (combat)
  boss_overdrive.mp3  "Convergence Overdrive" 144 BPM, A minor  (boss fights)

Requires Python 3.10+, numpy and ffmpeg (libmp3lame). Output is deterministic.

Usage:
    python3 apps/web/scripts/synthesize-soundtrack.py
"""
from __future__ import annotations

import math
import subprocess
from functools import lru_cache
from pathlib import Path

import numpy as np

RATE = 44100
TAU = math.tau
OUT_DIR = Path(__file__).resolve().parents[1] / "public" / "sounds" / "music"
TAIL_SEC = 3.0  # rendered past the end, then wrapped to the start for a seamless loop


# ---------------------------------------------------------------- utilities

def midi_hz(note: float) -> float:
    return 440.0 * (2.0 ** ((note - 69.0) / 12.0))


def lowpass(sig: np.ndarray, alpha: float) -> np.ndarray:
    """One-pole lowpass (y += alpha * (x - y)) as a truncated FIR convolution."""
    alpha = min(max(alpha, 1e-4), 1.0)
    if alpha >= 0.999:
        return sig.copy()
    length = int(min(4000, math.ceil(math.log(1e-4) / math.log(1.0 - alpha))))
    kernel = alpha * (1.0 - alpha) ** np.arange(length)
    return np.convolve(sig, kernel)[: len(sig)]


def highpass(sig: np.ndarray, alpha: float) -> np.ndarray:
    return sig - lowpass(sig, alpha)


def env_ad(n: int, attack: int, release: int) -> np.ndarray:
    i = np.arange(n, dtype=np.float64)
    return np.minimum(1.0, i / max(1, attack)) * np.minimum(1.0, (n - i) / max(1, release))


def saw(freqs: np.ndarray, phase0: float = 0.0) -> np.ndarray:
    phase = (phase0 + np.cumsum(freqs) / RATE) % 1.0
    return 2.0 * phase - 1.0


def noise(n: int, seed: int) -> np.ndarray:
    return np.random.default_rng(seed).uniform(-1.0, 1.0, n)


def pan_gains(pan: float) -> tuple[float, float]:
    angle = (max(-1.0, min(1.0, pan)) + 1.0) * math.pi / 4.0
    return math.cos(angle) * 1.4142, math.sin(angle) * 1.4142


def comb(x: np.ndarray, delay: int, g: float) -> np.ndarray:
    y = x.copy()
    for start in range(delay, len(y), delay):
        end = min(start + delay, len(y))
        y[start:end] += g * y[start - delay : end - delay]
    return y


def allpass(x: np.ndarray, delay: int, g: float) -> np.ndarray:
    v = -g * x
    v[delay:] += x[:-delay]
    return comb(v, delay, g)


def reverb(stereo: np.ndarray, size: float = 1.0) -> np.ndarray:
    """Small Schroeder hall, a different comb set per channel for width."""
    out = np.zeros_like(stereo)
    for ch, combs in enumerate(((1116, 1188, 1277, 1356), (1139, 1211, 1300, 1379))):
        x = lowpass(stereo[ch], 0.45)
        acc = sum(comb(x, int(d * size), 0.80) for d in combs) * 0.25
        for d in (225, 556) if ch == 0 else (248, 579):
            acc = allpass(acc, d, 0.5)
        out[ch] = acc
    return out


# ------------------------------------------------------- instruments (cached)

@lru_cache(maxsize=None)
def kick(punch: float = 150.0) -> np.ndarray:
    n = int(RATE * 0.30)
    t = np.arange(n) / RATE
    freq = 46.0 + punch * np.exp(-t * 34.0)
    phase = TAU * np.cumsum(freq) / RATE
    body = np.sin(phase) * np.exp(-t * 11.0)
    click = np.sin(phase * 3.1) * np.exp(-t * 260.0) * 0.35
    return np.tanh((body + click) * 1.6) * np.minimum(1.0, np.arange(n) / 16.0) * 0.95


@lru_cache(maxsize=None)
def snare(variant: int = 0) -> np.ndarray:
    n = int(RATE * 0.22)
    t = np.arange(n) / RATE
    tone = np.sin(TAU * np.cumsum(190.0 + 80.0 * np.exp(-t * 40.0)) / RATE) * np.exp(-t * 26.0)
    rattle = lowpass(highpass(noise(n, 11 + variant), 0.35), 0.55) * np.exp(-t * 19.0)
    return (0.75 * rattle + 0.42 * tone) * 0.9


@lru_cache(maxsize=None)
def clap() -> np.ndarray:
    n = int(RATE * 0.16)
    out = np.zeros(n)
    for k, (ms, amp) in enumerate(((0, 0.55), (10, 0.7), (21, 1.0))):
        start = int(RATE * ms / 1000.0)
        m = n - start
        t = np.arange(m) / RATE
        out[start:] += highpass(noise(m, 31 + k), 0.25) * np.exp(-t * 38.0) * amp
    return out * 0.5


@lru_cache(maxsize=None)
def hat(open_hat: bool = False, variant: int = 0) -> np.ndarray:
    n = int(RATE * (0.24 if open_hat else 0.05))
    t = np.arange(n) / RATE
    metal = sum(np.sign(np.sin(TAU * f * t)) for f in (3140.0, 4410.0, 5860.0, 7350.0)) * 0.12
    sig = highpass(noise(n, 51 + variant) + metal, 0.6)
    return sig * np.exp(-t * (13.0 if open_hat else 70.0)) * 0.55


@lru_cache(maxsize=None)
def crash() -> np.ndarray:
    n = int(RATE * 1.8)
    t = np.arange(n) / RATE
    metal = sum(np.sin(TAU * f * t + k) for k, f in enumerate((2310.0, 3170.0, 4630.0, 6120.0, 8040.0))) * 0.15
    sig = highpass(noise(n, 71) * 0.9 + metal, 0.5)
    return sig * np.exp(-t * 2.6) * np.minimum(1.0, np.arange(n) / 40.0) * 0.5


@lru_cache(maxsize=None)
def taiko(freq: float) -> np.ndarray:
    n = int(RATE * 0.45)
    t = np.arange(n) / RATE
    phase = TAU * np.cumsum(freq * (1.0 + 0.5 * np.exp(-t * 22.0))) / RATE
    body = np.sin(phase) + 0.3 * np.sin(phase * 1.52)
    skin = lowpass(noise(n, int(freq)), 0.2) * np.exp(-t * 40.0) * 0.6
    return np.tanh((body * np.exp(-t * 7.5) + skin) * 1.4) * np.minimum(1.0, np.arange(n) / 30.0) * 0.75


@lru_cache(maxsize=None)
def sub_drop() -> np.ndarray:
    n = int(RATE * 1.2)
    t = np.arange(n) / RATE
    freq = 30.0 + 60.0 * np.exp(-t * 3.0)
    return np.sin(TAU * np.cumsum(freq) / RATE) * np.exp(-t * 2.2) * env_ad(n, 30, 2000) * 0.8


@lru_cache(maxsize=None)
def riser(n: int) -> np.ndarray:
    """Filtered-noise swell with a rising tone; cutoff and level climb to the end."""
    ramp = np.linspace(0.0, 1.0, n) ** 2
    raw = noise(n, 91)
    dark = lowpass(raw, 0.03)
    bright = highpass(raw, 0.15)
    sweep = np.sin(TAU * np.cumsum(200.0 + 1800.0 * ramp) / RATE) * 0.18
    return ((1.0 - ramp) * dark * 1.8 + ramp * bright + sweep) * ramp * 0.55


@lru_cache(maxsize=None)
def bass(midi: float, n: int, grit: float = 1.7) -> np.ndarray:
    f = midi_hz(midi)
    t = np.arange(n) / RATE
    phase = (np.arange(n) * f / RATE) % 1.0
    raw = 0.5 * (2.0 * phase - 1.0) + 0.25 * np.where(phase < 0.5, 1.0, -1.0) + 0.55 * np.sin(TAU * phase)
    snap = np.exp(-t * 14.0)
    tone = lowpass(raw, 0.06) * (1.0 - snap) + lowpass(raw, 0.38) * snap
    return np.tanh(tone * grit) * env_ad(n, 60, 160) * (0.72 + 0.28 * np.exp(-t * 6.0))


@lru_cache(maxsize=None)
def power_chord(root: float, n: int, mute: bool = False) -> np.ndarray:
    """Distorted guitar fifth + octave, slightly different per channel. Returns (2, n)."""
    t = np.arange(n) / RATE
    out = np.zeros((2, n))
    for ch, detune in enumerate((1.0, 1.0035)):
        s = sum(saw(np.full(n, midi_hz(root + iv) * detune * (1 + 0.0015 * k)), 0.17 * k) for k, iv in enumerate((0, 7, 12)))
        dist = np.tanh(s * (1.3 if mute else 1.6))
        cab = lowpass(lowpass(dist, 0.16 if mute else 0.26), 0.5)
        out[ch] = cab * np.exp(-t * (14.0 if mute else 1.6)) * env_ad(n, 40, 200)
    return out * 0.55


@lru_cache(maxsize=None)
def stab(midis: tuple[float, ...], n: int) -> np.ndarray:
    """Bright dance brass/piano stab."""
    t = np.arange(n) / RATE
    s = sum(saw(np.full(n, midi_hz(m))) + 0.4 * np.sin(TAU * np.arange(n) * midi_hz(m) / RATE) for m in midis) / len(midis)
    snap = np.exp(-t * 10.0)
    tone = lowpass(s, 0.07) * (1.0 - snap) + lowpass(s, 0.45) * snap
    return tone * env_ad(n, 70, 220) * np.exp(-t * 4.0)


@lru_cache(maxsize=None)
def pad(midis: tuple[float, ...], n: int, choir: bool = False) -> np.ndarray:
    """Detuned supersaw (or vowel-ish choir) pad. Returns (2, n)."""
    t = np.arange(n) / RATE
    out = np.zeros((2, n))
    for ch in range(2):
        acc = np.zeros(n)
        for m in midis:
            for k, cents in enumerate((-14, -6, 0, 7, 15)):
                f = midi_hz(m) * 2.0 ** ((cents + (3 if ch else -3)) / 1200.0)
                if choir:
                    acc += np.sin(TAU * f * t + k) + 0.3 * np.sin(2 * TAU * f * t) + 0.12 * np.sin(3 * TAU * f * t)
                else:
                    acc += saw(np.full(n, f), 0.21 * k + 0.37 * ch)
        acc /= len(midis) * 5
        out[ch] = lowpass(acc, 0.05 if choir else 0.09)
    swell = env_ad(n, int(RATE * 0.35), int(RATE * 0.3))
    return out * swell * (1.0 + 0.06 * np.sin(TAU * 0.5 * t))


@lru_cache(maxsize=None)
def pluck(midi: float, n: int) -> np.ndarray:
    t = np.arange(n) / RATE
    s = saw(np.full(n, midi_hz(midi))) + 0.5 * saw(np.full(n, midi_hz(midi) * 1.004))
    snap = np.exp(-t * 22.0)
    return (lowpass(s, 0.05) * (1 - snap) + lowpass(s, 0.4) * snap) * np.exp(-t * 9.0) * env_ad(n, 20, 120) * 0.6


@lru_cache(maxsize=None)
def lead(midi: float, n: int, style: str = "synth") -> np.ndarray:
    t = np.arange(n) / RATE
    f = midi_hz(midi)
    vib = 1.0 + 0.005 * np.sin(TAU * 5.6 * t) * np.minimum(1.0, t * 4.0)
    if style == "guitar":
        bend = 2.0 ** (-np.exp(-t * 40.0) / 12.0)  # quick slide up into the note
        freqs = f * vib * bend
        s = saw(freqs) + 0.6 * saw(freqs * 1.003, 0.3) + 0.5 * saw(freqs * 0.5, 0.6)
        tone = lowpass(np.tanh(s * 3.2), 0.22)
        return tone * env_ad(n, 60, 260) * (0.85 + 0.15 * np.exp(-t * 3.0)) * 0.55
    phase = TAU * np.cumsum(f * vib) / RATE
    if style == "flute":
        breath = lowpass(noise(n, int(midi * 7)), 0.2) * 0.08
        tone = np.sin(phase) + 0.22 * np.sin(2 * phase) + 0.07 * np.sin(3 * phase) + breath
        return np.tanh(tone * 1.1) * env_ad(n, 500, 400) * (0.8 + 0.2 * np.exp(-t * 4.0)) * 0.75
    tone = np.sin(phase) + 0.45 * np.sin(2 * phase) + 0.25 * np.sin(3 * phase) + 0.12 * np.sin(4 * phase)
    return np.tanh(tone * 1.2) * env_ad(n, 90, 220) * (0.75 + 0.25 * np.exp(-t * 2.5)) * 0.75


# ------------------------------------------------------------------- mixing

class Song:
    STEMS = ("drums", "bass", "music", "lead", "fx")

    def __init__(self, bpm: float, bars: int) -> None:
        self.step = RATE * 60.0 / bpm / 4.0
        self.bars = bars
        self.n = int(round(bars * 16 * self.step))
        self.tail = int(RATE * TAIL_SEC)
        size = self.n + self.tail
        self.stems = {k: np.zeros((2, size)) for k in self.STEMS}
        self.send = np.zeros((2, size))
        self.kicks: list[int] = []

    def at(self, bar: int, s: float) -> int:
        return int(round((bar * 16 + s) * self.step))

    def steps(self, count: float) -> int:
        return int(round(count * self.step))

    def add(self, stem: str, pos: int, sig: np.ndarray, gain: float = 1.0, pan: float = 0.0, rev: float = 0.0) -> None:
        if sig.ndim == 1:
            gl, gr = pan_gains(pan)
            stereo = np.vstack((sig * gl, sig * gr))
        else:
            stereo = sig
        stereo = stereo * gain
        end = min(pos + stereo.shape[1], self.n + self.tail)
        if end <= pos:
            return
        chunk = stereo[:, : end - pos]
        self.stems[stem][:, pos:end] += chunk
        if rev:
            self.send[:, pos:end] += chunk * rev

    def kick(self, pos: int, punch: float = 150.0, gain: float = 1.0) -> None:
        self.add("drums", pos, kick(punch), gain)
        self.kicks.append(pos)

    def render(self, duck: float = 0.55) -> np.ndarray:
        size = self.n + self.tail
        pump = np.ones(size)
        curve_len = int(RATE * 0.22)
        curve = 1.0 - duck * np.exp(-np.arange(curve_len) / (RATE * 0.06))
        for k in self.kicks:
            end = min(k + curve_len, size)
            pump[k:end] = np.minimum(pump[k:end], curve[: end - k])
        mix = (
            self.stems["drums"]
            + self.stems["fx"]
            + (self.stems["bass"] + self.stems["music"]) * pump
            + self.stems["lead"] * (0.5 + 0.5 * pump)
            + reverb(self.send) * 0.35
        )
        # Wrap the tail onto the start so the loop point is seamless.
        out = mix[:, : self.n].copy()
        out[:, : self.tail] += mix[:, self.n :]
        return out


def write_mp3(path: Path, stereo: np.ndarray) -> None:
    ref = np.percentile(np.abs(stereo), 99.95) or 1.0
    # Trimmed to sit near the previous loops (about -13.5 LUFS) so in-game volumes stay balanced.
    master = np.tanh(stereo / ref * 1.05) * 0.93 * 0.68
    pcm = (master.T * 32767.0).astype("<i2").tobytes()
    path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "s16le", "-ar", str(RATE), "-ac", "2",
         "-i", "-", "-codec:a", "libmp3lame", "-b:a", "128k", str(path)],
        input=pcm,
        check=True,
    )


def sections(plan: list[tuple[str, int]]) -> list[tuple[str, int, int]]:
    """Expand [(name, bars)] into per-bar (section, bar_in_section, section_length)."""
    out = []
    for name, length in plan:
        out.extend((name, i, length) for i in range(length))
    return out


def snare_roll(song: Song, bar: int, bar_in: int, length: int, gain: float = 0.5) -> None:
    """Build-up roll: quarters, eighths, sixteenths, then 32nds, rising in level."""
    remaining = length - bar_in
    div = {4: 4, 3: 2, 2: 1, 1: 0.5}.get(remaining, 4)
    s = 0.0
    while s < 16:
        level = gain * (0.45 + 0.55 * ((bar_in * 16 + s) / (length * 16)))
        song.add("drums", song.at(bar, s), snare(int(s * 2) % 3), level, 0.05, rev=0.15)
        s += div


def notes(song: Song, bar: int, phrase, style: str, gain: float, pan: float, rev: float = 0.3, echo: bool = True) -> None:
    for s, midi, dur in phrase:
        sig = lead(float(midi), song.steps(dur), style)
        pos = song.at(bar, s)
        song.add("lead", pos, sig, gain, pan, rev)
        if echo:
            song.add("lead", pos + song.steps(3), sig, gain * 0.28, -pan, rev)


# ------------------------------------------------------------ the tracks

def build_menu_anthem() -> None:
    """Raging City Anthem: 122 BPM D minor dance/workout anthem."""
    plan = [("intro", 4), ("verse", 8), ("build", 4), ("chorus", 16), ("break", 8), ("build", 4), ("chorus", 16), ("outro", 4)]
    bars = sections(plan)
    song = Song(122.0, len(bars))
    triads = {
        "Dm": (38, (62, 65, 69)), "Bb": (34, (58, 62, 65)), "C": (36, (60, 64, 67)), "A": (33, (57, 61, 64)),
        "F": (41, (60, 65, 69)), "Gm": (31, (58, 62, 67)),
    }
    verse_prog = ["Dm", "Bb", "C", "A"]
    chorus_prog = ["Bb", "C", "Dm", "F", "Gm", "C", "A", "A"]
    verse_lead = [
        [(0, 74, 2), (3, 77, 2), (6, 79, 3), (10, 77, 2), (12, 74, 3)],
        [(0, 70, 2), (4, 74, 2), (8, 77, 3), (12, 74, 2)],
        [(0, 72, 2), (3, 76, 2), (6, 79, 3), (10, 81, 2), (12, 79, 3)],
        [(0, 73, 2), (4, 76, 2), (8, 79, 2), (12, 76, 2)],
    ]
    hook = [
        [(0, 77, 2), (2, 77, 2), (4, 79, 2), (6, 81, 4), (10, 79, 2), (12, 77, 4)],
        [(0, 76, 2), (2, 77, 2), (4, 79, 4), (8, 72, 2), (10, 74, 2), (12, 76, 4)],
        [(0, 81, 3), (3, 79, 3), (6, 77, 2), (8, 74, 6), (14, 72, 2)],
        [(0, 77, 4), (4, 81, 4), (8, 84, 6), (14, 81, 2)],
        [(0, 79, 2), (2, 82, 2), (4, 81, 4), (8, 79, 2), (10, 77, 2), (12, 74, 4)],
        [(0, 76, 2), (2, 79, 2), (4, 84, 4), (8, 81, 4), (12, 79, 4)],
        [(0, 76, 4), (4, 73, 4), (8, 76, 8)],
        [(0, 81, 2), (2, 79, 2), (4, 77, 2), (6, 76, 2), (8, 73, 8)],
    ]
    break_flute = [
        [(0, 74, 6), (6, 77, 4), (10, 79, 6)],
        [(0, 81, 8), (8, 79, 4), (12, 77, 4)],
        [(0, 76, 6), (6, 79, 4), (10, 84, 6)],
        [(0, 81, 12), (12, 76, 4)],
    ]
    for bar, (sec, i, length) in enumerate(bars):
        chord = (chorus_prog[i % 8] if sec == "chorus" else verse_prog[i % 4])
        root, triad = triads[chord]
        full = sec == "chorus"
        if i == 0 and sec in ("verse", "chorus", "break"):
            song.add("fx", song.at(bar, 0), crash(), 0.55, 0.2, rev=0.3)
        if i == 0 and sec == "chorus":
            song.add("fx", song.at(bar, 0), sub_drop(), 0.8)
        if sec == "build" and i == 0:
            song.add("fx", song.at(bar, 0), riser(song.steps(length * 16)), 0.55, 0.0, rev=0.2)
        for s in range(16):
            pos = song.at(bar, s)
            four_floor = sec in ("verse", "chorus", "outro") or (sec == "intro" and i >= 2) or (sec == "build" and i < length - 1)
            if s % 4 == 0 and four_floor:
                song.kick(pos, 150.0, 0.95)
            if sec != "build" and s in (4, 12) and sec not in ("intro", "break"):
                song.add("drums", pos, snare(0), 0.42, 0.04, rev=0.12)
                song.add("drums", pos, clap(), 0.55, 0.0, rev=0.2)
            if sec in ("verse", "chorus", "build", "outro") or (sec == "intro" and i >= 2):
                if s % 4 == 2:
                    song.add("drums", pos, hat(True, s % 3), 0.32, 0.3)
                elif s % 2 == 0 or full:
                    song.add("drums", pos, hat(False, s % 3), 0.24 if s % 2 == 0 else 0.15, -0.25)
            if sec == "break" and s in (0, 6, 10):
                song.add("drums", pos, taiko(90.0 if s == 0 else 120.0), 0.6, -0.3 if s == 6 else 0.3, rev=0.25)
            if sec in ("verse", "chorus", "outro") and s in (0, 3, 6, 8, 10, 14):
                song.add("bass", pos, bass(root + (12 if s in (6, 14) else 0), song.steps(2.2)), 0.55)
            if sec == "build" and s % 2 == 0:
                song.add("bass", pos, bass(root, song.steps(1.6)), 0.45 + 0.1 * (i / length))
            if full and s in (0, 6, 10, 14):
                song.add("music", pos, stab(triad, song.steps(2.4)), 0.45, -0.15, rev=0.25)
            if sec in ("verse", "build", "break") and s % 2 == 0:
                arp = triad[(s // 2) % 3] + (12 if (s // 2) % 4 == 3 else 0)
                song.add("music", pos, pluck(arp, song.steps(2)), 0.33, 0.35 if s % 4 == 0 else -0.35, rev=0.3)
        if sec in ("intro", "break", "chorus", "outro"):
            song.add("music", song.at(bar, 0), pad(triad, song.steps(16)), 0.34 if full else 0.42, rev=0.35)
        if sec == "verse":
            notes(song, bar, verse_lead[i % 4], "synth", 0.5, -0.2)
        elif sec == "chorus":
            notes(song, bar, hook[i % 8], "synth", 0.62, 0.0)
            if i >= 8:  # second half doubles the hook an octave down
                notes(song, bar, [(s, m - 12, d) for s, m, d in hook[i % 8]], "guitar", 0.3, 0.3, echo=False)
        elif sec == "break":
            notes(song, bar, break_flute[i % 4], "flute", 0.55, 0.15, rev=0.45)
        if sec == "build":
            snare_roll(song, bar, i, length, 0.45)
    write_mp3(OUT_DIR / "menu_anthem.mp3", song.render(0.55))


def build_battle_rush() -> None:
    """Ashblock Strike Rush: 136 BPM E minor martial-arts dance-rock fight theme."""
    plan = [("intro", 4), ("verse", 8), ("build", 4), ("chorus", 16), ("solo", 8), ("build", 4), ("chorus", 16), ("outro", 4)]
    bars = sections(plan)
    song = Song(136.0, len(bars))
    verse_roots = [40, 36, 38, 35]  # Em C D B
    chorus_roots = [36, 38, 40, 40, 36, 38, 35, 35]  # C D Em Em C D B B
    pad_chords = {40: (64, 67, 71), 36: (60, 64, 67), 38: (62, 66, 69), 35: (63, 66, 71)}
    flute = [
        [(0, 76, 2), (2, 79, 2), (6, 83, 3), (10, 81, 2), (12, 79, 3)],
        [(0, 76, 2), (4, 79, 2), (8, 84, 3), (12, 83, 2)],
        [(0, 74, 2), (3, 78, 2), (6, 81, 3), (10, 79, 2), (12, 78, 3)],
        [(0, 71, 2), (4, 74, 2), (8, 76, 2), (12, 79, 3)],
    ]
    hook = [
        [(0, 76, 2), (2, 79, 2), (4, 84, 4), (8, 83, 2), (10, 79, 2), (12, 76, 4)],
        [(0, 78, 2), (2, 81, 2), (4, 86, 4), (8, 84, 2), (10, 81, 2), (12, 78, 4)],
        [(0, 79, 3), (3, 78, 3), (6, 76, 2), (8, 71, 4), (12, 74, 2), (14, 76, 2)],
        [(0, 79, 8), (8, 83, 4), (12, 81, 4)],
        [(0, 84, 2), (2, 83, 2), (4, 79, 4), (8, 76, 2), (10, 79, 2), (12, 84, 4)],
        [(0, 86, 2), (2, 84, 2), (4, 81, 4), (8, 78, 2), (10, 81, 2), (12, 86, 4)],
        [(0, 78, 4), (4, 81, 4), (8, 83, 8)],
        [(0, 75, 2), (2, 78, 2), (4, 81, 2), (6, 83, 2), (8, 87, 8)],
    ]
    solo = [
        [(0, 76, 1), (1, 79, 1), (2, 81, 1), (3, 83, 1), (4, 86, 4), (8, 83, 2), (10, 81, 2), (12, 79, 4)],
        [(0, 81, 2), (2, 79, 1), (3, 76, 1), (4, 74, 4), (8, 76, 1), (9, 79, 1), (10, 81, 2), (12, 83, 4)],
        [(0, 84, 3), (3, 83, 1), (4, 81, 2), (6, 79, 2), (8, 76, 2), (10, 79, 2), (12, 81, 4)],
        [(0, 83, 1), (1, 81, 1), (2, 79, 1), (3, 78, 1), (4, 76, 1), (5, 74, 1), (6, 71, 2), (8, 75, 4), (12, 78, 4)],
    ]
    for bar, (sec, i, length) in enumerate(bars):
        root = chorus_roots[i % 8] if sec == "chorus" else verse_roots[i % 4]
        full = sec == "chorus"
        if i == 0 and sec in ("verse", "chorus", "solo"):
            song.add("fx", song.at(bar, 0), crash(), 0.55, -0.2, rev=0.3)
        if i == 0 and sec == "chorus":
            song.add("fx", song.at(bar, 0), sub_drop(), 0.75)
        if sec == "build" and i == 0:
            song.add("fx", song.at(bar, 0), riser(song.steps(length * 16)), 0.5, rev=0.2)
        for s in range(16):
            pos = song.at(bar, s)
            drums_on = sec != "intro" or i >= 2
            if drums_on and sec != "build" and (s in (0, 6, 8, 10, 14) or (i % 2 == 1 and s == 3)):
                song.kick(pos, 165.0, 0.95)
            if sec == "build" and s % 4 == 0 and i < length - 1:
                song.kick(pos, 165.0, 0.9)
            if drums_on and sec != "build" and s in (4, 12):
                song.add("drums", pos, snare(1), 0.55, 0.04, rev=0.15)
            if drums_on and s % 2 == 0:
                song.add("drums", pos, hat(s == 14, s % 3), 0.3 if s % 4 == 0 else 0.22, 0.25 if s % 4 == 0 else -0.25)
            if sec != "intro" and s % 2 == 0:
                song.add("bass", pos, bass(root + (12 if s % 4 == 2 else 0), song.steps(1.7), 2.0), 0.55)
            if sec in ("verse", "chorus", "solo", "outro") and s in (0, 3, 6, 8, 12):
                ring = s in (0, 8)
                song.add("music", pos, power_chord(root + 12, song.steps(3.6 if ring else 1.8), not ring), 0.5)
            if sec in ("intro", "build") and s in (0, 3, 6, 8, 11, 14):
                song.add("music", pos, power_chord(root + 12, song.steps(1.6), True), 0.32 + 0.12 * (i / length))
            if (i % 4 == 3 or sec == "solo") and s in (10, 12, 14, 15):
                song.add("drums", pos, taiko(92.0 + (s - 10) * 14.0), 0.55, -0.35 if s % 2 == 0 else 0.35, rev=0.2)
        if full or sec == "solo":
            song.add("music", song.at(bar, 0), pad(pad_chords[root], song.steps(16)), 0.28, rev=0.3)
        if sec == "verse" or sec == "outro":
            notes(song, bar, flute[i % 4], "flute", 0.55, 0.2 if i % 2 == 0 else -0.2, rev=0.35)
        elif full:
            notes(song, bar, hook[i % 8], "guitar", 0.58, 0.1)
            if i >= 8:
                notes(song, bar, [(s, m + 12, d) for s, m, d in hook[i % 8]], "flute", 0.3, -0.25, echo=False)
        elif sec == "solo":
            notes(song, bar, solo[i % 4], "guitar", 0.6, -0.1)
        if sec == "build":
            snare_roll(song, bar, i, length, 0.5)
    write_mp3(OUT_DIR / "battle_rush.mp3", song.render(0.45))


def build_boss_overdrive() -> None:
    """Convergence Overdrive: 144 BPM A minor rock-electro boss theme."""
    plan = [("intro", 4), ("verse", 8), ("build", 4), ("chorus", 16), ("breakdown", 8), ("build", 4), ("chorus", 16), ("outro", 4)]
    bars = sections(plan)
    song = Song(144.0, len(bars))
    verse_roots = [33, 29, 31, 28]  # Am F G E
    chorus_roots = [29, 31, 33, 33, 29, 31, 28, 28]  # F G Am Am F G E E
    pad_chords = {33: (69, 72, 76), 29: (65, 69, 72), 31: (67, 71, 74), 28: (64, 68, 71)}
    verse_lead = [
        [(0, 81, 1.5), (2, 84, 1.5), (4, 83, 1.5), (6, 81, 2), (8, 79, 1.5), (10, 81, 1.5), (12, 88, 3)],
        [(0, 84, 2), (4, 81, 2), (8, 79, 2), (12, 76, 3)],
        [(0, 79, 1.5), (3, 83, 1.5), (6, 86, 2.5), (10, 84, 1.5), (12, 83, 3)],
        [(0, 80, 2), (4, 83, 2), (8, 86, 2), (12, 88, 3)],
    ]
    hook = [
        [(0, 81, 4), (4, 84, 4), (8, 88, 6), (14, 86, 2)],
        [(0, 86, 4), (4, 83, 4), (8, 79, 6), (14, 81, 2)],
        [(0, 84, 3), (3, 83, 3), (6, 81, 2), (8, 76, 8)],
        [(0, 81, 2), (2, 84, 2), (4, 86, 4), (8, 88, 8)],
        [(0, 89, 4), (4, 88, 4), (8, 84, 4), (12, 81, 4)],
        [(0, 86, 4), (4, 84, 4), (8, 83, 4), (12, 79, 4)],
        [(0, 80, 4), (4, 83, 4), (8, 86, 8)],
        [(0, 88, 2), (2, 86, 2), (4, 83, 2), (6, 80, 2), (8, 76, 8)],
    ]
    for bar, (sec, i, length) in enumerate(bars):
        root = chorus_roots[i % 8] if sec == "chorus" else verse_roots[i % 4]
        full = sec == "chorus"
        if sec == "breakdown":
            root = 28 if i % 2 else 33
        if i == 0 and sec in ("verse", "chorus", "breakdown"):
            song.add("fx", song.at(bar, 0), crash(), 0.6, 0.15, rev=0.3)
            song.add("fx", song.at(bar, 0), sub_drop(), 0.8)
        if sec == "build" and i == 0:
            song.add("fx", song.at(bar, 0), riser(song.steps(length * 16)), 0.55, rev=0.2)
        for s in range(16):
            pos = song.at(bar, s)
            if sec in ("verse", "chorus", "outro") and s in (0, 2, 4, 6, 8, 10, 14):
                song.kick(pos, 180.0, 0.95)
            if sec in ("verse", "chorus", "outro") and s in (4, 12):
                song.add("drums", pos, snare(2), 0.6, 0.04, rev=0.15)
                song.add("drums", pos, clap(), 0.4, rev=0.2)
            if sec == "breakdown":  # half time
                if s in (0, 3, 10):
                    song.kick(pos, 190.0, 1.0)
                if s == 8:
                    song.add("drums", pos, snare(2), 0.7, rev=0.35)
            if sec == "build" and s % 4 == 0 and i < length - 1:
                song.kick(pos, 180.0, 0.9)
            if sec not in ("intro", "build") or (sec == "intro" and i >= 2):
                song.add("drums", pos, hat(s % 4 == 2, s % 3), 0.2, 0.35 if s % 2 == 0 else -0.35)
            if sec != "intro":
                song.add("bass", pos, bass(root + (12 if s % 4 == 3 else 0), song.steps(0.95), 2.4), 0.5)
            if sec in ("verse", "chorus", "outro") and s in (0, 2, 4, 6, 8, 11, 14):
                ring = s in (0, 8)
                song.add("music", pos, power_chord(root + 12, song.steps(2.6 if ring else 1.4), not ring), 0.55)
            if sec == "breakdown":
                song.add("music", pos, power_chord(root + 12, song.steps(0.9), True), 0.6 if s % 4 == 0 else 0.4)
            if sec in ("intro", "build") and s % 2 == 0:
                song.add("music", pos, power_chord(root + 12, song.steps(1.2), True), 0.3 + 0.15 * (i / length))
            if s in (0, 6, 12) and sec in ("intro", "chorus", "breakdown") or (i % 4 == 3 and s in (13, 14, 15)):
                song.add("drums", pos, taiko(84.0 + (s % 5) * 12.0), 0.55, -0.4 if s % 2 == 0 else 0.4, rev=0.25)
        if full or sec in ("breakdown", "intro"):
            song.add("music", song.at(bar, 0), pad(pad_chords[root], song.steps(16), choir=True), 0.4, rev=0.45)
        if sec == "verse" or sec == "outro":
            notes(song, bar, verse_lead[i % 4], "synth", 0.5, -0.15)
        elif full:
            notes(song, bar, hook[i % 8], "guitar", 0.58, 0.0)
            notes(song, bar, [(s, m - 12, d) for s, m, d in hook[i % 8]], "synth", 0.28, 0.3, echo=False)
        elif sec == "breakdown" and i >= 4:
            notes(song, bar, [(0, 76, 8), (8, 81, 8)] if i % 2 == 0 else [(0, 80, 8), (8, 83, 8)], "guitar", 0.45, 0.2, rev=0.45)
        if sec == "build":
            snare_roll(song, bar, i, length, 0.55)
    write_mp3(OUT_DIR / "boss_overdrive.mp3", song.render(0.4))


def main() -> None:
    build_menu_anthem()
    build_battle_rush()
    build_boss_overdrive()
    for name in ("menu_anthem.mp3", "battle_rush.mp3", "boss_overdrive.mp3"):
        p = OUT_DIR / name
        print(f"Generated {p} ({p.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
