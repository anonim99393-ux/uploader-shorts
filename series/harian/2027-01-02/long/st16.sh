# sh st.sh slug t1 t2 ... -> tiles stills to slug/sheet.jpg
k=$1; shift; cp common/lib16.js $k/film/lib.js; P=$(pwd); rm -rf $k/st; mkdir -p $k/st; (cd ~/lemo-opuscar && timeout 100 node core/render/still.mjs $P/$k/film "$@" --out $P/$k/st --size 1920x1080 2>&1 | grep -v "ms$")
n=$#; c=${COL:-6}; r=$(( (n + c - 1) / c )); i=0; for t in "$@"; do i=$((i+1)); ln -s $P/$k/st/t_$t.jpg $k/st/$(printf %03d $i).jpg; done
ffmpeg -loglevel error -y -i $k/st/%03d.jpg -vf "scale=${SC:-330}:-2,tile=${c}x${r}:padding=4" -frames:v 1 -q:v 3 $k/sheet.jpg
