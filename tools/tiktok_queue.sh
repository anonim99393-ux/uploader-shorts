#!/bin/sh
# Queue a finished video for TikTok: put it (and its caption) on the "tiktok" release, then start a workflow.
#   sh tools/tiktok_queue.sh output/some-video.mp4 caption.txt   -> posts it directly (tiktok-post.yml)
#   sh tools/tiktok_queue.sh output/some-video.mp4                -> sends it to the TikTok inbox as a draft (tiktok-draft.yml)
set -e
F="$1"; C="$2"; [ -f "$F" ] || { echo "usage: $0 video.mp4 [caption.txt]" >&2; exit 1; }
[ -z "$C" ] || [ -f "$C" ] || { echo "caption file $C not found" >&2; exit 1; }
R=${REPO:-anonim99393-ux/uploader-shorts}; N=$(basename "$F")
case "$N" in *[!A-Za-z0-9._-]*) echo "rename the file: letters, digits, . _ - only" >&2; exit 1;; esac
ID=$(gh api "repos/$R/releases/tags/tiktok" --jq .id)   # the release is created by the connect workflow
put() {   # put FILE NAME TYPE: replace any asset of that name
  for A in $(gh api "repos/$R/releases/$ID/assets?per_page=100" --jq ".[] | select(.name==\"$2\") | .id"); do
    gh api -X DELETE "repos/$R/releases/assets/$A"; done
  gh api -X POST "https://uploads.github.com/repos/$R/releases/$ID/assets?name=$2" -H "Content-Type: $3" --input "$1" --jq '"uploaded " + .name'
}
put "$F" "$N" video/mp4
if [ -n "$C" ]; then
  put "$C" "$N.caption.txt" "text/plain; charset=utf-8"; W=tiktok-post.yml
else W=tiktok-draft.yml; fi
gh api -X POST "repos/$R/actions/workflows/$W/dispatches" -f ref=main -f "inputs[video]=$N"
echo "queued $N -> https://github.com/$R/actions/workflows/$W"
