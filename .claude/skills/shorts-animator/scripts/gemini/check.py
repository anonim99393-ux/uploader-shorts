import json,sys,time,difflib,re
from stt import stt
v=sys.argv[1]; L=json.load(open(f'{v}/vo/lines.json'))
def n(s): return ' '.join(re.sub(r'[^a-z0-9 ]',' ',s.lower()).split())
for l in L:
    t=''  # no stale text when every try fails
    for k in range(4):
        try: t=json.loads(stt([l['file']],'Transkrip audio ini kata per kata apa adanya (angka boleh ditulis sebagai kata). JSON: {"t":"..."}'))['t']; break
        except Exception as e: time.sleep(6)
    if not t: print(l['i'],'STT GAGAL, belum dicek',flush=True)
    l['stt']=t; r=difflib.SequenceMatcher(None,n(l['text']),n(t)).ratio(); l['ratio']=round(r,2)
    print(l['i'],round(r,2),'|',t,flush=True)
json.dump(L,open(f'{v}/vo/lines.json','w'),ensure_ascii=False,indent=1)
