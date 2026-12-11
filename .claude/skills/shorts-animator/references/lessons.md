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
