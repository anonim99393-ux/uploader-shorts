#!/usr/bin/env python3
"""Offline fallback sound design: synthesises cartoon SFX and a light comedy
music loop with numpy, for when no generative audio service is available (or to
keep credits for the visuals).

Usage:
    python synth_audio.py OUT_DIR [--music-seconds 30] [--bpm 112]

Writes 48 kHz stereo WAVs:
    door_open.wav   fridge-style seal pop + hum swell
    door_close.wav  soft thud with rattle
    whoosh.wav      quick swish for cuts / walking in
    boing.wav       cartoon spring for surprise beats
    gulp.wav        three drinking gulps
    sad_trombone.wav  "wah wah wah waaah" punchline sting
    ding.wav        hopeful sparkle ("maybe it changed!")
    music_comedy.wav  bouncy pizzicato/bass/shaker loop, ends on the tonic

These are deliberately simple; generated SFX from a real model sound better, so
prefer those when available and use this as the safety net.
"""
import argparse
import os
import wave

import numpy as np

SR = 48000


def save(path, x):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = np.stack([x, x], axis=1)
    peak = np.max(np.abs(x)) or 1.0
    x = x / peak * 0.89
    data = (x * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


def t(sec):
    return np.arange(int(sec * SR)) / SR


def env(n, a=0.005, r=0.1):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    if na:
        e[:na] = np.linspace(0, 1, na)
    if nr and nr < n:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


def lowpass(x, cutoff):
    # one-pole low-pass, good enough for shaping noise
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def noise(sec, seed=0):
    return np.random.default_rng(seed).uniform(-1, 1, int(sec * SR))


def door_open():
    tt = t(1.2)
    pop = lowpass(noise(1.2, 1), 1800) * np.exp(-tt * 40)
    thump = np.sin(2 * np.pi * 90 * tt) * np.exp(-tt * 25) * 0.8
    hum = (np.sin(2 * np.pi * 60 * tt) + 0.4 * np.sin(2 * np.pi * 120 * tt)) * 0.18
    hum *= np.clip((tt - 0.1) / 0.4, 0, 1) * np.clip((1.2 - tt) / 0.3, 0, 1)
    air = lowpass(noise(1.2, 2), 600) * 0.25 * np.clip((tt - 0.05) / 0.2, 0, 1) * np.exp(-tt * 2.5)
    return pop + thump + hum + air


def door_close():
    tt = t(0.8)
    thud = np.sin(2 * np.pi * (70 + 40 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 14)
    click = lowpass(noise(0.8, 3), 3000) * np.exp(-tt * 60) * 0.6
    rattle = np.zeros_like(tt)
    for k, d in enumerate([0.09, 0.16, 0.22]):
        i = int(d * SR)
        seg = np.sin(2 * np.pi * (900 + 200 * k) * tt[: len(tt) - i]) * np.exp(-tt[: len(tt) - i] * 80) * 0.12
        rattle[i:] += seg
    return thud + click + rattle


def whoosh():
    tt = t(0.45)
    n = noise(0.45, 4)
    shaped = np.concatenate([lowpass(n[: len(n) // 2], 1200), lowpass(n[len(n) // 2:], 2500)])
    return shaped * np.sin(np.pi * tt / 0.45) ** 2


def boing():
    tt = t(0.6)
    f = 180 + 90 * np.sin(2 * np.pi * 9 * tt) * np.exp(-tt * 4)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-tt * 5)


def gulp():
    out = np.zeros(int(1.6 * SR))
    for k, start in enumerate([0.0, 0.5, 1.0]):
        tt = t(0.22)
        f = 160 + 380 * (tt / 0.22) ** 1.5
        ph = 2 * np.pi * np.cumsum(f) / SR
        g = np.sin(ph) * np.sin(np.pi * tt / 0.22) * (1 - 0.15 * k)
        i = int(start * SR)
        out[i:i + len(g)] += g
    return out


def sad_trombone():
    notes = [(311.13, 0.45), (293.66, 0.45), (277.18, 0.45), (261.63, 1.4)]
    parts = []
    for i, (f0, d) in enumerate(notes):
        tt = t(d)
        vib = 1 + (0.012 * np.sin(2 * np.pi * 6 * tt) * np.clip((tt - 0.3) / 0.2, 0, 1) if i == 3 else 0)
        bend = 1 - 0.03 * np.clip((tt - 0.05) / d, 0, 1)
        ph = 2 * np.pi * np.cumsum(f0 * vib * bend) / SR
        tone = sum(np.sin(h * ph) / h ** 0.9 for h in range(1, 8))
        wah = 0.55 + 0.45 * np.sin(np.pi * np.clip(tt / min(d, 0.45), 0, 1))
        parts.append(tone * wah * env(len(tt), 0.03, 0.12))
    return np.concatenate(parts)


def ding():
    tt = t(1.0)
    out = np.zeros_like(tt)
    for k, f in enumerate([1318.5, 1760.0, 2093.0]):
        i = int(k * 0.07 * SR)
        seg = tt[: len(tt) - i]
        out[i:] += np.sin(2 * np.pi * f * seg) * np.exp(-seg * 6) * 0.5
    return out


def pluck(freq, dur, bright=1.0):
    tt = t(dur)
    x = sum(np.sin(2 * np.pi * freq * h * tt) * (bright / h ** 1.3) for h in range(1, 6))
    return x * np.exp(-tt * 9) * env(len(tt), 0.002, 0.02)


def music(seconds, bpm):
    beat = 60.0 / bpm
    n = int(seconds * SR)
    out = np.zeros((n, 2))
    # I - vi - IV - V in C major, two bars each chord
    prog = [(130.81, [261.63, 329.63, 392.00]), (110.00, [220.00, 261.63, 329.63]),
            (87.31, [174.61, 220.00, 261.63]), (98.00, [196.00, 246.94, 293.66])]
    melody = [523.25, 587.33, 659.25, 587.33, 523.25, 392.00, 440.00, 392.00]
    step = beat / 2
    i = 0
    tpos = 0.0
    while tpos < seconds - 0.05:
        bar = int(tpos / (beat * 4))
        root, chord = prog[(bar // 2) % 4]
        sixteenth = int(round(tpos / step))
        idx = int(tpos * SR)
        # bass on beats 1 and 3, bouncy octave on the "and"
        if sixteenth % 4 == 0:
            s = pluck(root, beat * 0.9, 0.7) * 0.55
        elif sixteenth % 4 == 2:
            s = pluck(root * 2, beat * 0.4, 0.7) * 0.3
        else:
            s = None
        if s is not None:
            e = min(n, idx + len(s))
            out[idx:e] += s[: e - idx, None]
        # off-beat pizzicato chord stabs
        if sixteenth % 2 == 1:
            for k, f in enumerate(chord):
                s = pluck(f, 0.18, 1.2) * 0.16
                e = min(n, idx + len(s))
                pan = [0.7, 1.0, 1.3][k]
                out[idx:e, 0] += s[: e - idx] * (2 - pan) / 2
                out[idx:e, 1] += s[: e - idx] * pan / 2
        # little xylophone melody every other bar
        if bar % 2 == 1:
            f = melody[sixteenth % 8]
            if sixteenth % 8 in (0, 2, 3, 5, 6):
                s = pluck(f, 0.25, 0.5) * 0.14
                e = min(n, idx + len(s))
                out[idx:e] += s[: e - idx, None]
        # shaker
        sh = lowpass(noise(0.05, sixteenth), 6000)
        sh = (noise(0.05, sixteenth) - sh) * np.exp(-t(0.05) * 70) * (0.05 if sixteenth % 2 else 0.03)
        e = min(n, idx + len(sh))
        out[idx:e] += sh[: e - idx, None]
        tpos += step
        i += 1
    # final tonic hit so the loop can end cleanly
    fade = int(min(1.0, seconds * 0.1) * SR)
    out[-fade:] *= np.linspace(1, 0, fade)[:, None]
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out_dir")
    ap.add_argument("--music-seconds", type=float, default=30)
    ap.add_argument("--bpm", type=float, default=112)
    a = ap.parse_args()
    os.makedirs(a.out_dir, exist_ok=True)
    for name, fn in [("door_open", door_open), ("door_close", door_close), ("whoosh", whoosh),
                     ("boing", boing), ("gulp", gulp), ("sad_trombone", sad_trombone), ("ding", ding)]:
        save(os.path.join(a.out_dir, f"{name}.wav"), fn())
    save(os.path.join(a.out_dir, "music_comedy.wav"), music(a.music_seconds, a.bpm))
    print("wrote SFX + music to", a.out_dir)


if __name__ == "__main__":
    main()
