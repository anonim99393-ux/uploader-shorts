import wave,numpy as np,subprocess,json
def rd(f): w=wave.open(f); return np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)
c={1:rd('vo2/chunk1.wav'),2:rd('vo2/chunk2.wav')}
C=dict(a1=(1,.29,2.57),a2=(1,3.20,5.08),a3=(1,5.76,9.38),b1=(1,10.26,13.31),b2=(1,13.92,16.51),c1=(1,17.42,20.15),c2=(1,20.95,24.99),d1=(1,25.86,29.88),d2=(1,30.74,34.35),e1=(2,.41,2.11),e2=(2,2.60,5.17),f5=(2,5.68,6.27),f4=(2,6.55,7.14),f3=(2,7.46,8.06),f2=(2,8.28,8.88),f1=(2,9.08,9.73),fd=(2,10.30,10.59),fg=(2,11.03,11.36),g1=(2,12.47,15.39),g2=(2,15.63,17.23),h1=(2,18.44,19.94),h2=(2,20.55,21.57),h3=(2,21.80,25.36),i1=(2,25.95,29.35))
D={}
for k,(n,a,b) in C.items():
    x=c[n][int(max(0,a-.07)*24000):int((b+.12)*24000)].copy(); m=240; x[:m]*=np.linspace(0,1,m); x[-960:]*=np.linspace(1,0,960)
    w=wave.open(f'v/{k}.wav','wb'); w.setnchannels(1);w.setsampwidth(2);w.setframerate(24000);w.writeframes(x.astype(np.int16).tobytes());w.close(); D[k]=round(len(x)/24000,2)
json.dump(D,open('v/dur.json','w')); print(D)
