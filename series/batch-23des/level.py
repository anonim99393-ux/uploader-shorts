# samakan volume tiap baris (RMS bagian yang bersuara) di vo.npy
import json,sys,numpy as np
v=sys.argv[1]; T=json.load(open(f'{v}/timeline.json')); a=np.load(f'{v}/vo.npy').copy(); SR=48000; seg=[]
for l in T['lines']:
    i,j=int(l['s']*SR),int(l['e']*SR); x=a[i:j]; n=2400; k=len(x)//n; r=np.sqrt((x[:k*n].reshape(k,n)**2).mean(1)); act=r[r>r.max()*.15]; seg.append((i,j,float(np.sqrt((act**2).mean())),l))
tgt=np.median([s[2] for s in seg])
for i,j,r,l in seg:
    g=float(np.clip(tgt/r,.35,4)); a[i:j]*=g; print(l['i'],l['spk'],round(20*np.log10(g),1),'dB')
np.save(f'{v}/vo.npy',np.clip(a,-1,1))
