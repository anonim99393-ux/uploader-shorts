import wave,numpy as np,json
w=wave.open('vo/n.wav'); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float); SR=24000
def g(a,b,p=.06): y=x[int(max(0,a-p)*SR):int((b+p+.05)*SR)].copy(); m=240; y[:m]*=np.linspace(0,1,m); y[-900:]*=np.linspace(1,0,900); return y
Z=lambda s: np.zeros(int(s*SR))
C=dict(n1=[g(.31,4.5)],n2a=[g(5.45,6.98)],n2b=[g(7.98,10.01)],n3a=[g(11.1,12.7)],n3b=[g(13.6,15.91)],n4=[g(25.71,29.87)],n5=[g(35.58,38.2)],n6=[g(39.05,41.28)],n7a=[g(42.15,44.09)],n7b=[g(44.71,47.15)],n8=[g(49.16,50.16),Z(.12),g(50.45,52.0)])
D={}
for k,v in C.items():
    y=np.concatenate(v); W=wave.open(f'vo/{k}.wav','wb'); W.setnchannels(1); W.setsampwidth(2); W.setframerate(SR); W.writeframes(y.astype(np.int16).tobytes()); W.close(); D[k]=round(len(y)/SR,2)
json.dump(D,open('vo/dur.json','w')); print(D)
