#!/bin/sh
# shrink.sh in.mp4 out.mp4 : 2-pass to ~44 MB when bigger than 48 MB
in=$1; out=$2; sz=$(stat -c %s "$in")
if [ "$sz" -lt 48000000 ]; then cp "$in" "$out"; exit 0; fi
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$in")
vb=$(python3 -c "print(int(44e6*8/$d - 200e3))")
cd /tmp/claude-0/s/721667805066/scratchpad && ffmpeg -loglevel error -y -i "$in" -c:v libx264 -b:v $vb -preset slow -pass 1 -passlogfile /tmp/claude-0/s/721667805066/scratchpad/$(basename $out) -an -f mp4 /dev/null && ffmpeg -loglevel error -y -i "$in" -c:v libx264 -b:v $vb -preset slow -pass 2 -passlogfile /tmp/claude-0/s/721667805066/scratchpad/$(basename $out) -pix_fmt yuv420p -c:a copy -movflags +faststart "$out"
