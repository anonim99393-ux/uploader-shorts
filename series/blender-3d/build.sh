#!/bin/sh
# sh build.sh out.mp4 : the picture in 4 parts at once (split on cuts), then joined with the sound
set -e
i=0; for r in "0 55" "55 50" "105 60" "165 51"; do set -- "$1" $r; A="-an" TH=2 sh final.sh $2 $3 part$i.mp4 & i=$((i+1)); done; wait
printf "file part0.mp4\nfile part1.mp4\nfile part2.mp4\nfile part3.mp4\n" > parts.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i parts.txt -i mix_n.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -t 216 -movflags +faststart "$1"
