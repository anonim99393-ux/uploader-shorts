#!/bin/sh
# Send a finished video to the owner's phone through their Telegram bot: put it on the temporary "tg-queue" branch,
# then start the workflow, which sends it and takes it off the branch (the branch is deleted once it is empty).
#   sh tools/telegram_queue.sh output/some-video.mp4 [caption.txt] [text.txt]
# caption.txt goes under the video (max 1024 chars); text.txt follows as messages: a line of === between items
# (YouTube title, description, tags, TikTok caption, pins) sends each item as its own message, easy to copy.
# REF: the branch whose workflow + scripts run (default: the current branch if it is on origin, else main).
set -e
F="$1"; [ -f "$F" ] || { echo "usage: $0 video.mp4 [caption.txt] [text.txt]" >&2; exit 1; }
R=${REPO:-anonim99393-ux/uploader-shorts}; N=$(basename "$F")
case "$N" in *[!A-Za-z0-9._-]*) echo "rename the file: letters, digits, . _ - only" >&2; exit 1;; esac
[ "$(wc -c < "$F")" -le 52428800 ] || { echo "over 50 MB: Telegram bots cannot send it" >&2; exit 1; }
CAP=""; TXT=""
[ -n "$2" ] && CAP=$(cat "$2")
[ -n "$3" ] && TXT=$(cat "$3")
# YouTube rejects "<" and ">" in titles and descriptions: stop before sending text the owner cannot paste.
if printf '%s%s' "$CAP" "$TXT" | grep -q '[<>]'; then echo "text contains < or >: YouTube rejects them in title/description, rewrite (e.g. 'lebih dari')" >&2; exit 1; fi
# Build a commit on top of tg-queue (or a new root commit) that adds queue/<name>, without touching the work tree.
IDX=$(mktemp); rm -f "$IDX"; export GIT_INDEX_FILE="$IDX"
if git fetch -q --depth 1 origin tg-queue 2>/dev/null; then P=$(git rev-parse FETCH_HEAD); git read-tree "$P"; else P=""; fi
B=$(git hash-object -w "$F")
git update-index --add --cacheinfo "100644,$B,queue/$N"
T=$(git write-tree); rm -f "$IDX"; unset GIT_INDEX_FILE
C=$(git commit-tree "$T" ${P:+-p "$P"} -m "Queue $N for Telegram")
git push -q origin "$C:refs/heads/tg-queue"
echo "uploaded $N to tg-queue"
REF=${REF:-$(git rev-parse --abbrev-ref HEAD 2>/dev/null)}
git ls-remote --exit-code -q origin "refs/heads/$REF" >/dev/null 2>&1 || REF=main
python3 -c 'import json,sys; print(json.dumps({"ref": sys.argv[4], "inputs": {"video": sys.argv[1], "caption": sys.argv[2], "text": sys.argv[3]}}))' "$N" "$CAP" "$TXT" "$REF" \
  | gh api -X POST "repos/$R/actions/workflows/telegram-send.yml/dispatches" -H "Content-Type: application/json" --input -
echo "queued $N -> https://github.com/$R/actions/workflows/telegram-send.yml"
