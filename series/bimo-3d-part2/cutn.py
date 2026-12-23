import wave,numpy as np,json
SR=24000
def rd(f): w=wave.open(f); return np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)
X={k:rd(f'vo/{k}.wav') for k in('n','r','nl','nx')}
def g(k,a,b,p=.07): y=X[k][int(max(0,a-p)*SR):int((b+p+.07)*SR)].copy(); m=240; y[:m]*=np.linspace(0,1,m); y[-1200:]*=np.linspace(1,0,1200); return y
Z=lambda s: np.zeros(int(s*SR))
C=dict(s1=[g('nl',.0,3.24)],s2=[g('nx',3.30,3.47,.03),g('nx',3.83,4.21,.05),g('nx',4.64,5.43,.05),g('nx',5.84,6.90,.05)],k1=[g('r',.0,3.0)])
D={}
for k,v in C.items():
    y=np.concatenate(v); W=wave.open(f'vo/{k}.wav','wb'); W.setnchannels(1); W.setsampwidth(2); W.setframerate(SR); W.writeframes(y.astype(np.int16).tobytes()); W.close(); D[k]=round(len(y)/SR,2)
json.dump(D,open('vo/dur.json','w')); print(D)
