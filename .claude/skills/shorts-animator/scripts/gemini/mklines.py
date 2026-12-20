# usage: mklines.py proj  spec: list of (txtfile, vodir, spk) in order or "order" mapping
import json,sys,os
proj=sys.argv[1]; parts=json.loads(sys.argv[2])  # [[txt,vodir,spk],...]
out=[]
for txt,vo,spk in parts:
    L=[l.strip() for l in open(f'{proj}/{txt}') if l.strip()]
    D=json.load(open(f'{proj}/{vo}/durations.json'))
    for i,(t,d) in enumerate(zip(L,D)): out.append({'file':f'{proj}/{vo}/{i+1:02d}.wav','text':t,'spk':spk,'dur':d})
json.dump(out,open(f'{proj}/vo/lines.json','w'),ensure_ascii=False,indent=0)
print(len(out))
