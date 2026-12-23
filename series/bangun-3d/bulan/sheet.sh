#!/bin/sh
# sheet.sh name t1 t2 ... : stills in 3 parallel browsers -> contact sheet
cd /home/user/uploader-shorts/work/rumah-bulan; N=$1; shift; rm -f film/stills/*.jpg
for k in 0 1 2; do l=""; j=0; for t in "$@"; do [ $((j%3)) -eq $k ] && l="$l $t"; j=$((j+1)); done; [ -n "$l" ] && (cd ~/lemo-opuscar && node core/render/still.mjs /home/user/uploader-shorts/work/rumah-bulan/film $l --size 1080x1920 2>&1 | grep -iv "GPU stall\|software rend\|stills/" ) & done; wait
python3 - "$N" "$@" <<'P'
import sys,glob
from PIL import Image,ImageDraw
n,ts=sys.argv[1],sys.argv[2:]; W,H=360,640; c=6; r=-(-len(ts)//c); S=Image.new('RGB',(W*c,H*r))
for i,t in enumerate(ts):
    import os; f=next((q for q in (f'film/stills/t_{t}.jpg',f'film/stills/t_{float(t):g}.jpg') if os.path.exists(q)),'')
    try: im=Image.open(f).resize((W,H))
    except Exception as e: print('missing',f); continue
    ImageDraw.Draw(im).text((6,4),t,fill='yellow'); S.paste(im,((i%c)*W,(i//c)*H))
S.save(f'out/sheet_{n}.jpg',quality=88)
P
