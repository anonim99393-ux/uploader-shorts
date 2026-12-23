#!/bin/sh
# cheap motion check: 3 fps small render in two halves, tiled
cd /home/user/uploader-shorts/work/rumah-bulan; D=$(python3 -c "import json;print(json.load(open('timeline.json'))['dur'])"); M=$(python3 -c "print(int($D/2))")
for k in 0 1; do a=$([ $k = 0 ] && echo 0 || echo $M); b=$([ $k = 0 ] && echo $M || echo $D); (cd ~/lemo-opuscar && node core/render/video.mjs $OLDPWD/film --fps 3 --workers 2 --size 360x640 --q "t0=$a&t1=$b" --out $OLDPWD/out/small$k.mp4 2>&1 | tail -1); ffmpeg -v error -y -i out/small$k.mp4 -vf "scale=170:-1,tile=20x9" -frames:v 1 out/m$k.jpg; done
