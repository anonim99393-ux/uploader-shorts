# sheet.sh <proj> <cols> t1 t2 ... : stills -> scratch/<proj>.jpg
v=$1; n=$2; shift 2; R=/home/user/uploader-shorts/work; o=/tmp/claude-0/s/638107906226/scratchpad/st_$v; mkdir -p $o
(cd ~/lemo-opuscar && node core/render/still.mjs $R/$v/film "$@" --size 1080x1920 --out $o 2>&1 | grep -viE 'ms$|note') 
python3 - $o $n "$@" <<'P'
import sys;from PIL import Image
o,n,ts=sys.argv[1],int(sys.argv[2]),sys.argv[3:]
r=-(-len(ts)//n);S=Image.new('RGB',(480*n,853*r))
for i,t in enumerate(ts): S.paste(Image.open(f'{o}/t_{t}.jpg').resize((480,853)),(480*(i%n),853*(i//n)))
S.save(o+'/sheet.jpg',quality=88)
P
