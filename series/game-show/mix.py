import json,subprocess,numpy as np
SR=48000;tl=json.load(open('timeline.json'));L=[o['s'] for o in tl['L']];DUR=tl['DUR'];N=int(DUR*SR)+SR
def load(f):
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True);return np.frombuffer(r.stdout,np.float32)
vo=np.zeros(N,np.float32)
for i,s in enumerate(L):
    a=load(f'vo/L{i+1:02d}.mp3');k=int(s*SR);vo[k:k+len(a)]+=a[:N-k]
t=np.arange(N)/SR
def env(n,a=.005,r=.2):
    e=np.ones(n);ka=int(a*SR);e[:ka]=np.linspace(0,1,ka);e*=np.exp(-np.arange(n)/SR/r);return e
def tone(f,d,r=.2,w='sq'):
    n=int(d*SR);x=np.arange(n)/SR;s=np.sin(2*np.pi*f*x)
    if w=='sq':s=np.sign(s)*.5+.5*s
    return (s*env(n,r=r)).astype(np.float32)
# music: 120 bpm game show loop
bpm=124;beat=60/bpm;mus=np.zeros(N,np.float32)
prog=[[261.6,329.6,392],[220,261.6,329.6],[174.6,220,261.6],[196,246.9,293.7]]
nb=int(DUR/beat)+2
for b in range(nb):
    k=int(b*beat*SR);ch=prog[(b//4)%4]
    def add(x,k=k):
        e=min(N,k+len(x));mus[k:e]+=x[:e-k]
    add(tone(ch[0]/2,beat*.9,.25,'sin')*.9)            # bass
    if b%2==1:
        for f in ch:add(tone(f,beat*.5,.08)*.18)        # stab
    hh=(np.random.RandomState(b).randn(int(.05*SR))*env(int(.05*SR),.001,.015)).astype(np.float32)*.25
    add(hh,k+int(beat/2*SR))
    if b%2==0:
        kk=int(.18*SR);x=np.arange(kk)/SR;add((np.sin(2*np.pi*(55+90*np.exp(-x*30))*x)*np.exp(-x*14)).astype(np.float32)*.9)
    mel=[523,659,784,659,587,698,880,698][b%8]
    if (b//8)%2==0: add(tone(mel,beat*.4,.12,'sin')*.12,k+int(beat*.5*SR))
# duck
from scipy.ndimage import uniform_filter1d
venv=uniform_filter1d(np.abs(vo),int(.3*SR));duck=np.where(venv>.01,.35,1.0);duck=uniform_filter1d(duck,int(.25*SR))
mus*=duck*.08
sfx=np.zeros(N,np.float32)
def put(x,s):
    k=int(s*SR);e=min(N,k+len(x));sfx[k:e]+=x[:e-k]
jing=np.concatenate([tone(f,.11,.1) for f in [523,659,784,1047]]+[tone(1047,.35,.25)])*.35
for s in [L[1]-1.1,L[4]-1.1,L[7]-1.1,L[10]-1.1]:
    put(jing,s);n=int(.4*SR);put((np.random.randn(n)*np.linspace(0,1,n)**2*.15).astype(np.float32),s-.4)
ding=(tone(1320,.5,.3,'sin')+tone(1760,.5,.3,'sin')*.6)*.35
buzz=tone(110,.5,.5)*.35+tone(116,.5,.5)*.35
popn=tone(880,.08,.04,'sin')*.3
for s in [L[6]+1.8,L[8]+.9,L[8]+4.2,L[0]+4.85]:put(ding,s)
for s in [L[3]+1.4,L[8]+1.8,L[8]+5.8,3.45]:put(buzz,s)
for s in [1.1,2.5,L[2]+4.6,L[2]+5.4,L[5]+3.6]+[L[11]+w for w in [.7,1.25,1.9,2.6]]:put(popn,s)
mix=vo+mus+sfx;mix/=max(1,np.abs(mix).max()/0.95)
for a,b in [(5,9),(30,34)]:
    i,j=int(a*SR),int(b*SR);print(a,'vo dB',20*np.log10(np.sqrt((vo[i:j]**2).mean())+1e-9),'mus dB',20*np.log10(np.sqrt((mus[i:j]**2).mean())+1e-9))
mix[:int(DUR*SR)].astype(np.float32).tofile('mix.f32')
