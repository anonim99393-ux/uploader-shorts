import json,sys,re,subprocess,numpy as np
proj=sys.argv[1]; gap=float(sys.argv[2]) if len(sys.argv)>2 else 0.4
rep=json.load(open(f'{proj}/display.json')) if __import__('os').path.exists(f'{proj}/display.json') else {}
extra=json.load(open(f'{proj}/gaps.json')) if __import__('os').path.exists(f'{proj}/gaps.json') else {}
L=json.load(open(f'{proj}/vo/lines.json'))
order=json.load(open(f'{proj}/order.json')) if __import__('os').path.exists(f'{proj}/order.json') else list(range(len(L)))
def disp(s):
    for a,b in rep.items(): s=s.replace(a,b)
    return s
def chunks(text,s,e,maxc=24):
    sents=re.split(r'(?<=[.?!:])\s+',text); out=[]
    tot=sum(len(x) for x in sents); t=s
    for se in sents:
        d=(e-s)*len(se)/tot; w=se.split(); n=max(1,-(-len(se)//maxc))
        # balance words into n groups by chars
        grp=[];cur=[];target=len(se)/n
        for x in w:
            cur.append(x)
            if len(' '.join(cur))>=target and len(grp)<n-1: grp.append(cur);cur=[]
        if cur: grp.append(cur)
        if len(grp)>1 and len(grp[-1])==1: grp[-2]+=grp[-1]; grp.pop()
        tt=t
        for g in grp:
            gs=' '.join(g); dd=d*len(gs)/sum(len(' '.join(q)) for q in grp)
            out.append({'s':round(tt,3),'e':round(tt+dd,3),'text':gs}); tt+=dd
        t+=d
    out[-1]['e']=e
    return out
def rms(f):
    a=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ac','1','-ar','24000','-f','s16le','-'],capture_output=True).stdout,np.int16)/32768
    n=800; k=len(a)//n; r=np.sqrt((a[:k*n].reshape(k,n)**2).mean(1)); r=r/ (np.percentile(r,95)+1e-6)
    return [round(float(min(1,max(0,x*1.1-0.08))),2) for x in r]
t=0.15; lines=[]; lips={}
for idx,oi in enumerate(order):
    l=L[oi]; t+=extra.get(str(idx),0)
    s=t; e=t+l['dur']
    lines.append({'i':idx,'src':oi,'s':round(s,3),'e':round(e,3),'text':l['text'],'disp':disp(l['text']),'spk':l['spk'],'chunks':chunks(disp(l['text']),s,e)})
    lips[idx]=rms(l['file']); t=e+gap
dur=round(t+1.0,2)
json.dump({'lines':lines,'lips':lips,'dur':dur},open(f'{proj}/timeline.json','w'),ensure_ascii=False)
import os; os.makedirs(f'{proj}/film',exist_ok=True)
open(f'{proj}/film/data.js','w').write('window.DATA='+json.dumps({'lines':lines,'lips':lips,'dur':dur},ensure_ascii=False)+';')
# voice track
sr=48000; vo=np.zeros(int(dur*sr)+sr)
for l in lines:
    a=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',L[l['src']]['file'],'-ac','1','-ar',str(sr),'-f','s16le','-'],capture_output=True).stdout,np.int16)/32768
    i=int(l['s']*sr); vo[i:i+len(a)]+=a
np.save(f'{proj}/vo.npy',vo.astype(np.float32))
# srt
def ts(x): h=int(x//3600);m=int(x%3600//60);s=x%60; return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s-int(s))*1000)):03d}'
srt=[];n=1
for l in lines:
    for c in l['chunks']: srt.append(f"{n}\n{ts(c['s'])} --> {ts(c['e'])}\n{c['text']}\n"); n+=1
open(f'{proj}/subtitles_id.srt','w').write('\n'.join(srt))
for l in lines: print(l['i'],l['s'],l['e'],l['spk'],[c['text'] for c in l['chunks']])
print('DUR',dur)
