# Lessons learned — read before every production, add to it after

Every mistake here cost the user real credits or a re-do. The rule of this
channel: **fix a mistake once, write it down, never repeat it.** At the end of
each production, append any new mistake (what happened → what to do instead)
under the right heading, and commit it.

## Money

- **AI video and AI images are the expensive part, voice is cheap.** One real
  production: 5 Kling clips + 6 images ≈ 18,000 credits, while 5 voice lines
  were 128. A redo of one clip cost 3,393 (the price was not stable — the same
  settings had cost 1,697 earlier). → Visuals come from Lemo-Opuscar code
  animation (0 credits). ElevenLabs is used only for text-to-speech and
  speech-to-text.
- **An interrupted run still spends.** A brief was pasted, the run was stopped
  by the user, yet a flow with 5 Seedance v2.5 clips (the most expensive model,
  ~14,000 credits each by estimate) had already been generated and was then
  thrown away. → Plan first, show the plan, and start paid calls only after the
  plan is fixed; never fire many paid generations at once at the very start.
- **`estimate_only` still creates a node** on the flow and its numbers were off
  by 2x both ways. Don't rely on it for budgeting; use `account_get_usage`
  before and after and report the difference.
- **Speech generations default to 2 takes** — pass `generations_count: 1`.
- Never call a generation tool again "to retry": it charges again.

## Voice (ElevenLabs TTS)

- Good Indonesian narrator: "Pratama - Clear, Confident and Warm"
  (`q8qwd1jY2jS3AWOBeq25`) on `eleven_v4`. Re-check with `creative_list_voices`
  before use; reuse it so the channel has one recognisable voice.
- One file per line, so each line can be placed on its shot.
- Audio tags like `[sighs]` at the start of a line shift auto caption timing →
  use the word timings from the speech status result (or STT) for that line.
- Write numbers the way they are spoken in the TTS text; digits in subtitles.

## Picture

- AI video models insert their own cuts and swap actions (Kling opened the
  freezer instead of the fridge). Code animation does exactly what the
  storyboard says — one more reason it is the default.
- Image tools defaulted to 16:9; with Lemo-Opuscar always pass
  `--size 1080x1920` to every render tool.
- When a joke depends on "nothing changed", reuse the identical frame/asset.

## Captions / assembly (scripts/assemble_short.py)

- A `*two word*` highlight split across caption chunks used to burn literal
  asterisks — fixed in the script (balance_stars); keep highlights short anyway.
- Don't burn captions twice: if the Lemo-Opuscar render already has the style's
  captions, run the assembler with `"subtitles": {"enabled": false}` or skip it.

## Channel (what the audience responds to)

- @gabutproduktifofficial: science / space explainers ("Perjalanan si Bintang
  Jatuh" 1,112 views, "Kenapa Bulan bisa jadi SUPERMOON?" 1,274) clearly beat a
  generic comedy skit in its first hours. Timely hooks ("Catat 23–24
  Desember!") help. Prefer that niche unless the user asks otherwise.

## Environment

- youtube.com watch pages redirect to google.com (blocked); `/shorts/<id>`
  pages load and contain the view count ("1.112 x ditonton") even though the
  player asks for login.
- Plain `sleep` may be blocked; `timeout 60 tail -f /dev/null` works for waits.
- Lemo-Opuscar's setup wants ffmpeg 7+; this container had 6.1 — check what
  breaks before promising a render, and report it.

## User preferences

- The user wants Claude to **choose the animation style** per video, always
  the most attractive one for the topic — don't ask them to pick.
- Characters must **not be plain**: the user found the bare stick figures too
  plain. Give people clothes (a coloured shirt with sleeves, trousers, shoes),
  hair, simple eyes, cheeks and a smile, a different look per person, and colour the scene
  (green leaves, terracotta pots, brown soil, blue water, yellow sun, soft sky
  gradient), "like the TikTok stick-figure videos". Keep the ink outlines. For
  Stick-figure Explainer, reuse `assets/stick-character.js` (`dressed()`,
  `LOOKS`). Arms must start at the shirt's shoulders, not the spine.
- **Deliver the upload text in code blocks** (one block each: YouTube title, description, tags, TikTok caption; no pin comments since 20 Dec 2026), so the user can copy each with one tap on the phone. Plain markdown text is hard to copy.
- **No `<` or `>` in YouTube titles/descriptions (owner rule, Dec 2026):** YouTube rejects them. Write "lebih dari 1.500°C", not ">1.500°C" (the Proses Kaca description had it and the owner had to point it out). Avoid `[` `]` too. `tools/telegram_queue.sh` now refuses text with `<` or `>`.
- **Ending (owner rule, Dec 2026):** after the come-back CTA, always add "Jangan lupa like, komen, share, follow, dan subscribe!" (voice + icons on screen). All five words are required ("follow" since 26 Dec 2026: the same video goes to IG/TikTok/Facebook).
- **Every video ends with a come-back call to action**: one short line (voice
  + on screen) giving viewers a reason to return to the channel, tied to the
  topic, with the channel name "Gabut Produktif". Vary the wording.
- `creative_transcribe_audio` wired from TTS nodes does **not** transcribe the
  audio: it returned the TTS script/alignment (tags included) for only one of
  the connected nodes, at 0 credits. Don't count it as a voice check; the TTS
  status result's `words` already give exact timings. A real STT check needs
  the audio uploaded as an asset first.

## Lemo-Opuscar run: Geminid (Firefly Pointillism, 49.5 s, 60 fps)

- Total ElevenLabs cost ≈ 357 credits (9 TTS lines, one take each) versus
  18,798 for the AI-video kulkas short. The low-cost path works: keep it.
- Firefly Pointillism vertical: copy the demo's `engine.py`, set `W, H = 1080, 1920`,
  write your own `film.py`. Stills take about 1 s each; the full render took
  about 13 min on 4 CPUs.
- **State functions must copy shared arrays** (`np.array`, not `np.asarray`).
  One act wrote the moon into the shared star array, and a "ghost moon" stayed
  in later frames. Render stills from several acts in **one process** to catch this.
- Audio: never `np.convolve` a full-length track with a long box kernel
  (O(N·k), it hung for over 10 min). Use `scipy.ndimage.uniform_filter1d`.
- ffmpeg 6.1: skip the library's `mux.sh`. Run a two-pass loudnorm directly
  (measure the JSON, then `linear=true`). The result is −14.2 LUFS.
- The rm guard refuses `rm -f dir/*`. Write check stills to a fresh
  scratch folder (`STILLS=` env) instead of clearing one.
- Keep idle particles nearly invisible (lum × 0.1). Idle pools at normal
  brightness made a grey haze band across the frame.
- Keep labels made of points (e.g. "GEMINI") off the subtitle band (y ≈ 1070–1310).

## Lemo-Opuscar run: Tanam Cabai (Stick-figure Explainer, 75.5 s, 60 fps)

- About 481 credits for 13 TTS lines (one take each). Videos over 60 s qualify
  for TikTok Creator Rewards, so aim for 65–80 s.
- Canvas styles render fast: 4,530 frames took about 130 s with 4 workers via
  `node core/render/video.mjs <project> --size 1080x1920 --fps 60`. Stills take
  about 60 ms each, so check many.
- **Don't name a top-level function `render`**. In a classic script it *is*
  `window.render`, so `window.render = t => render(t)` recurses forever
  ("Maximum call stack size exceeded"). Use `renderFrame`.
- Each frame must be computed from `t` alone: workers render out of order.
  Compute the joints (`joints()`) before drawing props that ride a hand;
  never reuse the previous frame's hand position.
- Text helpers must **multiply** `globalAlpha`, not set it, or a parent
  fade-out leaks text (a label stayed visible after its group faded).
- The Jost font isn't shipped. Copy Inter (OFL) into the project's `fonts/`.
- Vertical layout that worked: titles top-left at y 300–520, subjects between
  y 560 and 1180 (ground line), subtitles bottom-left at baseline about 1440, max
  width 800 (clear of the TikTok right-hand buttons).
- Check titles against props in stills. A sun drawn at the title height
  covered the second title line.

## Sisa Dapur short (dressed stick figure, kitchen counter)
- Reusing a finished film as a template works: copy engine.js, character.js, fonts, index.html, build.sh, the `cues()`
  half of timeline.py and the instrument half of mix.py; write only the stations, titles and SFX times. Whole film ≈ 1 h.
- Place lines from the measured clip lengths: start(i+1) = start(i) + duration(i) + 0.75 s; 12 lines → ~69 s of speech,
  DUR = last end + ~5 s for the CTA. Station times = line start − 0.2 s. Ending block: one `END` constant, everything relative.
- Objects drawn at "natural" size looked tiny on 1080x1920. Scale each station's props ×1.2–1.3 around a point on the
  ground (`big(cx)`), but draw windows/wall items *before* the scale so they don't climb into the title area.
- Things planted into a pot: stop drawing the roots once landed and lay a soil ellipse over the base, or roots show through the pot.
- A check mark / badge placed near the station edge leaks into the next station during the pan; keep marks ≥150 px inside.
- numpy SFX: adding two one-shots of different length needs slicing (`a[:len(b)] += b`), not `a + b`.

## Part 3 "Pupuk Gratis dari Sampah Dapur" (series template reuse)
- Splicing a new film from the previous one by markers works (header / pose actions / primitives / stations / titles):
  ~1.5 h total, ~404 credits for 12 lines. But extract shared blocks with exact boundaries: a `sed '/^function x/,/^};/p'`
  range swallowed the next station too and silently overrode the new ST[10]. After splicing, grep that each `ST[i] =` appears once.
- Anything drawn near x > 950 (badges, drooping leaves, sinks) inside a `big()`-scaled station leaks into the neighbour
  during the pan. Keep props at local x ≤ 900, or fade them out before the pan.
- Bring-forward rule per series: the CTA promises the next part ("nanti ada part empat") — keep a running list of topics.

## Part 4 — Kompos Ember (gardening series)
- A cut-away container primitive (`bucket(x, gy, {layers, dark, bh, sh})`) that stacks layers bottom-up and returns the current top y makes "fill it layer by layer" scenes cheap: every station redraws the same bucket with the previous layers at k=1 and only the new layer animating.
- Tools that work on a container (screwdriver, knife) must point their handle INTO the frame/container: a handle pointing outward on the right side leaks past local x 900 into the next station during pans. Tip at the target, handle toward the centre.
- Rows of 4 props on one station need ≥150 px spacing at scale 1.15, or the red ✗ marks overlap neighbours.
- Template reuse held: ~1 h, ~413 credits, verify all true, −14.0 LUFS at 72 s.

## Gajian Bokek — first animated micro-drama (after the gardening series stalled)
- Gardening series got few views: niche topic + "Part N" titles scare new viewers off. Prefer standalone, broad, relatable topics (money, daily life) with a curiosity hook in the first 2 s ("GAJIAN 25, BOKEK 28?!").
- Micro-drama format on the same station engine: one phone() primitive (clipped screen callback) carries most beats — notif, flash sale, chat, bills, m-banking. Scale phones 1.2–1.3 at local x ≈ 700–720 so screen text stays readable and the body stays ≤ 900.
- Running gag props tied to the character (a crown on the head from j.Hd) give the story an arc for free: on at payday, falls at the reveal, back at the happy end.
- Drop the music bed for ~3 s at the reveal (skip bars in the window) and add a descending marimba "sad slide"; it sells the twist.
- Make the numbers add up on screen (expenses stack = salary − final balance); viewers check.
- Subtitle chunker: split at ':' and closing quotes too, or quoted dialogue splits mid-phrase.
- Centre long amounts in phone screens (align: 'center'); left-aligned text with a pop scale got clipped at the screen edge.

## Trik Diskon — listicle explainer on the payday template
- A "5 tricks" listicle maps cleanly onto stations: one station per trick (two when a trick has a punchline line), "TRIK #n" in a small muted first title line so the count reads at a glance.
- Price tags need room: at 64–72 px, "Rp150.000" needs a tag ≥ 460 wide; narrower tags let the price spill past the edge. Stack two comparison tags vertically rather than side by side (side by side forces scale .6 and unreadable text).
- Anything that flies through the title area at a key word (the hooked wallet) must swing right first, clear of the title column, before it rises.
- Pick the poster frame after the second title line has fully faded in (title start + ~0.5 s), or the key word is half-transparent.
- Keep a phone's top below the title's third (sub) line; shorten the sub-line if they collide.

## Jemuran Musim Hujan — 4-trick listicle, rainy room
- `still.mjs` without `--size 1080x1920` renders a landscape page: the vertical canvas sits in a strip on the left. Always pass the size (and `--out`) for preview stills.
- Mood from the background alone: a row of small rain windows high on the wall (y 26–138, scrolling every 540 px) tells "musim hujan" in every shot without stealing space. Keep them above the title: at y up to 190 they collided with the ending "FOLLOW" title (top ≈ 160).
- One reusable `shirt(x, y, s, col, wet, t, a, {pins, hanger, drip})` primitive carried most beats (line, hangers, flying out of the washer, lying on the ironing board via `scale(1,.5)` + rotate). A `wet` 0..1 tint + drips makes "kering vs basah" readable without text.
- Thin olive stink lines over coloured props vanish at phone size: draw them 10 px and use two plumes.
- Abstract claims ("angin lebih penting dari panas") read best on the balance-scale primitive with icons, not words; give each pan an ink-outlined icon, not faint animated lines.

## HP Kena Hujan — myth-busting how-to
- Myth-busting hook: show the wrong habit happening (phone flies into the rice bowl) and slam a "STOP!" stamp at 4 s; the poster frame is that moment with the "JANGAN KE BERAS!" title.
- Keep how-to facts to what the maker's guidance supports (power off, don't charge, port down + tap, airflow, wait ≥30 min / up to a day on a liquid warning, no heat, nothing into the port); avoid absolute claims ("beras nggak lebih cepat dari udara biasa" rather than "beras merusak").
- A generic `hp(x, y, s, a, {off, wet, sim, scr})` phone (screen as a clipped callback, port at the bottom) carried every station; rotating it −90° → 0 sells "lubang cas menghadap ke bawah".
- Cables from a plug must end on the floor (curve to GY), or they hang down into the subtitle band.
- Small on-screen phone text (≈21 px after scale) is unreadable on a phone; repeat key words in a tag beside it, and fade earlier props out before the tag appears.

## Sepatu Basah (Dec 2026)
- Drips on a prop that stands on the floor must not fall below the sole: they read as dropping into the floor band. Let them run down the prop's side and fade at the sole instead.
- Hook cloud: once the rain stops, fade the cloud out too, or it clutters the next beat (clock, "??" burst).
- When a prop moves out of a container (insole out of the shoe), park it high (y ≤ 830). This leaves room for the next tag between the prop and the container, so the tag doesn't sit on the shoe.
- When a prop is tipped to pour, compute the opening's rotated world position (x' = x cos − y sin, y' = x sin + y cos). Use it to start the falling particles; don't guess.
- A face on the hero prop (sad when wet, happy when dry) gives a non-human object an arc. It costs almost nothing and reads at thumbnail size.
- The template path held up: copy the last film, then splice header, poses, stations, expressions, titles and SFX. About 1 h and ~470 credits per video.

## DBD Musim Hujan (Dec 2026)
- Health tips: stick to official public-health guidance (Kemenkes "3M Plus": kuras + sikat, tutup, daur ulang/buang; egg → mosquito 7–10 days; Aedes active ≈08–10 and 15–17; warning signs → puskesmas/dokter; fever dropping on day 3–5 is the critical phase). Say "segera periksa", never give a treatment.
- 12 lines into 11 stations: merge the two lines that share one prop (bak mandi: eggs, then scrub) into one long station. Keep each beat inside it on word times.
- Zoom details with a magnifier `lens(x, y, r, k, inner)`; the inner draws in a fixed r=100 space and lens scales it. Tiny props (eggs 10 px, larvae) then read on a phone.
- Zoomed eggs must not touch, or they read as one black worm: about 5 eggs, spaced ≥ 1.4× their length, with jittered height and angle.
- Hanging props on a wall rail (shirts on hangers) need s ≥ .75 and a rail at y ≈ 690. At s .6 near y 640 they looked like a far-away sticker.
- Ending shelf items should be ≥ .7 scale; at .5 they vanish beside the four people.
- A stamp over a line chart goes in the empty space above the falling part of the curve, not over the curve.
- A minor chord bed (Am–F–C–G) suits a serious health topic and still feels upbeat; resolve to C major on the ending.

## Liburan Akhir Tahun → Januari Makan Mi (Dec 2026)
- Money drama: a screen-space running balance chip (top-right, counting with a smooth lerp on every spend, turning red under Rp1jt) carries the whole spending montage, so each prop only needs a small "−RpX" fly tag. The numbers must add up (5jt − spends = the 120rb reveal).
- Chip size: ≥ 440 × 118 with a 48 px value. At 370 × 92 / 40 px it read as a sticker, and an 11-character amount overflowed. Keep the title's first line ≤ ~490 px wide while the chip shows.
- A "card flip" between two panels (scaleX = |cos πu|, swap content at u = .5) sells a before/after hook (sunny DESEMBER → rainy JANUARI) in 0.4 s.
- Text drawn over effects goes after them in code: fireworks first, then the "2027" text. The fly tags start below the text, so they don't rise across it.
- Fly tags rise 130 px. Start them below big props, or they cross a speech bubble placed above.
- Three dishes on the 540-wide table: bowls ≥ .74, spaced 215 apart. At .6 and 200 apart the day tags touched and the egg was invisible.
- Day counter on a big calendar page (12 → 90 with a shake past 31) shows "January feels like 90 days" in one prop.
- Proportion bar (orange share growing into blue) explains "the holiday ate January's money" better than words. Make it ≥ 150 px tall with 50 px labels.
- Music: drop the bed for the balance reveal, then switch the January stretch to minor chords with sparse marimba. Return to the major bed at the trick.

## Resolusi 2027 (Sci-Fi Sitcom Toon, 91 s, 60 fps, Dec 2026)
- First non-stick style. Setup: copy the demo's `toon.js` and change `W, H` to 1080×1920; write your own `chars.js`, `worlds.js` and `main.js`, and copy the
  score's instrument half into `instr.py`. Use ES modules with `/core/lib.js` imports. `timeline.py` writes `timeline.js` (VO starts, subtitle chunks, beats), and `voice.py` writes `lips.js`.
- Two characters = two ElevenLabs voices: Pratama (`q8qwd1jY2jS3AWOBeq25`) for the main character and Arya (`FL4swkpmqEDckTPKFxHV`, lower and relaxed) for the deadpan double.
  18 lines cost 444 credits. The word timings are in `creative_get_flow_run_status` → `media[].words`, not in `generations[]`.
- Subtitles with digits: map display chunks to spoken words explicitly, as (text, word count) per chunk, and assert that the sum equals the word count.
  Proportional mapping misaligns when "2027" is spoken as 5 words.
- Lip-sync without librosa: RMS → mouth open and spectral centroid → width at 24 Hz, computed with numpy from ffmpeg-decoded wav. The demo's `asr.py` (whisper) is not used: ElevenLabs only.
- A model sheet at t ≥ 1000 in `render()` checks the characters before any shot is blocked (`still.mjs <proj> 1000`).
- A random blink landed on the shock frame. Force `blink: false` on reaction beats.
- A paper held up by the second character covered both faces. Props in a two-shot stay at chest height or below. The other character lowers or drops their own prop.
- Board on the left, presenter on the right: a long pointer stick crossed the board content. Keep the presenter's hand outside the board and use a short stick that only touches the margin.
- Bungee is wide: a stamp box needs ≈ 0.86 × size per character plus 80 px. At 0.68 × size, "1/2 BUKU" overflowed the frame.
- Stamps go below the thing they judge, never on top (the "JANGAN!" stamp covered the ✗✗ boxes).
- Mix: voice stems were 3 dB under the music until the voice was compressed (×2.2, thr .25, ratio 3) and the music set to ×0.3 with ducking.
  Print voice/music/fx RMS for a few speech windows and aim for the music about 10–14 dB under the voice. Lift quiet cues (the bossa) with a section gain.
- The punchline silence must be true silence: cut the music *and* its reverb tail, and drop the ambience. It measured −58.8 dB.
- Boiling lines change every frame, so the 60 fps render was 60 MB. Re-encoding at CRF 21 (preset medium) gave 28 MB that looks the same, under the 50 MB Telegram bot limit.

## Bumi Paling Dekat ke Matahari / perihelion (Sci-Fi Sitcom Toon, episode 2, 106 s, Dec 2026)
- A series episode starts from the last project: copy `toon.js, chars.js, worlds.js, fonts/, tools/, instr.py, voice.py, timeline.py, mix.py, score.py, build.sh`, then replace the worlds, the shot list and the score sections. Both rigs carried over unchanged.
- Two characters in the same hoodie colour read as one at Shorts size. The "fit" Raka 2027 got a teal hoodie (`hoodFit`) and a teal subtitle pill.
- Science explainer in the sitcom style: each fact gets its own world or diagram (orbit with a measuring tape, campfire analogy, snow vs beach on the same date, a tilting globe, a flashlight beam, a globe with the Sun swinging across for July). A character's deadpan reaction closes each beat.
- Exaggerated diagrams need an on-screen disclaimer ("*lonjongnya dilebih-lebihkan"). Say it in the description too.
- Globe: an orthographic projection of rough lat/lon outlines (Africa, Europe, Asia, Australia, islands) gave a recognisable Earth in about 30 lines. A half-disc night side rotated toward the light direction works with any tilt.
- Arrows that point left need their own arrowhead. The rightward `arrowR` helper drew a crossed head.
- Labels under a zooming camera: anything near the floor ends up in the subtitle zone (y ≥ 1420) once the camera zooms. Put ground labels above the ground, and hide them while the camera is zoomed.
- A "pop in" prop (snow cap) must scale the finished shape around an anchor. Scaling the points inside the shape drew a spike for the first frames.
- Cut on the subtitle change, not before it: a hard cut 0.1 s before the previous cue ended put "Dingin bangeeet!" over the beach. Set cut times to the next line's start.
- `[panting]` / `[shivering]` tags add 1–2 s of breathing before the words. Trim the mp3 (`ffmpeg -ss`) and shift its word timings in `words.json`.
- 21 lines cost 633 credits. A 106 s render at 60 fps took 3.7 min; CRF 21 gave 36.8 MB.

## Telegram delivery (owner's phone)
- After every finished video: `sh tools/telegram_queue.sh output/<name>.mp4 caption.txt text.txt` (bot @gabutproduktif_upload_bot, secrets TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID set).
- Cloud sessions cannot create releases (403): the video rides a temporary `tg-queue` branch, the workflow deletes it after sending.
- gh api POST bodies must be JSON (`--input -` + Content-Type), `-f` form fields get HTTP 415.
- Another program polls this bot's updates, so finding the chat from /start does not work: rely on TELEGRAM_CHAT_ID. Max 50 MB per video.

## Batch 5 video (Des 2026)
- Selalu jalankan `T.srt('subtitles_id.srt')` sesudah timeline.py: sempat lupa sekali, SRT hilang dari paket upload.
- Score/mix yang disalin dari video lain masih pakai kunci T video lama dan pasti error: tulis ulang blok cue + section gain + jendela dB sebelum mix.
- Karakter rebahan (rotate −1.5): titik putar di pinggang, origin sekitar (700, FL−120) supaya kepala tetap di layar; cek still-nya.
- Chip yang digambar sesudah reset() pakai koordinat layar; sebelum reset() ikut kamera. Cek stamp/chip nggak nutup muka atau subtitle (y 1430–1600).
- Target mix: musik 15–19 dB di bawah suara per jendela; bagian tanpa drum (groove drums=False) butuh section gain 3–5×.

## Long-form "Terdampar 7 Hari" (paper pop-up, 16:9, 8:11)
- Audio over full length (20M+ samples): never np.convolve with long kernels (hung 30+ min). Use scipy.ndimage uniform_filter1d / maximum_filter1d for ducking and speech envelopes.
- Point lights in a miniature (book-scale) scene: intensity must suit the scale (fireLight .5 washed out evenings; .006 was right).
- Check stills of every close/two shot for occlusion (props or the other kid blocking the speaker) before the long render.
- Movement keys must all have the same arity (a 3-element key among 4-element ones gave NaN = one white frame).
- Music-only sections get lost under a voice-ducked mix: add per-section music gains, then measure RMS per section.
- CPU render (SwiftShader) 1080p30 ≈ 3.3 s/frame/worker; 8 min with 4 workers ≈ 2.9 h. Plan the time.
- 8-min 1080p master ≈ 270 MB; Telegram bot limit is 50 MB, so long videos go via SendUserFile only (user's choice).

## Bau Hujan (ipad-sketch, Tablet Sketch Explainer, vertical)
- ipad-sketch vertical: one tall page (DW 1300 × DH 5300) with a gesture camera; offset subject placement by ~190/z so content isn't top-heavy.
- The page buffer (DH) must cover the lowest mark (CTA card), or PEN throws a typed-array length error.
- Composite ImageData cached per size leaked memory → render OOM ("Target crashed"). Keep ONE cached ImageData, use 3 workers.
- Start the first title mark at t=-0.3 so frame 1 already shows the hook.
- Caveat font: github.com raw gave 403; raw.githubusercontent.com works.
- Synth music sat ~25 dB under the voice; gain ×2.4 brought it to ~-36 dB vs voice -23 dB. Measure per-section RMS.
- loudnorm with TP -1 still gave -0.7 dBFS after AAC; use TP -2.
- Subtitles in a paper chip, 74 px, y ≤ 1420 read well on phone.

## Solstis 22 Des (Silkscreen Travel Poster, 101.5 s, 24 fps, Dec 2026)
- Check `work/` for earlier videos on the same topic before pitching: "solstis" was already covered (siang 12 jam, perihelion). A new angle (word origin, the walking sunrise point, Newgrange/Stonehenge) avoided a repeat.
- Silkscreen vertical: copy only `engine/silk.js` from the demo; write your own film.js with `lay(name, path, color)` / `txt(name, paint, color, box)` helpers keyed to named pulls (t0, dur). Posters 1080×1920: header in the sky (y 100–520), art to y 1230, a dark 215 px info band = subtitle strip (y 1230–1445), art continues below it.
- A tall dark band down to the bottom (1230–1920) looked heavy and empty; keep the band a strip and let the scene continue below it.
- Print every poster's band at its first frame. A band printed 1.4 s late left the subtitle floating over the art.
- Busts rising from below the band showed under the strip during transitions: clip people to y < band bottom.
- Pre-print the hook poster at negative times (sky, sun, "22 DES", question) so frame 1 already reads.
- Collisions to check in stills: a stamp near the frame edge, arrows across stamps, number labels in the fan, fists over the busts' heads, bells/burst over a label, big headers (≥170 px) wider than 1000 px. Hide busts during a diagram beat rather than squeeze the diagram.
- verify_short.py contact-sheet labels can be off from the real frame time (a 50.8 s label showed ~55 s). Check sync by extracting frames with ffmpeg -ss before blaming the render.
- Render was fast: 2437 frames, 3 workers, 100 s. 15 TTS lines cost 627 credits. Folk strum G–D–Em–C at 104 bpm, music ≈ 11 dB under the voice.

## Jari Keriput (Mid-century Cartoon, 73.5 s, 24 fps, Dec 2026)
- Style pick: Rubber Hose is greyscale-only, which breaks the "colourful characters" rule → Mid-century Cartoon (flat colour, off-register cels) fit instead. Check a style's palette rules against the channel rules before promising it.
- The midcentury demo's music uses the library sampler (instruments not downloaded here). Don't fetch them: a cool-jazz combo from `instr.py` (vibes Charleston comping, walking `bass(cut=520)`, `brush` + `ride`, `theremin` as a soft flute) at 132 bpm swing sounds right and costs nothing.
- Vertical layout that worked without collisions: stage art y 110–1000, caption card centred at y ≈1090 (≤2 lines, speaker-coloured stars), presenter busts behind a desk (heads 1180–1400, desk top 1462). Nothing important in the bottom UI zone, and the right bust kept at x ≤ 960 (clear of the like/comment column).
- Busts made from the engine's primitives (hoodie torso, hood roll, drawstrings, headband tails flapping on twos) plus `drawHand` arms with poses rest/point/hand/wave/shrug, eased per line. Mouth flaps from the word timings. Cheap and reads well.
- Collisions found in stills: a long "finger pointing down" drawn after the title covered the title → start it off-frame and draw the title after. Labels drawn at the finger base got crossed by its outline → put labels above where the shape begins.
- Hook-scene water at partial alpha showed the hand's sleeve rectangle under the caption; use opaque water (alpha 1) wherever something is meant to be "under" it.
- Credits: 453 (13 TTS lines, no STT pass: the TTS word timings were enough).

## Kenapa Kucing Suka Kotak (Pop Art, 84 s, 24 fps, Dec 2026)
- Pop Art vertical: copy only `engine/pop.js` from the demo and call `createPop(canvas, {W:1080, H:1920})`; write your own cat.js (subjects) + main.js.
  Posters are page = screen at cam {x:540, y:960, zoom:1}. Layout that worked: reason label top-left y 150–400, subject y 450–1250, subtitle slip
  bottom edge at y 1425 (Archivo Black 56 px, ≤2 balanced lines, width ≤ 900). Nothing that must be read below y ~1250.
- Style has "no acting characters": the cat works as the *printed subject* (blink, look, sink into the box, drop and squash), not as an actor.
- Repetition is the style's meaning: a wall of identical cat-in-box prints = "it's every cat"; the ending wall with one odd tile (cat in the fake square) + CTA label.
- Native moves used: stamped copies (S2), push into a tile + card flip, plate-by-plate print (`present({mask})`), dots as data (stress / heat front),
  through the counter of the "0" in "2021". Card-turn midpoints show the dark desk for 2–3 frames: fine at speed, ugly on a contact sheet.
- Bug: a "show n items" helper clamped to 1 (`clamp(x)` defaults to 0..1) so only 1 of 4 Kanizsa discs appeared. Pass the max: `clamp(x, 0, 4)`.
- Text printed at y ≥ 1300 hides behind the subtitle slip; heat lines drawn over a head cover the ears. Check stills of every shot at final size.
- Kanizsa illusion reads best with *no* fill in the square: knocking the square to clean paper made a visible drawn square and killed the illusion.
- Instruments: `sh tools/fetch.sh instruments vsco2ce|vcsl|karoryfer` downloads from GitHub releases (allowed host, CC0), ~3 min. Then the demo's
  lounge score (vibes, marimba, jazz bass, conga, shaker, claps, muted trumpet) works with `core/audio/sampler.py`. Section gains got music 10–14 dB under voice.
- File size: ffmpeg `noise` grain on top of the shader's own paper texture made 86 MB; no grain + CRF 25 = 33 MB (Telegram limit 50 MB). Don't add grain to Pop Art.
- 12 TTS lines = 553 credits. Render 2,016 frames with 3 workers ≈ 3.6 min.
- Telegram: owner wants every upload text item as its **own message** (title separate from description, etc.). text.txt items split by a line `===`;
  first item = order list. telegram_send.py splits on it; telegram_queue.sh dispatches the workflow on the current branch if it's on origin.

## 3 Trik Jarang Orang Tahu (Rhythm Game Show, 55 s, 30 fps, Dec 2026)
- Game Show style fits a "3 tips" listicle: one round card per tip (RONDE n + topic, 1 s, jingle + flash), one set colour per round (sky stripes / pink dots / lime stripes / navy sunburst for the CTA). Cards cover the stage, so they also hide prop swaps.
- Fresh container: `work/` is empty. A canvas film written from scratch (own `index.html` with `window.render`, `window.DUR`, `window.READY`) took ~40 min. That's quicker than learning the demo's SVG engine for a short.
- `video.mjs` needs `window.DUR`. Without it, it stops with "window.DUR must be a positive number".
- Never put a white flash on the cut at t=0: frame 1 (the hook) came out washed out. Characters must also stand in place at t=0, not drop in from the sky.
- Dialer screen: white keys on a white screen were invisible. Make the phone background a function of the mode.
- Hook stickers at the sides overlap the characters' raised arms. Keep the hook props in the centre column (x 370–710).
- Fallen props (a battery tipped −90°) grow sideways: keep their centre ≤ 630 when the right character stands at x 885.
- Synth music at ×0.32 sat only 2–4 dB under the voice. ×0.11 with ducking gave 11–13 dB under. Print the RMS per window every time.
- scipy is not installed in a fresh container: `pip install scipy` before the mix.
- 10 TTS lines = 341 credits. Render 1,650 frames with 4 workers = 62 s; CRF 21 gave 15 MB.

## 3 Trik HP (Game Show series ep. 2, 54.5 s, Dec 2026)
- A series episode from the previous film: copy `film/` and `mix.py`, then replace the `L=[...]` word list in timeline.py, the `// ---------- film ----------` block in index.html and the SFX block in mix.py. Together with stills, that took about 25 min.
- Subtitle chunker: split into sentences first, then balance each sentence into ⌈len/25⌉ chunks. A greedy "4 words / 19 chars" split left orphans ("kali.", "Tap,") and joined pieces across sentences.
- Chips with long labels ("Android: QUICK TAP") ran off the right edge. Put the platform in a small caption above the chip and keep the chip label ≤ 10 characters.
- A wide prop (sofa 760 px) between the two characters covered their heads. Scale it to ≈0.74 around its centre so it fits x 300–780.
- Hide the previous telop when a judgement word pops at a nearby height ("CEKREK!" under "TOMBOL RAHASIA!").
- Facts to keep accurate: Back Tap = iPhone 8+/iOS 14+, Quick Tap = Pixel ("beberapa Android"), Find My Device is now **Find Hub**. Play Sound rings even on silent, but only if the phone is on and online.
- 10 TTS lines = 339 credits.

## 3 Trik Dapur (Game Show series ep. 3, 51 s, Dec 2026)
- Series template held: copy the film, swap the word list, the film block and the SFX block, ~20 min plus 330 credits. Episodes cost 330–340 credits each.
- Counters and cutting boards drawn wide (x 160–920) at y ≈ 860–960 cover the characters' heads. Any prop near head height (y 800–960) must stay within x 300–780.
- Big diagrams (the tongue) scale ×0.78 around the centre so they clear both characters. Keep labels under the props ≤ 520 px wide.
- Character-attached effects (tears, fire on the head) are cheap: compute the head y from the bean's hop (`ry − 272`) and draw them after the bean.
- Peel reveal: stop drawing the cracks once the shell slides off, or the "peeled" egg still looks cracked.

## Makan atau Sarjana? (Risograph Print, 61 s, 30 fps, Dec 2026)
- News-reaction topic (a President's viral quote): check the news first (date, place, exact words, context), show the quote only as on-screen text with "— name, date", add a small "Kutipan dari pemberitaan media · ilustrasi" line, never imitate the person's voice or likeness, keep the tone neutral (explain the context and the criticism, don't mock), and put the news links in the description.
- Risograph from scratch in Canvas2D (no demo needed, ~45 min): three plate canvases (orange / teal / red) whose alpha is ink density; each shape knocks out all plates and then fills its spec `[o,t,r]`. A per-pixel print pass does halftone (cosine spot, 7.5 px, angles 15/45/75), grain, pinholes, a feed streak, misregistration jittered on twos, and multiplies onto warm paper. Dark ink = teal + red overprint. Rendering 1,830 frames with 4 workers took 193 s.
- Hoodie colours map straight onto the inks (Raka = orange plate, Raka 2027 = teal, headband = red), so the characters stay colourful within a three-ink style.
- Header lines with a highlight block need extra space above them (≈0.32 × size), or the block covers the smaller line above ("KONTEKSNYA:" over "PANGAN").
- A prop that falls from a head must land flat on the floor, not end up rotated 90°. On its side it read as a black glitch beside the body.
- Prop rows between two busts: keep their bottoms ≤ y 850 and labels ≤ y 815 when the heads sit around y 975. Labels at y 900 went behind the heads.
- Mix: compressor + limiter before a two-pass linear loudnorm. Linear loudnorm alone stopped at −15.8 LUFS (TP-limited), so add the last dB with `volume`. Music ×0.25 sat 12–15 dB under the voice.
- 11 TTS lines = 375 credits. The account had only ~1,330 credits left at the start: check the balance before planning a long script.

## Kenapa Kita Bisa Merinding? (Neon Tubes, Canvas2D take, 72 s, 30 fps, 20 Dec 2026)
- **Gemini TTS free tier = 10 requests per day per model** (`gemini-2.5-flash-preview-tts`; 429 says "retry in ~5 h"). 12 lines + 2 retakes didn't fit. Other TTS models have their own quota (`gemini-3.8-flash-tts`, `gemini-3.8-flash-lite-tts`, `gemini-2.5-pro-preview-tts`), same voice "Puck". Plan: at most ~9 lines per model per day, or split lines across models. Per-minute 429s are normal: retry with backoff.
- `gemini-3.8-flash-tts` **reads a style instruction aloud** ("Bacakan dengan gaya ..."): send it the plain line only. The 2.5 model takes the instruction fine.
- Gemini STT (`gemini-3.5-flash-lite`, audio inline as mp3) caught real problems: "berbulu lebat" heard as "berburu lebah", "berisi" as "berisik". Avoid near-homophones in key lines ("bulu tebal", "bermanfaat") instead of hoping the TTS says them crisply. Gemini STT sometimes adds "[noise]" / timestamps between words: ignore them.
- Neon without WebGL: record every tube as an op (Path2D or text), then draw in passes: boards → half-res emission canvas blurred twice with `lighter` (40 px lights the brick wall, 5 px bloom) → glass (unlit grey, colour, white-mixed core, white streak). Wet street = the scene canvas mirrored in 6 px strips with a sine x-offset, alpha .5, blur 2. Rendering 2,168 frames with 4 workers took 8 min (canvas `filter: blur` is the cost).
- Neon text: Fredoka `strokeText` (outline letters) reads well from ~60 px at 1080 wide; smaller labels smudge on the contact sheet but are fine full size.
- Characters switch poses on the beat (hair flat / hair up), never tween: cheap and fits the style. Raka's shoulders at head + 160·s, or a big neck gap shows.
- Ending: four icon signs (thumb, bubble, share arrow, bell) striking in sequence on the spoken words, each on its own board, read clearly.
- Mix: compressor → +6.6 dB → alimiter at 0.7 with a 192 kHz pass gave −13.7 LUFS, TP −2.9. One alimiter at 48 kHz still left TP +0.6.
- Auto-upload test passed: `post_all.sh` → YouTube public, Instagram Reel, TikTok as an inbox draft (app not audited), Telegram report, logged in `post-log`.
## Kenapa Kucing Suka Menggeram (Crayon Picture Book, Des 2026)
- Gaya: crayon-book (kucing abu "Mochi" + lengan hoodie oranye Raka). Engine gl.js/crayon.js/rig.js dari demo: cukup ganti `W,H` jadi 1080x1920 di gl.js & crayon.js, CAM = identitas (540,960,1).
- Font demo cuma OFL txt — ttf harus diunduh sendiri dari raw.githubusercontent.com/google/fonts (Patrick Hand, Gaegu Bold).
- Render software WebGL: 84 dtk ≈ 10 menit (3 worker). Jalankan render di background, kerjakan mix sambil nunggu.
- Tekstur kertas + boil 12 fps bikin file gede: CRF 25 = 88 MB. **CRF 31 = 40 MB** dan masih tajam. master.sh sekarang baca `CRF=` env.
- `ukulele` butuh paket freepats (416 MB), sampler auto-download — makan waktu & disk.
- Headline frame pertama: kasih t0 = -1 supaya sudah utuh di frame 0 (hook).
- Kredit TTS 12 baris ≈ 538.

## Kenapa Kucing Kedip Pelan (Risograph, 62.5 s, 24 fps, Des 2026)
- Gaya risograph: draw.js + riso.js dari demo, cukup ganti W,H = 1080x1920. Canvas 2D + satu shader → render 62 dtk ≈ 6,5 menit (lebih cepat dari crayon-book).
- Warna = densitas plate [biru, kuning, pink]: kucing biru muda tint, hoodie Raka oranye = kuning+pink. Judul "double-hit": biru + pink offset via over().
- Font Bricolage Grotesque & Jost diunduh dari google/fonts (file variabel, nama file ada [ ] → URL-encode %5B %5D).
- Label di y ≥ ~1290 ketiban strip subtitle (lagi-lagi!): taruh semua teks adegan di y < 1230 dari awal.
- Halftone riso enak di-encode: CRF 28 = 43 MB untuk 62 dtk.
- Riset kedip pelan: Humphrey dkk. 2020, Scientific Reports 10:16503 (Sussex & Portsmouth).
- Kredit TTS 10 baris ≈ 399.
## Kenapa Kesetrum Gagang Pintu (Risograph, 84 s, 30 fps, Dec 2026)
- Owner rule: never repeat a topic. Before pitching ideas, check this file AND ask/recall which ideas the owner already made; owner said kembang api, mabuk darat, petir, bawang were already done.
- Owner asked why ElevenLabs was used "for the animation": say up front, in one line, that ElevenLabs is only the voice and the animation is code, before generating TTS.
- Risograph from scratch (~30 min): draw ink DENSITY into one RGB canvas (R orange, G teal, B blue plates), then a JS per-pixel print pass: precomputed halftone threshold maps per plate (screen angle + grain), offset per plate for misregistration, paper × Π(1 − cov·(1 − ink)). ~140 ms/frame; 2,528 frames with 4 workers = 135 s.
- Inks orange/teal/blue match the channel's characters (Raka orange hoodie). Skin = orange 32 % tint, hair = blue + some teal. Titles: orange shadow plate + blue text overprinted.
- Don't name a local `back` when an easing function `back()` exists (shadowing broke the hook scene).
- Halftone grain = big files: CRF 21 gave 49.4 MB (too close to Telegram's 50 MB); CRF 26 preset slow gave 31 MB, looks the same.
- First subtitle must show at t=0 (find with `i ? q0-0.05 : -1`), or frame 1 has no caption.
- 11 TTS lines = 584 credits. Music ×0.12 with ducking ≈ 11–14 dB under voice.
## Gimana Kertas Dibuat? (Assembly-Line Diagram, 84.5 s, 30 fps, Dec 2026) — seri "Gimana X Dibuat?"
- Assembly-Line Diagram cocok untuk "cara pembuatan": siluet vertikal (batang pohon) berisi ruangan bertingkat, 1 stasiun per tahap, kamera turun per lantai (SH 1400 px per stasiun, ruangan y 330–1200, tiket subtitle y ~1300). Ditulis dari nol di canvas tanpa engine demo: ~45 menit.
- Font gaya (Big Shoulders Display + Archivo) diambil dari raw.githubusercontent.com/google/fonts (`ofl/bigshouldersdisplay`, `ofl/archivo`).
- Benda yang jalan di belt (kayu) harus di-clip ke dalam ruangan, kalau tidak nongol di dinding/kolom sebelah.
- Pull-back seluruh pabrik di z 0.36 bikin kolom terlalu sempit; z 0.5 sambil menyapu dari stasiun terakhir ke pertama ("perjalanan dari pohon") lebih terbaca.
- Baris ikon like/komen/share/subscribe ditaruh di bawah (y ~1000–1200), bukan di tengah, supaya tidak menutup muka Raka.
- Kata-kata TTS dari status ElevenLabs cukup untuk subtitle; STT tidak dipakai. 12 baris = 569 credit.
- TikTok: release `tiktok` belum ada (404) → akun TikTok belum disambung, langkah TikTok dilewati.

## Gimana Pensil Dibuat? (Colored Pencil, 2D canvas, 88.7 s, 24 fps, Dec 2026) — seri ep. 2
- The library's Colored Pencil engine is three.js with G-buffers (slow on CPU). A 2D-canvas imitation works and renders in about 100 s: `shape(poly, col, opt)` with an L0 fill at alpha .6, L1 hatch patches anchored in object coordinates, L2 cool cross-hatch on the shadow side, and a wobbly sepia contour that boils on twos (3 drawings); `rev` draws it in left→right. Paper tooth = a precomputed white-speckle canvas laid over everything. Handwriting font: Klee One SemiBold (google/fonts `ofl/kleeone`).
- Big background shapes (sky, ground, table) need the shadow cross-hatch switched off (`sx:2`), or a hard-edged dark block shows in the lower right.
- Fill the frame below the scene (table/grass down to y 1920); empty paper under the subtitle looked unfinished.
- Scene change = magnifier: the next scene inside a pencil circle growing from the subject (0.75 s) plus a wooden "tock" + scratch foley.
- Something that is the subject of a line must be visible during that line: the drying tray started off screen during "dikeringin". Check one still per line, not per scene.
- **Loudness: loudnorm with linear=true on a mono mix ended at −15.2/−15.5 LUFS** (episode 1 shipped at −15.2). Always measure the final MP4 with `ebur128` and add `volume=` gain to hit −14.0 (peak stayed ≤ −2 dB).
- 13 lines, listed TTS costs ≈ 600 credits. The account counter rose 5,586 over the same span, so something outside this session also used credits: report both numbers.
## Channel strategy: avoiding the "mass-produced" look (Dec 2026)
- About 10 uploads a day were getting ±64 views each. Volume is not the bottleneck, and the same AI pattern at high volume risks a YPP rejection under the inauthentic-content policy even after the numbers are met.
- From now on: 2–3 videos a day at most, and rotate formats (skit, myth vs fact, quiz, Raka vs Raka 2027 dialogue, "what if" experiment, countdown). Never run the same format twice in a row.
- The CTA and the like/comment/share/subscribe ending stay, but the wording follows the topic (ask a specific question to get comments) and the placement and visuals change from video to video.
- Vary the voice (two-character dialogue), the pacing and emotion, and the length (15–60 s).
- Before each video, write down its format here so the rotation can be checked.

## Format idea from the owner: "How is X built?" (Dec 2026)
- The reference was a TikTok from another creator, 2 min, flat vector, about how giant bridges are built. Take **only the format** (no art, character, title or wording from it).
- Flow: a hook question with the finished thing shown up front → a primitive version (logs) → fails (KRAK!) → a better material → still has limits (slow, weak) → new tech arrives step by step, with a small label chip for each stage → a challenge (rain, load) → the solution (dampers, sensors) → recap: what each part does → closing question "what should we take apart next?", which brings in comments and next-topic ideas.
- Why it works: the same setting is built up gradually, so viewers keep watching to see it finished. Each stage is short (2–4 s). Fail moments keep the tension up.
- Topic ideas: skyscraper, dam, tunnel under the sea, airplane, phone, road, house, ship. For Shorts aim for 50–60 s (fewer stages) and make the 2-min version a long video (watch hours count).
- Gabut Produktif twist: Raka (orange hoodie) is the builder, and Raka 2027 can show up as the "engineer from the future". Pick a style from Lemo-Opuscar that has not been used yet, not flat vector like the reference.

## Gimana Bendungan Raksasa Dibangun? (Isometric Picture Book, format "Gimana X dibangun?", 59.8 s, 30 fps, Dec 2026)
- Format: "Gimana X dibangun?" (episode 1). Style: Isometric Picture Book, used for the first time. Raka: orange hoodie. Raka 2027: teal hoodie + red headband, both seen from behind, as the style requires.
- A canvas film written from scratch in ~45 min. Helpers: `P(x,y,z)` iso projection with a camera {fx,fy,fz,s,cy}, `box()` with three tones (top/+y/+x), and a `state(t)` that returns the build progress at any moment. Every stage is drawn from that, so the hook (the finished dam) reuses the final state for free.
- Cut-away: the near bank is left out, so the y = +YW plane shows the section (dam trapezoid, soil/rock layers, grout curtain, cooling pipes, pressure arrows). This makes construction stages very readable.
- Floor type anchored in world coordinates kept running off the frame. Anchor it in **screen coordinates** (around 640–800, 440–520) and cap the projected width at ≤ 560 px. Floor type is drawn before the canyon, so the dam covers it: keep it on the upper-right bank.
- People on the far bank went off the top of the frame (behind the step chip) in the close-up shots. Move them near the dam (x ≈ 4–14) for zoomed cameras.
- A stat card ("125 th") and floor type with the same number are redundant: pick one.
- The verify sheet's timestamps were about 2 s off from the real frames. Check exact frames with `select='eq(n,N)'`.
- The TikTok step was skipped: the `tiktok` release doesn't exist yet, so the account isn't connected. Telegram worked (dispatch is allowed even though GET actions/variables gets 403).
- 11 TTS lines (9 Pratama, 2 Arya) = 438 credits. Render: 1,794 frames with 4 workers = 51 s; CRF 21 gave 9.4 MB.
- Facts: the Hoover Dam was poured in blocks with cold-water pipes inside. A single pour would have needed about 125 years to cool (USBR). Diversion tunnel + cofferdam first, digging down to bedrock, grout curtain; gravity dams are wide at the base because water pressure rises with depth.
## 3 Trik Musim Hujan (Game Show series ep. 4, 76.9 s, 30 fps, Dec 2026)
- Fresh container again: no earlier film on disk. To keep the series quick, source now saved in `series/game-show/` (copy to work/<slug>/, film/src.html) (small text: src.html, timeline.py, mix.py; no media). Writing it from scratch took ~45 min.
- Lemo-Opuscar fonts: link `/core/fonts/fonts.css` and use `Fredoka 700`. `video.mjs` with 4 workers rendered 2,306 frames in 74 s.
- Caption chunker at 26 chars/chunk left orphans ("Tiga trik", "biar nggak"). Use ⌈len/40⌉ chunks per sentence and wrap to 2 lines at 880 px.
- Characters ×1.15 around their feet cover the centre column above y ~560 at the sides. CTA icons must go in a 2×2 grid at x 440/640 (y 640/900), not in a row of 4.
- Music at ×0.30 was only 5 dB under the voice; ×0.08 with ducking gave 7–10 dB under.
- verify_short's contact sheet labelled a later frame as 00:00:00; check frame 0 with ffmpeg `select=eq(n\,0)` before trusting it.
- `tiktok_queue.sh` → 404 on release `tiktok`: the TikTok account isn't connected yet (run tiktok-connect.yml). Skipped.
- 12 TTS lines = 470 credits.

## Payung Ajaib (Crayon Picture Book, 60.3 s, 24 fps, Dec 2026) — first story cartoon
- Owner asked for a story cartoon "like a reel" (Instagram link). instagram.com is blocked here: say so, ask what it looks like, and offer an original story meanwhile.
- 3 voices from the library, no voice design: narrator Sakti `GxAvlmKY3bJOEnkjjXy9`, Raka Andrilogy `kUref9v5w8THFTYYPwQI`, Nenek Aya `7VAl75blhtcpYyFkVPFm`. Mixing voices costs nothing extra. 12 lines = 284 credits. Voice design always costs credits (3 previews per call); the owner said no.
- Crayon look in plain Canvas 2D (no shader): hatch-fill clipped polygons + jittered double outline, boil seed = floor(t*12), then `destination-out` a precomputed paper-tooth alpha canvas over the art layer so wax skips the valleys. One multiply wash (blue rain sky) that recedes for the rainbow. Source: `series/crayon-story/`.
- Fonts: Patrick Hand + Gaegu downloaded from fonts.googleapis.com/fonts.gstatic.com (allowed hosts) into film/fonts.
- Subtitle colour per speaker (narrator indigo, Raka orange, Nenek teal) reads well without names.
- Draw the rainbow/sun **before** the characters (first pass covered them). Base zoom 1.2 for the story: at zoom 1 everything sat small in the top half.
- Crayon boil + grain made a 73 MB file at CRF 22. Re-encode with `-crf 24 -maxrate 5M -bufsize 10M` → 38 MB (Telegram limit 50 MB).
## Batch 3 video sekaligus: HP Panas Mudik (Neon Tubes), Nasi Sisa (Paper Cut-out), Grup WA Keluarga (Comic Halftone) — Des 2026
- (Kit lama `templates/canvas-kit/` dihapus 21 Des 2026, diganti `assets/canvas-engine/` + `scripts/gemini/`; isi lama + contoh film-hp/nasi/wa masih bisa diambil: `git show cc14135:.claude/skills/shorts-animator/templates/canvas-kit/<file>`.) Dulu kit ada di `templates/canvas-kit/` (lib.js: Raka rig berbaju + subtitle + endIcons, timeline.py, mix.py, plus film-*.js per gaya). `work/` hilang tiap container baru, jadi mulai dari kit ini: copy lib.js + index.html, tulis film.js saja. Satu kit, tiga gaya beda cukup dengan ganti `S.shape/S.line/S.sub/S.badge` (neon glow, kertas + bayangan + gerak "on twos", tinta tebal + halftone).
- 3 video dalam satu sesi ≈ 2 jam, 978 credit (24 klip TTS). Baris yang sama persis ("Jangan lupa like, komen, share, dan subscribe!") cukup dibuat sekali dan dipakai ulang di video lain.
- `creative_get_flow_run_status` maksimal 20 session_ids per panggilan; hasil besar disimpan ke file tool-results, sisanya ada inline. Simpan URL + `words` ke file segera.
- Waktu kata dari TTS sudah cukup buat subtitle; STT dilewati (hemat ~100–150 credit) karena teks sama persis dengan naskah.
- Judul baris 2 bisa kepanjangan ("JANGAN MAIN + NGECAS"): kecilkan font otomatis sampai lebar ≤ 940 px.
- Teks CTA jangan ditaruh di kolom tokoh: taruh di sebelah kanan (x ≥ 440) atau di atas kepala.
- loudnorm sekali jalan kasih −14.5 s/d −15.0 LUFS; tambah `volume=+0.5..1dB,alimiter=limit=0.79` lalu ukur ulang → −14.1, peak −1.2 dBFS.
- Musik hasil synth: neon synthwave butuh gain ×1.7 biar ~12 dB di bawah suara; pluck/kertas dan komedi ×1.0–1.1 sudah 10–13 dB.
- Release `tiktok` belum ada = akun TikTok belum disambung → langkah TikTok dilewati.
## Suara di Rekaman (Risograph Print, 78 s, 24 fps, Dec 2026)
- **Keep a topic list.** The owner had already covered every idea of a first pitch (petir, kembang api, resolusi, listrik statis, Geminid, trik musim hujan) and `work/` is empty in a fresh container. Topics done so far: kulkas, Geminid, tanam cabai, sisa dapur, pupuk, kompos, gajian bokek, trik diskon, jemuran, HP kena hujan, sepatu basah, DBD, liburan akhir tahun, resolusi 2027, perihelion, solstis, bau hujan, jari keriput, kucing kotak, 3 trik (umum/HP/dapur), suara di rekaman, kaki kesemutan. Add each new one here and check this list before pitching. Ask the owner for anything off-list.
- Risograph vertical: copy `riso.js` + `draw.js` from the demo, set `W, H = 1080, 1920` in draw.js, write one `main.js` with `window.render/DUR/READY`. Plates: teal `#00838A` / fluoro orange `#FF7477` / yellow `#FFE800`. Raka hoodie = orange+yellow solid, Raka 2027 = teal (+.25 yellow), headband = orange + .45 teal. Fonts: `tools/fonts.sh` from the demo (raw.githubusercontent works).
- Layout that worked: title top-left y 200–420 (Jost 76 + Bricolage ≤150 with an orange overprint double-hit, auto-fit to 920 px), art y 560–1240, paper-knockout subtitle strip with bottom at y 1425 (Jost 700 64 px, speaker-colour tab), teal halftone floor below.
- Halftone + boiling grain is heavy: CRF 21 gave 135 MB for 78 s. Two-pass at 4.3 Mbit/s (`-preset slow`) gave 43.8 MB and still looks clean. Plan a bitrate, not a CRF, for this style.
- Render speed: the WebGL print shader at 1080×1920 took 7 min for 1,880 frames with 4 workers (≈0.9 s/frame/worker). Slower than plain canvas styles.
- Labels next to a profile head: right-align at x ≤ 1020 (left-aligned "TULANG TENGKORAK" from x 700 ran off frame). Labels near the throat/shoulders sit in the vibration rings; put them above the head.
- Ending icons in a row at y ≈ 640 collide with raised waving arms. Drop the wave in the like/subscribe beat.
- Two-colour mix check: music ×0.11 sat 23 dB under the voice; ×0.3 with ducking gave ~15 dB under. 13 TTS lines = 517 credits (usage endpoint lagged and still showed the old count right after).

## Kaki Kesemutan (Crayon Picture Book, 66 s, 24 fps, Dec 2026)
- Crayon look without the library engine: plain canvas 2D. Draw everything into a `wax` canvas (zig-zag hatch clipped to the shape + light fill under it, double-pass wobbly outline in indigo), then `destination-in` with a page-anchored tooth mask computed once, then paper + wax onto the screen. Boil = a jitter seed at 12 fps. Renders fast: 1,587 frames in ~2 min with 4 workers.
- Fonts: Gaegu Bold (titles, letter-by-letter) and Patrick Hand (subtitles on a ragged knocked-out paper patch, bottom at y 1420) from raw.githubusercontent.com/google/fonts/main/ofl. Gaegu has no "↓" glyph — write words instead of arrows.
- First subtitle must show at full reveal at t=0, or frame 1 shows an empty patch.
- Standing figures in front of the floor line: put the feet on the floor line (y 1250), not lower. Feet at 1420 sat inside the subtitle zone.
- A prop that leaves upward (a weight lifted) crosses the title. Slide props in and out sideways.
- Ending: icons at y 500 + labels at 630 and characters at scale .7 keep the raised arms clear of the icons.
- Crayon hatching boils every frame: CRF 21 gave 55.8 MB for 66 s; two-pass 5.2 Mbit/s gave 44.4 MB.
- Ukulele = Karplus-Strong pluck in numpy + a glockenspiel note every 2 bars + woodblock. Music ×0.22 with ducking ≈ 11–13 dB under the voice.
- 12 TTS lines = 418 credits.
## Bumi Berhenti Muter (Low-poly Isometric Island, 86 s, 24 fps, Dec 2026)
- Owner asked for "ngawur" ideas: the "gimana kalau…" format (absurd what-if + real science + a clear "tenang, nggak bakal kejadian" ending) fits the niche; keep every claim sourced (NASA Odenwald, Esri/Wittmann 2016, Stephenson 2016).
- Owner asked about "the 3D skill": the plugin `shorts-animator:shorts-animator` makes 3D cartoons with ElevenLabs image/video (forbidden, costly). Offer the free 3D-looking Lemo styles instead (lowpoly-island, brick-toy, glass-product, white-model).
- lowpoly-island vertical: copy only the demo's `post.js` + `sea.js` (+ `tools/fonts.sh` for Josefin/Quicksand) and write your own main.js. The demo needs its fonts fetched first or the page throws "A network error occurred".
- SwiftShader speed: ~1.6–2.3 s per 1080×1920 frame with SSAA 1 + GTAO + shadows; 2,063 frames with 4 workers took 17 min. SSAA 2 would double it — not needed for Shorts.
- Globe scenes inside the same scene: hide the sea + island and let the post pass's sky/star composite be space. An icosahedron (detail 4) with per-face vertex colours from a latitude rule animates "oceans move to the poles" cheaply (recolour every frame).
- Vertical ortho framing: a long walk (island → far island) must run along the camera's depth axis (az ≈ 270 with the goal at +x), not sideways, or the goal falls off the 9:16 frame.
- `word(i, 'Terus')` matched the earlier lowercase "terus" (case-insensitive startsWith) → wrong scene switch. Pass the occurrence index when a word repeats in a line.
- Low-poly character from boxes (orange hoodie torso, hood back, drawstrings, box head with hair cap) reads fine at Shorts size; give it pose modes (wave/shock/flail/walk/cheer) driven by scene time. An opaque ice box with only the head out sells "frozen".
- Mix with numpy/scipy (pip install scipy first): marimba ostinato + bells in space scenes, voice −17…−21 dB vs music −29…−33 dB. Wind bed at 0.55 was only 5 dB under the voice → 0.3.
- 13 TTS lines = 580 credits.
## Kalau 8 Miliar Orang Lompat (Scale Zoom Explainer / flat-space-explainer, 52.5 s, 30 fps, Dec 2026)
- Retention format: a "what if" question as the hook + "tonton sampai habis, jawabannya bikin kaget" in line 1, the answer held back to ~30 s, then a joke twist ("yang kerasa cuma gedebuknya") before the CTA. Keep it ~50 s.
- Credits were low (955 left). 8 short lines = 348 credits (~1 credit per character). Remaining after: ~607 — warn the owner before the next video.
- Flat Scale Zoom in Canvas2D from scratch (~30 min): night ground, `shadedCirc` (one shade step), `halo` (two hard rings), next-stop `ring`, `rise` (word rises through a clip), a circle-wipe "through the ring" between scenes (0.45 s, yellow edge), corner readout "LEBAR PANDANG". Render 1,575 frames / 4 workers = 40 s; 5 MB at CRF 21.
- Jost font: raw.githubusercontent.com/google/fonts/main/ofl/jost/Jost%5Bwght%5D.ttf.
- Raka's hood drawn as a full circle behind the lower head read as an orange beard. Put the hood circle behind the top of the head and add a small collar ellipse at the neck.
- Balance scale: compute both pan positions first and draw the beam between them; rotating the beam separately had the heavy side going *up*.
- Jumping character: the jump height + raised arms reach ~y 350; keep the title above y 260 in that shot.
- Music synth ×0.14 with ducking = 12–13 dB under the voice. Two-pass linear loudnorm landed at −15.2; +1.2 dB `volume` + limiter → −14.0.

## Bulan Hilang (Colored-Pencil look in Canvas2D, 55.5 s, 30 fps, Dec 2026)
- "3 hal" + "nomor 3 paling serem" in the hook = a countdown that holds viewers to the end. 8 lines = 366 credits; the account is now at ~240 credits — next video needs the monthly reset or a top-up.
- Pencil look without three.js: draw flat fills into canvas A and outlines/text into canvas L. Composite: paper → A multiply at .55 → (A masked by a precomputed white hatch-stroke canvas, destination-in) multiply twice → L → paper multiply .6. Three hatch masks swapped at 12 fps = boil. 4,200 patches per mask; 1,500 left camouflage-like gaps.
- Anything drawn with `sh()` (fills to A) inside a transform applied only to L lands in the wrong place (the fire icon vanished). Draw icons inside an L-only transform with L fills.
- A meter bar drawn on A under a tag box on L gets hidden by the tag. Draw UI bars on L.
- Boiling hatch at 30 fps made a 131 MB file. Re-encode `-crf 30 -preset slow -tune grain` → 45.8 MB, still clean (under the Telegram 50 MB limit). Next time: boil at 8 fps or fewer hatch strokes on big backgrounds.
- Caveat font: raw.githubusercontent.com/google/fonts/main/ofl/caveat/Caveat%5Bwght%5D.ttf. Caveat bold 74 px on a cream tag reads well as subtitles.

## Lubang Tembus Bumi (Blueprint look in Canvas2D, 29 s, 30 fps, Dec 2026)
- A low-credit Short works: 5 lines = 194 credits for a 29 s video. Keep the hook as three short sentences ("Lubang tembus Bumi dari Jakarta. Lu lompat. Berapa lama?") and end on a twist that makes viewers rewatch ("bolak-balik selamanya").
- Blueprint from scratch (~25 min): blue ground + 40/200 px grid, double title-block frame, a scale note in the corner, white draw-on arcs/lines, dimension line, info boxes (timer + speedometer) driven by one physics value (simple harmonic fall: p = (1−cos πφ)/2, v = v_max·sin πφ).
- Reuse the flat Raka rig from an earlier film by extracting `function raka … x.restore();}` with sed plus its colour table. Rotate it by π for a head-down fall.
- Every element of the hook (hole, pins, layers, question) must be fully drawn at t = 0. A "draw-on" intro left frame 1 nearly empty.
- Keep counters consistent with the narration: say "± 40 menit" and count to 40, not the model's 42 (explain the 38–42 range in the description).
- Labels under a bottom pin collide with info boxes. Put the pin label centred under the pin, between the boxes.
- Mix landed at −13.4; a −0.6 dB `volume` pass (video copy) fixed it to −14.0.
## Gemini TTS (2026-12-17)
- ElevenLabs credit ran out; voice switched to Gemini TTS (`tools/gemini_tts.py`, model gemini-3.8-flash-tts; gemini-2.5-flash is gone for new users).
- Style direction written in Indonesian gets read aloud. Use an English prefix: `Say in a <style> tone, in Indonesian: <text>`. systemInstruction is rejected (400).
- Raka = Puck, Raka 2027 = Orus. Gemini STT gives text only, no word timings.
- Free Gemini tier hits 429 quickly; gemini_tts.py retries with 30/60/90 s waits. Space out lines.

## Es Bening (Thermal Camera, 51 s, 30 fps, Dec 2026)
- Gemini free tier: **10 requests/day per TTS model** (gemini-3.8-flash-tts). Voice tests ate the quota. → Generate the whole narration in ONE request (paragraphs + "clear one-second pause between paragraphs"), then split at silencedetect pauses (−38 dB, d 0.45). Use a phrase-timestamp pass from gemini-3.5-flash-lite to map pauses to lines. Fallback model with its own quota: gemini-3.8-flash-lite-tts.
- One-shot TTS read the hook slowly (7 s for one sentence). Trim pauses (`silenceremove stop_periods=-1:stop_duration=0.3`) + atempo 1.1 (hook 1.25). ffmpeg `-ss/-to` + silenceremove on the full file gave broken clips; cut in numpy first, then filter each clip.
- Gemini STT on a short isolated clip is unreliable ("Espada, tobinaku" for a correct line); check the full file instead.
- Thermal Camera from scratch in Canvas2D (~40 min): temperature field per scene → 135×240 sensor grid + noise + lens shading → iron palette ImageData → drawImage upscale. Isotherm green = still liquid explains freezing outside-in at a glance. Scan-line clip switches visible ↔ thermal. 1525 frames, 4 workers, 47 s; 10.9 MB.
- Tags near the colour scale's bottom label collide: keep tags at x ≥ 160.
- en.wikipedia.org is blocked from this environment; facts couldn't be fetched — tell the owner the sources were not opened.
- TikTok post failed: `unaudited_client_can_only_post_to_private_accounts`. Until the app passes audit, the TikTok account itself must be private.
- Owner heard the hook as "a different language": the lite TTS model slurred and dragged line 1. → Listen to/STT the hook first; re-made it with gemini-2.5-flash-preview-tts ("Say quickly, …"): 4.1 s, clear. When the hook's length changes, move every hook beat (stamp, arrow, SFX) with it.
- TikTok works once the account is private (privacy SELF_ONLY). A one-off `internal_error` from TikTok's status check passed on a single retry ~30 s later.

## Matahari 8 Menit — short (51 s) + long-form (7:52, 16:9), Neon Tubes (Canvas2D), Dec 2026
- Short → long pairing: one shared engine + scene library (`work/matahari8/common/engine.js, scenes.js`) drawn in a ±500 "stage" space mapped per size (vertical s .9 at y 830; landscape s .78 centred). One scene set served both films; only `shots.js` differs.
- `tools/gemini_tts_batch.py`: many lines per request, raw chunk saved and reused (re-runs cost 0 requests). Split with a DP that makes every line's letters/second equal — the "nearest pause" greedy split cut mid-sentence. Check: letters/s per line should sit within ~14–20.
- Gemini TTS sometimes stops after the first paragraph (a 14-line request returned 5 s). The tool now refuses audio < 60% of the expected length; keep chunks ≤ 10 lines. Each model has its own 10/day quota (2.5-flash-preview, 3.1-flash-preview, 3.8-flash-lite, 3.8-flash) — same voice name, slightly different timbre.
- Script came out ~6 min for an "8-minute" promise: plan ~1,100 words for 8 min, or add sections. Section title cards (3.2 s, chime + neon strike) gave chapters and length.
- End each line's last subtitle chunk ≤ 0.6 s after the line, or it sits on the section card.
- A mirrored prop with `scale(-1)` flips vertically too and made a negative light radius → render crash at 5 min. Use a separate character (Raka 2027) or `scale(-1, 1)`; light radius uses |r|·hypot(a, b).
- ntext auto-fits to max width; long headers were cut at the frame edge before.
- Fact sites (NASA, ESA, Wikipedia) are blocked here; WebSearch works for checking. Gemini google_search grounding hit 429.
- Long render: 14,153 frames, 4 workers, 8 min. CRF 23 = 73 MB (over Telegram 50 MB) → CRF 28 + `-tune animation` = 40 MB. verify_short.py flags 16:9 as a resolution fail; that's expected for long-form.
- TikTok failed again with `unaudited_client_can_only_post_to_private_accounts` although it posted an hour earlier: the account was public again. Check privacy before posting.

## Bawang (Chalkboard, Canvas2D, 48 s, Dec 2026)
- One request with gemini-3.1-flash-tts-preview for all 10 lines: clean, hook 4.5 s, STT of the whole chunk matched word for word. 3.1 is a good default when 3.8-flash is out of quota.
- Chalkboard from scratch (~30 min): draw chalk on an ink canvas (2 jittered passes, dash-offset draw-on), then knock out specks with a `destination-out` noise pattern shifted on twos; board = green slate + soft smudges + chalk tray. Caveat font via raw.githubusercontent works for handwriting. 1,462 frames in 44 s.
- Fact check changed the script: "chill the onion" is contested (Cornell 2025 found chilled onions spray *more* droplets); the supported tips are a sharp knife + slow cuts. Search before writing tips.
- Gas wisps rising through a label made it unreadable: stop the effect before the label writes on.
- finish.sh's +1.1 dB landed at −13.2 LUFS on a louder voice track; measure, then trim with `volume` to −14.0.
## Kenapa Mi Instan Keriting? (Clay Tabletop, own canvas style, 54.5 s, 30 fps, Dec 2026)
- **Check ElevenLabs credits first**: the account had 48 credits left (reset 10 Jan 2027). Fallback that works at 0 ElevenLabs credits: **Gemini TTS** through the connected host generativelanguage.googleapis.com (`gemini-2.5-flash-preview-tts`, voice "Puck", prompt "Ucapkan dalam bahasa Indonesia santai, ceria..."; returns 24 kHz s16le PCM). The owner approved Puck for Raka. Don't say "no voice possible" before checking Gemini.
- Gemini TTS rate-limits (429) when 8 lines are fired in parallel. Run lines one after another with a ~25 s retry.
- STT check with Gemini: `gemini-2.5-flash` is gone for new users; use `gemini-3.5-flash-lite`. It mishears short words ("mi" → "miss", "kotak" → "kota"), so only re-generate a line when the error repeats or the meaning changes. "Pas lu seduh" came back as "Asal seduh" → rewritten as "Waktu lu seduh".
- No word timings from Gemini: subtitles timed by characters inside each line, split by clause, then balanced into ⌈len/27⌉ pieces; merge clauses under 9 characters. Good enough at this pace.
- Lemo-Opuscar has no clay style. A Canvas2D "clay" look in ~1 hour: each shape gets a drop shadow, a radial highlight, a darker rim stroke and a fingerprint-noise pattern in overlay mode, jitter on twos (12 fps, `K=floor(t*12)`) and the camera kept smooth. Noodles = a strand drawn 4 times (shadow, dark, base, highlight).
- `still.mjs` / `video.mjs` need `window.READY === true`, not a Promise. Set it inside the font-load `then`.
- Scene-change "smoosh" must only scale up (≥1). Scaling below 1 showed black edges.
- Two chips at the same height (PELAN → and NUMPUK → MELIPAT!) overlapped: show the second one only after hiding the first.
- Mix: music ×0.32 with ducking sat about 14–15 dB under the voice. 1,634 frames rendered with 4 workers in 95 s. CRF 21 gave 13 MB.
## Bintang Kelap-kelip (Neon Tubes, 62.7 s, 30 fps, Dec 2026)
- Gemini TTS free tier = **10 requests per day per model** (gemini-2.5-flash-preview-tts, gemini-3.8-flash-tts, gemini-3.8-flash-lite-tts each have their own 10). A 429 with "per day" will not clear by retrying: switch model, don't loop. Plan ≤ 8 lines and don't waste calls on tests.
- gemini-3.8-flash-tts **reads a style instruction aloud** ("Bacakan dengan gaya …: <line>"). Send the bare line only. 2.5 obeyed the prefix; 3.8 doesn't. Always STT every line.
- A prefix that got read aloud can be cut off with `silencedetect` (the gap after the instruction) instead of spending a new call, but STT the cut: "coba cek" came out ambiguous ("cewek-cewek"), so that line was rewritten ("coba deh lihat langit") and regenerated.
- Puck on 2.5 and 3.8 sounds close enough to mix within one video.
- Neon Tubes done in Python (PIL + numpy, no library render, since ffmpeg is 6.x): tube = coloured line + thinner whitish core; glow = blur of a ¼-size and a 1/16-size copy; brick wall lit by the glow; wet street = blurred mirror under y 1560. 1,880 frames with 4 processes ≈ 7 min.
- Strike envelope (on 50 ms, off, 70 %, off, ramp) on every new sign + a click-buzz SFX on the same cue sells the style cheaply.
- verify_short flagged a "black gap" at a scene start where every element struck after 0.3 s: something must already be lit on the first frame of every scene.
- Signs that appear late in a scene must swap into an existing sign position, not at y ≈ 1330 (the caption band, margin_v 490).
- TikTok post failed: `unaudited_client_can_only_post_to_private_accounts`: until the app passes the audit, the owner's TikTok account itself must be set to private, not only TIKTOK_PRIVACY=SELF_ONLY.
## Proses Nikel (Assembly-Line Diagram, 71.5 s, 30 fps, Dec 2026)
- Gemini TTS (`gemini-2.5-flash-preview-tts`, voice Puck) gives 429 after ~10 calls in a row. The limit clears within a minute: loop the script with a 40 s wait and skip lines already on disk. Trim silence at both ends with `silenceremove` (forward + `areverse`).
- Gemini STT (`gemini-3.5-flash-lite`): send all lines in **one** request (one inline audio part per file). Per-file calls hit a 503. The transcript has no word timings, so time caption chunks by character share within each line. This was accurate enough.
- Assembly-Line style without the demo: one Canvas2D page (~300 lines). Layout: header plaque y 100–330, a dark cut-away band y 360–1240 holding one room per line (920×760, slides in sideways 0.55 s before each line), a white caption plaque at y 1340, and a decorative conveyor at y 1470–1570 in the UI zone. Raka works as a small worker (helmet over the orange hoodie) in the room's bottom-left corner, so scene content stays at x > 250.
- `back()` overshoot easing makes scales slightly negative at t≈0, and `arc` then throws IndexSizeError. That killed the render at frame 120. Clamp radii by wrapping `arc`/`ellipse` with Math.max(0, r).
- Collisions found in stills: a split-pipe label crossed by the pipe, a pressure gauge over the vessel title, a thermometer behind Raka. Labels must not sit on a pipe's path.
- Industrial groove music (kick, metal clank on the off-beat, square bass A–A–F–G, plucked arpeggio, 100 bpm) at ×0.33 with ducking sat about 15 dB under the voice. Final mix −14.7 LUFS, 7 MB.
- Credits: 0 ElevenLabs (Gemini only).

## Gemini TTS quota (Dec 2026)
- **Free tier = 10 TTS requests per day per model** (`gemini-2.5-flash-tts`). One line per request burned the whole day's quota on one video. The 429 message says "per day … retry in 17h"; don't loop on it.
- Fix: **one request per video**. `gemini-3.8-flash-tts` (voice Puck, separate quota) reads the whole script in one go: send the script **only**. A style instruction in the text gets read aloud (9 s of "Bacakan naskah berikut…" at the start), and `systemInstruction` returns 400 "Developer instruction is not enabled". Check the head of the audio with STT.
- Splitting the single file into lines: Gemini STT timestamps per paragraph were wrong (off by several seconds). What worked: estimate each boundary from the cumulative character share, snap it to the nearest `silencedetect` gap (−38 dB, d 0.18), then verify each clip with STT **one request per clip**. A multi-clip STT request leaked text between neighbouring clips (it "heard" the next line inside the previous clip).
- Scripts: `work/tools/tts_one.py`, `tools/split.py`, `tools/stt.py`, `tools/timeline.py <dir> <maxchars>`, `tools/mix.py <dir> <kaca|garam> <music gain>`, `tools/final.sh <dir> <name>` (two-pass loudnorm plus a gain/limiter fix-up to about −14.5 LUFS). `work/` is not committed; copy them out if they're needed again.

## Proses Kaca (Isometric Infographic, 79.9 s, 30 fps, Dec 2026)
- Iso engine from scratch in Canvas2D (~1 h): `P3(x,y,z)` with camera {x,y,k}. `box()` draws the three faces with tones from one base (top +24% warm white, right −26% toward #231A2C). Hand-ordered painter list along +x. A ribbon that passes through a tunnel is drawn in two parts (before the tunnel shell and after the next table), or the shell covers the table.
- The board runs diagonally top-left → bottom-right in a 9:16 frame. That leaves the bottom-left free for the presenter (Raka at x 165, feet y 1255) and the top-right free for insets, the legend, CTA and icons.
- Cutaway: draw the inner back walls → contents → low hatched front rims, then slide the skin out (+y / +z) while it fades.
- Pin labels for four neighbouring bins: give each its own row (leader top at y 400 + 72·k) so no label sits on another's leader.
- A circular inset (r 185–255) in the top-right worked for "what if" (crack), bottle forming and the myth. Long verdict text inside the circle gets clipped: put it outside, below the inset.
- Frame 1: draw the first caption fully at t=0 (skip its wipe) and give the hook props no pop-in.

## Proses Garam (Watercolor Brush, 72.3 s, 30 fps, Dec 2026)
- Watercolor without the demo: paper canvas made once (keep the noise light: blobs alpha ≤ 0.02, vignette 0.07, or the page looks like grey clouds). Washes = 3 jittered passes with `multiply` and a faint darker edge. Brush = width-profiled ribbon plus dashed bristles.
- Paint the panorama background as **one continuous wash across all panels**. Per-panel washes overlapped with `multiply` and made dark vertical seams at every panel edge.
- Things that must keep their own colour (character, sun, packet, shaker) need an opaque paper `under()` fill first. Otherwise `multiply` over the sky/land makes the orange hoodie brown and the sun olive.
- A presenter fixed to the screen over a panning panorama: keep every panel's content at x > 300 local and away from y > 880 on the left.
- Transition from the hook (the end of the story, the kitchen) back to the start (the sea): a paper-mist wipe instead of a 7,500 px pan.
- Two-line serif italic subtitles: chunk at ~66 characters. At 46 the chunker split "AIR | LAUT" across two cards.
- Fonts: Caveat and Cormorant Garamond from raw.githubusercontent.com/google/fonts (OFL).
## Batch 3 video: Nyamuk vs Hujan (Colored Pencil), Aturan 2 Menit (Crayon Book), Kenapa Suka Nunda (Neon Tubes) — 18 Des 2026
- **Voice is Gemini now (owner rule 17 Des):** free tier = 10 TTS requests/day **per model**. `gemini-2.5-flash-preview-tts` was already used up; `gemini-3.8-flash-tts` and `gemini-3.8-flash-lite-tts` have their own quota (both return `audio/wav`; `gemini-3.1-flash-tts-preview` returns raw L16 24 kHz). Make **one request per video with all lines**, not one per line. Voices: Raka = Puck, Raka 2027 = Charon.
- **Gemini TTS reads style instructions aloud.** "Bacakan sebagai narator… beri jeda…" in the prompt was spoken at the start of every file (10–15 s). → Send only the lines (no instructions), or cut the spoken preamble out. The pause instruction was ignored anyway.
- Multi-speaker config on 3.8 needs `speech_metadata.speaker` per part (HTTP 400 otherwise): just make one call per speaker.
- Cutting lines: STT (`gemini-3.5-flash-lite`, JSON with sentence start/end) gives rough times (±0.5 s). Map sentences to script lines, then put each boundary in the **longest silence** (silencedetect −40 dB, d 0.08) near the STT estimate. Then STT **each cut file on its own** and compare (difflib ratio): multi-audio requests mix the clips up. Two boundaries still needed a manual override (prompt tail, a line ending on the same word as the next sentence).
- STT 503s are common: retry 3–4× with a pause.
- One shared Canvas2D engine (now `assets/canvas-engine/lib.js` + `styles/`, pipeline in `scripts/gemini/README.md`: dressed Raka rig, `shape/line` via a swappable `STYLE`, timeline/lips/subtitles) + one `style.js` per look made 3 different styles in ~2.5 h. Pencil = clipped base fill + hatch strokes + double graphite line + paper tooth `destination-out`; crayon = zig-zag strokes past the outline; neon = thin fill + colour tube with white core, bloom from 1/4 and 1/8 res blurred copies, wet-street reflection of the band above the floor.
- **File size:** textures that change every frame explode the MP4: pencil hatching 173 MB, crayon 81 MB at CRF 21 for ~65 s. Boil at 6 Hz instead of 12 Hz still gave 141 MB. → Always finish with a 2-pass encode to ~44 MB when over 48 MB (`scripts/gemini/shrink.sh`, own `-passlogfile` per file so parallel runs don't clash). Neon (dark, flat) was 9 MB.
- Neon: signs placed over a head look like hats; keep signs ≥ 60 px above the head top (head top ≈ FL − 600·scale).
- Arms of the rig: a1 > 0 swings the arm to the character's right side up, so a right-hand wave is `armR: [2.5, .3]`, not negative (the negative arm hid behind the head).
- Look for: props falling through the title band (start them below y ≈ 470), labels next to "impact" words (move one into the hazard band).
- TikTok post failed: `unaudited_client_can_only_post_to_private_accounts` — until the app passes TikTok's audit, the owner's TikTok account must be private for API posting, or post by hand.
- Telegram: another session was queueing at the same time, so the `tg-queue` push was rejected once (ref moved). Retry after ~45 s. One send failed after the video went out (connection reset while sending the text items): don't re-run blindly, it would send the video twice.
## Long-form "Kenapa Tahun Baru 1 Januari?" (Gilded Illumination, 16:9, 3:33, 30 fps, Dec 2026)
- Gemini TTS free tier: `gemini-2.5-flash-preview-tts` and `-pro-preview-tts` allow only ~10 requests a day and were already used up (429). `gemini-3.1-flash-tts-preview` worked. Use **multiSpeakerVoiceConfig** (Raka = Puck, Raka 2027 = Charon) and send a whole section as one request (`Raka: …` / `Raka2027: …` lines): 33 lines took 3 requests.
- STT with `gemini-3.5-flash-lite` (audio + numbered script, JSON reply) gives per-line start and end times that are good enough for subtitles and mouth timing. It heard "ada Nyepi" as "adanya Pi"; the audio itself was fine.
- Comic History needs an image generator for its puppets (effectively ✦), so check §10 Engine of a STYLE.md before picking a style.
- Gilded Illumination from scratch: copy the demo's `lib.js` (gold leaf, rimShade, pearls, tubePath) and write your own `film.js` with one function per scene, plus a quatrefoil push between scenes. Rendering 6,396 frames at 1080p with 4 workers took 291 s.
- `plaque()` must widen itself to fit its text (measureText + 70). Fixed widths cut off "KALENDER ROMAWI AWAL" and "TAHUN BARU DI INDONESIA". Uncial has no → glyph, so write it out in words.
- 3:33 at CRF 20 = 57 MB, which is over the Telegram limit. CRF 24 `-preset slow` = 37 MB and still looks clean (flat painted art compresses well).
- TikTok post failed with `unaudited_client_can_only_post_to_private_accounts`: until the app passes the audit, the TikTok account itself must be set to private, not just the post privacy.
- verify_short.py's contact sheet assumes vertical video, so landscape frames come out squeezed. Check real stills instead.
## Batch 5 video sekaligus, Gemini TTS (kembang api, banjir, 3 amplop, charger, ngantuk — Des 2026)
- Gemini free tier = **10 request/hari per model TTS**. Per-baris (10 baris × 5 video) langsung kena 429. Solusi: **1 request per video** (semua baris dipisah baris kosong + "beri jeda sekitar satu detik di antara baris"), lalu `work/tools/split.py` potong di N−1 jeda terpanjang. Semua 5 video pakai model yang sama (`gemini-3.1-flash-tts-preview`, suara Puck) biar suaranya konsisten; `gemini-2.5-flash-preview-tts` dan `gemini-3.8-flash-tts` sudah habis kuota hari itu.
- STT cek: kirim semua klip satu video dalam 1 request ke `gemini-3.5-flash-lite`, minta JSON array. Kadang model menggabung dua klip jadi satu item (hasil bergeser), itu bukan salah potong. Cek juga durasi per klip masuk akal. Sempat 503: lanjut saja, jangan bakar kuota.
- Mesin bersama `work/common/engine.js` (Raka berbaju, subtitle dari timing baris, kartu CTA + ikon emoji 👍💬↗️🔔, grain/vignette) + `film.js` per video + `build.py` (timeline, envelope mulut, SRT) + `mix.py` (synth musik per preset, SFX, ducking) + `final.sh` (render lemo `video.mjs`, loudnorm 2-pass, TP −2). Satu video baru = cuma tulis film.js + audio.json.
- Subtitle: pecah per kalimat **dan koma** dulu, baru diseimbangkan ≤24 huruf; tanpa itu muncul potongan aneh ("DARI CAT. WARNANYA DARI").
- Canvas state bocor antar fungsi: `textAlign='center'` dari gambar lain bikin teks header nabrak badge. Selalu set textAlign sebelum fillText.
- PermanentMarker/Bungee nggak punya glyph "≈" dan huruf kecil (Bungee kapital semua: "Sr" jadi "SR"). Simbol kimia pakai Inter Display.
- Teks papan tulis yang panjang di bawah y≈850 nabrak tokoh di kanan: paksa rata kiri + maxWidth 760.
- Render CPU: ~1.500 frame dengan efek glow/shadow ≈ 12 menit (4 worker). Jangan render still di saat yang sama (memperlambat). Kerjakan film berikutnya selama render jalan.
- Gaya terpakai batch ini: Neon Tubes (kembang api), Safety-card pictogram (banjir), Paper cut-out collage (3 amplop), Chalkboard (charger), Watercolor wash (ngantuk).
- Telegram: workflow pakai `concurrency: telegram`, jadi kalau antre banyak video sekaligus, run yang lagi nunggu ketimpa run berikutnya. Antre satu per satu dan tunggu commit "Sent <nama>" di branch tg-queue sebelum kirim yang berikutnya. Kalau commit "Sent" nggak muncul, video belum tentu gagal: kembang api, 3 amplop, charger sampai ke owner padahal masih ada di antrean. Tanya owner dulu sebelum kirim ulang.

## 4 Fakta Random (campur gaya dari paket animation-skills yang tidak dipakai lagi, 64.8 s, Dec 2026)
- KOREKSI OWNER: jangan campur gaya dalam satu video — satu video = satu gaya, ganti gaya antar video. (Video ini salah tafsir: campur kurzgesagt (hook) → graph gelap → breakdown 3D → low-poly → minecraft + end card. Jangan ulang kombinasi/pembuka ini.
- Klip 3D (WebGL) di container tanpa GPU lambat: breakdown/low-poly/minecraft ~7 menit tiap klip kalau 4 dirender paralel. Vox (meja kertas, shader berat) >30 menit dan kena batas background → gagal. Render 3D maksimal 2 paralel, timeout panjang, dan hindari vox kecuali ada waktu; gaya 2D (graph, kurzgesagt, dan-koe, minimalistic) jadi dalam ~10 detik.
- Klip skill cuma ~4–5 detik: pakai klipnya untuk baris pertama tiap fakta, lalu frame terakhir (`ffmpeg -sseof`) sebagai scene image zoom untuk baris penjelas. Klip 4,5 dtk menutupi ~15 dtk narasi.
- Teks bawaan klip (caption low-poly di y≈1300, Moon label kurz y≈1340) bentrok dengan subtitle (margin_v 560). Isi `lines` kosong/pendek di spec, atau hapus pakai `delogo`.
- Ikon 👍💬↗🔔 untuk end card: `npm pack emoji-datasource-twitter` → PNG di img/twitter/64 (1f44d, 1f4ac, 2197-fe0f, 1f514). Container tidak punya font emoji.
- 10 baris TTS = 423 credit. scipy perlu `pip install scipy` dulu.

## Internet Mati Seminggu (16-bit Pixel RPG, 67.7 s, 24 fps) + Makin Dilarang Makin Pengen (Mid-century Cartoon, 58.9 s, 24 fps) — 20 Des 2026
- Format: (1) eksperimen "kalau internet mati sedunia seminggu", (2) skit Raka + Raka 2027 sebagai narator kelas 1950-an. Gaya baru dua-duanya.
- TTS: `gemini-2.5-flash-preview-tts` sudah 429 (kuota harian habis) → `gemini-3.1-flash-tts-preview` jalan, `tools/gemini_tts_batch.py --chunk 5` (2 request untuk 10 baris, 1 request per suara untuk skit). Total 4 request. Baris "Jangan lupa like, komen, share, dan subscribe!" dipakai ulang di video kedua.
- Pemotong DP salah potong sekali (suara Orus: "jangan buka kulkas itu" masuk ke baris 2, 19,9 huruf/dtk). Tanda: huruf/dtk jauh di luar 11–17. Potong ulang manual dari raw01/raw02 pakai jeda silencedetect, lalu STT lagi.
- Narasi 73 dtk kepanjangan → `--tempo 1.15` (chunk mentah dipakai ulang, 0 request) + hook atempo 1.08. Tetap 67,7 dtk; naskah 10 baris "hari demi hari" sebaiknya ≤ 800 huruf buat ≤ 60 dtk.
- Pixel RPG tanpa demo: kanvas 180×320 (×6 = 1080×1920), gambar cuma pakai fillRect warna palet ENDESGA-32, lalu getImageData → peta warna per level (penuh / 16 / NES / 4 hijau / pudar) dengan Bayer dither waktu pindah level. Hoodie Raka pakai warna duplikat yang dilindungi (#f87722) jadi tetap oranye di dunia abu-abu. "Palette collapse" per hari + "flood" waktu internet nyala = cerita tanpa kata. Render 1.626 frame 50 dtk (3 worker).
- Teks pixel: Pixelify Sans (OFL) digambar di kanvas besar setelah upscale (biar terbaca), dialog box = subtitle dengan potret 32×32 dan efek ketik 40 huruf/dtk. Baris pertama harus langsung penuh di t=0.
- Di bawah area main (y native > 194) isi lantai gelap + dither, jangan biarkan langit/warna scene bocor ke zona UI bawah.
- Mid-century tanpa demo: `cel()` = isi digeser 3–5 px (jitter on twos) + garis tinta putus-putus `setLineDash` + bayangan offset; ruangan = satu bidang warna + lantai + garis horizon putus. Template string bersarang (`${hy+${...}}`) bikin SyntaxError: hitung variabel dulu. Container tidak punya font emoji: jangan tulis emoji di kanvas.
- mix.py dapat kind baru `chip` (pulse 25%, triangle 4-bit, noise) dan `jazz` (vibrafon, walking bass, brush, snap) + SFX `blip/coin/err/fanfare/creak/trombone`. Chip ×0,38, jazz ×0,5 → 10–15 dB di bawah suara, −14,0 LUFS.
- Upload hari ini sudah 3 video YouTube (merinding, petir, roket) sebelum dua ini: cek `post-log` dulu sebelum posting, aturan maks 2–3 video/hari.
- Topik selesai: internet mati seminggu, makin dilarang makin pengen.

## Kurir Terakhir Sebelum Malam Tahun Baru (3D path tracing Blender, 16:9, 3:36, 24 fps) — 22 Des 2026
- Format: film pendek (drama komedi, tanpa Raka): robot kurir kuning, kucing oren, Nenek Sari. Naskah + prompt 3D dari owner; VO owner tidak diubah, CTA wajib ditaruh di ekor adegan terakhir. Kode: `series/blender-3d/`.
- **3D beneran bisa gratis:** `pip install bpy` (±430 MB, ±5 menit) → Blender Cycles di CPU, tanpa GPU dan tanpa AI video. 1280×720, **2 sampel + OpenImageDenoise** sudah bersih (±1,9 dtk/frame di 4 vCPU). Denoise cuma 0,1 dtk; yang mahal sampelnya. Light tree mati = −25%, pantulan diffuse/glossy cukup 1, `use_persistent_data` wajib.
- **Render 12 fps lalu `minterpolate` ke 24 fps** (per shot, jangan lewat batas cut; ekor diisi 3 frame terakhir): beda dengan frame asli nyaris tidak kelihatan dan setengah waktu render. Shot ngebut pakai motion blur asli dan dirender 24 fps penuh.
- Animatic 1 frame/dtk 384 px dengan 3 proses (< 1 menit) dulu sebelum render panjang: ketahuan pegangan tangga nutupin muka, bel pintu tenggelam di dinding melengkung, kamera kedekatan.
- LED/neon di AgX jadi putih kalau emission > 3: pakai 1–2,5 dan warna jenuh. Teks Blender kecil (size < .06) hurufnya rusak: bikin size 1 lalu scale objeknya.
- `from modul import *` menimpa variabel pendek (`k`, `sp`): argumen skrip pakai nama panjang.
- TTS: `gemini-2.5-flash-preview-tts` kena 429 di request kedua → ulang semua di `gemini-3.1-flash-tts-preview` (suara Algieba, 2 request untuk 17 baris) biar warna suaranya sama. Pemotong otomatis salah di baris pendek (hitung mundur): potong manual dari silencedetect 0,12 dtk, lalu STT.
- **Render panjang wajib punya pos cek.** Keyframe motion blur dari shot 01a–01c nempel ke kamera + robot, jadi semua frame sesudah detik 15,6 salah posisi, dan baru ketahuan setelah render 1,5 jam selesai (animatic tidak menangkapnya karena jalan tanpa blur). → `animation_data_clear()` sebelum shot tanpa blur, dan lihat frame asli dari render penuhnya beberapa menit setelah pindah shot, bukan di akhir.
- **Interpolasi berbayang di gerakan cepat** (naik tangga dekat pagar, percikan roda): ukur ketajaman frame interpolasi dibanding tetangganya (`film/ghost.py`, ambang 0,80), render asli yang jelek saja (223 dari 2.400 frame, ±7 menit).
- `timeout 60 python3 mix.py` mati diam-diam waktu CPU sibuk, jadi MP4 sempat memakai audio versi lama (214 dtk, video 216 dtk). → Selalu bandingkan durasi stream audio vs video, dan cek posisi tiap baris VO di MP4 jadi (korelasi) sebelum upload.
- 1080p 3:36 dengan grain di CRF 20 = 147 MB (batas antrean ±95 MB) → CRF 21, maxrate 3,1 Mbps = 90 MB. Teks libass untuk Bungee tampil jauh lebih kecil dari angka fontsize: cek ukuran di frame dulu.
- Topik selesai: kurir terakhir malam tahun baru. Format: Skit (drama pendek), post.json `Skit Raka` karena belum ada pilihan "film pendek".

## Bimo Part 1, revisi total (kartun 3D tanpa narator, 16:9, 3:37) — 23 Des 2026
- Owner: serial Bimo harus terasa **kartun hidup**: suara karakter sendiri, tanpa narator, tanpa outro CTA/promo (cuma untuk serial ini). Kode: `series/bimo-3d/`.
- **Satu `story.py` untuk gambar dan suara.** Mulut + kilau LED digerakkan amplop suara; SFX (derit, "tok" roda, motor, paket mendarat) dibuat dari data gerak, jadi tidak bisa meleset.
- Gerakan "loop" hilang kalau: goyangan pakai noise halus (bukan sinus), antena/syal/paket pakai simulasi pegas, roda mengikuti profil anak tangga (dilasi lingkaran, celah 0,000 m), tangan pakai IK dua ruas ke titik kontak.
- Cek contact sheet khusus **muka**: di versi awal Bimo membelakangi kamera di hampir semua momen akting (lift, kucing, kembang api). Tambah shot balasan; taruh kamera di sisi yang dilihat tokoh.
- Layar muka robot bisa bercerita tanpa kata: "5%", "LT 8", "?", "!", "1%", hati.
- Suara cuitan sintetis: tanh + nada tinggi terdengar pecah/melengking. Turunkan nada 20%, low-pass, tanpa saturasi. Gemini (`gemini-3.5-flash-lite`) bisa dipakai "mendengar" potongan mix: tanya emosi, ucapan, dan detik yang kekerasan.
- Suara Nenek: Gemini `gemini-3.1-flash-tts-preview`, voice `Gacrux`, 1 request; potong manual dari silencedetect.
- **Render dibagi ke 12 mesin GitHub Actions** (izin owner, `bimo-render.yml`, picu dengan `render.json`): 5.052 frame selesai ±40 menit, dibanding ±3 jam di satu container. Artifact GitHub **tidak bisa diunduh dari sesi** (blob.core.windows.net diblokir) → `bimo-collect.yml` menaruh klip di branch sementara (minta izin dulu). Sesi tidak bisa menghapus branch: minta owner yang hapus.
- `git ls-tree` dari subfolder cuma menampilkan isi subfolder itu: jalankan dari root repo.
- Topik selesai: Bimo Part 1 (paket untuk dirinya sendiri dari Nenek Sari). Ide Part 2: Bimo tinggal di rumah Nenek Sari.
- **Ganti video yang masih di antrean:** upload lagi dengan nama file yang sama. Kalau jadwalnya pernah diubah/ditahan (ada `"edited"`), D1 menolak salinan Git yang baru (`gp_db.py check` → BEDA). Setelah `post_all.sh`, simpan jamnya lewat `queue-edit.yml` dengan `edited` = sekarang, lalu `check` lagi.

## Kamar Tidur di Dasar Laut (Three.js 3D cerah, 114 dtk, 24 fps) — 23 Des 2026
- Format: "Gimana X dibangun?" versi 3D, tokoh baru **berang-berang tukang** (helm toska, rompi oranye), bukan Raka. Kode: `series/bangun-3d/` (baca README-nya).
- Owner kirim link Facebook (Fakta Semenit, 2,5 jt tayangan) dan minta **alurnya sama, yang dibangun beda**. Pola yang diambil: cara polos → gagal → solusi "ini namanya X" → masalah baru (5 putaran) → twist "ternyata dari hari pertama" → pertanyaan penutup. Naskah, tokoh, dan gambar dibuat sendiri.
- **Buka video Facebook:** butuh izin host `www.facebook.com` + satu host video (`video-….fbcdn.net`, lihat `browser_native_sd_url` di HTML halaman). Ambil HTML dulu, baru minta host video yang persis. Lalu contact sheet + STT per 37 dtk.
- `gemini_tts_batch.py` salah potong lagi (baris 1 = 13 dtk, baris 14 = 2 dtk) walau rekamannya lengkap. Cek kolom huruf/dtk (wajar 12–20); kalau aneh, potong manual **per frasa** dari silencedetect −36 dB / 0,09 dtk. Bonus: waktu per frasa langsung jadi waktu gambar + subtitle + SFX.
- STT lite bisa melewatkan satu baris di rekaman panjang (baris "balok seng" hilang dari transkrip padahal ada). Cek ulang per potongan sebelum bikin ulang suara.
- Rumus caustic air (joltz0r) wajib `mod(p, 2π) − 250`; tanpa itu nilainya selalu mentok 1 → pasir putih kebakar. Kalau pantulan air tidak kelihatan bentuknya, curigai ini dulu, bukan lampunya.
- Ganti `THREE.ShaderChunk.fog_*` sekali = semua material otomatis dapat kabut air, warna malam, dan caustic (waktu + malam dititipkan di `fog.near/far`).
- Kecepatan: MeshStandard + 1 bayangan 2048, langsung ke kanvas tanpa composer = ±1,1 dtk/frame sendirian, ±1,5 dtk/frame per worker dengan 4 worker.
- Subtitle di y 1345 menutup benda di bawah tengah: untuk close-up benda rendah (tiang), turunkan target kamera supaya bendanya naik ke y 700–1000.
- Tokoh yang rebahan: posisi grup = telapak kaki, jadi kepala ada ±1,4 unit di belakangnya. Selimut dibuat menggembung waktu ada orangnya.
- Topik selesai: kamar di dasar laut (balast, struktur lengkung, menara akses, ventilasi, anoda korban).

## Batch 10 video malam Natal (24 Des 2026) — pipeline `series/harian/`
- **10 video, 12 request TTS** (`gemini-3.1-flash-tts-preview`, sisanya `gemini-2.5-flash-preview-tts`): 1 request per video, 2 tokoh pakai multiSpeakerVoiceConfig, 4 tokoh = 2 request.
- Potong otomatis yang memberi bobot ke jeda panjang benar di 9 dari 10 video. Yang salah cuma dialog dengan tokoh yang ngomong jauh lebih lambat dari lawannya (sidang): betulkan lewat `ov.json`, jangan rekam ulang.
- STT `gemini-3.5-flash-lite` cuma 15 request/menit: gabung semua klip satu video (hening 2 detik di antaranya) jadi 1 request.
- **Angka koma sering salah ucap** ("44,7" terdengar "44,4", dua kali dicek). Tulis "hampir empat puluh lima" saja.
- Ide yang dikirim ke owner harus dihitung dari data, bukan kira-kira: waktu itu tertulis "3 dari 5 video teratas soal kucing", padahal cuma 2.
- Gaya baru yang jadi (jangan diulang dekat-dekat): siaran stadion vektor, rubber hose 1930-an, sablon resep retro, sketsa sidang kertas, gradasi lembut tanpa garis, koboi woodcut, stiker kawaii, city pop, rajutan (kanvas 120x214 dikuantisasi + overlay jahitan V), 3D Antartika.
- `obj.visible = kondisi || angka` di Three.js: angka 0 dianggap terlihat. Selalu `!!`.
- Encode x264 bareng render bikin dua-duanya macet: encode belakangan.
- Format & topik: kucing vs Bolt vs gajah (Tebak-tebakan), snooze (Mitos vs fakta), rumah Antartika (Gimana X dibangun?), kerupuk (Proses), sidang kucing jatuhin gelas (Kenapa), seukuran semut (Eksperimen), 3 benda jorok (Countdown), rapat kulkas mati listrik (Skit), jalan pulang berasa cepat (Dialog Raka), Santa ngebut (Eksperimen).
- **Teks puncak yang nempel di kata terakhir** (cap "MITOS!", "KRIUK!", "AIR!") cuma kelihatan 0,3–0,5 detik karena adegan ganti begitu kalimatnya habis. Isi `GAP` 0,8–1,1 detik di baris itu SEBELUM render, dan cek lembar 1 fps: kalau teks puncaknya nggak nongol di lembar, berarti kecepetan.
- `dengar.py` = tanya Gemini apa ucapan ketutup musik/efek (1 request per video). Ketemu musik Santa kekencangan.

## Batch 10 video Natal (25 Des 2026, dibuat 24 Des sore) — `series/harian/2026-12-25/`
- **Klaim populer bisa salah:** "madu 3.000 tahun di makam Mesir masih bisa dimakan" ternyata belum pernah terbukti (Wikipedia: Honey). Dibalik jadi twist "hoaks!" di videonya. Buka sumbernya dulu sebelum nulis naskah.
- Kungkang (sloth) beda dengan kukang (slow loris). Cek nama Indonesia hewan.
- `en.wikipedia.org/w/index.php?action=raw` kena 429 kalau 20 halaman sekaligus: kasih jeda 3 detik, file 3.352 byte = halaman error.
- Jangan jalankan dua proses `tts.py` untuk video yang sama: kuota 10/hari kebakar dobel. KeyError 'content' dari 3.1-flash-tts = coba lagi sekali atau pindah model.
- `at(baris, 'dua kata')` gagal kalau katanya kepotong antar potongan subtitle: jalankan `cekat.py` sebelum render.
- Film harus aman untuk `u` negatif (adegan mulai 0,12 dtk sebelum kalimatnya): `Math.max(0, u)` sebelum dipakai jadi indeks array. Still nggak ketahuan, render berhenti di tengah.
- Render sambil menggambar film berikutnya (`queue.sh`) memotong waktu total jauh.
- Facebook membatasi seringnya posting (code 368): 3 dari 8 Reel ditolak pada 24 Des. TikTok penuh setelah 5 draf.
- Gaya baru: kaca patri, manga hitam putih + satu warna, batik (kawung/parang), poster luar angkasa berbintik, papirus Mesir, boneka flanel, kuis TV VHS 90-an, gambar satu garis, low-poly 2D, 3D gurun.
- Format & topik: siapa paling lama nahan napas (Tebak-tebakan), kucing takut timun (Kenapa), rumah di gurun (Gimana X dibangun?), kopi (Proses), lompat ke Jupiter (Eksperimen), 3 makanan awet (Countdown), Pluto minta balik (Skit), mandi malam rematik (Mitos), lupa masa bayi (Kenapa), gerhana 2 Agustus 2027 (Dialog Raka).
- Gambar sederhana dari satu bentuk bisa kebaca benda lain (sendi putih + cincin = kloset). Cek still sambil nanya "ini kebaca apa tanpa teks?"; tulang = dua ujung membulat di dalam garis kulit + label.

## Batch 10 video 26 Des 2026 (dibuat 25 Des sore) — `series/harian/2026-12-26/` + `series/bangun-3d/venus/`
- **Cerita terkenal bisa nggak ada sumbernya:** kisah bandara Houston yang ngejauhin jalan ke bagasi biar komplain hilang nggak bisa diverifikasi (nggak ada pernyataan bandara, angkanya beda-beda). Nggak dipakai. Peluang "1 dari 3" cukup dari hitungan sederhana.
- Situs selain Wikipedia (NYT, NASA, Monash) keblokir di sesi ini; WebSearch cuma buat ngecek silang, dan itu harus dibilang ke owner.
- Satu dialog (otak vs Raka) salah potong total karena tokoh Otak ngomong lambat dan banyak jeda. Cetak daftar hening ≥ 0,28 dtk dari `cut.py` (`sil()`), cocokkan sama frasa naskah, isi `ov.json`. Rekam ulang nggak perlu.
- `arc()` radius negatif bikin render mutiara berhenti di tengah. Sekarang `common/lib.js` otomatis nge-nol-in radius negatif di `arc`/`ellipse`.
- Warna bocor: `RR(...)` ngubah `fillStyle`, jadi `fillRect` sesudahnya ikut warna jendela (gedung jadi kuning). Set `fillStyle` tepat sebelum `fillRect`.
- Subtitle bisa ngebocorin jawaban ("... kan? Salah!" muncul bareng). Potongan pendek digabung `build.py`; pecah manual di `timeline.json` + `data.js`, dan jangan jalankan `build.py` lagi untuk video itu.
- `gap.json` harus ada SEBELUM film masuk antrean render. Skrip gabungan yang error di tengah bikin render jalan pakai timeline lama: cek jumlah frame / 30 = durasi.
- Bagi garis-garis balon 3D per segitiga (warna dari titik tengahnya), bukan per titik; kalau per titik, tepinya bergerigi.
- `ed.py` (baru) = ganti teks persis satu kali per potongan lewat JSON, bilang mana yang nggak ketemu.
- Musik baru di `mix.py`: `gamelan` (pelog, buat wayang) dan `noir` (bas jalan + piano).
- Gaya baru: Bauhaus geometris, ukiyo-e (kucing + kipas), wayang kulit, jendela bidik kamera HP, art nouveau, peta langit tinta emas, game arcade 90-an, balon mengilap, film noir (cuma oranye/pink/merah yang berwarna), 3D Venus.
- Format & topik: hamil paling lama (Tebak-tebakan), foto Bulan pakai HP (Tips & trik), antrean sebelah lebih cepat (Kenapa), rumah di Venus (Gimana X dibangun?), mutiara (Proses), 3 hewan susah mati (Countdown), Bumi punya cincin (Eksperimen), otak muter aib jam 2 (Skit Raka), kipas angin nggak bikin dingin (Kenapa), hantu vs sains (Mitos vs fakta).
- 4 ide owner yang belum dicentang (bandara, angin dingin, hantu film horor, foto supermoon) dipakai semua di batch ini.

## Batch 10 video 27 Des 2026 (dibuat 26 Des sore) — `series/harian/2026-12-27/` + `series/bangun-3d/toilet/`
- **10 video = 10 request TTS** (`gemini-3.1-flash-tts-preview`), semuanya kepotong benar sekali jalan, tanpa rekam ulang.
- Font hiasan dites pakai HURUF BESAR + huruf kecil dulu: LilyScript nggak kebaca kalau kapital semua (diganti Lobster + Title Case). Font tulis tangan tipis (Gaegu) butuh teks dua lapis: opsi `two` di `subs()` (`common/lib.js`).
- Penutup yang ajakan like-nya bukan di baris terakhir (skit Senin): `CTA({line: 12})` di film DAN `cta=12` di `cues.py`, kalau nggak ikon dan bunyinya nyala di baris yang salah.
- Bentuk yang kebaca salah di still: kerang jadi burger, lipatan otak jadi bunga mawar. Betulkan sebelum render.
- 3D: tokoh yang ditaruh di x ±2 ke atas kepotong tepi layar vertikal. Taruh di ±1,3 dan mundurin kamera kalau wajahnya ketutup judul/chip.
- `wait` polos di bash ikut nunggu proses latar lain (TTS, render) sampai timeout: pakai subshell `( a & b & wait )`.
- `mix.py` butuh 3 argumen (`slug - -` = cuma audio). Encode x264 berbarengan sama render 3D bikin dua-duanya lambat: 3D dirender dulu.
- Musik `noir` lebih padat dari yang lain: kasih `g=.72`.
- Gaya baru: mosaik Romawi, Y2K/Frutiger Aero (pinguin), psychedelic 60-an, keramik biru putih, Memphis 80-an, ekspresionis Jerman, kertas tempel di papan gabus, gravir medis kuno, tinta kuas, 3D stasiun luar angkasa.
- Format & topik: umur paling panjang (Tebak-tebakan), es garam (Tips & trik), lagu nyangkut (Kenapa), toilet luar angkasa (Gimana X dibangun?), nata de coco (Proses), 3 buah paling awet (Countdown, dari pertanyaan penonton), nggak tidur 11 hari (Eksperimen), Senin protes (Skit), 10% otak (Mitos vs fakta), setahun berasa cepat (Dialog Raka vs Raka 2027).

## Batch 10 video 28 Des 2026 (dibuat 27 Des sore) — `series/harian/2026-12-28/` + `series/bangun-3d/banjir/`
- **Merge `main` dulu di awal tiap hari:** aturan bisa berubah semalam. Kali ini penutup wajib ditambah "follow", caption IG/FB ditutup ajakan follow, dan ide owner yang dipakai dicentang sama Claude.
- `CTA()` di `common/lib.js` dan `icon()` di `hud.js` sekarang 5 ikon (like, komen, share, follow, subscribe): `bg` butuh 5 warna, jarak 198 px. `mix.py` ikut bunyi di kata "follow".
- 10 video = 10 request TTS `gemini-3.1-flash-tts-preview`. Satu yang salah potong: kalimat pendek "Jangan! Ini mitos." (jeda di tengah lebih panjang dari jeda antar baris). Betulkan di `ov.json`.
- STT untuk dialog kadang balikin lebih banyak potongan dari jumlah barisnya (16 dari 14): isinya benar, cuma geser. Baca urutannya sebelum panik.
- Musik rag/bossa/uke/toy/stadium kepenuhan buat narasi padat: mulai dari `g=.7`, bukan 1.
- 3D: tokoh di atap ketutup judul. Kamera mundur 20% dan titik lihat naik ikut tinggi rumah. Air banjir warna coklat; hijau/teal gelap nyaru sama rumput.
- Topik uang/perusahaan (BBM, motor listrik bangkrut): netral, tanpa nyalahin siapa pun, "ajukan pailit" bukan "tutup", tulis bukan saran beli.
- Situs berita, Samsung, dan Climate-ADAPT keblokir: datanya cuma dari hasil pencarian, dan itu dibilang ke owner.
- Gaya baru: poster sirkus, lukisan gua, papan permainan, poster konstruktivis, kartu koleksi hologram, peta kontur, koran, sinetron, prangko, 3D kampung banjir.
- Format & topik: jantung paling ngebut (Tebak-tebakan), petir nyambar dua kali (Mitos vs fakta), harga BBM (Kenapa, ide owner), rumah ngambang (Gimana X dibangun?), ban aslinya putih (Proses), 3 kekuatan super kucing (Countdown), semua es mencair (Eksperimen), motor listrik bangkrut (Kenapa, ide owner), sinetron kaus kaki (Skit), kalender 2021 = 2027 (Dialog Raka vs Raka 2027).
- Kirim ke antrean satu-satu: dua `kirim.sh` barengan bikin R2 gagal di 2 video (nggak masuk antrean, tinggal diulang).
- Habis render ulang, cek jam file dan frame hasilnya sebelum antre: `fin.log` lama masih bilang True.

## Batch 10 video 29 Des 2026 (dibuat 28 Des sore) — `series/harian/2026-12-29/` + `series/bangun-3d/bandara/`
- TTS: `gemini-3.1-flash-tts-preview`, 10 naskah + 2 KeyError yang berhasil waktu diulang. Semua narasi kepotong benar tanpa `ov.json`.
- STT bisa salah dengar angka ("enam bulan" jadi "sebulan"): tanya lagi ke Gemini dengan pertanyaan khusus ("berapa bulan katanya?") sebelum rekam ulang.
- `g` musik .6–.72 dari awal = semua lolos `dengar.py` sekali jalan (suara lirih kayak ketindihan butuh .45).
- `cut.py`/`fin.sh` pakai font lebar (Gluten, Michroma, Sniglet): label ikon CTA `ts` 29–36 biar "Follow" dan "Subscribe" nggak dempet.
- Alis takut/sedih = ujung dalam NAIK; kebalik jadi marah. Salah dua kali (kaus kaki, ketindihan): cek tanda di still.
- Judul yang makan huruf besar dan gradasi emas butuh isi terang + garis gelap tebal kalau di belakangnya ada lampu sorot.
- Tokoh yang miring jauh (motor 65 derajat) keluar layar: titik putar taruh di x ±200, bukan di tengah.
- `enc.sh` sekarang nunggu tiap render di `renders.log`, jadi encode bisa mulai sambil render jalan.
- Jangan nulis "banyak yang nanya" kalau komentarnya cuma satu: cek `from` di idenya. Ketindihan harus dipotong dan dirender ulang.
- Still penutup wajib diambil pas subtitle DUA baris ("Jangan lupa like, / komen, share,"): podium & kasur baru ketahuan nabrak di lembar 1 fps. Benda paling bawah berhenti di y 1210.
- Jangan `import cut` buat ambil satu fungsi: seluruh pemotongan + STT ikut jalan.
- Gaya baru: enamel pin di kain denim, scratch art pelangi, sulaman di pemidangan, art deco malam penghargaan, op art hitam putih + oranye, futurisme balap, buku manual perabot, kapur pastel di kertas hitam, mainan balok kayu, 3D bandara di laut.
- Format & topik: gigi paling banyak (Tebak-tebakan), foto kembang api (Tips & trik), bandara Kansai (Gimana X dibangun?), sutra (Proses), 3 hewan pura-pura mati (Countdown), lubang hitam (Eksperimen), motor miring nggak jatuh (Kenapa, dari tren Moto3), kursi penuh baju (Skit), ketindihan (Mitos vs fakta, dari komentar), 2027 bilangan prima (Dialog Raka vs Raka 2027).

## Batch 10 video 30 Des 2026 (dibuat 29 Des sore) — `series/harian/2026-12-30/` + `series/bangun-3d/akuarium/`
- TTS: 10 request `gemini-3.1-flash-tts-preview`. Dialog libur salah potong di 2 jawaban pendek ("Enggak.", "Maret."): betulin lewat `ov.json`, daftar hening pakai `sil.py` (aman, nggak ngejalanin `cut.py`).
- Transkrip gabungan bisa kebalik urutannya (penemuan): cek satu potongan sendirian sebelum curiga salah potong.
- Ringkasan hasil pencarian bisa salah ngeraguin fakta: Isra Mikraj 26 Des 2027 dibilang keliru, padahal hitungan 18 hari libur cuma pas kalau dua-duanya dihitung. Hitung sendiri dulu.
- 3D: urutan irisan `loft()` harus dari x kecil ke besar; kebalik = warna punggung/perut dan cahayanya ketuker. Panah yang ngarah ke kamera cuma kelihatan titik: kamera pindah ke samping.
- Tangan ke atas di penutup nabrak label ikon (label selesai di y 530): kepala + tangan mulai di y 650 ke bawah. Lencana nomor jangan numpang di judul: taruh y 390-480.
- Tiang rambu dan kaki panggangan berhenti di y 1215, jangan nembus subtitle.
- `sed -i` ke skrip yang lagi jalan nggak ngaruh ke proses itu. Efek kaca pecah cukup .3.
- Render ulang 4 video karena baru kelihatan di lembar 1 fps: still per baris wajib termasuk baris penutup pas ikonnya udah keluar semua.
- Gaya baru: spidol papan tulis putih, spanduk pecel lele, poster gouache tropis, blueprint, game LCD jadul, dunia rambu jalan, tokoh kardus, lukisan bak truk, kalender sobek, 3D akuarium raksasa.
- Format & topik: lompat paling jago (Tebak-tebakan), bakar ayam (Tips & trik), akuarium hiu paus (Gimana X dibangun?), sagu (Proses, ide owner), 3 penemuan nggak sengaja (Countdown), nggak tidur sebulan (Eksperimen, dari komentar), bensin boros pas libur (Kenapa, ide owner), 2026 serah terima ke 2027 (Skit), kerokan (Mitos vs fakta), libur 2027 (Dialog Raka vs Raka 2027).

## Batch 10 video 31 Des 2026 (dibuat 30 Des sore) — `series/harian/2026-12-31/` + `series/bangun-3d/kembang-api/`
- TTS: 10 request `gemini-3.1-flash-tts-preview`, semua sekali jalan. Satu salah potong: kata terakhir hook ("Tebak!") kebawa ke baris berikutnya. Kalimat satu kata di ujung baris selalu dicek di STT.
- Hampir semua tema nyambung ke malam tahun baru. Jam terbit Bulan dihitung sendiri (`pip install ephem`): 1 Jan 2027 jam 00.18 di Jakarta, jadi bahan lelucon yang faktanya benar.
- Kembang api 3D: `THREE.Points` + shader additive, jejak 7 titik, bentuk (hati, bintang, senyum) dari rumus, bisa diputar lewat `ry`. Ringan: 1.422 frame 214 detik.
- Pola gagal yang lucu dan benar: hati gepeng dari samping jadi garis.
- Lencana nomor + judul: judul digeser ke x 600 dengan lebar maks 760. Tirai/bingkai samping maks 95 px, kalau lebih gambar dan ikon kepotong.
- Bola/planet besar yang turun ke zona bawah harus di-clip di y 1494.
- Ledakan (`gun`) di atas .6 kedengeran pecah; musik `wave` di narasi tenang cukup .45.
- Wikipedia cepat kena 429 kalau lebih dari ±4 halaman beruntun: jeda 7 detik, ulang yang ukurannya 3.352 byte.
- Facebook nahan posting (batas anti-spam) kalau 10 Reel sehari: 3 video 30 Des ketahan, tinggal diulang dari app beberapa jam kemudian.
- Pola garis asal di lingkaran bisa kebentuk simbol (bintang segi enam di bola): cek bentuk geometris di frame sebelum antre.
- Gaya baru: kertas seismograf, cat air, jeli madu mengilap, halaman paspor + stempel, layar CRT misi luar angkasa, X-ray bandara, teater boneka kertas, buku tulis + stabilo, papan jadwal split-flap, 3D kembang api malam.
- Format & topik: suara paling jauh/Krakatau (Tebak-tebakan), kucing takut kembang api (Tips & trik), kembang api bentuk hati (Gimana X dibangun?), madu (Proses), 3 tradisi tahun baru (Countdown), tahun baru di luar angkasa (Eksperimen), power bank di bagasi (Kenapa, dari tren), bulan vs kembang api (Skit), 21 hari jadi kebiasaan (Mitos vs fakta), 8.760 jam (Dialog Raka vs Raka 2027).

## Batch 10 video 1 Jan 2027 (dibuat 31 Des sore) — `series/harian/2027-01-01/` + `series/bangun-3d/rumah-mars/`
- TTS: 10 naskah `gemini-3.1-flash-tts-preview` (satu kena 429 per menit, berhasil diulang). Semua kepotong benar tanpa `ov.json`; transkrip gabungan `tanggal` cuma kebalik urutannya (cek satu potongan sendirian).
- Sinar/partikel terang pakai blending additive di langit cerah = kelihatan putih kayak hujan. Di siang hari pakai warna pekat biasa (`toneMapped: false`).
- Kubah dibuka seperempat depan (SphereGeometry `phiStart` + RingGeometry buat tepi potongan) = cara gampang nunjukin lapisan dinding dan isi rumah.
- Tokoh setengah badan yang ujung bawahnya datar kelihatan ngambang: tutup pakai meja (y 1222 ke bawah), sekaligus ngisi zona bawah.
- Hewan dari samping yang disederhanain gampang kebaca hewan lain (anak kucing jadi kelinci). Pakai tokoh kucing yang sama, dikecilin.
- Judul berwarna di atas kertas terang nggak usah garis tepi hitam; di atas sinar/garis: gambar judulnya SESUDAH sinarnya.
- Hiasan pojok bingkai makan tempat judul: di gaya kaleng, judul baris pertama maks 730 px.
- Hoaks kalender (5 Jumat, 5 Sabtu, 5 Minggu "823 tahun sekali") dan jumlah Jumat dihitung sendiri pakai `datetime`.
- Gaya baru: origami, kartu keselamatan pesawat, kaleng teh litografi, selimut perca, komik ligne claire, kue kering royal icing, ruang tunggu 70-an, bingo, linocut, 3D rumah es di Mars.
- Format & topik: terbang paling jauh (Tebak-tebakan), arus balik pantai (Tips & trik), rumah di Mars (Gimana X dibangun?), teh hijau vs hitam (Proses), tidur siang 2 jam (Eksperimen), 3 tanggal paling aneh (Countdown), kucing nguleni (Kenapa), ruang tunggu resolusi (Skit), 5 Jumat 823 tahun (Dialog Raka vs Raka 2027), wortel mata tajam (Mitos vs fakta).

## Batch 2 Jan 2027: 7 short + 1 video panjang (dibuat 1 Jan sore) — `series/harian/2027-01-02/` + `series/bangun-3d/rumah-gempa/`
- Target dibaca dari app: SHORT 7, PANJANG 1. Video panjang pertama di pipeline: 230 detik, 1920x1080, YouTube aja, tanpa `#shorts`, deskripsi pakai bab (0:00 …). Alatnya di `series/harian/2027-01-02/long/` (`lib16.js`, `st16.sh`, `mk16.sh`, `queue.sh`).
- **`queue.sh` yang udah jalan nggak ngikut editan**: patch landscape dibuat sesudah skripnya jalan, jadi film panjang ke-render tegak 1080x1920 (buang ±5 menit). Habis ubah `queue.sh`: matiin dan jalanin ulang. Sebelum gabung audio: `ffprobe` ukuran `silent.mp4`.
- Video panjang: narasi dibagi 2 request TTS, buffer `build.py` harus lebih panjang dari 200 detik (`SR*400`), `verify_short.py` pasti gagal di resolusi/durasi: cek manual durasi, LUFS, ukuran maks 95 MB.
- Satu dunia yang nyambung (lift turun terus, latar per lapisan digambar sekali ke kanvas lalu digeser) bikin 34 adegan kerasa satu film. Kotak angka kedalaman di kiri atas: judul mulai x ≥ 530, teks kanan berhenti di x 1740 karena ada meteran.
- `gp_db.api('POST','/app/ideas', …)`: `id` harus **teks** (`'1798…'`), bukan angka. Kalau angka, dijawab sukses tapi idenya nggak kecentang; cek lagi `done` sesudahnya.
- Efek `crunch` .5 di atas kata "hapus" kekerasan, cukup .28.
- `best_before`: hitung mundur hari ("37 hari lagi") = tanggal tayangnya sendiri; tema awal tahun 2–3 hari.
- Gaya baru: desktop OS 90-an, poster Swiss, ukiran kayu Jepara, magnet huruf kulkas, pulpen biru di kertas resep, kotak cahaya potongan kertas, 3D rumah gempa, penampang Bumi ala ensiklopedia (16:9).
- Format & topik: memori HP penuh WhatsApp (Tips & trik), rumah tahan gempa (Gimana X dibangun?), gravitasi ilang 5 detik (Eksperimen), kecap manis (Proses), ketagihan tebak kata (Kenapa, ide owner), dompet masuk IGD (Skit), puasa 37 hari lagi (Dialog Raka vs Raka 2027), PANJANG turun ke inti Bumi (Eksperimen).

## Batch 3 Jan 2027: 7 short + 1 video panjang (dibuat 2 Jan sore) — `series/harian/2027-01-03/` + `series/bangun-3d/menara-pisa/`
- **Cek 185 judul di `stats.json` dulu, bukan cuma `posted.json`**: Bumi paling dekat Matahari dan kaca dari pasir ternyata sudah pernah tayang sebelum ada catatan upload. Dua ide itu diganti sebelum naskah ditulis.
- Siluet tangan satu jari ke atas kebaca jari tengah (adegan gliserin, ketahuan di still). Kulit = pakai pipi/wajah, jangan tangan.
- Bab YouTube minimal 10 detik: sekarang `posts.py` langsung gagal kalau ada yang lebih pendek.
- Dialog: kata pendek di awal giliran ("Telat.", "Yah.") gampang nempel ke tokoh sebelumnya. Batasnya dibenerin di `ov.json` (nomor batas = nomor baris yang dimulai di detik itu). STT banyak klip sekaligus kadang cuma ngacak urutan: cek satu klip sendirian sebelum motong ulang.
- Video panjang: dunia geser ke samping (warna latar tiap panel dicampur di tepinya, jadi sambungannya nggak kelihatan) + pemandu yang jadi penunjuk waktunya sendiri (jam saku berkaki). Adegan lama dipudarkan ±0,8 detik supaya judulnya nggak numpuk sama pemandu.
- Encode sambil render jalan bikin dua-duanya lambat (4 inti). Lebih cepat: selesaikan render dulu, baru `fin.sh`.
- Wikipedia nolak ±10 halaman beruntun, tapi beres sendiri di putaran kedua: jalankan `get.sh` paling awal di belakang layar.
- Gaya baru: kartu remi, kertas bolong, krayon, gambar jari di cermin berembun, stiker glow in the dark, kotak bento, 3D Menara Pisa, mural museum (16:9).
- Format & topik: hidung paling canggih (Tebak-tebakan), Menara Pisa (Gimana X dibangun?), 3 lubang kecil (Countdown), sabun (Proses), ikan koki 3 detik (Mitos vs fakta), tas sekolah dan kasur (Skit), Februari 2027 kotak (Dialog Raka vs Raka 2027), PANJANG umur Bumi 24 jam (Eksperimen).
