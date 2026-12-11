# Generating the assets with the ElevenLabs creative tools

The ElevenLabs MCP server exposes image, video, speech, SFX and music models.
Load the tools with ToolSearch (`+Elevenlabs creative`) and read
`creative_get_guide` → `lipsync-or-combine` once if wiring nodes is new to you.

## Ground rules (these cost the user money)

- Every generation spends credits. **Never call a generate tool again to "retry"**
  — that starts and charges a second run. If something failed, read the error,
  change what caused it, and only then run again.
- Set `generations_count: 1` for video (fixed), speech (default is 2) and SFX;
  use 2 for the character reference so there is a choice.
- Video dominates the bill and prices differ ~3x between models. Measured
  (Dec 2026, one ~5 s clip): `kling-3-pro` ≈ 5,100 credits, `bytedance-seedance-v2-fast`
  ≈ 7,300, `bytedance-seedance-v2.5` (the tool's default!) ≈ 14,000. Prefer
  `kling-3-pro` unless the user names a model. Call `account_get_usage` once
  (remaining = character_limit − character_count) and make sure the whole plan
  fits; if it doesn't, say so and propose fewer clips (reuse one clip across
  two scenes, or Ken Burns stills for the calmer shots).
- Before the first video call, run it once with `estimate_only: true` and tell
  the user the approximate total (per-clip cost × number of scenes) in your
  progress note. A ~5-clip Short is the normal case and the brief asked for a
  finished video, so proceed unless the user said to check with them first.
- Calls return immediately. Poll `creative_get_flow_run_status` with the
  `flow_id` + `session_ids`, waiting `poll_after_seconds` between polls.
  Launch independent generations (all VO lines, all keyframes, all clips)
  back-to-back first, then poll them together — far faster than one by one.

## One flow for everything

Call `creative_create_flow` first and pass its `flow_id` to every generation.
Nodes on different flows cannot be connected, and the reference image must be
connectable to every keyframe.

## 1. Character reference (consistency anchor)

Write a **character bible** — one fixed paragraph describing face, hair,
clothes, body, colours, style — and paste it verbatim into every visual prompt.
Paraphrasing it per scene is how characters drift.

Generate a reference: full body + face, neutral pose, plain background, the
target style (e.g. "high-quality cinematic 3D cartoon, Pixar-like rendering,
soft global illumination"), 9:16. `gemini-3-pro-image` is good at holding a
character across shots; `gpt-image-2.5-sunburst` is the default for
reference-driven edits. Look at the result; pin the chosen variation with
`creative_add_flow_asset_node` (pass its `generation_id`) so later nodes can
`connect_from` it.

## 2. Scene keyframes

For each scene, generate one 9:16 keyframe with `connect_from: [<reference node>]`
and a prompt = character bible + set description + the scene's action/pose,
expression, camera framing, lighting. Keep the **set bible** (kitchen layout,
fridge model/colour, what is on the shelves, time of day, light colours) fixed
across prompts too.

When the joke depends on something *staying the same* (e.g. the fridge contents
on the second look), generate that plate once and reuse it — feed the same
interior keyframe into both shots — rather than hoping two generations match.

Check every keyframe before animating it: wrong outfit colour, extra fingers,
garbled text on packaging, wrong aspect. Fixing a still is cheap; fixing a clip
is not.

## 3. Animate keyframes into clips

Image-to-video: `creative_generate_video` with `connect_from: [<keyframe node>]`.
Use `kling-3-pro` (strong character consistency, up to 15 s, cheapest of the
good ones); `bytedance-seedance-v2.5` has good motion but costs ~3x. Read `creative_get_model_guide`
for the chosen model once, and `creative_get_model_schema` before setting
duration/aspect via `creative_update_node` — ask for 9:16 and a duration
≥ the scene length (the assembler trims; it can only freeze-frame if short).

Prompt the **motion and camera**, not the look (the keyframe carries the look):
"he walks to the fridge and pulls the door open, cold light spills onto his
face, slow push-in, smooth natural motion". Add: "no text, no captions, no
dialogue". Clip audio is discarded in assembly.

## 4. Voice-over

`creative_list_voices` → pick a voice that fits (young, male, casual, works in
the narration language); say which one you picked. Use `eleven_v4` (supports
inline tags like `[sighs]`, `[laughs softly]` — use them sparingly where the
script's humour needs them) or `eleven_multilingual_v2`. Generate **one file
per scene line**, `generations_count: 1`, so each line can be placed exactly on
its scene. Write numbers and slang the way they are spoken.

Generate VO *before* fixing scene lengths: measure each file with ffprobe and
set `duration = vo_offset + vo_length + ~0.3–0.6 s` (a beat of silence after a
punchline helps the comedic timing), then re-check the total is in range.

## 5. SFX and music

`creative_generate_in_flow` with `node_type: "sfx"` (`eleven_text_to_sound_v3`)
for each cue: "refrigerator door opening with rubber seal pop and soft hum",
"fridge door closing soft thud", "three gulps drinking water", "cartoon sad
trombone wah-wah", etc. `node_type: "music"` (`eleven_music_v2_5`) for the bed:
"light playful comedy background music, pizzicato strings and ukulele,
instrumental, no vocals, 30 seconds, bouncy, ends cleanly".

If audio generation is unavailable or the user wants to save credits,
`scripts/synth_audio.py` synthesises door open/close, whoosh, boing, gulp, ding,
sad trombone and a comedy music loop offline. Say in the final report which
sounds are synthesised.

## 6. Download

When a run completes, the status result carries the output URLs (or use
`creative_get_generations`). Download each with `curl -L -o <file> <url>` into
the project's work folder (`work/<slug>/{vo,clips,keyframes,audio}/`) and check
it with `ffprobe` before using it.
