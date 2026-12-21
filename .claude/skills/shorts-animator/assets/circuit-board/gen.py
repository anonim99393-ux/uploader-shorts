import json,re
T=json.load(open('timeline.json')); S,D,L=T['starts'],T['durs'],T['lines']
def wt(i,w,off=0):
    k=L[i].find(w); assert k>=0,(i,w)
    return round(S[i]+D[i]*k/len(L[i])+off,3)
C=dict(hookBreak=wt(0,'putus',0.15),hookKok=wt(0,'Kok'),
 l3queue=wt(2,'antrean'),l3break=wt(2,'putus',0.1),l4dark=S[3]+0.25,l4zero=wt(3,'Arus'),l4all=wt(3,'Semua'),
 l5shunt=wt(4,'namanya'),l6fil=wt(5,'putus',0.1),l6shunt=wt(5,'nyambung'),l6others=wt(5,'lampu lain'),
 l7a=wt(6,'kebanyakan',0.2),l7b=wt(6,'copot',0.1),l8par=wt(7,'paralel'),l8break=wt(7,'satu mati',0.1),l8safe=wt(7,'aman'),
 l9q=wt(8,'Tulis'),l9g=wt(8,'Gabut'),
 like=wt(9,'like'),komen=wt(9,'komen'),share=wt(9,'share'),sub=wt(9,'subscribe'))
# subtitles: split at . ? ! : , then balance to <=34 chars
subs=[]
for i,l in enumerate(L):
    parts=[p.strip() for p in re.split(r'(?<=[.?!:,])\s+',l) if p.strip()]
    # merge tiny parts
    m=[]
    for p in parts:
        if m and (len(p)<12 or len(m[-1])<12) and len(m[-1])+len(p)<40: m[-1]+=' '+p
        else: m.append(p)
    tot=sum(len(p) for p in m); t=S[i]
    for j,p in enumerate(m):
        d=D[i]*len(p)/tot
        subs.append([round(t-(0.05 if (i or j) else 1),3),round(t+d+(0.3 if j==len(m)-1 else 0),3),p]); t+=d
open('film/data.js','w').write('window.DATA='+json.dumps(dict(S=S,D=D,L=L,DUR=T['dur'],C=C,SUB=subs))+';')
json.dump(dict(C=C,S=S,D=D),open('cues.json','w'),indent=1)
for s in subs: print(s)
print(C)
