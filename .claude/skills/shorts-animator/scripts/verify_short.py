#!/usr/bin/env python3
"""Check that a rendered Short is upload-ready and make a contact sheet to look at.

Usage:
    python verify_short.py video.mp4 [--min 20] [--max 25] [--sheet sheet.png] [--frames 10]

Checks (exit code 1 if any hard check fails):
  - 9:16 at 1080x1920, H.264 yuv420p, ~30 fps
  - duration within [--min, --max]
  - AAC audio stream present and not silent (mean volume > -35 dB)
  - no long black stretches (> 0.5 s)
  - file decodes end-to-end without errors

It also writes a contact sheet (a grid of evenly spaced frames, subtitles
included) so the agent can actually look at the result with an image viewer
before declaring it finished.
"""
import argparse
import json
import re
import subprocess
import sys


def sh(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--min", type=float, default=15.0)
    ap.add_argument("--max", type=float, default=60.0)
    ap.add_argument("--width", type=int, default=1080)
    ap.add_argument("--height", type=int, default=1920)
    ap.add_argument("--sheet", default=None)
    ap.add_argument("--frames", type=int, default=10)
    a = ap.parse_args()

    info = json.loads(sh(["ffprobe", "-v", "error", "-print_format", "json",
                          "-show_format", "-show_streams", a.video]).stdout or "{}")
    if not info:
        print(json.dumps({"ok": False, "error": "ffprobe could not read file"}))
        sys.exit(1)
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    au = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    dur = float(info["format"]["duration"])
    checks = {}
    checks["resolution"] = bool(v) and v["width"] == a.width and v["height"] == a.height
    checks["codec_h264_yuv420p"] = bool(v) and v["codec_name"] == "h264" and v.get("pix_fmt") == "yuv420p"
    if v:
        num, den = v["avg_frame_rate"].split("/")
        fps = float(num) / float(den) if float(den) else 0
    else:
        fps = 0
    checks["fps_24_to_60"] = 23.9 <= fps <= 60.1
    checks["duration_in_range"] = a.min <= dur <= a.max
    checks["audio_aac"] = bool(au) and au["codec_name"] == "aac"

    vol = sh(["ffmpeg", "-hide_banner", "-i", a.video, "-map", "0:a?", "-af", "volumedetect", "-f", "null", "-"]).stderr
    m = re.search(r"mean_volume: (-?[\d.]+) dB", vol)
    mean_vol = float(m.group(1)) if m else -99.0
    checks["audio_not_silent"] = mean_vol > -35

    bd = sh(["ffmpeg", "-hide_banner", "-i", a.video, "-vf", "blackdetect=d=0.5:pix_th=0.08",
             "-an", "-f", "null", "-"]).stderr
    blacks = re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", bd)
    checks["no_black_gaps"] = len(blacks) == 0

    dec = sh(["ffmpeg", "-v", "error", "-i", a.video, "-f", "null", "-"]).stderr.strip()
    checks["decodes_cleanly"] = dec == ""

    report = {
        "ok": all(checks.values()),
        "duration": round(dur, 2),
        "fps": round(fps, 2),
        "size": f"{v['width']}x{v['height']}" if v else None,
        "mean_volume_db": mean_vol,
        "black_segments": blacks,
        "checks": checks,
    }

    if a.sheet:
        n = max(2, a.frames)
        cols = 5 if n > 6 else n
        rows = math_ceil(n / cols)
        fps_expr = f"{n}/{dur:.3f}"
        r = sh(["ffmpeg", "-y", "-hide_banner", "-v", "error", "-i", a.video, "-vf",
                f"fps={fps_expr},scale=270:480,drawtext=text='%{{pts\\:hms}}':x=8:y=8:fontsize=22:"
                f"fontcolor=white:box=1:boxcolor=black@0.6,tile={cols}x{rows}:padding=6:color=0x222222",
                "-frames:v", "1", a.sheet])
        report["sheet"] = a.sheet if r.returncode == 0 else f"failed: {r.stderr[-300:]}"

    print(json.dumps(report, indent=2))
    sys.exit(0 if report["ok"] else 1)


def math_ceil(x):
    return int(-(-x // 1))


if __name__ == "__main__":
    main()
