#!/usr/bin/env python3
"""Hemat kuota Gemini TTS: banyak kalimat dalam sedikit request, lalu dipotong per kalimat.
Pakai: python3 tools/gemini_tts_batch.py lines.txt outdir [--voice Puck] [--model M] [--chunk 12]
       [--style "cheerful, casual, energetic young Jakarta storyteller"] [--tempo 1.0]
Audio mentah tiap request disimpan (outdir/chunkN.wav) dan dipakai ulang: jalankan lagi = 0 request.\nHasil: outdir/01.wav, 02.wav ... (48 kHz mono, jeda ujung dipangkas) + outdir/durations.json.
Tiap request = sampai --chunk kalimat. Potongan dicari dari jeda (silencedetect) paling dekat
ke posisi yang diharapkan (proporsional jumlah huruf), urut maju."""
import sys, json, base64, wave, time, subprocess, re, argparse, os, urllib.request, urllib.error
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('lines'); ap.add_argument('out')
ap.add_argument('--voice', default='Puck'); ap.add_argument('--model', default='gemini-2.5-flash-preview-tts')
ap.add_argument('--chunk', type=int, default=12); ap.add_argument('--tempo', type=float, default=1.0)
ap.add_argument('--style', default='cheerful, casual, energetic young Jakarta storyteller')
a = ap.parse_args()
os.makedirs(a.out, exist_ok=True)
L = [l.strip() for l in open(a.lines) if l.strip()]
SR = 24000

def tts(text):
    # --style "" = kirim naskah polos (gemini-3.8-flash-tts membacakan arahan apa pun)
    prompt = (f"Say in a {a.style} tone, in Indonesian, at a lively natural pace, "
              f"reading EVERY paragraph of the script below to the very end without stopping, "
              f"with a clear one-second pause between paragraphs:\n\n" + text) if a.style else text
    body = {"contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"responseModalities": ["AUDIO"],
                                 "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": a.voice}}}}}
    req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{a.model}:generateContent",
                                 data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json", "x-goog-api-key": "dummy"})
    for i in range(4):
        try:
            d = json.load(urllib.request.urlopen(req, timeout=600)); break
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:300]
            if e.code != 429 or 'per day' in msg or i == 3: sys.exit(f"TTS gagal {e.code}: {msg}")
            time.sleep(40 * (i + 1))
    return np.frombuffer(base64.b64decode(d["candidates"][0]["content"]["parts"][0]["inlineData"]["data"]), np.int16).astype(np.float32)

def silences(x):
    p = 'tmp_sil.wav'; w = wave.open(p, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(x.astype(np.int16).tobytes()); w.close()
    err = subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', 'silencedetect=noise=-38dB:d=0.3', '-f', 'null', '-'], capture_output=True, text=True).stderr
    os.remove(p)
    s = [float(v) for v in re.findall(r'silence_start: ([\d.]+)', err)]; e = [float(v) for v in re.findall(r'silence_end: ([\d.]+)', err)]
    return [(b + c) / 2 for b, c in zip(s, e)], [c - b for b, c in zip(s, e)]

def trim(seg):
    k = np.where(np.convolve(np.abs(seg) > 600, np.ones(240), 'same') > 0)[0]
    return seg[max(0, k[0] - 1200):k[-1] + 2400] if len(k) else seg

def split(x, part):
    """DP over pauses: every line should be spoken at about the same speed (letters per second)."""
    tot = len(x) / SR; mids, lens = silences(x)
    P = [0.0] + mids + [tot]; m = len(P); n = len(part); ch = [len(p) for p in part]
    rate = sum(ch) / (tot - sum(lens))
    def seg(i, a, b):   # line i spoken between pause a and pause b
        d = P[b] - P[a]
        if d <= .3: return 1e9
        return (np.log(ch[i] / d / rate)) ** 2 - .05 * (lens[b - 1] if 0 < b < m - 1 else 0)
    INF = 1e18; dp = np.full((n + 1, m), INF); bk = np.zeros((n + 1, m), int); dp[0, 0] = 0
    for i in range(n):
        for a in range(m):
            if dp[i, a] >= INF: continue
            for b in range(a + 1, m):
                v = dp[i, a] + seg(i, a, b)
                if v < dp[i + 1, b]: dp[i + 1, b] = v; bk[i + 1, b] = a
    if dp[n, m - 1] >= INF: sys.exit('gagal memotong: jeda kurang')
    B = [m - 1]
    for i in range(n, 0, -1): B.append(bk[i, B[-1]])
    return [P[b] for b in reversed(B)]

n = 0; durs = []
for ci, c0 in enumerate(range(0, len(L), a.chunk)):
    part = L[c0:c0 + a.chunk]; cf = f'{a.out}/chunk{ci + 1}.wav'
    if os.path.exists(cf):
        w = wave.open(cf); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)
    else:
        x = tts("\n\n".join(part))
        if len(x) / SR < sum(len(p) for p in part) / 16 * .6: sys.exit(f'audio cuma {len(x)/SR:.1f} dtk: model berhenti di tengah, kecilkan --chunk')
        w = wave.open(cf, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(x.astype(np.int16).tobytes()); w.close()
    B = split(x, part)
    for i in range(len(part)):
        n += 1; seg = trim(x[int(B[i] * SR):int(B[i + 1] * SR)])
        raw = f'{a.out}/raw{n:02d}.wav'; w = wave.open(raw, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(seg.astype(np.int16).tobytes()); w.close()
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-af',
                        f'silenceremove=stop_periods=-1:stop_duration=0.35:stop_threshold=-38dB,atempo={a.tempo}', '-ar', '48000', f'{a.out}/{n:02d}.wav'])
        ww = wave.open(f'{a.out}/{n:02d}.wav'); d = ww.getnframes() / ww.getframerate(); durs.append(round(d, 3))
        print(f'{n:02d} {d:5.2f}s {len(part[i]) / d:5.1f} huruf/dtk  {part[i][:50]}')
json.dump(durs, open(f'{a.out}/durations.json', 'w'))
