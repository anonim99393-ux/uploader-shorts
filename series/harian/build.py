import json,wave,sys,re,os,shutil
import numpy as np
from scripts import S
SR=48000
GAP={'balapan':{1:.7,2:1.1},'sidang':{9:1.5,1:.35},'kulkas':{8:.9,11:1.3,12:.6},'semut':{0:.4,1:.5,2:.8,4:.6,7:.8},'santa':{0:.4},'snooze':{0:.45,6:1.1},'pulang':{},'kerupuk':{0:.9,4:1.1,6:.8},'buronan':{0:.6,4:.4},'antartika':{}}
TAIL={}
def rd(p): w=wave.open(p); return np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
def chunks(t,mx):
    ph=[p for p in re.split(r'(?<=[.!?,:])\s+(?=\S)',t)]; out=[]
    for p in ph:
        w=p.split(); n=max(1,-(-len(p)//mx)); tgt=len(p)/n; cur=''; got=0
        for x in w:
            if cur and len(cur)+1+len(x)>mx or (cur and len(cur)>=tgt-3 and got<n-1): out.append(cur); got+=1; cur=x
            else: cur=(cur+' '+x).strip()
        out.append(cur)
    m=[]
    for c in out:
        if m and len(m[-1])+1+len(c)<=mx and (len(c)<11 or len(m[-1])<11): m[-1]+=' '+c
        else: m.append(c)
    return m
wt=lambda s: sum(5 if c.isdigit() else 3.5 if c in '.,!?:' else 1 for c in s)
for k in sys.argv[1:] or S:
    t=.15; L=[]; lips=[]; vo=np.zeros(SR*200,np.float32); rms=[]
    for i,l in enumerate(S[k]['lines']): x=rd(f'{k}/vo/{i:02d}.wav'); rms.append(np.sqrt(np.mean(x[np.abs(x)>.02]**2)))
    ref=np.median(rms)
    for i,l in enumerate(S[k]['lines']):
        x=rd(f'{k}/vo/{i:02d}.wav')*min(2.2,max(.5,ref/rms[i])); d=len(x)/SR; a=int(t*SR); vo[a:a+len(x)]+=x
        n=int(d*30)+1; e=np.array([np.sqrt(np.mean(x[int(j*SR/30):int((j+1)*SR/30)+1]**2)) for j in range(n)]); e=np.clip(e/(np.percentile(e,92)+1e-6),0,1); e=np.convolve(np.r_[e[0],e,e[-1]],[.25,.5,.25],'valid')
        lips.append([round(float(v),2) for v in e]); disp=l[2] if len(l)>2 else l[1]; ch=chunks(disp,S[k].get('mx',34)); W=sum(map(wt,ch)); u=t; cs=[]
        for c in ch: v=u+d*wt(c)/W; cs.append(dict(s=round(u,3),e=round(v,3),t=c)); u=v
        cs[-1]['e']=round(cs[-1]['e']+.12,3); L.append(dict(i=i,s=round(t,3),e=round(t+d,3),spk=l[0],chunks=cs)); t+=d+GAP[k].get(i,.24)
    dur=round((L[-1]['e']+1.1)*30)/30; vo=vo[:int(dur*SR)]; os.makedirs(f'{k}/film',exist_ok=True); np.save(f'{k}/vo.npy',vo)
    json.dump(dict(dur=dur,lines=L),open(f'{k}/timeline.json','w'),ensure_ascii=False)
    open(f'{k}/film/data.js','w').write('window.DATA='+json.dumps(dict(dur=dur,lines=L,lips=lips),ensure_ascii=False)+';')
    print(k,round(dur,1),' '.join(f"{l['i']}@{l['s']:.1f}" for l in L))
