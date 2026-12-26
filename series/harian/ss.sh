# sh ss.sh slug -> two stills per spoken line
T=$(python3 -c "
import json;L=json.load(open('$1/timeline.json'))['lines'];print(*[round(x,1) for l in L for x in (l['s']*.62+l['e']*.38,l['e']-.12)])"); COL=8 SC=240 sh st.sh $1 $T 2>&1 | grep -v WebGL
