#!/bin/sh
# Queue a finished video for TikTok: put it (and its caption) on the temporary "tt-queue" branch, then start a workflow,
# which sends it and takes it off the branch (the branch is deleted once it is empty).
#   sh tools/tiktok_queue.sh output/some-video.mp4 caption.txt   -> posts it directly (tiktok-post.yml)
#   sh tools/tiktok_queue.sh output/some-video.mp4                -> sends it to the TikTok inbox as a draft (tiktok-draft.yml)
# NO_RUN=1: only queue it; the owner starts the workflow by hand (e.g. to record a demo).
# REF: the branch whose workflow + scripts run (default: the current branch if it is on origin, else main).
set -e
F="$1"; C="$2"; [ -f "$F" ] || { echo "usage: $0 video.mp4 [caption.txt]" >&2; exit 1; }
[ -z "$C" ] || [ -f "$C" ] || { echo "caption file $C not found" >&2; exit 1; }
R=${REPO:-anonim99393-ux/uploader-shorts}; N=$(basename "$F")
case "$N" in *[!A-Za-z0-9._-]*) echo "rename the file: letters, digits, . _ - only" >&2; exit 1;; esac
# Build a commit on top of tt-queue (or a new root commit) that adds queue/<name>, without touching the work tree.
IDX=$(mktemp); rm -f "$IDX"; export GIT_INDEX_FILE="$IDX"
if git fetch -q --depth 1 origin tt-queue 2>/dev/null; then P=$(git rev-parse FETCH_HEAD); git read-tree "$P"; else P=""; fi
git update-index --add --cacheinfo "100644,$(git hash-object -w "$F"),queue/$N"
if [ -n "$C" ]; then
  git update-index --add --cacheinfo "100644,$(git hash-object -w "$C"),queue/$N.caption.txt"; W=tiktok-post.yml
else W=tiktok-draft.yml; fi
T=$(git write-tree); rm -f "$IDX"; unset GIT_INDEX_FILE
CM=$(git commit-tree "$T" ${P:+-p "$P"} -m "Queue $N for TikTok")
git push -q origin "$CM:refs/heads/tt-queue"
echo "uploaded $N to tt-queue"
[ -z "$NO_RUN" ] || { echo "not started: run https://github.com/$R/actions/workflows/$W with video $N"; exit 0; }
REF=${REF:-$(git rev-parse --abbrev-ref HEAD 2>/dev/null)}
git ls-remote --exit-code -q origin "refs/heads/$REF" >/dev/null 2>&1 || REF=main
python3 -c 'import json,sys; print(json.dumps({"ref": sys.argv[2], "inputs": {"video": sys.argv[1]}}))' "$N" "$REF" \
  | gh api -X POST "repos/$R/actions/workflows/$W/dispatches" -H "Content-Type: application/json" --input -
echo "queued $N -> https://github.com/$R/actions/workflows/$W"
