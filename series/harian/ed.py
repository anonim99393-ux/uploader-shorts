# python3 ed.py file <<< JSON [[old,new],...]  exact, once each
import sys,json
p=sys.argv[1]; s=open(p).read(); bad=0
for a,b in json.load(sys.stdin):
    if s.count(a)!=1: print('!!',s.count(a),a[:80]); bad=1; continue
    s=s.replace(a,b)
open(p,'w').write(s); print('ok' if not bad else 'SEBAGIAN')
