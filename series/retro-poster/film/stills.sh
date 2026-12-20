#!/bin/bash
# usage: ./stills.sh outdir sec... -> outdir/tNN.png + sheet.png (rebundles first)
set -e; out=$1; shift; mkdir -p $out
BX=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
npx remotion bundle src/index.ts --out-dir out/bundle --log=error >/dev/null
for s in "$@"; do echo $s; done | xargs -P 3 -I{} sh -c 'npx remotion still out/bundle Film '$out'/t{}.png --frame=$(python3 -c "print(min(2187,round({}*30)))") --browser-executable='$BX' --scale=0.5 --log=error >/dev/null'
python3 - "$out" "$@" <<'PY'
import sys
from PIL import Image, ImageDraw
out=sys.argv[1]; ts=sys.argv[2:]; ims=[Image.open(f"{out}/t{t}.png") for t in ts]
w,h=ims[0].size; c=6; r=(len(ims)+c-1)//c; S=Image.new("RGB",(w*c,h*r),"white"); d=ImageDraw.Draw(S)
for i,(im,t) in enumerate(zip(ims,ts)):
    x,y=(i%c)*w,(i//c)*h; S.paste(im,(x,y)); d.rectangle([x,y,x+90,y+30],fill="black"); d.text((x+6,y+8),t+"s",fill="yellow")
S.save(f"{out}/sheet.png"); print(f"{out}/sheet.png")
PY
