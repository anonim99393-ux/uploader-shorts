#!/bin/sh
# Post a finished video to YouTube, TikTok, Instagram and the Facebook Page in one go, then get one Telegram report with the links.
#   sh tools/post_all.sh output/some-video.mp4 post.json [platforms]
# post.json (each platform key is optional; a platform without one is skipped):
#   {"youtube":   {"title": "..." (#shorts added for videos up to 3 min; none for longer ones), "description": "#shorts ...", "tags": ["..."], "privacy": "public", "publish_at": "ISO time, or \"auto\", optional"},
#   publish_at "auto": YouTube gets the next free slot (90 min after the last YouTube video, 07:00-22:00 WIB, a few random minutes);
#   TikTok and Instagram still post right away. The chosen time is written back into post.json and the Telegram report.
#    "tiktok":    {"caption": "..."},
#    "instagram": {"caption": "..."},
#    "facebook":  {"caption": "..."},                                         <- the Facebook Page, as a Reel (over 90 s: normal Page video)
#    (tiktok.caption also goes to the app's Upload tab with a copy button, for every new video; "pins" is no longer used, owner 20 Dec 2026)
#    "telegram":  true,                                                       <- video file to Telegram, only when repo var TG_REPORT=on (default off)
#    "format":    "mitos vs fakta",                                           <- the video's format, for the app (optional)
#    "best_before": "2027-01-02",                                            <- only for a video about a date: the last day it still fits (WIB); it gets into TikTok's drafts before the others
#    "post_at":   "auto" or an ISO time}                                      <- optional: wait in the queue and post then
# post_at "auto": the next free slot (90 min after the last upload or scheduled video, 07:00-22:00 WIB, a few random
#   minutes). The video waits on post-queue; workflow post-scheduled.yml posts it when the time comes (checks every
#   15 min). The owner sees, moves or cancels the time, posts it at once and sees failures in the app (app.html, Upload).
# platforms: all (default) or e.g. "instagram" / "youtube,tiktok" to run only those (e.g. to retry one that failed).
# Anti-dobel: a video already posted to a platform (same file content, any name) is refused; FORCE=1 posts it anyway.
# The .mp4 goes to Cloudflare R2 through the gp-api Worker (key injected by the environment, or GP_API_KEY); only its texts
#   go to the post-queue branch. If R2 fails, the .mp4 goes to post-queue as before. Rollback: "store_mode": "git" in
#   cloud/config.json on main (or STORE_MODE=git for one run).
# NO_RUN=1: only queue it. REF: the branch whose workflow runs (default: current branch if on origin, else main).
set -e
F="$1"; J="$2"; PL="${3:-all}"
[ -f "$F" ] && [ -f "$J" ] || { echo "usage: $0 video.mp4 post.json [platforms]" >&2; exit 1; }
R=${REPO:-anonim99393-ux/uploader-shorts}; N=$(basename "$F")
case "$N" in *[!A-Za-z0-9._-]*) echo "rename the file: letters, digits, . _ - only" >&2; exit 1;; esac
[ "$(wc -c < "$F")" -le 99000000 ] || { echo "over ~95 MB: too big for the queue" >&2; exit 1; }
python3 - "$J" "$F" "$(dirname "$0")" <<'EOF'
import json, os, sys
d = json.load(open(sys.argv[1]))
bad = [k for k in d if k not in ('youtube', 'tiktok', 'instagram', 'facebook', 'pins', 'telegram', 'format', 'post_at', 'best_before')]
if bad: sys.exit(f'unknown keys in post.json: {bad}')
import datetime
if 'best_before' in d: datetime.datetime.strptime(d['best_before'], '%Y-%m-%d')   # stops here when it is no date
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
for k in ('tiktok', 'instagram', 'facebook'):
    if k in d and len((d[k] or {}).get('caption', '')) > 2200: sys.exit(f'{k}.caption is over 2200 characters')
print('post.json ok:', ', '.join(k for k in ('youtube', 'tiktok', 'instagram', 'facebook') if k in d))
EOF
# Where the queue and the log live: the Git branches, or (once "git_write" is false in cloud/config.json on main) the
# database, handed out as a throw-away local repository. Without the database nothing is queued then: try again later.
git fetch -q origin main 2>/dev/null && MAIN=$(git rev-parse FETCH_HEAD) || MAIN=""
cfg() { { git show "$MAIN:cloud/config.json" 2>/dev/null || cat "$(dirname "$0")/../cloud/config.json"; } | python3 -c "import json,sys; v = json.load(sys.stdin).get(sys.argv[1]); print('' if v is None else v)" "$1"; }
O=origin; GP_GIT_WRITE=on
if [ "$(cfg git_write)" = False ]; then
  S=$(mktemp -d); export GP_GIT_WRITE=off GP_BASE="$S/base.json"
  python3 "$(dirname "$0")/gp_db.py" state --dir "$S/state.git" || { echo "Database mati: video BELUM masuk antrean. Ulangi perintah yang sama nanti." >&2; exit 1; }
  O="file://$S/state.git"; export GP_ORIGIN="$O"
fi
export GP_GIT_WRITE
# Anti-double-upload: refuse a platform this very video (same content, any name) was already posted to. FORCE=1 overrides.
LOG=$(mktemp); { git fetch -q --depth 1 "$O" post-log && git show FETCH_HEAD:posted.json; } > "$LOG" 2>/dev/null || echo '[]' > "$LOG"
BLOB=$(git hash-object "$F"); DUP=""
for P in $(python3 -c "import json,sys; print(' '.join(k for k in ('youtube','tiktok','instagram','facebook') if k in json.load(open(sys.argv[1]))))" "$J"); do
  if [ "$PL" != all ] && ! printf ',%s,' "$PL" | tr -d ' ' | grep -q ",$P,"; then continue; fi
  D=$(python3 "$(dirname "$0")/post_report.py" check --log "$LOG" --blob "$BLOB" --video "$N" --platform "$P")
  [ -z "$D" ] || { echo "DOBEL: video ini sudah pernah diupload ke $P: $D" >&2; DUP=1; }
done
# Schedules: "post_at" (the whole video waits in the queue) and youtube "publish_at" ("auto" -> next free slot)
QT=$(mktemp); { git fetch -q --depth 1 "$O" post-queue 2>/dev/null && for f in $(git ls-tree --name-only FETCH_HEAD queue/ | grep '\.post\.json$'); do git show "FETCH_HEAD:$f"; echo; echo @@@; done; } > "$QT" 2>/dev/null || :
python3 - "$J" "$LOG" "$QT" <<'EOF2'
import json, sys, random, datetime as dt
j, logf, qf = sys.argv[1:4]; d = json.load(open(j)); y = d.get('youtube') or {}
UTC, WIB = dt.timezone.utc, dt.timezone(dt.timedelta(hours=7)); now = dt.datetime.now(UTC)
def iso(v):
    try: return dt.datetime.fromisoformat(str(v).replace('Z', '+00:00'))
    except ValueError: return None
def slot(times):
    last = max([x for x in times if x] + [now - dt.timedelta(days=1)])
    t = max(now + dt.timedelta(minutes=20), last + dt.timedelta(minutes=90)).astimezone(WIB)
    if t.hour < 7: t = t.replace(hour=7, minute=0)
    elif t.hour >= 22: t = (t + dt.timedelta(days=1)).replace(hour=7, minute=0)
    return (t + dt.timedelta(minutes=random.randint(0, 12))).replace(second=0, microsecond=0)
log = json.load(open(logf)); queued = []
for part in open(qf).read().split('@@@'):
    try: queued.append(iso(json.loads(part).get('post_at')))
    except (ValueError, AttributeError): pass
out = lambda t: t.astimezone(UTC).strftime('%Y-%m-%dT%H:%M:%SZ')
if str(d.get('post_at', '')).lower() == 'auto':
    t = slot([iso(e.get('at')) for e in log] + queued); d['post_at'] = out(t)
    if str(y.get('publish_at', '')).lower() == 'auto': y.pop('publish_at')   # posted at its slot anyway: public at once
    print('Terjadwal: diupload', t.strftime('%d-%m %H:%M WIB'), '(bisa diubah di app GP, tab Upload)')
elif d.get('post_at') and not iso(d['post_at']): sys.exit('post_at bukan waktu ISO, contoh 2026-12-21T04:00:00Z, atau "auto"')
if str(y.get('publish_at', '')).lower() == 'auto':
    t = slot([iso(e.get(k)) for e in log if e.get('platform') == 'youtube' for k in ('publish_at', 'at')])
    y['publish_at'] = out(t); y['privacy'] = 'private'
    print('YouTube dijadwalkan tayang', t.strftime('%d-%m %H:%M WIB'))
json.dump(d, open(j, 'w'), ensure_ascii=False, indent=1)
EOF2
rm -f "$QT"
rm -f "$LOG"
[ -z "$DUP" ] || [ -n "$FORCE" ] || { echo "Dibatalkan (anti-dobel). Kalau memang mau upload ulang: FORCE=1 sh $0 ..." >&2; exit 1; }
# The video itself: R2 first, the post-queue branch when that is off or fails. QJ = the texts as queued (with "r2" when stored there).
QJ=$(mktemp); cp "$J" "$QJ"; IN_R2=""
MODE=${STORE_MODE:-$(cfg store_mode)}; URL=${GP_API_URL:-$(cfg api_url)}
# main's workflows do the scheduled uploads: they must know R2 before a video goes there (STORE_MODE=r2 skips this check)
if [ -z "$STORE_MODE" ] && ! git cat-file -e "$MAIN:tools/get_video.sh" 2>/dev/null; then MODE=git; fi
if [ "$MODE" = r2 ] && [ -n "$URL" ]; then
  SUM=$(sha256sum "$F" | cut -d' ' -f1)
  if curl -sS --fail-with-body --retry 3 --max-time 600 -o /dev/null -w 'R2: HTTP %{http_code}\n' -T "$F" \
      ${GP_API_KEY:+-H "Authorization: Bearer $GP_API_KEY"} -H "X-Content-Sha256: $SUM" "$URL/video/$BLOB/$N"; then
    python3 - "$QJ" "queue/$BLOB/$N" "$BLOB" "$SUM" "$(wc -c < "$F")" <<'EOF3'
import json, sys
f, key, blob, sha256, size = sys.argv[1:]; d = json.load(open(f))
import time
d['r2'] = {'key': key, 'blob': blob, 'sha256': sha256, 'size': int(size), 'at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}   # R2 deletes it 30 days later
json.dump(d, open(f, 'w'), ensure_ascii=False, indent=1)
EOF3
    IN_R2=1; echo "video tersimpan di R2"
  elif [ "$O" = origin ]; then echo "R2 gagal: video dikirim lewat branch post-queue seperti biasa" >&2; fi
fi
[ -n "$IN_R2" ] || [ "$O" = origin ] || { echo "R2 gagal: video BELUM masuk antrean. Ulangi perintah yang sama nanti." >&2; exit 1; }
# "edited": this copy is newer than what the database may still have under this name (a replaced video)
python3 - "$QJ" <<'EOF4'
import json, sys, time
f = sys.argv[1]; d = json.load(open(f)); d['edited'] = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()); json.dump(d, open(f, 'w'), ensure_ascii=False, indent=1)
EOF4
# Build a commit on top of post-queue (or a new root commit) that adds the video and its texts, without touching the work tree.
IDX=$(mktemp); rm -f "$IDX"; export GIT_INDEX_FILE="$IDX"
if git fetch -q --depth 1 "$O" post-queue 2>/dev/null; then P=$(git rev-parse FETCH_HEAD); git read-tree "$P"; else P=""; fi
if [ -z "$IN_R2" ]; then git update-index --add --cacheinfo "100644,$(git hash-object -w "$F"),queue/$N"
else git update-index --force-remove "queue/$N"; fi   # an older copy under this name would be a different video
git update-index --add --cacheinfo "100644,$(git hash-object -w "$QJ"),queue/$N.post.json"; rm -f "$QJ"
T=$(git write-tree); rm -f "$IDX"; unset GIT_INDEX_FILE
CM=$(git commit-tree "$T" ${P:+-p "$P"} -m "Queue $N for all platforms")
git push -q "$O" "$CM:refs/heads/post-queue"
echo "uploaded $N to post-queue"
[ "$GP_DB" = off ] || python3 "$(dirname "$0")/gp_db.py" sync || { [ "$O" = origin ] || { echo "Database menolak: video BELUM masuk antrean. Ulangi perintah yang sama nanti." >&2; exit 1; }; echo "database belum disalin (nyusul sendiri)" >&2; }
HOLD=$(python3 -c "import json,sys; print(1 if json.load(open(sys.argv[1])).get('post_at') else '')" "$J")
[ -z "$HOLD" ] || [ -n "$NO_RUN" ] || { echo "menunggu di antrean: workflow post-scheduled.yml yang upload pada jamnya"; exit 0; }
[ -z "$NO_RUN" ] || { echo "not started: run https://github.com/$R/actions/workflows/post-all.yml with video $N"; exit 0; }
REF=${REF:-$(git rev-parse --abbrev-ref HEAD 2>/dev/null)}
git ls-remote --exit-code -q origin "refs/heads/$REF" >/dev/null 2>&1 || REF=main
python3 -c 'import json,sys; print(json.dumps({"ref": sys.argv[2], "inputs": {"video": sys.argv[1], "platforms": sys.argv[3], "force": bool(sys.argv[4])}}))' "$N" "$REF" "$PL" "$FORCE" \
  | gh api -X POST "repos/$R/actions/workflows/post-all.yml/dispatches" -H "Content-Type: application/json" --input -
echo "started -> https://github.com/$R/actions/workflows/post-all.yml (laporan masuk Telegram)"
