# assemble_short.py manifest

Paths are relative to the manifest file. Scenes play in order with hard cuts;
each scene's start time is the sum of the durations before it.

```json
{
  "output": "output/buka-kulkas-shorts.mp4",
  "width": 1080, "height": 1920, "fps": 30,
  "crf": 18, "preset": "medium",
  "loudness_lufs": -14,
  "music": {"file": "audio/music.mp3", "gain_db": -18, "duck": true, "fade_out": 1.5},
  "subtitles": {
    "enabled": true, "font": "Inter Display", "size": 84,
    "margin_v": 560, "max_words": 4, "max_chars": 22,
    "uppercase": true, "highlight_color": "&H0000E5FF"
  },
  "sfx": [{"file": "audio/sting.mp3", "at": 22.4, "gain_db": -3}],
  "scenes": [
    {
      "id": 1,
      "duration": 4.0,
      "video": "clips/s1.mp4",
      "clip_start": 0.0, "speed": 1.0,
      "narration": "Pernah nggak sih, buka *kulkas* padahal nggak tahu mau cari apa?",
      "vo": "vo/s1.mp3", "vo_offset": 0.15, "vo_gain_db": 0,
      "sfx": [{"file": "audio/door_open.mp3", "at": 1.2, "gain_db": -4}]
    },
    {
      "id": 2,
      "duration": 5.0,
      "image": "keyframes/s2.png",
      "motion": "zoom_in",
      "narration": "Dilihat-lihat... nggak ada yang menarik.",
      "vo": "vo/s2.mp3"
    }
  ]
}
```

## Scene fields

| field | meaning |
|---|---|
| `duration` | seconds this scene occupies (required) |
| `video` | clip to use; cover-cropped to 9:16, trimmed, last frame held if short. Its own audio is dropped. |
| `image` | still to animate with a Ken Burns move instead of a clip |
| `motion` | for `image`: `zoom_in` (default), `zoom_out`, `pan_left`, `pan_right`, `pan_up`, `pan_down`, `static` |
| `clip_start`, `speed` | skip into the clip / speed it up (1.2 tightens slow AI motion) |
| `narration` | caption text; wrap words in `*stars*` to colour them (safe across caption breaks); `[audio tags]` are stripped from captions |
| `caption` | caption text if different from what is spoken |
| `captions` | explicit `[{"start","end","text"}]`, scene-relative, overrides auto-chunking (use with word timings from a transcription) |
| `vo`, `vo_offset`, `vo_gain_db` | voice-over file, delay from scene start, gain |
| `sfx` | cues `{"file","at","gain_db"}`, `at` relative to scene start (negative = starts before the cut, e.g. a whoosh leading in) |

Top-level `sfx` cues use absolute times (useful for a sting that straddles a cut).

## Behaviour worth knowing

- Captions are chunked to ≤`max_words` words / ≤`max_chars` characters and spread
  over the measured VO length in proportion to characters, so they track speech
  closely enough without word timings. A `.ass` copy is written next to the MP4.
- The script warns when a VO line is longer than its scene; fix it by
  lengthening the scene, not by letting it spill (captions get cut off).
- Music is looped to length, sidechain-ducked under the VO bus, faded out, and
  the final mix is loudness-normalised (`loudnorm`, -14 LUFS, -1.5 dBTP).
- End tag / button shot: extract a frame (`ffmpeg -sseof -0.1 -i clip.mp4 -frames:v 1 end.png`),
  optionally darken it, and add it as a short `image` scene with `motion: static`
  — useful when no clip shows the final action (e.g. the door closing).
- `keep_work: true` keeps the temp folder with per-scene segments for debugging.
