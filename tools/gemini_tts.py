#!/usr/bin/env python3
"""TTS cadangan pakai Gemini (Google AI Studio) kalau credit ElevenLabs habis.

Key TIDAK ditaruh di sini: proxy sesi yang menyuntikkan key ke
generativelanguage.googleapis.com. Kalau dijalankan di luar sesi, set GEMINI_API_KEY.

Pakai:
  python3 tools/gemini_tts.py "Teks yang diucapkan" out.wav [--voice Puck] [--style "santai, semangat"]
Suara cowok yang cocok buat Raka: Puck (ceria), Fenrir (semangat), Charon (tenang), Orus (tegas).
"""
import argparse, base64, json, os, sys, urllib.request, urllib.error, wave

MODEL = os.environ.get("GEMINI_TTS_MODEL", "gemini-2.5-flash-preview-tts")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("text"); ap.add_argument("out")
    ap.add_argument("--voice", default="Puck")
    ap.add_argument("--style", default="Ucapkan dalam bahasa Indonesia santai, jelas dan bersemangat")
    a = ap.parse_args()
    body = {"contents": [{"parts": [{"text": f"{a.style}: {a.text}"}]}],
            "generationConfig": {"responseModalities": ["AUDIO"],
                "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": a.voice}}}}}
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"
    hdr = {"Content-Type": "application/json"}
    if os.environ.get("GEMINI_API_KEY"):
        hdr["x-goog-api-key"] = os.environ["GEMINI_API_KEY"]
    req = urllib.request.Request(url, json.dumps(body).encode(), hdr)
    try:
        d = json.load(urllib.request.urlopen(req, timeout=120))
    except urllib.error.HTTPError as e:
        err = e.read().decode(errors="replace")
        if "API_KEY_SERVICE_BLOCKED" in err:
            sys.exit("Key Gemini diblokir untuk Generative Language API. Bikin key baru di "
                     "aistudio.google.com/apikey (atau buka batasan API key di Google Cloud Console).")
        sys.exit(f"Gemini error {e.code}: {err[:500]}")
    pcm = base64.b64decode(d["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
    with wave.open(a.out, "wb") as w:  # Gemini TTS: PCM 16-bit mono 24 kHz
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)
    print(f"OK {a.out} ({len(pcm)/48000:.1f}s, voice {a.voice})")

if __name__ == "__main__":
    main()
