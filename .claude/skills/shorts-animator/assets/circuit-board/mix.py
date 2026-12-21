import json,wave,numpy as np,subprocess
from scipy.ndimage import uniform_filter1d, maximum_filter1d
from scipy.signal import butter, sosfilt
SR=48000
T=json.load(open('timeline.json'));CU=json.load(open('cues.json'));C=CU['C'];S=T['starts'];DUR=T['dur']
N=int(SR*(DUR+0.5));t=np.arange(N)/SR
def rd(f):
    w=wave.open(f);x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768;assert w.getframerate()==SR;return x
vo=np.zeros(N)
for i in range(10):
    x=rd(f'vo/{i+1:02d}.wav');a=int(S[i]*SR);vo[a:a+len(x)]+=x[:N-a]
def lp(x,f,o=2):return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2):return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def add(buf,s,at,g=1.0):
    a=int(at*SR)
    if a<0: s=s[-a:];a=0
    n=min(len(s),len(buf)-a)
    if n>0: buf[a:a+n]+=s[:n]*g
def env(n,att=.005,dec=.3):
    tt=np.arange(n)/SR;return np.minimum(1,tt/att)*np.exp(-tt/dec)
mtof=lambda m:440*2**((m-69)/12)
# ---- music
bpm=104;beat=60/bpm;bar=4*beat
prog=[[55,59,62],[52,55,59],[48,52,55],[50,54,57]]  # G Em C D
mus=np.zeros(N);drm=np.zeros(N)
rng=np.random.default_rng(3)
def bell(f,d=1.2):
    n=int(SR*d);tt=np.arange(n)/SR
    return (np.sin(2*np.pi*f*tt)+.35*np.sin(2*np.pi*f*2.76*tt)*np.exp(-tt*6)+.15*np.sin(2*np.pi*f*5.4*tt)*np.exp(-tt*12))*env(n,.002,.45)
def pad(fs,d):
    n=int(SR*d);tt=np.arange(n)/SR;x=sum(np.sin(2*np.pi*f*tt+np.sin(2*np.pi*.3*tt))*0.33 for f in fs)
    e=np.minimum(1,tt/.4)*np.minimum(1,(d-tt)/.4);return x*e
nb=int(DUR/bar)+1
quiet=lambda tm:(C['hookBreak']<tm<S[1]-.1) or (C['l3break']<tm<S[4]-.1)
for b in range(nb):
    t0=b*bar;ch=prog[b%4]
    mus_pad=pad([mtof(m) for m in ch],bar);add(mus,mus_pad,t0,.10)
    # bass
    n=int(SR*bar);tt=np.arange(n)/SR;bs=np.sin(2*np.pi*mtof(ch[0]-24)*tt)*env(n,.01,.9);add(mus,bs,t0,.22)
    for k in range(8):
        tm=t0+k*beat/2
        if quiet(tm): continue
        m=ch[[0,1,2,1,0+12-12,2,1,2][k]]+12+(12 if k in(3,6) else 0)
        add(mus,bell(mtof(m)),tm,.09)
        # shaker / jingle
        nz=rng.standard_normal(int(SR*.06))*env(int(SR*.06),.002,.02);add(drm,hp(nz,6000),tm,.10 if k%2 else .05)
        if k in (2,6):
            jn=rng.standard_normal(int(SR*.25))*env(int(SR*.25),.003,.08);add(drm,hp(jn,7000,4),tm,.12)
    for k in (0,2):
        tm=t0+k*beat
        if quiet(tm):continue
        n=int(SR*.25);tt=np.arange(n)/SR;kick=np.sin(2*np.pi*(55+90*np.exp(-tt*30))*tt)*env(n,.002,.12);add(drm,kick,tm,.35)
# hum drone (mains, G1 ~49 Hz)
hum=(np.sin(2*np.pi*49*t)+.3*np.sin(2*np.pi*98*t))*.025
mus=mus+drm+hum
# ---- sfx
fx=np.zeros(N)
def zap(at,g=1):
    n=int(SR*.35);tt=np.arange(n)/SR;x=rng.standard_normal(n)*env(n,.001,.06)+np.sign(np.sin(2*np.pi*(900-700*tt/.35)*tt))*env(n,.001,.08)*.5;add(fx,hp(x,300),at,.5*g)
def powerdown(at):
    n=int(SR*.9);tt=np.arange(n)/SR;f=220*np.exp(-tt*2.5);x=np.sin(2*np.pi*np.cumsum(f)/SR)*(1-tt/.9);add(fx,x,at,.25)
def click(at,g=1):
    for d in (0,.018):
        n=int(SR*.02);x=rng.standard_normal(n)*env(n,.0005,.004);add(fx,hp(x,1500),at+d,.5*g)
def whoosh(at):
    n=int(SR*.5);tt=np.arange(n)/SR;x=lp(hp(rng.standard_normal(n),400),3000)*np.sin(np.pi*tt/.5)**2;add(fx,x,at,.12)
def chime(at,ms=(79,83,86,91),g=1):
    for k,m in enumerate(ms):add(fx,bell(mtof(m),1.5),at+k*.07,.12*g)
def blip(at,m):add(fx,bell(mtof(m),.5),at,.18)
zap(C['hookBreak']);powerdown(C['hookBreak']+.1)
for tm in [S[1],S[4],S[6],S[7],S[8]]: whoosh(tm-.25);click(tm+.25)
click(S[2]+.45,.6)
zap(C['l3break']);powerdown(C['l3break']+.1)
click(C['l4zero'],.8)
chime(C['l5shunt'],(76,79,83))
zap(C['l6fil'],.8);chime(C['l6shunt'])
tA=C['l7a']
for k,d in enumerate([-1.2,-.8,-.4,0]): zap(tA+d,.5 if k<3 else 1)
powerdown(tA+.2)
click(C['l7b']-.2);powerdown(C['l7b']+.3)
zap(C['l8break']);chime(C['l8break']+.45,(79,83,86))
for k,m in zip(['like','komen','share','sub'],[79,83,86,91]): blip(C[k],m)
chime(S[8],(67,71,74,79),.8)
# ---- ducking
e=maximum_filter1d(uniform_filter1d(np.abs(vo),int(SR*.05)),int(SR*.3))
duck=1-0.6*np.clip(e/0.05,0,1); duck=uniform_filter1d(duck,int(SR*.15))
MG=0.9
out=vo*1.0+mus*MG*duck+fx*0.8
def db(x):return 20*np.log10(np.sqrt(np.mean(x**2))+1e-9)
for a,b in [(5,8),(20,23),(37,40)]:
    sl=slice(int(a*SR),int(b*SR));print(f'{a}-{b}s voice {db(vo[sl]):.1f}  music {db((mus*MG*duck)[sl]):.1f}')
out=hp(out,40)
w=wave.open('mix.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(out/ max(1,np.abs(out).max()/0.9),-1,1)*32767).astype(np.int16).tobytes());w.close()
