#!/bin/sh
# Post a finished video to YouTube, TikTok and Instagram in one go, then get one Telegram report with the links.
#   sh tools/post_all.sh output/some-video.mp4 post.json [platforms]
# post.json (each platform key is optional; a platform without one is skipped):
#   {"youtube":   {"title": "..." (#shorts added for videos up to 3 min; none for longer ones), "description": "#shorts ...", "tags": ["..."], "privacy": "public", "publish_at": "ISO time, or \"auto\", optional"},
#   publish_at "auto": YouTube gets the next free slot (90 min after the last YouTube video, 07:00-22:00 WIB, a few random minutes);
#   TikTok and Instagram still post right away. The chosen time is written back into post.json and the Telegram report.
#    "tiktok":    {"caption": "..."},
#    "instagram": {"caption": "..."},
#    "pins":      {"youtube": "...", "tiktok": "...", "instagram": "..."},   <- sent to Telegram to paste (no API pins comments)
#    "telegram":  true}                                                       <- also send the video file itself to Telegram
# platforms: all (default) or e.g. "instagram" / "youtube,tiktok" to run only those (e.g. to retry one that failed).
# Anti-dobel: a video already posted to a platform (same file content, any name) is refused; FORCE=1 posts it anyway.
# NO_RUN=1: only queue it. REF: the branch whose workflow runs (default: current branch if on origin, else main).
set -e
F="$1"; J="$2"; PL="${3:-all}"
[ -f "$F" ] && [ -f "$J" ] || { echo "usage: $0 video.mp4 post.json [platforms]" >&2; exit 1; }
R=${REPO:-anonim99393-ux/uploader-shorts}; N=$(basename "$F")
case "$N" in *[!A-Za-z0-9._-]*) echo "rename the file: letters, digits, . _ - only" >&2; exit 1;; esac
[ "$(wc -c < "$F")" -le 99000000 ] || { echo "over ~95 MB: too big for the GitHub queue" >&2; exit 1; }
python3 - "$J" "$F" "$(dirname "$0")" <<'EOF'
import json, os, sys
d = json.load(open(sys.argv[1]))
bad = [k for k in d if k not in ('youtube', 'tiktok', 'instagram', 'pins', 'telegram')]
if bad: sys.exit(f'unknown keys in post.json: {bad}')
y = d.get('youtube') or {}
for k in ('title', 'description'):
    if any(c in str(y.get(k, '')) for c in '<>'): sys.exit(f'youtube {k} has < or >: YouTube refuses them, write it in words')
if 'youtube' in d and not y.get('title'): sys.exit('youtube.title is empty')
sys.path.insert(0, sys.argv[3])
import mp4info
short = mp4info.is_short(sys.argv[2])
t = str(y.get('title', ''))
if short and '#shorts' not in t.lower(): t += ' #shorts'
if not short and '#shorts' in (t + str(y.get('description', ''))).lower():
    print('note: video is over 3 minutes (not a Short): #shorts will be taken out of the YouTube title and description')
if len(t) > 100: sys.exit(f'youtube.title with #shorts is {len(t)} characters; YouTube allows 100')
for k in ('tiktok', 'instagram'):
    if k in d and len((d[k] or {}).get('caption', '')) > 2200: sys.exit(f'{k}.caption is over 2200 characters')
print('post.json ok:', ', '.join(k for k in ('youtube', 'tiktok', 'instagram') if k in d))
EOF
# Anti-double-upload: refuse a platform this very video (same content, any name) was already posted to. FORCE=1 overrides.
LOG=$(mktemp); { git fetch -q --depth 1 origin post-log && git show FETCH_HEAD:posted.json; } > "$LOG" 2>/dev/null || echo '[]' > "$LOG"
BLOB=$(git hash-object "$F"); DUP=""
for P in $(python3 -c "import json,sys; print(' '.join(k for k in ('youtube','tiktok','instagram') if k in json.load(open(sys.argv[1]))))" "$J"); do
  if [ "$PL" != all ] && ! printf ',%s,' "$PL" | tr -d ' ' | grep -q ",$P,"; then continue; fi
  D=$(python3 "$(dirname "$0")/post_report.py" check --log "$LOG" --blob "$BLOB" --video "$N" --platform "$P")
  [ -z "$D" ] || { echo "DOBEL: video ini sudah pernah diupload ke $P: $D" >&2; DUP=1; }
done
# YouTube schedule: publish_at "auto" -> next free slot after the last YouTube upload/schedule in the post log
python3 - "$J" "$LOG" <<'EOF2'
import json, sys, random, datetime as dt
j, logf = sys.argv[1], sys.argv[2]; d = json.load(open(j)); y = d.get('youtube') or {}
if str(y.get('publish_at', '')).lower() != 'auto': sys.exit()
UTC, WIB = dt.timezone.utc, dt.timezone(dt.timedelta(hours=7)); now = dt.datetime.now(UTC)
last = now - dt.timedelta(days=1)
for e in json.load(open(logf)):
    if e.get('platform') != 'youtube': continue
    for k in ('publish_at', 'at'):
        try: last = max(last, dt.datetime.fromisoformat(str(e[k]).replace('Z', '+00:00')))
        except (KeyError, ValueError): pass
t = max(now + dt.timedelta(minutes=20), last + dt.timedelta(minutes=90)).astimezone(WIB)
if t.hour < 7: t = t.replace(hour=7, minute=0)
elif t.hour >= 22: t = (t + dt.timedelta(days=1)).replace(hour=7, minute=0)
t = (t + dt.timedelta(minutes=random.randint(0, 12))).replace(second=0, microsecond=0)
y['publish_at'] = t.astimezone(UTC).strftime('%Y-%m-%dT%H:%M:%SZ'); y['privacy'] = 'private'
json.dump(d, open(j, 'w'), ensure_ascii=False, indent=1)
print('YouTube dijadwalkan tayang', t.strftime('%d-%m %H:%M WIB'))
EOF2
rm -f "$LOG"
[ -z "$DUP" ] || [ -n "$FORCE" ] || { echo "Dibatalkan (anti-dobel). Kalau memang mau upload ulang: FORCE=1 sh $0 ..." >&2; exit 1; }
# Build a commit on top of post-queue (or a new root commit) that adds the video and its texts, without touching the work tree.
IDX=$(mktemp); rm -f "$IDX"; export GIT_INDEX_FILE="$IDX"
if git fetch -q --depth 1 origin post-queue 2>/dev/null; then P=$(git rev-parse FETCH_HEAD); git read-tree "$P"; else P=""; fi
git update-index --add --cacheinfo "100644,$(git hash-object -w "$F"),queue/$N"
git update-index --add --cacheinfo "100644,$(git hash-object -w "$J"),queue/$N.post.json"
T=$(git write-tree); rm -f "$IDX"; unset GIT_INDEX_FILE
CM=$(git commit-tree "$T" ${P:+-p "$P"} -m "Queue $N for all platforms")
git push -q origin "$CM:refs/heads/post-queue"
echo "uploaded $N to post-queue"
[ -z "$NO_RUN" ] || { echo "not started: run https://github.com/$R/actions/workflows/post-all.yml with video $N"; exit 0; }
REF=${REF:-$(git rev-parse --abbrev-ref HEAD 2>/dev/null)}
git ls-remote --exit-code -q origin "refs/heads/$REF" >/dev/null 2>&1 || REF=main
python3 -c 'import json,sys; print(json.dumps({"ref": sys.argv[2], "inputs": {"video": sys.argv[1], "platforms": sys.argv[3], "force": bool(sys.argv[4])}}))' "$N" "$REF" "$PL" "$FORCE" \
  | gh api -X POST "repos/$R/actions/workflows/post-all.yml/dispatches" -H "Content-Type: application/json" --input -
echo "started -> https://github.com/$R/actions/workflows/post-all.yml (laporan masuk Telegram)"
