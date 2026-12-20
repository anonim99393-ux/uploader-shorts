# Music + SFX bed for "Gimana Roket Dibangun?" (retro style: A minor space-age pad + sine plucks with echo).
# Everything synthesized here (free). Output: public/bed.wav (stereo, ducked under the voice).
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import *
import designed as D

W = json.load(open(os.path.join(ROOT, "src", "words.json")))
L = json.load(open(os.path.join(ROOT, "src", "lines.json")))
END = json.load(open(os.path.join(ROOT, "src", "edl.json")))["total"]
N = int(END * SR); TAU = 2 * np.pi
def cue(w, nth=0):
    hits = [x["s"] for x in W if x["w"].lower().strip(".,!?:") == w.lower()]
    return hits[nth]

CHORDS = [["A1", "E3", "A3", "C4"], ["F1", "C3", "A3", "E4"], ["D2", "F3", "A3", "C4"], ["E2", "Ab3", "B3", "E4"]]
SLOT = 3.0
def up(n, k=1): return n[:-1] + str(int(n[-1]) + k)
def pad(notes, dur, cutoff=1800, seed=1):
    t = secs(dur); y = np.zeros(len(t))
    for j, n in enumerate(notes):
        for d in (-0.06, 0.0, 0.07):
            fq = hz(n) * 2 ** (d / 12)
            y += sum(np.sin(TAU * fq * k * t + j + k + seed) / k ** 1.8 for k in range(1, 6)) * (0.5 if j == 0 else 0.3)
    env = np.minimum(1, t / 0.7) * np.minimum(1, np.maximum(0, dur - t) / 0.7)
    return stereo(lp(y * env, cutoff) * 0.07)
def pluck(n, dur=1.4):
    t = secs(dur); fq = hz(n)
    return fade(np.sin(TAU * fq * t + 0.15 * np.sin(TAU * 5.5 * t)) * np.exp(-t / 0.5), 0.002, 0.15)

music = np.zeros((N + SR * 6, 2))
RES = L[-1]["s"]  # resolve on the like/subscribe line
for s in range(int(RES / SLOT) + 1):
    t0 = s * SLOT
    if t0 >= RES: break
    ch = CHORDS[s % 4]; dur = min(SLOT, RES - t0)
    busy = 2 if t0 > L[3]["s"] else 1
    put(music, pad(ch, dur + 0.7, 1500 + 400 * busy, s), t0, 0.9)
    pat = [ch[1], ch[2], ch[3], ch[2], up(ch[1]), ch[3]] if busy == 2 else [ch[2], ch[3], ch[2]]
    for k, n in enumerate(pat):
        tk = t0 + k * SLOT / len(pat)
        if tk < RES: put(music, stereo(pluck(up(n)), -0.45 + 0.18 * (k % 6)) * 0.05, tk, 1.0)
    if t0 > L[6]["s"]:
        for k in range(4): put(music, D.thud(55, 0.35) * 0.08, t0 + k * SLOT / 4, 1.0)
put(music, pad(["A1", "E3", "A3", "Db4"], END - RES + 1.0, 2400, 99), RES, 1.1)
put(music, D.chime(hz("E5"), 3.0) * 0.4, RES, 1.0)
music = echo(music, 0.375, fb=0.3, wet=0.2)
music = reverb(music[:N], decay=3.4, wet=0.3, bright=4200)[:N]

# duck the music under every phrase (-13 dB), ramps 0.2 s
tt = np.arange(N) / SR; duck = np.ones(N)
for l in L:
    a, b = l["s"] - 0.1, l["e"] + 0.15
    duck = np.minimum(duck, np.clip(np.minimum((tt - (a - 0.2)) / 0.2, ((b + 0.2) - tt) / 0.2), 0, 1) * (db(-13) - 1) + 1)
music *= duck[:, None]

# SFX (designed, synthetic), sparse, on the visual hits
sfx = np.zeros((N + SR * 4, 2))
def snap(at, g=0.5):
    put(sfx, D.thud(90, 0.3) * g, at); put(sfx, stereo(fade(noise(int(0.06 * SR), 3) * np.exp(-secs(0.06) / 0.012), 0.001, 0.02)) * g * 0.8, at)
EV = [
    (0.0, lambda a: put(sfx, D.whoosh(1.2, 200, 2500, 0.3, -0.2, 5, 0.4), a)),
    (cue("sumpit"), lambda a: snap(a, 0.55)),
    (cue("Kok"), lambda a: put(sfx, D.pop(600) * 0.4, a)),
    (cue("Abad"), lambda a: put(sfx, D.pop(500) * 0.35, a)),
    (cue("Masalahnya") , lambda a: put(sfx, D.whoosh(1.6, 300, 6000, -0.6, 0.8, 7, 0.5), a)),
    (cue("Melenceng"), lambda a: snap(a, 0.4)),
    (cue("Terbangnya"), lambda a: put(sfx, D.whoosh(1.3, 200, 3000, 0.2, 0.4, 9, 0.4), a)),
    (cue("kunci"), lambda a: snap(a, 0.45)),
    (cue("bertingkat") + 0.5, lambda a: put(sfx, D.riser(1.4, "A3", "A4", 4) * 0.3, a)),
    (cue("dilepas"), lambda a: put(sfx, D.thud(60, 0.5) * 0.5, a)),
    (cue("Saturn"), lambda a: put(sfx, D.pop(420) * 0.35, a)),
    (cue("sekali"), lambda a: snap(a, 0.45)),
    (cue("Mahal"), lambda a: put(sfx, D.pop(700) * 0.4, a)),
    (cue("mesinnya"), lambda a: put(sfx, D.whoosh(1.8, 150, 2000, 0.4, 0.3, 11, 0.4), a)),
    (cue("Jepret"), lambda a: snap(a, 0.75)),
    (cue("Gabut"), lambda a: put(sfx, D.pop(520) * 0.4, a)),
]
for at, fn in EV: fn(at)
# end tiles: four pops on like / komen / share / subscribe
J = cue("Jangan")
for k, dt in enumerate((0.45, 0.85, 1.2, 1.55)): put(sfx, D.pop(500 + 80 * k) * 0.35, J + dt)
bed = music + sfx[:N] * 0.9
write(os.path.join(ROOT, "public", "bed.wav"), bed, peak=0.7)
print("bed", END, "s; events", len(EV) + 4)
