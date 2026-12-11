---
name: shorts-animator
description: Produce a finished, upload-ready YouTube Short / TikTok / Reels video (vertical 9:16, 1080x1920) from a brief or a one-line idea — AI-generated animated scenes (3D cartoon or other styles) with a consistent character, voice-over narration, sound effects, background music and big burned-in subtitles, rendered to MP4 and checked before handing over. Use this whenever the user asks to make, produce or render a Short, Reel, TikTok, "video pendek", "video shorts", animated skit, comedy sketch video or narrated explainer clip, pastes a storyboard/scene-by-scene script with narration, or says things like "bikinin shorts lucu soal X" — even when they don't name tools or say "animation". Not for editing or trimming a video file the user already has.
---

# Shorts Animator

Turn a brief into a real video file: plan → generate assets → assemble → verify
→ deliver. The user wants the MP4, not a tutorial or a prompt pack, so drive all
the way to a playable file and only stop to ask when something is genuinely
theirs to decide (e.g. no generation service is available at all).

Two bundled scripts do the deterministic half so you don't rebuild it each time:

- `scripts/assemble_short.py manifest.json` — scenes + VO + SFX + music →
  1080x1920 MP4 with ducked music, -14 LUFS loudness and styled subtitles.
  Manifest format: `references/manifest.md`.
- `scripts/verify_short.py video.mp4 --min A --max B --sheet sheet.png` —
  hard checks (size, codec, duration, audio present, no black gaps, decodes)
  plus a contact sheet image you can look at.
- `scripts/synth_audio.py OUT_DIR` — offline SFX + comedy music fallback.

The generative half (images, clips, voice, SFX, music) uses the ElevenLabs
creative tools; read `references/generation.md` before the first generation —
it covers credits, consistency technique and model choices.

## 1. Check what you have

Find out quickly, don't install frameworks:
- ToolSearch `+Elevenlabs creative` for generation tools (image, video, speech,
  sfx, music). If that server is missing or failing, say so specifically.
- `ffmpeg`/`ffprobe` with libass (`ffmpeg -filters | grep -w ass`), Python 3
  with numpy for the fallback audio.

If no image/video generation is available, explain that exact limitation, then
still deliver the best video you can (e.g. user-supplied images, or a clearly
labelled animatic) rather than stopping at an explanation.

## 2. Plan the Short

Write `work/<slug>/plan.md` (and keep it short). Use the user's storyboard as
given — their scene split, narration lines and timings are the spec; don't
rewrite their jokes. If they gave only an idea, write 4–6 scenes yourself.

For each scene: time range, narration line (in the user's language), what we
see, camera move, character expression, SFX cues. Plus two fixed blocks reused
verbatim in every visual prompt:

- **Character bible** — face, hair, outfit + colours, body shape, eye style,
  render style. Consistency comes from repeating identical words and wiring the
  same reference image into every shot; paraphrasing per scene causes drift.
- **Set bible** — location layout, key props (their colour/model/contents),
  time of day, light colours.

Shorts-specific craft that matters:
- **Hook in second one**: the first frame already shows the situation and the
  first caption is on screen by ~0.2 s. No logo, no title card, no slow fade-in.
- **Cuts every 2–5 s**, each with a different framing (wide → close-up →
  POV inside the fridge → reaction).
- **Comedic timing**: leave ~0.4–0.8 s of silence after the punchline line
  before the end, put the reaction/sting in it, and end on the punchline image
  — no outro.
- If the joke is "nothing changed", make it literally identical: reuse the same
  plate (see generation.md).

## 3. Generate assets (see references/generation.md)

Order matters because each step feeds the next:
1. One flow (`creative_create_flow`) for everything.
2. Voice-over, one file per line → measure with ffprobe → set final scene
   durations (`vo_offset + vo_len + breathing room`), keep total in range.
3. Character reference → pin it.
4. Keyframe per scene from the reference (+ shared plates). Look at each one
   before spending on video.
5. Animate keyframes into clips (9:16, ≥ scene length, motion-only prompt).
6. SFX + music (generated, or `synth_audio.py` fallback).

Launch independent generations together and poll together. Never re-call a
generation to retry — it charges again; fix the cause first.

If a clip comes out broken (character changes, melted hands, wrong action),
you can: regenerate just that one clip with a corrected prompt, use a cleaner
portion via `clip_start`/`speed`, or fall back to the keyframe with a Ken Burns
move (`"image"` + `"motion"` in the manifest). Mention which scenes used which.

## 4. Assemble

Put files under `work/<slug>/` and write `work/<slug>/manifest.json`
(`references/manifest.md`). Output to the path the user named — default
`output/<slug>.mp4`. Mark one or two key words per caption with `*stars*` for
colour emphasis. Run:

```bash
python <skill>/scripts/assemble_short.py work/<slug>/manifest.json
```

Assembly is cheap (seconds), so iterate on timing, gains and captions freely.

## 5. Verify before saying it's done

```bash
python <skill>/scripts/verify_short.py output/<slug>.mp4 --min 20 --max 25 --sheet work/<slug>/sheet.png
```

All checks must pass. Then actually **look** at the contact sheet (Read the
PNG) and, for anything doubtful, extract full frames
(`ffmpeg -ss T -i video -frames:v 1 f.png`). Check: same character in every
shot, captions readable and not covering the face, no stray AI text, the
punchline shot lands. Listen-proxy: confirm VO lines don't overlap
(the assembler warns) and music is ducked (mean volume ~-15 to -20 dB).

## 6. Deliver

Report in the user's language, briefly:
- path of the final MP4, duration, resolution, file size;
- what was generated with what (models, voice name) and anything that fell
  back (synthesised SFX, Ken Burns stills) — be specific about limitations;
- a ready-to-paste YouTube title, short description and 3–5 hashtags
  (#shorts first).

If the project is a git repo, don't commit large media unless asked; keep
`work/` out of commits.
