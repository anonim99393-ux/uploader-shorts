import sys,json,wave,re,subprocess,base64,urllib.request,difflib,time,os
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from scripts import S
SR=24000
def rd(p): w=wave.open(p); return np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)
def wr(p,x):
    w=wave.open(p,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(np.clip(x,-32768,32767).astype(np.int16).tobytes()); w.close()
def sil(x,th=.012,mn=.1):
    h=120; n=len(x)//h; e=np.sqrt((x[:n*h].reshape(n,h)**2).mean(1))/32768; e=np.convolve(e,np.ones(5)/5,'same'); q=e<th; o=[];i=0
    while i<n:
        if q[i]:
            j=i
            while j<n and q[j]: j+=1
            if (j-i)*h/SR>=mn: o.append((i*h/SR,j*h/SR))
            i=j
        else: i+=1
    return o
def split(x,part):
    si=sil(x); tot=len(x)/SR
    a0=si[0][1] if si and si[0][0]<.05 else 0; a1=si[-1][0] if si and si[-1][1]>tot-.06 else tot
    si=[s for s in si if s[0]>a0+.2 and s[1]<a1-.2]
    P=[a0]+[(a+b)/2 for a,b in si]+[a1]; G=[0]+[b-a for a,b in si]+[0]; C=np.r_[0,np.cumsum(G)]
    m=len(P); n=len(part); ch=[len(p) for p in part]; rate=sum(ch)/((a1-a0)-sum(G))
    INF=1e18; dp=np.full((n+1,m),INF); bk=np.zeros((n+1,m),int); dp[0,0]=0
    for i in range(n):
        for a in range(m):
            if dp[i,a]>=INF: continue
            for b in range(a+1,m):
                d=P[b]-P[a]-sum(G[a+1:b])-(G[a]+G[b])/2
                if d<=.25: continue
                v=dp[i,a]+(np.log(ch[i]/d/rate))**2*2-(min(G[b],1.2)*1.2 if b<m-1 else 0)
                if v<dp[i+1,b]: dp[i+1,b]=v; bk[i+1,b]=a
    B=[m-1]
    for i in range(n,0,-1): B.append(bk[i,B[-1]])
    return [P[b] for b in reversed(B)]
def tight(x,keep=.24):
    o=[];p=0
    s=sil(x,.012,keep)
    for a,b in s:
        a=int(a*SR);b=int(b*SR);k=int(keep/2*SR)
        if a<SR*.02: p=max(0,b-int(.03*SR)); continue
        if b>len(x)-SR*.03: o.append(x[p:min(len(x),a+int(.08*SR))]); p=len(x); break
        o.append(x[p:a+k]); p=b-k
    if p<len(x): o.append(x[p:])
    y=np.concatenate(o); f=int(.008*SR); y[:f]*=np.linspace(0,1,f); y[-f:]*=np.linspace(1,0,f); return y
def stt(p):
    b={"contents":[{"parts":[{"text":"Transkrip audio bahasa Indonesia ini persis apa adanya. Balas teksnya saja."},{"inlineData":{"mimeType":"audio/wav","data":base64.b64encode(open(p,'rb').read()).decode()}}]}]}
    for i in range(5):
        try:
            r=urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",data=json.dumps(b).encode(),headers={"Content-Type":"application/json","x-goog-api-key":"dummy"})
            return json.load(urllib.request.urlopen(r,timeout=60))["candidates"][0]["content"]["parts"][0]["text"].strip()
        except Exception as e: err=repr(e); time.sleep(6*(i+1))
    return 'STT GAGAL '+err
OV=json.load(open('ov.json')) if os.path.exists('ov.json') else {}
jobs=[]
for k in [a for a in sys.argv[1:] if a[0]!='-'] or S:
    s=S[k]
    for gi,(sp,_) in enumerate(s.get('groups') or [(list(s['voices']),0)]):
        idx=[i for i,l in enumerate(s['lines']) if l[0] in sp]; x=rd(f'{k}/vo/g{gi}.wav'); B=split(x,[s['lines'][i][1] for i in idx])
        for j,t in OV.get(f'{k}/{gi}',{}).items(): B[int(j)]=t
        segs=[tight(x[int(a*SR):int(b*SR)]) for a,b in zip(B,B[1:])]
        R=sum(len(s['lines'][i][1]) for i in idx)/sum(len(y)/SR for y in segs); tp=min(1.22,max(1,16.3/R))
        for i,y,a in zip(idx,segs,B):
            raw=f'{k}/vo/r{i:02d}.wav'; out=f'{k}/vo/{i:02d}.wav'; wr(raw,y)
            subprocess.run(['ffmpeg','-loglevel','error','-y','-i',raw,'-af',f'atempo={tp:.3f}','-ar','48000',out],check=True)
            d=len(y)/SR/tp; jobs.append((k,i,s['lines'][i][1],out,d,a,tp))
nm=lambda t: re.sub('[^a-z0-9 ]','',t.lower())
if '-n' in sys.argv: R=['']*len(jobs)
else:
    with ThreadPoolExecutor(6) as ex: R=list(ex.map(lambda j: stt(j[3]),jobs))
for (k,i,t,o,d,a,tp),r in zip(jobs,R):
    q=difflib.SequenceMatcher(None,nm(t),nm(r)).ratio()
    print(f"{'!!' if q<.86 else 'ok'} {k} {i:02d} {d:5.2f}s {len(t)/d:4.1f}h/d x{tp:.2f} @{a:.2f} {q:.2f}"+('' if q>=.93 else f"\n     mau : {t}\n     STT : {r}"))
