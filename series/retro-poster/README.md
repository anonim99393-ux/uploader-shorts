# Retro Space Poster (Remotion) — "Gimana Roket Dibangun?" (Des 2026)
Gaya poster screen-print 1960/70-an, diadaptasi dari skill `retro-space-poster` (kit: kit.tsx, rocket.tsx, widgets.tsx)
tanpa presenter: Raka (hoodie oranye) digambar SVG di kiri bawah. Satu video = gaya ini saja.
1. `vo/lines.txt` (ucapan) + `vo/display.txt` (teks layar, angka digit) → `python3 tools/gemini_tts_batch.py vo/lines.txt vo --voice Puck --model gemini-3.8-flash-tts --style ""`
2. `python3 build.py` → film/public/vo.wav, src/words.json, lines.json, edl.json, vo_env.json (timing kata = porsi huruf per baris)
3. Tulis adegan di `src/world/roket.tsx` (`cue("kata")` di times.ts), `cd film && npm install`, `./stills.sh out/s 0 5 10 ...`
4. `python3 audio/mix_roket.py` → public/bed.wav; render: `npx remotion render out/bundle Film out/silent.mp4 --muted --concurrency=4 --browser-executable=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell`
5. Mix vo+bed → kompresor + limiter → loudnorm 2-pass (−14) → x264 CRF 24 (lihat lessons.md).
Font Anton & Archivo Black (OFL) lokal di public/fonts: browser render tidak bisa ambil fonts.gstatic.com di sini.
