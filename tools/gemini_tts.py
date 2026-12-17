#!/usr/bin/env python3
"""Gemini TTS -> WAV (24 kHz mono). Key disuntik proxy (header x-goog-api-key).
Pakai: python3 tools/gemini_tts.py <voice> "<arahan gaya>" "<teks>" out.wav
Contoh voice: Raka=Puck, Raka 2027=Orus."""
import sys, json, base64, wave, urllib.request
MODEL = "gemini-3.8-flash-tts"
voice, style, text, out = sys.argv[1:5]
prompt = f"Say in a {style} tone, in Indonesian: {text}" if style else text
body = {"contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}
req = urllib.request.Request(
    f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent",
    data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": "dummy"})
import time, urllib.error
for i in range(5):  # 429 = rate limit gratisan, tunggu lalu coba lagi
    try:
        d = json.load(urllib.request.urlopen(req, timeout=180)); break
    except urllib.error.HTTPError as e:
        if e.code != 429 or i == 4: raise
        time.sleep(30 * (i + 1))
pcm = base64.b64decode(d["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
with wave.open(out, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)
print(out, round(len(pcm) / 48000, 2), "s")
