import json,re,subprocess,os,sys
LIKE=('lampu-natal/vo/10.wav','Jangan lupa like, komen, share, dan subscribe!','R')
def lines(p):return [l.strip() for l in open(p) if l.strip()]
def build(name,items):
    os.makedirs(f'{name}/film',exist_ok=True)
    S=[];D=[];L=[];K=[];F=[];t=0.12
    for f,txt,spk in items:
        d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]))
        if S and K[-1]!=spk: t+=0.1
        S.append(round(t,3));D.append(round(d,3));L.append(txt);K.append(spk);F.append(f);t+=d+0.36
    dur=round(S[-1]+D[-1]+1.5,2)
    subs=[]
    for i,l in enumerate(L):
        parts=[p.strip() for p in re.split(r'(?<=[.?!:,])\s+',l) if p.strip()]
        m=[]
        for p in parts:
            if m and (len(p)<12 or len(m[-1])<12) and len(m[-1])+len(p)<42: m[-1]+=' '+p
            else: m.append(p)
        tot=sum(len(p) for p in m);tt=S[i]
        for j,p in enumerate(m):
            d=D[i]*len(p)/tot
            subs.append([round(tt-(0.05 if (i or j) else 1),3),round(tt+d+(0.3 if j==len(m)-1 else 0),3),p,K[i]]);tt+=d
    data=dict(S=S,D=D,L=L,K=K,DUR=dur,SUB=subs)
    open(f'{name}/film/data.js','w').write('window.DATA='+json.dumps(data)+';')
    json.dump(dict(data,F=F),open(f'{name}/timeline.json','w'),indent=1)
    print(name,dur,len(L))
R=lambda d,i:(f'{d}/vo/{i:02d}.wav',lines(f'{d}/raka.txt')[i-1],'R')
O=lambda i:(f'vo2027/{i:02d}.wav',lines('vo2027/orus.txt')[i-1],'O')
build('tol',[R('tol',1),R('tol',2),R('tol',3),O(1),R('tol',4),R('tol',5),R('tol',6),R('tol',7),O(2),R('tol',8),LIKE])
build('mudik',[R('mudik',i) for i in range(1,7)]+[O(3),R('mudik',7),R('mudik',8),LIKE])
build('hp',[R('hp',i) for i in range(1,10)]+[LIKE])
