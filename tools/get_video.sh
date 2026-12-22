#!/bin/sh
# Get a queued video:  sh tools/get_video.sh <post-queue commit> <video.mp4> <output file>
# From R2 when its post.json says so (bytes checked), else, or when R2 fails, from the post-queue branch (older videos).
set -e
P=$(mktemp); git show "$1:queue/$2.post.json" > "$P" 2>/dev/null || echo '{}' > "$P"
if python3 "$(dirname "$0")/r2.py" get --post "$P" --out "$3"; then rm -f "$P"; exit 0; fi
rm -f "$P"
git cat-file -e "$1:queue/$2" 2>/dev/null || { echo "ERROR: video $2 tidak ada di R2 maupun di branch post-queue"; exit 1; }
git show "$1:queue/$2" > "$3"; echo "video diambil dari branch post-queue"
