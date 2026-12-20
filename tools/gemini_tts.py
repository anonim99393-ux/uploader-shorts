#!/usr/bin/env python3
"""Gemini TTS -> WAV (PCM 16-bit mono 24 kHz). Stdlib only.

The key is not stored here: in a cloud session the proxy injects it for generativelanguage.googleapis.com.
Outside a session, set GEMINI_API_KEY.

Two ways to call it (both are used in older notes):
  python3 tools/gemini_tts.py <voice> "<style, in English>" "<text>" out.wav
  python3 tools/gemini_tts.py "<text>" out.wav [--voice Puck] [--style "cheerful, casual"] [--model ...]
Voices: Raka = Puck, Raka 2027 = Orus. Pass --style "" (or "" as the style) for no style instruction:
gemini-3.8-flash-tts reads a style instruction aloud, so send that model the plain line only.
Model: --model, else env GEMINI_TTS_MODEL, else gemini-2.5-flash-preview-tts. Free tier is about 10 requests a day
per model; other TTS models (gemini-3.8-flash-tts, gemini-3.8-flash-lite-tts, gemini-2.5-pro-preview-tts) have
their own quota. A 429 is retried with a growing wait.
"""
import argparse, base64, json, os, sys, time, urllib.error, urllib.request, wave


def parse():
    argv = sys.argv[1:]
    if len(argv) == 4 and not any(x.startswith('--') for x in argv):   # old form: voice style text out
        voice, style, text, out = argv
        return argparse.Namespace(voice=voice, style=style, text=text, out=out,
                                  model=os.environ.get('GEMINI_TTS_MODEL', 'gemini-2.5-flash-preview-tts'))
    ap = argparse.ArgumentParser()
    ap.add_argument('text'); ap.add_argument('out')
    ap.add_argument('--voice', default='Puck')
    ap.add_argument('--style', default='', help='tone in English, e.g. "cheerful, casual Jakarta youth"')
    ap.add_argument('--model', default=os.environ.get('GEMINI_TTS_MODEL', 'gemini-2.5-flash-preview-tts'))
    return ap.parse_args(argv)


def main():
    a = parse()
    prompt = f'Say in a {a.style} tone, in Indonesian: {a.text}' if a.style else a.text
    body = {'contents': [{'parts': [{'text': prompt}]}],
            'generationConfig': {'responseModalities': ['AUDIO'],
                                 'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': a.voice}}}}}
    req = urllib.request.Request(
        f'https://generativelanguage.googleapis.com/v1beta/models/{a.model}:generateContent',
        data=json.dumps(body).encode(),
        headers={'Content-Type': 'application/json', 'x-goog-api-key': os.environ.get('GEMINI_API_KEY', 'dummy')})
    for i in range(5):
        try:
            d = json.load(urllib.request.urlopen(req, timeout=180)); break
        except urllib.error.HTTPError as e:
            err = e.read().decode(errors='replace')
            if 'API_KEY_SERVICE_BLOCKED' in err:
                sys.exit('Key Gemini diblokir untuk Generative Language API: bikin key baru di AI Studio.')
            if e.code != 429 or i == 4:
                sys.exit(f'Gemini error {e.code}: {err[:500]}')
            if 'PerDay' in err or 'per day' in err.lower():
                sys.exit(f'Kuota harian {a.model} habis: pakai model TTS lain (--model) atau coba besok.')
            time.sleep(30 * (i + 1))   # per-minute limit: wait, then try again
    pcm = base64.b64decode(d['candidates'][0]['content']['parts'][0]['inlineData']['data'])
    with wave.open(a.out, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)
    print(f'{a.out} {len(pcm) / 48000:.2f} s (voice {a.voice}, {a.model})')


if __name__ == '__main__':
    main()
