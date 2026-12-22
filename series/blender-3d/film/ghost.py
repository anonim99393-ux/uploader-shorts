import re,os,sys
import numpy as np
from PIL import Image
from multiprocessing import Pool
SH=[(n,round(float(a)*24),round(float(b)*24)) for n,a,b in re.findall(r"@shot\('(\w+)',([\d.]+),([\d.]+)\)",open('film/shots.py').read())]
def sh(i):
    x=np.asarray(Image.open(f'seq/{i:05d}.jpg').convert('L').resize((640,360)),float); g=np.abs(np.diff(x,axis=1))[:-1]+np.abs(np.diff(x,axis=0))[:,:-1]
    return np.array([[g[r*60:r*60+60,c*80:c*80+80].mean() for c in range(8)] for r in range(6)])+.6
def one(s):
    n,a,b=s; r=[]
    for i in range(a+1,b-1,2):
        if os.path.exists(f'frames/{i:05d}.jpg'): continue
        m=(sh(i-1)+sh(i+1))/2; q=sh(i)/m; w=m>2.2; r.append((np.percentile(q[w],8) if w.any() else 1,i))
    if not r: return n,0,0,0
    v=np.array([x[0] for x in r]); open(f'film/bad_{n}.txt','w').write('\n'.join(str(i) for q,i in r if q<.80)); return n,len(r),round(float(np.median(v)),2),int((v<.72).sum())
with Pool(4) as p:
    for x in p.imap(one,SH): print(*x,flush=True)
