#!/usr/bin/env python3
"""Cek ucapan pakai Gemini (pengganti STT ElevenLabs). Cetak transkrip apa adanya.
Pakai: python3 tools/gemini_stt.py file.wav"""
import sys, json, base64, urllib.request
MODEL = "gemini-3.5-flash-lite"
audio = base64.b64encode(open(sys.argv[1], "rb").read()).decode()
body = {"contents": [{"parts": [
    {"inlineData": {"mimeType": "audio/wav", "data": audio}},
    {"text": "Transkripsikan audio ini kata per kata persis seperti diucapkan (bahasa Indonesia). Keluarkan hanya transkripnya."}]}]}
req = urllib.request.Request(
    f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent",
    data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": "dummy"})
d = json.load(urllib.request.urlopen(req, timeout=180))
print(d["candidates"][0]["content"]["parts"][0]["text"].strip())
