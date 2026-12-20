import json,re,sys,subprocess
sys.path.insert(0,'.')
from align import sil,dur
import re as _re
def sil2(f):
    o=subprocess.run(['ffmpeg','-i',f,'-af','silencedetect=n=-40dB:d=0.08','-f','null','-'],capture_output=True,text=True).stderr
    a=[float(x) for x in _re.findall(r'silence_start: ([\d.]+)',o)]; b=[float(x) for x in _re.findall(r'silence_end: ([\d.]+)',o)]
    if len(b)<len(a): b.append(dur(f))
    return list(zip(a,b))
def norm(s): return re.sub(r'[^a-z0-9 ]','',s.lower().replace('-',' ')).split()
def segsof(p):
    d=json.load(open(p)); 
    if isinstance(d,dict) and 'segments' in d: return d['segments']
    return d['segments'] if 'segments' in d else d
def lines_times(wav,stt,lines):
    S=segsof(stt); S=[s for s in S if not norm(s['text'])[:1] in (['bacakan'],['beri'],['baca'],['sebagai'],['suara'],['kalem'],['datar'],['sedikit'],['diri'],['masa'])] if False else S
    # find start: first segment whose first word matches line0 first word, after prompt
    f0=norm(lines[0])[0]; k=next(i for i,s in enumerate(S) if norm(s['text'])[:1]==[f0] and s['start']>3)
    S=S[k:]; out=[]; j=0
    for L in lines:
        lw=norm(L)[-1]; st=S[j]['start']; j0=j
        nxt=norm(lines[len(out)+1])[0] if len(out)+1<len(lines) else None
        import difflib
        while True:
            if j+1>=len(S): break
            cov=sum(len(norm(x['text'])) for x in S[j0:j+1])
            if difflib.SequenceMatcher(None,norm(S[j]['text'])[-1],lw).ratio()>0.7 and cov>=0.75*len(norm(L)): break
            if nxt and norm(S[j+1]['text'])[0]==nxt and S[j]['end']-st>1.0 and norm(S[j+1]['text'])[0] not in ('tapi','terus'): break
            j+=1
        out.append([st,S[j]['end']]); j+=1
    # snap to silences
    sl=sil(wav)
    def snap_s(t): 
        c=[b for a,b in sl if abs(b-t)<0.35]; return min(c,key=lambda b:abs(b-t)) if c else t
    def snap_e(t):
        c=[a for a,b in sl if abs(a-t)<0.35 and a>t-0.1]; return min(c,key=lambda a:abs(a-t)) if c else t
    sl=sil2(wav)
    res=[list(x) for x in out]
    for i in range(len(out)-1):
        lo=out[i][1]-0.8; hi=out[i+1][0]+0.8
        c=[(a,b) for a,b in sl if a>lo and b<hi]
        if c:
            a,b=max(c,key=lambda x:x[1]-x[0]); res[i][1]=a; res[i+1][0]=b
    # first start / last end
    c=[b for a,b in sl if abs(b-res[0][0])<0.8]
    if c: res[0][0]=max(c)
    c=[a for a,b in sl if a>res[-1][1]-0.5]
    if c: res[-1][1]=min(c)
    return res
proj=sys.argv[1]; spec=json.load(open(f'{proj}/vo/spec.json')); res=[];n=0
for blk in spec:
    TT=lines_times(blk['file'],blk['stt'],blk['lines'])
    for k,v in blk.get('ov',{}).items(): 
        for j,x in enumerate(v):
            if x is not None: TT[int(k)][j]=x
    for (a,b),l in zip(TT,blk['lines']):
        o=f'{proj}/vo/l{n:02d}.wav'
        subprocess.run(['ffmpeg','-loglevel','error','-y','-i',blk['file'],'-ss',str(max(0,a-0.05)),'-to',str(b+0.12),'-ac','1','-ar','48000',o])
        res.append({'i':n,'text':l,'file':o,'dur':round(dur(o),3),'spk':blk.get('spk','Raka')}); n+=1
json.dump(res,open(f'{proj}/vo/lines.json','w'),ensure_ascii=False,indent=1)
for r in res: print(r['i'],r['dur'],r['spk'],r['text'][:60])
