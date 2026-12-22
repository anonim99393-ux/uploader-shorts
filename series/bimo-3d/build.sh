#!/bin/sh
# sh build.sh out.mp4 : picture in 4 parts at once (split on cuts), joined with the mixed sound at -14 LUFS
set -e
O=$1; sh final.sh 0 50 part0.mp4 & sh final.sh 50 57 part1.mp4 & sh final.sh 107 55.5 part2.mp4 & sh final.sh 162.5 54.5 part3.mp4 & wait
printf "file part0.mp4\nfile part1.mp4\nfile part2.mp4\nfile part3.mp4\n" > parts.txt
J=$(ffmpeg -hide_banner -i mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=14:print_format=json -f null - 2>&1)
A=$(echo "$J" | python3 -c "import sys,json;s=sys.stdin.read();d=json.loads(s[s.index('{'):s.rindex('}')+1]);print(f\"loudnorm=I=-14:TP=-1.5:LRA=14:measured_I={d['input_i']}:measured_TP={d['input_tp']}:measured_LRA={d['input_lra']}:measured_thresh={d['input_thresh']}:offset={d['target_offset']}:linear=true\")")
ffmpeg -loglevel error -y -f concat -safe 0 -i parts.txt -i mix.wav -map 0:v -map 1:a -af "$A" -ar 48000 -c:v copy -c:a aac -b:a 192k -movflags +faststart "$O"
