# usage: python timeline.py <slug>  -> <slug>/film/timeline.js + <slug>/subs.srt + <slug>/tl.json
import json,sys,glob,os,math,re
slug=sys.argv[1]; GAP=float(sys.argv[2]) if len(sys.argv)>2 else 0.55
files=sorted(glob.glob(f'../{slug}/vo/*.json'),key=lambda p:int(os.path.basename(p)[:-5]))
import subprocess
t=0.12; lines=[]; subs=[]
for f in files:
    d=json.load(open(f)); n=int(os.path.basename(f)[:-5])
    dur=float(subprocess.run(['ffprobe','-v','0','-show_entries','format=duration','-of','csv=p=0',f[:-5]+'.mp3'],capture_output=True,text=True).stdout)
    W=d['words']
    # sentence split then balance chunks <= ~24 chars
    sents=[];cur=[]
    for w in W:
        cur.append(w)
        if re.search(r'[.!?:]$',w[0]): sents.append(cur);cur=[]
    if cur: sents.append(cur)
    for s in sents:
        L=len(' '.join(w[0] for w in s)); k=max(1,math.ceil(L/24)); per=math.ceil(len(s)/k)
        for i in range(0,len(s),per):
            c=s[i:i+per]; subs.append({'a':round(t+c[0][1],3),'b':round(t+c[-1][2]+0.05,3),'text':' '.join(w[0] for w in c),'v':d['voice']})
    lines.append({'n':n,'start':round(t,3),'dur':round(dur,3),'voice':d['voice'],'words':[[w[0],round(t+w[1],3),round(t+w[2],3)] for w in W]})
    t+=dur+GAP
# make subs contiguous inside a line gap < .4
for a,b in zip(subs,subs[1:]):
    if b['a']-a['b']<0.4: a['b']=b['a']
DUR=round(t-GAP+1.2,2)
os.makedirs(f'../{slug}/film',exist_ok=True)
open(f'../{slug}/film/timeline.js','w').write('window.TL='+json.dumps({'lines':lines,'subs':subs,'DUR':DUR})+';')
json.dump({'lines':lines,'DUR':DUR},open(f'../{slug}/tl.json','w'))
def ts(x): h=int(x//3600);m=int(x%3600//60);s=x%60; return f'{h:02}:{m:02}:{s:06.3f}'.replace('.',',')
open(f'../{slug}/subs.srt','w').write('\n'.join(f"{i+1}\n{ts(s['a'])} --> {ts(s['b'])}\n{s['text']}\n" for i,s in enumerate(subs)))
print(slug,'DUR',DUR,[ (l['n'],l['start']) for l in lines])
