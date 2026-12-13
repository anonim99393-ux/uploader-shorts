#!/usr/bin/env python3
"""Assemble a vertical YouTube Short from per-scene visuals, voice-over, SFX and music.

Usage:
    python assemble_short.py manifest.json

The manifest format is documented in references/manifest.md. In short: a list of
scenes (each with a video clip OR a still image, a duration, optional narration
text + voice-over file, optional SFX cues), plus optional background music.

What it does:
  1. Renders every scene to an identical 1080x1920 / 30 fps H.264 segment
     (clips are cover-cropped and looped/trimmed; stills get a Ken Burns move).
  2. Concatenates the segments with hard cuts.
  3. Builds the audio bed: VO placed per scene, SFX at absolute or scene-relative
     times, music looped + ducked under the VO with a sidechain compressor,
     everything loudness-normalised to about -14 LUFS (YouTube's target).
  4. Writes big, centred, outlined ASS subtitles timed to each VO line and burns
     them in.
  5. Muxes to MP4 (yuv420p, AAC 48 kHz, +faststart) ready for upload.

Only ffmpeg/ffprobe and the Python standard library are needed.
"""
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile

IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp", ".bmp"}


def run(cmd, quiet=True):
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        sys.stderr.write("\n".join(res.stderr.splitlines()[-30:]) + "\n")
        raise SystemExit(f"ffmpeg failed: {' '.join(cmd[:8])} ...")
    return res


def probe_duration(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=nw=1:nk=1", path], capture_output=True, text=True).stdout.strip()
    try:
        return float(out)
    except ValueError:
        return 0.0


def has_audio(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries",
         "stream=index", "-of", "csv=p=0", path], capture_output=True, text=True).stdout.strip()
    return bool(out)


# ---------------------------------------------------------------- video ----

def motion_filter(motion, w, h, fps, dur):
    """Ken Burns expression for a still image (input pre-scaled to 2x)."""
    frames = max(1, int(round(dur * fps)))
    zmax = 1.15
    step = (zmax - 1.0) / frames
    cx = "iw/2-(iw/zoom/2)"
    cy = "ih/2-(ih/zoom/2)"
    if motion == "zoom_out":
        z = f"if(eq(on,0),{zmax},max(zoom-{step:.6f},1.0))"
        x, y = cx, cy
    elif motion == "pan_left":
        z = "1.12"
        x = f"(iw-iw/zoom)*(1-on/{frames})"
        y = cy
    elif motion == "pan_right":
        z = "1.12"
        x = f"(iw-iw/zoom)*(on/{frames})"
        y = cy
    elif motion == "pan_up":
        z = "1.12"
        x = cx
        y = f"(ih-ih/zoom)*(1-on/{frames})"
    elif motion == "pan_down":
        z = "1.12"
        x = cx
        y = f"(ih-ih/zoom)*(on/{frames})"
    elif motion == "static":
        z, x, y = "1.0", "0", "0"
    else:  # zoom_in (default)
        z = f"min(zoom+{step:.6f},{zmax})"
        x, y = cx, cy
    return (f"scale={w*2}:{h*2}:force_original_aspect_ratio=increase,"
            f"crop={w*2}:{h*2},"
            f"zoompan=z='{z}':x='{x}':y='{y}':d=1:s={w}x{h}:fps={fps}")


def render_scene(scene, idx, cfg, work):
    w, h, fps = cfg["width"], cfg["height"], cfg["fps"]
    dur = float(scene["duration"])
    out = os.path.join(work, f"seg_{idx:02d}.mp4")
    src = scene.get("video") or scene.get("image")
    if not src or not os.path.exists(src):
        raise SystemExit(f"scene {scene.get('id', idx)}: visual not found: {src}")
    enc = ["-c:v", "libx264", "-preset", cfg.get("preset", "medium"), "-crf", str(cfg.get("crf", 18)),
           "-pix_fmt", "yuv420p", "-r", str(fps), "-an", "-t", f"{dur:.3f}"]
    is_image = os.path.splitext(src)[1].lower() in IMAGE_EXT
    if is_image:
        vf = motion_filter(scene.get("motion", "zoom_in"), w, h, fps, dur) + ",setsar=1,format=yuv420p"
        cmd = ["ffmpeg", "-y", "-loop", "1", "-framerate", str(fps), "-i", src, "-vf", vf] + enc + [out]
    else:
        trim_start = float(scene.get("clip_start", 0))
        speed = float(scene.get("speed", 1.0))
        vf = (f"scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},"
              f"setpts=(PTS-STARTPTS)/{speed},fps={fps},setsar=1,format=yuv420p")
        clip_len = probe_duration(src)
        # If the clip is shorter than the slot, hold the last frame instead of
        # looping (a visible jump back to frame 1 looks like a glitch).
        usable = (clip_len - trim_start) / speed if clip_len else dur
        if usable < dur - 0.05:
            vf += f",tpad=stop_mode=clone:stop_duration={dur - usable + 0.1:.3f}"
        cmd = ["ffmpeg", "-y", "-ss", f"{trim_start:.3f}", "-i", src, "-vf", vf] + enc + [out]
    run(cmd)
    return out


def concat_segments(segs, work):
    lst = os.path.join(work, "segments.txt")
    with open(lst, "w") as f:
        for s in segs:
            f.write(f"file '{os.path.abspath(s)}'\n")
    out = os.path.join(work, "video_concat.mp4")
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", out])
    return out


# ------------------------------------------------------------ subtitles ----

def ass_time(t):
    t = max(0.0, t)
    hh = int(t // 3600)
    mm = int((t % 3600) // 60)
    ss = t - hh * 3600 - mm * 60
    return f"{hh}:{mm:02d}:{ss:05.2f}"


def chunk_words(text, max_words, max_chars):
    words = text.split()
    chunks, cur = [], []
    for wd in words:
        trial = " ".join(cur + [wd])
        if cur and (len(cur) >= max_words or len(trial.replace("*", "")) > max_chars):
            chunks.append(" ".join(cur))
            cur = [wd]
        else:
            cur.append(wd)
        # break after sentence punctuation so captions follow the delivery
        if re.search(r"[.?!…]$", wd) and len(cur) >= 2:
            chunks.append(" ".join(cur))
            cur = []
    if cur:
        chunks.append(" ".join(cur))
    return chunks


def balance_stars(chunks):
    """A *multi word* highlight can be split across caption chunks; close it at
    the end of one chunk and reopen it in the next so no literal '*' shows."""
    out, open_ = [], False
    for c in chunks:
        if open_:
            c = "*" + c
        if c.count("*") % 2 == 1:
            c = c + "*"
            open_ = True
        else:
            open_ = False
        out.append(c.replace("**", ""))
    return out


def style_text(chunk, sub):
    hl = sub.get("highlight_color", "&H0000E5FF")  # ASS is &HAABBGGRR -> warm yellow
    out = re.sub(r"\*(.+?)\*", lambda m: "{\\c" + hl + "&}" + m.group(1) + "{\\r}", chunk)
    if sub.get("uppercase", True):
        # keep override tags intact while upper-casing the visible text
        parts = re.split(r"(\{[^}]*\})", out)
        out = "".join(p if p.startswith("{") else p.upper() for p in parts)
    pop = "{\\fscx85\\fscy85\\t(0,90,\\fscx105\\fscy105)\\t(90,160,\\fscx100\\fscy100)}"
    return pop + out


def build_ass(events, cfg, path):
    sub = cfg.get("subtitles", {})
    w, h = cfg["width"], cfg["height"]
    font = sub.get("font", "Inter Display")
    size = sub.get("size", 84)
    margin_v = sub.get("margin_v", 560)  # px from bottom; keeps clear of Shorts UI
    outline = sub.get("outline", 7)
    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {w}
PlayResY: {h}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,{font},{size},&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,-1,0,0,0,100,100,1,0,1,{outline},3,2,70,70,{margin_v},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    with open(path, "w", encoding="utf-8") as f:
        f.write(header)
        for st, en, txt in events:
            f.write(f"Dialogue: 0,{ass_time(st)},{ass_time(en)},Cap,,0,0,0,,{style_text(txt, sub)}\n")


def caption_events(scenes, cfg):
    """Split each scene's narration into short captions spread over its VO."""
    sub = cfg.get("subtitles", {})
    max_words = sub.get("max_words", 4)
    max_chars = sub.get("max_chars", 22)
    events = []
    for sc in scenes:
        if sc.get("captions"):  # explicit timings (scene-relative) win
            for c in sc["captions"]:
                events.append((sc["_start"] + c["start"], sc["_start"] + c["end"], c["text"]))
            continue
        text = sc.get("caption") or sc.get("narration")
        if not text:
            continue
        start = sc["_start"] + float(sc.get("vo_offset", 0.15))
        if sc.get("_vo_dur"):
            span = sc["_vo_dur"]
        else:
            span = max(0.8, float(sc["duration"]) - 0.3)
        span = min(span, sc["_start"] + sc["duration"] - start)
        # drop TTS direction tags like [sighs] / [laughs softly] from captions
        text = re.sub(r"\[[^\]]*\]", " ", text)
        text = re.sub(r"\s+", " ", text).strip()
        chunks = balance_stars(chunk_words(text, max_words, max_chars))
        weights = [max(1, len(c.replace("*", ""))) for c in chunks]
        total = float(sum(weights))
        t = start
        for c, wgt in zip(chunks, weights):
            d = span * wgt / total
            events.append((t, t + d - 0.02, c))
            t += d
    return events


# ---------------------------------------------------------------- audio ----

def build_audio(scenes, cfg, total, work):
    inputs, chains, vo_labels, fx_labels = [], [], [], []

    inputs_files = []

    def register(path, loop=False):
        if not os.path.exists(path):
            raise SystemExit(f"audio file not found: {path}")
        if loop:
            inputs.extend(["-stream_loop", "-1"])
        inputs.extend(["-i", path])
        inputs_files.append(path)
        return len(inputs_files) - 1

    fmt = "aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo"
    for sc in scenes:
        if sc.get("vo"):
            i = register(sc["vo"])
            at = sc["_start"] + float(sc.get("vo_offset", 0.15))
            gain = sc.get("vo_gain_db", 0)
            lab = f"vo{i}"
            chains.append(f"[{i}:a]{fmt},volume={gain}dB,adelay={int(at*1000)}:all=1[{lab}]")
            vo_labels.append(lab)
        for k, fx in enumerate(sc.get("sfx", [])):
            i = register(fx["file"])
            at = max(0.0, sc["_start"] + float(fx.get("at", 0)))  # negative = lead in before the cut
            lab = f"fx{i}"
            chains.append(f"[{i}:a]{fmt},volume={fx.get('gain_db', -4)}dB,adelay={int(at*1000)}:all=1[{lab}]")
            fx_labels.append(lab)
    for fx in cfg.get("sfx", []):  # global cues at absolute times
        i = register(fx["file"])
        lab = f"fx{i}"
        chains.append(f"[{i}:a]{fmt},volume={fx.get('gain_db', -4)}dB,adelay={int(float(fx['at'])*1000)}:all=1[{lab}]")
        fx_labels.append(lab)

    mix_inputs = []
    if vo_labels:
        chains.append("".join(f"[{l}]" for l in vo_labels) +
                      f"amix=inputs={len(vo_labels)}:normalize=0:duration=longest,apad,atrim=0:{total:.3f}[vobus]")
        chains.append("[vobus]asplit=2[vomain][vokey]")
        mix_inputs.append("[vomain]")
    if fx_labels:
        chains.append("".join(f"[{l}]" for l in fx_labels) +
                      f"amix=inputs={len(fx_labels)}:normalize=0:duration=longest,apad,atrim=0:{total:.3f}[fxbus]")
        mix_inputs.append("[fxbus]")
    music = cfg.get("music")
    if music and music.get("file"):
        i = register(music["file"], loop=True)
        fade = float(music.get("fade_out", 1.5))
        chain = (f"[{i}:a]{fmt},atrim=0:{total:.3f},asetpts=PTS-STARTPTS,"
                 f"volume={music.get('gain_db', -18)}dB,afade=t=in:d=0.3,"
                 f"afade=t=out:st={max(0, total - fade):.3f}:d={fade}")
        if vo_labels and music.get("duck", True):
            chains.append(chain + "[mus0]")
            chains.append("[mus0][vokey]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=350:makeup=1[musbus]")
        else:
            chains.append(chain + "[musbus]")
            if vo_labels:
                chains.append("[vokey]anullsink")
        mix_inputs.append("[musbus]")
    elif vo_labels:
        chains.append("[vokey]anullsink")

    out = os.path.join(work, "audio_mix.wav")
    if not mix_inputs:
        run(["ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", f"{total:.3f}", out])
        return out
    lufs = cfg.get("loudness_lufs", -14)
    chains.append("".join(mix_inputs) +
                  f"amix=inputs={len(mix_inputs)}:normalize=0:duration=longest,"
                  f"apad,atrim=0:{total:.3f},loudnorm=I={lufs}:TP=-1.5:LRA=11,aresample=48000[aout]")
    run(["ffmpeg", "-y"] + inputs + ["-filter_complex", ";".join(chains), "-map", "[aout]",
                                       "-ar", "48000", "-ac", "2", out])
    return out


# ----------------------------------------------------------------- main ----

def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    manifest_path = os.path.abspath(sys.argv[1])
    base = os.path.dirname(manifest_path)
    with open(manifest_path, encoding="utf-8") as f:
        cfg = json.load(f)
    cfg.setdefault("width", 1080)
    cfg.setdefault("height", 1920)
    cfg.setdefault("fps", 30)

    def absp(p):
        return p if (p is None or os.path.isabs(p)) else os.path.join(base, p)

    scenes = cfg["scenes"]
    t = 0.0
    for sc in scenes:
        for key in ("video", "image", "vo"):
            if sc.get(key):
                sc[key] = absp(sc[key])
        for fx in sc.get("sfx", []):
            fx["file"] = absp(fx["file"])
        if sc.get("vo"):
            sc["_vo_dur"] = probe_duration(sc["vo"])
            need = float(sc.get("vo_offset", 0.15)) + sc["_vo_dur"] + 0.2
            if need > float(sc["duration"]) + 0.01:
                print(f"WARN scene {sc.get('id')}: VO needs {need:.2f}s but scene is "
                      f"{sc['duration']}s; VO will spill into the next scene", file=sys.stderr)
        sc["_start"] = t
        t += float(sc["duration"])
    total = t
    for fx in cfg.get("sfx", []):
        fx["file"] = absp(fx["file"])
    if cfg.get("music", {}).get("file"):
        cfg["music"]["file"] = absp(cfg["music"]["file"])
    output = absp(cfg.get("output", "output/short.mp4"))
    os.makedirs(os.path.dirname(output), exist_ok=True)

    work = tempfile.mkdtemp(prefix="short_build_")
    try:
        print(f"Rendering {len(scenes)} scenes, total {total:.2f}s")
        segs = [render_scene(sc, i, cfg, work) for i, sc in enumerate(scenes)]
        video = concat_segments(segs, work)
        print("Mixing audio")
        audio = build_audio(scenes, cfg, total, work)
        vf = None
        if cfg.get("subtitles", {}).get("enabled", True):
            ass = os.path.join(work, "captions.ass")
            events = caption_events(scenes, cfg)
            build_ass(events, cfg, ass)
            keep = os.path.splitext(output)[0] + ".ass"
            shutil.copy(ass, keep)
            vf = f"ass={ass}"
            print(f"Burning {len(events)} subtitle events")
        cmd = ["ffmpeg", "-y", "-i", video, "-i", audio]
        if vf:
            cmd += ["-vf", vf]
        cmd += ["-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", cfg.get("preset", "medium"),
                "-crf", str(cfg.get("crf", 18)), "-pix_fmt", "yuv420p", "-r", str(cfg["fps"]),
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{total:.3f}",
                "-movflags", "+faststart", output]
        run(cmd)
        print(f"OK {output} ({probe_duration(output):.2f}s)")
    finally:
        if not cfg.get("keep_work"):
            shutil.rmtree(work, ignore_errors=True)
        else:
            print(f"work dir kept: {work}")


if __name__ == "__main__":
    main()
