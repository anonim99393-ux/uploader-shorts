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
ID=$(gh api "repos/$R/releases/tags/videos" --jq .id 2>/dev/null || true)
if [ -z "$ID" ]; then
  ID=$(gh api -X POST "repos/$R/releases" -f tag_name=videos -f name="Videos for Telegram" \
    -f body="Queue for the Telegram workflow. Each video is removed once it is sent." -F prerelease=true --jq .id)
fi
for A in $(gh api "repos/$R/releases/$ID/assets?per_page=100" --jq ".[] | select(.name==\"$N\") | .id"); do
  gh api -X DELETE "repos/$R/releases/assets/$A"; done
gh api -X POST "https://uploads.github.com/repos/$R/releases/$ID/assets?name=$N" -H "Content-Type: video/mp4" --input "$F" --jq '"uploaded " + .name'
gh api -X POST "repos/$R/actions/workflows/telegram-send.yml/dispatches" -f ref=main -f "inputs[video]=$N" \
  -f "inputs[caption]=$CAP" -f "inputs[text]=$TXT"
echo "queued $N -> https://github.com/$R/actions/workflows/telegram-send.yml"
