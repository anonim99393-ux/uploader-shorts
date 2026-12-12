#!/bin/sh
# Queue a finished video for the owner's TikTok drafts: put it on the "tiktok" release, then start the draft workflow.
#   sh tools/tiktok_queue.sh output/some-video.mp4
set -e
F="$1"; [ -f "$F" ] || { echo "usage: $0 video.mp4" >&2; exit 1; }
R=${REPO:-anonim99393-ux/uploader-shorts}; N=$(basename "$F")
case "$N" in *[!A-Za-z0-9._-]*) echo "rename the file: letters, digits, . _ - only" >&2; exit 1;; esac
ID=$(gh api "repos/$R/releases/tags/tiktok" --jq .id)   # the release is created by the connect workflow
for A in $(gh api "repos/$R/releases/$ID/assets?per_page=100" --jq ".[] | select(.name==\"$N\") | .id"); do
  gh api -X DELETE "repos/$R/releases/assets/$A"; done
gh api -X POST "https://uploads.github.com/repos/$R/releases/$ID/assets?name=$N" -H "Content-Type: video/mp4" --input "$F" --jq '"uploaded " + .name'
gh api -X POST "repos/$R/actions/workflows/tiktok-draft.yml/dispatches" -f ref=main -f "inputs[video]=$N"
echo "queued $N -> https://github.com/$R/actions/workflows/tiktok-draft.yml"
