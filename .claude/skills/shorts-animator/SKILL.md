---
name: shorts-animator
description: Produce a finished, upload-ready YouTube Short / TikTok / Reels video (vertical 9:16, 1080x1920) from a brief or a one-line idea, the low-cost way — animation made in code with the Lemo-Opuscar style library (99 styles to choose from), narration via Gemini text-to-speech, speech-to-text check, music, SFX and big subtitles — then verified and handed over with a YouTube title, description and tags. Use this whenever the user asks to make, produce or render a Short, Reel, TikTok, "video pendek", "video shorts", animated explainer or skit, science/space fact video, pastes a storyboard/scene-by-scene script with narration, or says things like "bikinin shorts soal X" — even when they don't name tools or say "animation". Not for editing or trimming a video file the user already has.
---

# Shorts Animator

Turn a brief into a real, upload-ready MP4 — and do it cheaply. The user runs a
small channel on a monthly credit budget, so this skill follows three rules
they set:

1. **Learn from mistakes, never repeat them.** Read `references/lessons.md`
   before you start. When something goes wrong, fix the cause, and at the end
   append the lesson to that file (what happened → what to do instead).
2. **Voice and speech check use Gemini** (owner rule since 17 Dec 2026; ElevenLabs is
   being cancelled). No paid AI image, video, music or SFX generation, ElevenLabs or
   other. (Those cost 10–100x more; one Short made with AI video cost ~18,000
   credits, the voice in it 128.)
3. **The animation comes from Lemo-Opuscar** — a library of 99 film styles made
   entirely in code (0 credits). The user picks the style.

The AI-video route still exists in `references/ai-video-paid.md`, but use it
only if the user explicitly asks for AI-generated footage and accepts the cost.

Drive all the way to a playable file; the user wants the MP4, not a tutorial.

## 1. Plan (before anything that costs credits)

- Read `references/lessons.md`.
- Write `work/<slug>/plan.md`: 4–7 beats with narration (user's language),
  what we see, timing; target 20–45 s unless the user says otherwise. If the
  user gave a storyboard, it is the spec — don't rewrite their lines.
- Shorts craft: the **hook is on screen in second one** (no logo, no title
  card, first caption by ~0.2 s); something changes every 2–4 s; land the
  payoff, then **always close with a come-back line** (3–5 s, the last line of
  the narration and on screen): a reason to return plus the channel name, tied
  to the topic — e.g. "Mau tahu fenomena langit berikutnya? Follow Gabut
  Produktif, biar nggak ketinggalan!". Vary the wording per video; never a
  long generic outro or a begging tone. **Owner rule (overrides the above):**
  right after the come-back line, end with "Jangan lupa like, komen, share,
  dan subscribe!" (voice + on screen with like/comment/share/bell icons, ~2–3 s),
  so the ending is: CTA to Gabut Produktif → like/komen/share/subscribe. For explainers, a concrete
  number or a date in the hook works ("Catat 23–24 Desember!").
- **Style — you choose it.** The user wants you to pick the Lemo-Opuscar style
  that makes *this* video most eye-catching, not to ask them. Choose by topic
  and mood: bright contrast and strong motion beat subtle looks on a phone
  feed (e.g. space/science: Firefly Pointillism, Neon Tubes, Flat Scale Zoom
  Explainer, Sci-fi Hologram HUD, Colored-Pencil Science Illustration; comedy
  skits: Mid-century Cartoon, Sci-Fi Sitcom Toon, Rubber Hose, 80s Cel Anime).
  Vary styles between videos so the channel doesn't look repetitive, avoid
  styles marked ✦ (they need an image generator), and say in one line which
  style you chose and why. Only if the user names a style, use theirs.
  Ask only what you truly can't decide, in **one** message, then go.

## 2. Voice — Gemini TTS (default since 2026-12-17; ElevenLabs credit ran out)

Use `python3 tools/gemini_tts.py "<line>" work/<slug>/vo/NN.wav --voice Puck [--style "<English tone>"] [--model M]`
(Raka = Puck, Raka 2027 = Orus; a style must be English or it gets spoken, and
`gemini-3.8-flash-tts` speaks any style aloud, so give that model `--style ""`;
~10 requests a day per model, see CLAUDE.md for the other models),
then check each line with `tools/gemini_stt.py` (no word timings: time captions
from each line's measured duration). The ElevenLabs steps below apply only if
the owner says ElevenLabs has credit again.


- `creative_list_voices`; reuse the channel's narrator from lessons.md when it
  fits (consistency builds recognition); say which voice you used.
- One file per line, `generations_count: 1`, model `eleven_v4` (tags like
  `[excited]`, `[whispers]` sparingly). Numbers spelled as spoken.
- `account_get_usage` before the first call and after the last; report the
  difference.
- Download to `work/<slug>/vo/`, measure each with ffprobe. These durations
  set the timeline for the animation.

Tanpa STT ElevenLabs, timing subtitle diambil dari durasi tiap file Gemini.

## 3. Check — Gemini STT (`tools/gemini_stt.py`); ElevenLabs STT only if the owner says so

Make all TTS lines on one flow (`creative_create_flow` first), then run
`creative_transcribe_audio` with `connect_from` the TTS node(s) on that same
flow — no upload needed (~100–150 credits). Compare with the script; regenerate only a line that
is actually wrong. Keep the word timings — they make captions exact.

## 4. Animation — Lemo-Opuscar

Invoke the `lemo-opuscar:lemo-opuscar` skill (Skill tool) and follow it, with
these settings decided by this skill so it doesn't re-ask:

- Project folder `work/<slug>/film/`; style = the one chosen in step 1.
- **Vertical:** pass `--size 1080x1920` to every render tool and lay pages out
  from `innerWidth × innerHeight`; 30 fps unless the style says otherwise.
- **Voice is user-provided:** the ElevenLabs lines from step 2 are "their own
  voice recording" (library DIRECTOR.md) — use them as they are, with the STT
  word timings; don't install or use the library's TTS.
- Music and SFX: the library's own score/foley tools (local, free), or this
  skill's `scripts/synth_audio.py`. Never ElevenLabs music/SFX.
- Captions: big, high-contrast, in the user's language, kept clear of the
  bottom ~25% of the frame (YouTube's Shorts UI covers it) and off faces/key
  action. Use the style's caption design if it has one.

If the library's render or mix path fails here (e.g. it wants ffmpeg 7+ and
the machine has 6.x), keep the rendered picture and finish with this skill's
assembler: render the animation silent, then `scripts/assemble_short.py` adds
VO, SFX, music ducking, -14 LUFS loudness and captions (`references/manifest.md`;
one scene with the whole picture is fine). Say what fell back.

## 5. Verify before saying it's done

```bash
python <skill>/scripts/verify_short.py output/<slug>.mp4 --min 15 --max 60 --sheet work/<slug>/sheet.png
```

All checks must pass. Then **look** at the contact sheet (Read the PNG) and a
few full frames: hook visible in frame 1, captions readable and not in the
bottom UI zone, nothing cut off by the 9:16 frame, no glitches. Re-render is
free — fix and re-render rather than ship a flaw.

## 6. Deliver

In the user's language, briefly:
- path of the MP4 (send it with the file tool too), duration, size;
- style used, voice used, **credits spent** (before/after);
- anything that fell back or didn't work, specifically;
- ready-to-paste YouTube **title**, **description** (with hashtags, #shorts
  first) and **tags** (comma-separated, no `#`), the TikTok **caption** (with
  hashtags) and each **pinned comment** — every one in its own code block, so
  the user can copy it with one tap on the phone. Never as plain text: the user
  had to ask for the boxes again.

Send to the owner's phone automatically: once the Telegram bot is set up
(secret `TELEGRAM_BOT_TOKEN`, workflow `telegram-send.yml` on main), run
`sh tools/telegram_queue.sh output/<name>.mp4 caption.txt text.txt` without
being asked. caption.txt holds the TikTok caption and text.txt holds the YouTube
title, description and tags. With Telegram's "Save to Gallery" on, the video
reaches the gallery. If the run fails, give the reason; the file tool copy still
stands.

Then append new lessons to `references/lessons.md`. Keep `work/` and
`output/` out of git commits (large media) unless the user asks.
