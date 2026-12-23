#!/bin/sh
# sh build.sh out.mp4 : picture in 4 parts at once (split on cuts), joined with the mixed sound at -14 LUFS
set -e
O=$1; sh final.sh 0 39 part0.mp4 & sh final.sh 39 35.5 part1.mp4 & sh final.sh 74.5 35.5 part2.mp4 & sh final.sh 110 39 part3.mp4 & wait
printf "file part0.mp4\nfile part1.mp4\nfile part2.mp4\nfile part3.mp4\n" > parts.txt
# loudness by plain gain + limiter: loudnorm let the peaks through at +4.6 dBFS here
G=0; for k in 1 2 3; do
  ffmpeg -loglevel error -y -i mix.wav -af "volume=${G}dB,aresample=192000,alimiter=limit=0.66:attack=4:release=80:level=disabled,aresample=48000" mix_f.wav
  I=$(ffmpeg -hide_banner -i mix_f.wav -af ebur128 -f null - 2>&1 | grep -E "^ *I:" | tail -1 | awk '{print $2}'); G=$(python3 -c "print(round($G+(-14.0-($I)),2))")
done
ffmpeg -loglevel error -y -f concat -safe 0 -i parts.txt -i mix_f.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart "$O"
