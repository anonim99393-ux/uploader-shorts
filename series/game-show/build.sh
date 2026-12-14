cd "$(dirname "$0")"; python3 -c "
import json;s=open('film/src.html').read();tl=json.load(open('timeline.json'));open('film/index.html','w').write(s.replace('__TL__',json.dumps(tl)))"
