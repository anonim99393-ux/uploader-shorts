# Gemini voice + assembly pipeline (Dec 2026)
Run from `work/`. Keys are injected by the proxy for generativelanguage.googleapis.com (send a dummy key).
1. `vo/cfg.json` = {"lines":[[speaker,text],...],"voices":{speaker:"Puck"},"style":""} → `TTSM=gemini-3.8-flash-tts python3 tts.py <proj>/vo/cfg.json <proj>/vo/all.wav` (one call per speaker; keep `style` empty: it gets read aloud).
2. `stt.py "<prompt asking JSON {segments:[{start,end,text}]}>" all.wav > stt.json`
3. `<proj>/vo/spec.json` = [{"file","stt","lines",["spk"],["ov":{"i":[start,end]}]}] → `python3 map.py <proj>` cuts `vo/lNN.wav`; `STTM=gemini-3.5-flash-lite python3 check.py <proj>` checks each clip.
4. `display.json` (spoken → digits), optional `order.json` → `python3 build.py <proj> 0.4` writes `film/data.js`, `timeline.json`, `vo.npy`, `subtitles_id.srt`.
5. Film: copy `../../assets/canvas-engine/lib.js` + a `styles/*.js` + index html into `<proj>/film/`, write `film.js` (`renderFrame(t)`), render with Lemo-Opuscar `video.mjs --size 1080x1920 --fps 30`.
6. `<proj>/audio.json` (kind pizz|uke|lofi, bpm, prog, sfx cues [line, offset, type, gain]) → `python3 mix.py <proj> silent.mp4 out.mp4` (ducking, −14 LUFS) → `sh shrink.sh in out` (2-pass to ~44 MB if > 48 MB).
