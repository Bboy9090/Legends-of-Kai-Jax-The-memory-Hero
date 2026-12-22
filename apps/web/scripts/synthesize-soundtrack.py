"""Generate 100% original, non-vocal instrumental music for
The Legends of Kai-Jax: The Memory Hero.

Original compositions only: zero melodies, chord hooks, lyrics, or samples
from any copyrighted track or artist. Designed for seamless looping in menus,
standard combat, and boss encounters (90s dance/workout groove, driving rock
power chords, and martial-arts pentatonic lead textures).

Usage:
    python3 apps/web/scripts/synthesize-soundtrack.py
"""
from __future__ import annotations

import array
import math
import random
import subprocess
from pathlib import Path

RATE = 44100
TAU = math.tau
OUT_DIR = Path(__file__).resolve().parents[1] / "public" / "sounds" / "music"


def midi_hz(note: float) -> float:
    return 440.0 * (2.0 ** ((note - 69.0) / 12.0))


def make_track_buf(n_samples: int) -> tuple[list[float], list[float]]:
    return [0.0] * n_samples, [0.0] * n_samples


def add_sample(buf_l: list[float], buf_r: list[float], idx: int, val: float, pan: float = 0.0) -> None:
    n = len(buf_l)
    i = idx % n
    gain_l = 0.7071 * (1.0 - pan * 0.65)
    gain_r = 0.7071 * (1.0 + pan * 0.65)
    buf_l[i] += val * gain_l
    buf_r[i] += val * gain_r


def add_kick(buf_l: list[float], buf_r: list[float], start: int, gain: float = 0.9, punch: float = 140.0) -> None:
    dur = int(RATE * 0.24)
    phase = 0.0
    for i in range(dur):
        t = i / RATE
        freq = 48.0 + punch * math.exp(-t * 36.0)
        phase += TAU * freq / RATE
        env = math.exp(-t * 13.5) * min(1.0, i / 18.0)
        click = math.exp(-t * 280.0) * 0.35
        sample = (math.sin(phase) + click * math.sin(phase * 3.1)) * env * gain
        add_sample(buf_l, buf_r, start + i, sample, 0.0)


def add_snare(buf_l: list[float], buf_r: list[float], start: int, rng: random.Random, gain: float = 0.55) -> None:
    dur = int(RATE * 0.19)
    phase = 0.0
    lp = 0.0
    prev = 0.0
    for i in range(dur):
        t = i / RATE
        freq = 185.0 + 75.0 * math.exp(-t * 38.0)
        phase += TAU * freq / RATE
        raw = rng.uniform(-1.0, 1.0)
        hp = raw - prev
        prev = raw
        lp = 0.55 * lp + 0.45 * hp
        env_n = math.exp(-t * 22.0)
        env_t = math.exp(-t * 28.0)
        sample = (0.68 * lp * env_n + 0.42 * math.sin(phase) * env_t) * gain
        add_sample(buf_l, buf_r, start + i, sample, 0.04)


def add_clap(buf_l: list[float], buf_r: list[float], start: int, rng: random.Random, gain: float = 0.36) -> None:
    for offset_ms, amp in ((0, 0.6), (11, 0.7), (22, 1.0)):
        dur = int(RATE * 0.09)
        pos = start + int(RATE * offset_ms / 1000.0)
        prev = 0.0
        for i in range(dur):
            t = i / RATE
            raw = rng.uniform(-1.0, 1.0)
            hp = raw - 0.8 * prev
            prev = raw
            env = math.exp(-t * 42.0)
            pan = -0.18 if offset_ms == 11 else 0.18
            add_sample(buf_l, buf_r, pos + i, hp * env * gain * amp, pan)


def add_hat(
    buf_l: list[float],
    buf_r: list[float],
    start: int,
    rng: random.Random,
    open_hat: bool = False,
    gain: float = 0.18,
    pan: float = 0.28,
) -> None:
    dur = int(RATE * (0.21 if open_hat else 0.055))
    decay = 14.0 if open_hat else 68.0
    prev = 0.0
    for i in range(dur):
        t = i / RATE
        raw = rng.uniform(-1.0, 1.0)
        hp = raw - 0.92 * prev
        prev = raw
        env = math.exp(-t * decay)
        add_sample(buf_l, buf_r, start + i, hp * env * gain, pan)


def add_taiko(buf_l: list[float], buf_r: list[float], start: int, freq_base: float, gain: float = 0.55, pan: float = 0.0) -> None:
    dur = int(RATE * 0.34)
    phase = 0.0
    for i in range(dur):
        t = i / RATE
        freq = freq_base * (1.0 + 0.55 * math.exp(-t * 24.0))
        phase += TAU * freq / RATE
        env = math.exp(-t * 8.5) * min(1.0, i / 40.0)
        body = math.sin(phase) + 0.28 * math.sin(phase * 1.52)
        add_sample(buf_l, buf_r, start + i, math.tanh(body * 1.35) * env * gain, pan)


def add_synth_bass(
    buf_l: list[float],
    buf_r: list[float],
    start: int,
    dur_sec: float,
    midi: float,
    gain: float = 0.42,
    grit: float = 1.6,
) -> None:
    dur = int(RATE * dur_sec)
    freq = midi_hz(midi)
    phase = 0.0
    lp = 0.0
    for i in range(dur):
        t = i / RATE
        phase = (phase + freq / RATE) % 1.0
        saw = 2.0 * phase - 1.0
        sq = 1.0 if phase < 0.5 else -1.0
        sub = math.sin(TAU * phase)
        raw = 0.5 * saw + 0.25 * sq + 0.45 * sub
        # Bright snappy filter cutoff envelope
        cutoff = 0.09 + 0.32 * math.exp(-t * 14.0)
        lp += cutoff * (raw - lp)
        atk = min(1.0, i / 65.0)
        rel = min(1.0, (dur - i) / 140.0)
        env = atk * rel * (0.68 + 0.32 * math.exp(-t * 6.5))
        add_sample(buf_l, buf_r, start + i, math.tanh(lp * grit) * env * gain, 0.0)


def add_power_chord(
    buf_l: list[float],
    buf_r: list[float],
    start: int,
    dur_sec: float,
    root_midi: float,
    gain: float = 0.24,
    palm_mute: bool = False,
) -> None:
    dur = int(RATE * dur_sec)
    freqs = [midi_hz(root_midi), midi_hz(root_midi + 7), midi_hz(root_midi + 12)]
    phases = [0.0, 0.23, 0.57]
    decay = 13.0 if palm_mute else 2.8
    lp_l = lp_r = 0.0
    for i in range(dur):
        t = i / RATE
        s_l = s_r = 0.0
        for idx, f in enumerate(freqs):
            p = (phases[idx] + f / RATE) % 1.0
            phases[idx] = p
            s_l += 2.0 * p - 1.0
            s_r += 2.0 * ((p + 0.0025 * (idx + 1)) % 1.0) - 1.0
        drive = 2.4 if palm_mute else 3.0
        dist_l = math.tanh(s_l * drive * 0.45)
        dist_r = math.tanh(s_r * drive * 0.45)
        alpha = 0.16 if palm_mute else 0.24
        lp_l += alpha * (dist_l - lp_l)
        lp_r += alpha * (dist_r - lp_r)
        atk = min(1.0, i / 50.0)
        rel = min(1.0, (dur - i) / 180.0)
        env = atk * rel * math.exp(-t * decay)
        n = len(buf_l)
        pos = (start + i) % n
        buf_l[pos] += lp_l * env * gain
        buf_r[pos] += lp_r * env * gain


def add_brass_stab(
    buf_l: list[float],
    buf_r: list[float],
    start: int,
    dur_sec: float,
    midis: list[float],
    gain: float = 0.20,
) -> None:
    dur = int(RATE * dur_sec)
    freqs = [midi_hz(m) for m in midis]
    phases = [0.0] * len(freqs)
    lp = 0.0
    for i in range(dur):
        t = i / RATE
        acc = 0.0
        for idx, f in enumerate(freqs):
            p = (phases[idx] + f / RATE) % 1.0
            phases[idx] = p
            acc += (2.0 * p - 1.0) + 0.35 * math.sin(TAU * p)
        acc /= max(1, len(freqs))
        cutoff = 0.08 + 0.36 * math.exp(-t * 11.0)
        lp += cutoff * (acc - lp)
        atk = min(1.0, i / 90.0)
        rel = min(1.0, (dur - i) / 220.0)
        env = atk * rel * math.exp(-t * 4.5)
        add_sample(buf_l, buf_r, start + i, lp * env * gain, -0.14 if len(midis) % 2 == 0 else 0.14)


def add_pentatonic_lead(
    buf_l: list[float],
    buf_r: list[float],
    start: int,
    dur_sec: float,
    midi: float,
    gain: float = 0.22,
    pan: float = 0.0,
    style: str = "synth",
) -> None:
    dur = int(RATE * dur_sec)
    base = midi_hz(midi)
    phase = 0.0
    for i in range(dur):
        t = i / RATE
        vib = 1.0 + 0.0045 * math.sin(TAU * 5.8 * t) * min(1.0, t * 6.0)
        phase += TAU * base * vib / RATE
        if style == "flute":
            tone = math.sin(phase) + 0.24 * math.sin(phase * 2.0) + 0.08 * math.sin(phase * 3.0)
            env = min(1.0, i / 420.0) * min(1.0, (dur - i) / 360.0) * (0.78 + 0.22 * math.exp(-t * 5.0))
        else:
            tone = math.sin(phase) + 0.42 * math.sin(phase * 2.0) + 0.22 * math.sin(phase * 3.0)
            env = min(1.0, i / 95.0) * min(1.0, (dur - i) / 200.0) * math.exp(-t * 3.0)
        val = math.tanh(tone * 1.15) * env * gain
        add_sample(buf_l, buf_r, start + i, val, pan)
        # Subtle stereo dotted-eighth-ish echo
        add_sample(buf_l, buf_r, start + i + int(RATE * 0.22), val * 0.24, -pan)


def write_mp3(path: Path, buf_l: list[float], buf_r: list[float]) -> None:
    peak = max(max(abs(x) for x in buf_l), max(abs(x) for x in buf_r), 1e-6)
    drive = 1.35 / peak
    pcm = array.array("h")
    scale = 29500.0
    for l, r in zip(buf_l, buf_r):
        pcm.append(int(math.tanh(l * drive) * scale))
        pcm.append(int(math.tanh(r * drive) * scale))
    path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg",
            "-nostdin",
            "-v",
            "error",
            "-y",
            "-f",
            "s16le",
            "-ar",
            str(RATE),
            "-ac",
            "2",
            "-i",
            "-",
            "-codec:a",
            "libmp3lame",
            "-b:a",
            "128k",
            str(path),
        ],
        input=pcm.tobytes(),
        check=True,
    )


def build_menu_anthem() -> None:
    """Raging City Anthem — 122 BPM original 90s dance/workout groove (D minor)."""
    bpm = 122.0
    beat = RATE * 60.0 / bpm
    step = beat / 4.0
    bars = 8
    total = int(bars * 4 * beat)
    buf_l, buf_r = make_track_buf(total)
    rng = random.Random("kaijax-menu-anthem-v1")

    chords = [
        (38, [62, 65, 69]),  # Dm
        (34, [58, 62, 65]),  # Bb
        (36, [60, 64, 67]),  # C
        (33, [57, 61, 64]),  # A
        (38, [62, 65, 69]),  # Dm
        (41, [65, 69, 72]),  # F
        (31, [55, 58, 62]),  # Gm
        (36, [60, 64, 67]),  # C
    ]
    lead_bars = [
        [(0, 74, 0.22), (3, 77, 0.22), (6, 79, 0.30), (10, 77, 0.20), (12, 74, 0.32)],
        [(0, 70, 0.22), (4, 74, 0.24), (8, 77, 0.34), (12, 74, 0.20)],
        [(0, 72, 0.22), (3, 76, 0.22), (6, 79, 0.32), (10, 81, 0.22), (12, 79, 0.28)],
        [(0, 73, 0.24), (4, 76, 0.24), (8, 79, 0.24), (12, 76, 0.24)],
        [(0, 74, 0.24), (2, 77, 0.18), (4, 81, 0.28), (8, 79, 0.22), (12, 77, 0.30)],
        [(0, 77, 0.22), (4, 81, 0.24), (8, 84, 0.32), (12, 81, 0.24)],
        [(0, 79, 0.22), (3, 82, 0.22), (6, 79, 0.22), (10, 74, 0.22), (12, 77, 0.30)],
        [(0, 76, 0.20), (4, 79, 0.22), (8, 84, 0.24), (12, 81, 0.22), (14, 79, 0.20)],
    ]
    for bar in range(bars):
        root, triad = chords[bar]
        bar_start = int(bar * 16 * step)
        for s in range(16):
            pos = bar_start + int(s * step)
            if s % 4 == 0:
                add_kick(buf_l, buf_r, pos, gain=0.88)
            if s in (4, 12):
                add_snare(buf_l, buf_r, pos, rng, gain=0.46)
                add_clap(buf_l, buf_r, pos, rng, gain=0.30)
            if s % 4 == 2:
                add_hat(buf_l, buf_r, pos, rng, open_hat=True, gain=0.17, pan=0.32)
            elif s % 2 == 0:
                add_hat(buf_l, buf_r, pos, rng, open_hat=False, gain=0.12, pan=-0.26)
            if s in (0, 3, 6, 8, 10, 14):
                octave = 12 if s in (6, 14) else 0
                add_synth_bass(buf_l, buf_r, pos, 0.16, root + octave, gain=0.38, grit=1.5)
            if s in (0, 6, 10, 14):
                add_brass_stab(buf_l, buf_r, pos, 0.17, triad, gain=0.18)
        for s, note, dur_s in lead_bars[bar]:
            add_pentatonic_lead(buf_l, buf_r, bar_start + int(s * step), dur_s, note, gain=0.19, pan=-0.22 if s < 8 else 0.22, style="synth")

    write_mp3(OUT_DIR / "menu_anthem.mp3", buf_l, buf_r)


def build_battle_rush() -> None:
    """Ashblock Strike Rush — 136 BPM original martial-arts dance-rock groove (E minor)."""
    bpm = 136.0
    beat = RATE * 60.0 / bpm
    step = beat / 4.0
    bars = 8
    total = int(bars * 4 * beat)
    buf_l, buf_r = make_track_buf(total)
    rng = random.Random("kaijax-battle-rush-v1")

    roots = [40, 36, 38, 35, 40, 43, 45, 47]  # Em C D B | Em G A B
    flute_phrases = [
        [(0, 76, 0.20), (2, 79, 0.18), (6, 83, 0.26), (10, 81, 0.18), (12, 79, 0.28)],
        [(0, 76, 0.20), (4, 79, 0.22), (8, 84, 0.30), (12, 83, 0.22)],
        [(0, 74, 0.18), (3, 78, 0.18), (6, 81, 0.28), (10, 79, 0.18), (12, 78, 0.24)],
        [(0, 71, 0.22), (4, 74, 0.22), (8, 76, 0.24), (12, 79, 0.26)],
    ]
    for bar in range(bars):
        root = roots[bar]
        bar_start = int(bar * 16 * step)
        for s in range(16):
            pos = bar_start + int(s * step)
            if s in (0, 6, 8, 10, 14) or (bar % 2 == 1 and s == 3):
                add_kick(buf_l, buf_r, pos, gain=0.92, punch=165.0)
            if s in (4, 12):
                add_snare(buf_l, buf_r, pos, rng, gain=0.58)
            if s % 2 == 0:
                add_hat(buf_l, buf_r, pos, rng, open_hat=(s == 14), gain=0.14, pan=0.25 if s % 4 == 0 else -0.25)
            # Driving octave bass
            if s % 2 == 0:
                add_synth_bass(buf_l, buf_r, pos, 0.13, root + (12 if s % 4 == 2 else 0), gain=0.40, grit=2.0)
            # Overdrive rock power-chord rhythm
            if s in (0, 3, 6, 8, 12):
                add_power_chord(buf_l, buf_r, pos, 0.22 if s in (0, 8) else 0.11, root + 12, gain=0.22, palm_mute=(s in (3, 6, 12)))
            if bar in (3, 7) and s in (10, 12, 14, 15):
                add_taiko(buf_l, buf_r, pos, 92.0 + (s - 10) * 14.0, gain=0.48, pan=-0.35 if s % 2 == 0 else 0.35)
        for s, note, dur_s in flute_phrases[bar % len(flute_phrases)]:
            add_pentatonic_lead(buf_l, buf_r, bar_start + int(s * step), dur_s, note, gain=0.21, pan=0.20 if bar % 2 == 0 else -0.20, style="flute")

    write_mp3(OUT_DIR / "battle_rush.mp3", buf_l, buf_r)


def build_boss_overdrive() -> None:
    """Convergence Overdrive — 144 BPM original high-intensity rock-electro boss theme (A minor)."""
    bpm = 144.0
    beat = RATE * 60.0 / bpm
    step = beat / 4.0
    bars = 8
    total = int(bars * 4 * beat)
    buf_l, buf_r = make_track_buf(total)
    rng = random.Random("kaijax-boss-overdrive-v1")

    roots = [33, 29, 31, 28, 33, 31, 29, 28]  # Am F G E | Am G F E
    lead_seq = [
        [(0, 81, 0.16), (2, 84, 0.16), (4, 83, 0.16), (6, 81, 0.20), (8, 79, 0.16), (10, 81, 0.16), (12, 88, 0.30)],
        [(0, 84, 0.18), (4, 81, 0.18), (8, 79, 0.18), (12, 76, 0.26)],
        [(0, 79, 0.16), (3, 83, 0.16), (6, 86, 0.24), (10, 84, 0.16), (12, 83, 0.26)],
        [(0, 80, 0.18), (4, 83, 0.18), (8, 86, 0.20), (12, 88, 0.28)],
    ]
    for bar in range(bars):
        root = roots[bar]
        bar_start = int(bar * 16 * step)
        for s in range(16):
            pos = bar_start + int(s * step)
            if s % 2 == 0 and s in (0, 2, 4, 6, 8, 10, 14):
                add_kick(buf_l, buf_r, pos, gain=0.90, punch=180.0)
            if s in (4, 12):
                add_snare(buf_l, buf_r, pos, rng, gain=0.62)
                add_clap(buf_l, buf_r, pos, rng, gain=0.28)
            add_hat(buf_l, buf_r, pos, rng, open_hat=(s % 4 == 2), gain=0.11, pan=0.35 if s % 2 == 0 else -0.35)
            add_synth_bass(buf_l, buf_r, pos, 0.10, root + (12 if s % 4 == 3 else 0), gain=0.36, grit=2.4)
            if s in (0, 2, 4, 6, 8, 11, 14):
                add_power_chord(buf_l, buf_r, pos, 0.16 if s in (0, 8) else 0.09, root + 12, gain=0.26, palm_mute=(s in (2, 6, 11)))
            if s in (0, 6, 12) or (bar in (3, 7) and s in (13, 14, 15)):
                add_taiko(buf_l, buf_r, pos, 84.0 + (s % 5) * 12.0, gain=0.45, pan=-0.4 if s % 2 == 0 else 0.4)
        for s, note, dur_s in lead_seq[bar % len(lead_seq)]:
            add_pentatonic_lead(buf_l, buf_r, bar_start + int(s * step), dur_s, note, gain=0.22, pan=-0.18 if s % 4 == 0 else 0.18, style="synth")

    write_mp3(OUT_DIR / "boss_overdrive.mp3", buf_l, buf_r)


def main() -> None:
    build_menu_anthem()
    build_battle_rush()
    build_boss_overdrive()
    for name in ("menu_anthem.mp3", "battle_rush.mp3", "boss_overdrive.mp3"):
        p = OUT_DIR / name
        print(f"Generated {p} ({p.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
