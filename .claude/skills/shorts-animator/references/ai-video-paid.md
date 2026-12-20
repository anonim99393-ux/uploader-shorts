# PAID path: AI-generated images and video with ElevenLabs (only when the user explicitly asks)

> **Out of use since 20 Dec 2026:** the owner stopped using ElevenLabs and removed its connection, so this path is not
> available. Kept only as history.
>
> Not the default. The channel rule is: voice from Gemini, visuals from Lemo-Opuscar. Use this file only if the user explicitly asks for AI-generated 3D/realistic footage and accepts the cost (~15–20k credits per Short).

The ElevenLabs MCP server exposes image, video, speech, SFX and music models.
Load the tools with ToolSearch (`+Elevenlabs creative`) and read
`creative_get_guide` → `lipsync-or-combine` once if wiring nodes is new to you.

## Ground rules (these cost the user money)

- Every generation spends credits. **Never call a generate tool again to "retry"**
  — that starts and charges a second run. If something failed, read the error,
  change what caused it, and only then run again.
- Set `generations_count: 1` for video (fixed), speech (default is 2) and SFX;
  use 2 for the character reference so there is a choice.
- Measured costs (Dec 2026, real run of a 5-scene Short, 15.4k credits total):
  `kling-3-pro` clip with `generate_audio: false` ≈ 1,700 credits per 5 s
  (≈ 2,000 for 6 s; with audio on roughly double); images ≈ 600 each, ≈ 900
  with one reference wired in, ≈ 1,200 with two; VO/SFX/music are small.
  `bytedance-seedance-v2.5` (the tool's default video model) estimated ≈ 14,000
  per clip — avoid it unless asked. Call `account_get_usage` at the start
  (remaining = character_limit − character_count) and at the end, and report
  the difference; if the plan doesn't fit, propose fewer clips (Ken Burns
  stills for calm shots, or one clip reused across two scenes).
- `estimate_only` is a rough guide (it has been off by 2x both ways) and it
  still **adds a node to the flow** — reuse that node with
  `creative_run_flow_nodes` instead of creating a second one.
- Before the first video call, run it once with `estimate_only: true` and tell
  the user the approximate total (per-clip cost × number of scenes) in your
  progress note. A ~5-clip Short is the normal case and the brief asked for a
  finished video, so proceed unless the user said to check with them first.
- While waiting, do useful work between polls (download and measure finished
  files, write the manifest). If you need an idle wait and plain `sleep` is
  blocked, `timeout 60 tail -f /dev/null` works.
- Calls return immediately. Poll `creative_get_flow_run_status` with the
  `flow_id` + `session_ids`, waiting `poll_after_seconds` between polls.
  Launch independent generations (all VO lines, all keyframes, all clips)
  back-to-back first, then poll them together — far faster than one by one.

## One flow for everything

Call `creative_create_flow` first and pass its `flow_id` to every generation.
Nodes on different flows cannot be connected, and the reference image must be
connectable to every keyframe.

## Setting aspect ratio, duration and other model options

`creative_generate_image` / `creative_generate_video` take no aspect or duration
argument, and several models default to 16:9. For anything 9:16, create the
node with `creative_add_flow_node` passing `model_parameters` (check names with
`creative_get_model_schema` — e.g. `aspect_ratio: "9:16"`, and for Kling
`duration_secs`, `generate_audio: false`), wire `connect_from`, then start it
with `creative_run_flow_nodes`. Do this from the first image on; a 16:9
reference makes every later keyframe fight the crop.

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

Kling sometimes inserts its own cut or a camera drift inside one clip (and
may swap the action, e.g. opening the freezer instead of the fridge). Check
each clip for internal cuts before assembly:
`ffmpeg -i clip.mp4 -vf "select='gt(scene,0.3)',showinfo" -f null - 2>&1 | grep pts_time`
and use only the clean part via `clip_start` / `speed` / a shorter `duration`.

What fixed it in practice: start the prompt with "One single continuous shot,
locked camera exactly as in the start frame, no cuts", name the exact object
part ("the LARGE LOWER fridge door; the small top freezer door stays closed"),
and set Kling's `negative_prompt` (e.g. "camera cut, second angle, freezer door
opening, text"). To redo one scene, add a new video node wired to the same
keyframe node (find it with `creative_get_flow`) rather than regenerating the
keyframe, then swap the clip in the manifest and re-assemble.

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

The finished speech status result includes **per-word timings**; save them.
They give exact captions via the manifest's `captions` field — use them at least
for lines that start with an audio tag or a long pause, where proportional
auto-timing runs early.

Generate VO *before* fixing scene lengths: measure each file with ffprobe and
set `duration = vo_offset + vo_length + ~0.3–0.6 s` (a beat of silence after a
punchline helps the comedic timing), then re-check the total is in range.

## 5. SFX and music

`creative_generate_in_flow` with `node_type: "sfx"` (`eleven_text_to_sound_v3`)
for each cue: "refrigerator door opening with rubber seal pop and soft hum",
"fridge door closing soft thud", "three gulps drinking water", "cartoon sad
trombone wah-wah", etc. `node_type: "music"` (`eleven_music_v2_5`) for the bed:
"light playful comedy background music, pizzicato strings and ukulele,
instrumental, no vocals, 30 seconds, bouncy, ends cleanly". The prompt alone
does not make it instrumental: set the model's instrumental option through
`model_parameters` (look it up with `creative_get_model_schema`), otherwise you
may get vocals under the narrator.

If audio generation is unavailable or the user wants to save credits,
`scripts/synth_audio.py` synthesises door open/close, whoosh, boing, gulp, ding,
sad trombone and a comedy music loop offline. Say in the final report which
sounds are synthesised.

## 6. Download

When a run completes, the status result carries the output URLs (or use
`creative_get_generations`). Download each with `curl -L -o <file> <url>` into
the project's work folder (`work/<slug>/{vo,clips,keyframes,audio}/`) and check
it with `ffprobe` before using it.
