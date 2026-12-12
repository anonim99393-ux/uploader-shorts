#!/bin/sh
# Send a finished video to the owner's phone through their Telegram bot: put it on the "videos" release, then start the workflow.
#   sh tools/telegram_queue.sh output/some-video.mp4 [caption.txt] [text.txt]
# caption.txt goes under the video (max 1024 chars); text.txt follows as a message (titles, description, tags).
set -e
F="$1"; [ -f "$F" ] || { echo "usage: $0 video.mp4 [caption.txt] [text.txt]" >&2; exit 1; }
R=${REPO:-anonim99393-ux/uploader-shorts}; N=$(basename "$F")
case "$N" in *[!A-Za-z0-9._-]*) echo "rename the file: letters, digits, . _ - only" >&2; exit 1;; esac
[ "$(wc -c < "$F")" -le 52428800 ] || { echo "over 50 MB: Telegram bots cannot send it" >&2; exit 1; }
CAP=""; TXT=""
[ -n "$2" ] && CAP=$(cat "$2")
[ -n "$3" ] && TXT=$(cat "$3")
json() { python3 -c 'import json,sys; a=sys.argv[1:]; print(json.dumps(dict(zip(a[::2], a[1::2]))))' "$@"; }
ID=$(gh api "repos/$R/releases/tags/videos" --jq .id 2>/dev/null) || ID=""
case "$ID" in ""|*[!0-9]*) ID=$(json tag_name videos name "Videos for Telegram" body "Queue for the Telegram workflow. Each video is removed once it is sent." \
    | gh api -X POST "repos/$R/releases" -H "Content-Type: application/json" --input - --jq .id);; esac
for A in $(gh api "repos/$R/releases/$ID/assets?per_page=100" --jq ".[] | select(.name==\"$N\") | .id"); do
  gh api -X DELETE "repos/$R/releases/assets/$A"; done
gh api -X POST "https://uploads.github.com/repos/$R/releases/$ID/assets?name=$N" -H "Content-Type: video/mp4" --input "$F" --jq '"uploaded " + .name'
python3 -c 'import json,sys; print(json.dumps({"ref": "main", "inputs": {"video": sys.argv[1], "caption": sys.argv[2], "text": sys.argv[3]}}))' "$N" "$CAP" "$TXT" \
  | gh api -X POST "repos/$R/actions/workflows/telegram-send.yml/dispatches" -H "Content-Type: application/json" --input -
echo "queued $N -> https://github.com/$R/actions/workflows/telegram-send.yml"
