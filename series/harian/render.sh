# sh render.sh slug [fps] -> slug/silent.mp4
k=$1; cp common/lib.js $k/film/lib.js; P=$(pwd); cd ~/lemo-opuscar && node core/render/video.mjs $P/$k/film --fps ${2:-30} --workers 4 --size 1080x1920 --out $P/$k/silent.mp4 > $P/$k/render.log 2>&1; tail -1 $P/$k/render.log
