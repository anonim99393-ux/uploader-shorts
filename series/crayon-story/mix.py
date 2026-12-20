import json,subprocess,numpy as np
from scipy.ndimage import uniform_filter1d
from scipy.signal import lfilter
SR=48000;tl=json.load(open('timeline.json'));L=[o['s'] for o in tl['L']];DUR=tl['DUR'];N=int(DUR*SR)+SR
def load(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32)
vo=np.zeros(N,np.float32)
for i,s in enumerate(L):
    a=load(f'vo/L{i+1:02d}.mp3');k=int(s*SR);vo[k:k+len(a)]+=a[:N-k]
t=np.arange(N)/SR
def pl(f,d,r=.6,h=(1,.4,.2)):
    n=int(d*SR);x=np.arange(n)/SR;s=sum(a*np.sin(2*np.pi*f*(j+1)*x) for j,a in enumerate(h));e=np.exp(-x/r)*np.minimum(1,x/.004);return (s*e).astype(np.float32)
def put(buf,x,s):
    k=int(s*SR);e=min(N,k+len(x));
    if e>k:buf[k:e]+=x[:e-k]
mus=np.zeros(N,np.float32);bpm=84;b=60/bpm
# music-box lullaby, minor-ish while raining, major after rainbow
mel_rain=[659,587,523,494,523,587,523,440];mel_sun=[784,880,988,1047,988,880,784,659]
bass_rain=[220,175,196,165];bass_sun=[262,196,220,175]
for i in range(int(DUR/b)+1):
    s=i*b;sun=s>L[9]+1.5
    m=(mel_sun if sun else mel_rain)[i%8]
    if i%2==0 or sun: put(mus,pl(m,1.2,.5,(1,.3,.15,.05))*.25,s)
    if i%4==0: put(mus,pl((bass_sun if sun else bass_rain)[(i//4)%4]/2,b*4,1.2,(1,.5))*.35,s)
# rain ambience: filtered noise, fades out after rainbow
rn=np.random.RandomState(1).randn(N).astype(np.float32);rn=lfilter([1],[1,-.85],rn).astype(np.float32)
rain_env=np.clip(1-(t-(L[9]+.8))/2.5,0,1);rain=rn/np.abs(rn).max()*.07*rain_env
rain*=np.where((t>L[4]+1.2)&(t<L[6]),.6,1)
sfx=np.zeros(N,np.float32)
n=int(.35*SR);x=np.arange(n)/SR
put(sfx,(np.random.randn(n)*np.exp(-x*12)*.25).astype(np.float32)+(np.sin(2*np.pi*(90+300*np.exp(-x*25))*x)*np.exp(-x*10)*.5).astype(np.float32),L[4]+.2) # umbrella fwump
for s0 in [L[2]+1.2,L[4]+1.2]:
    for j,f in enumerate([1568,2093,2637,3136]):put(sfx,pl(f,.8,.3)*.12,s0+j*.07)
for j,f in enumerate([523,659,784,1047,1319,1568,2093]):put(sfx,pl(f,1.5,.6)*.12,L[9]+2.4+j*.2) # rainbow
for j,w in enumerate([.7,1.3,1.9,2.6]):put(sfx,pl(880+j*220,.25,.08)*.25,L[11]+w)
put(sfx,pl(1046,.3,.1)*.2,L[3]+.3)
venv=uniform_filter1d(np.abs(vo),int(.3*SR));duck=uniform_filter1d(np.where(venv>.01,.4,1.0),int(.3*SR))
mus*=duck*.17;rain*=duck
mix=vo+mus+rain+sfx;mix/=max(1,np.abs(mix).max()/.95)
for a,c in [(0,5),(40,45)]:
    i,j=int(a*SR),int(c*SR);print(a,'vo',round(20*np.log10(np.sqrt((vo[i:j]**2).mean())),1),'bg',round(20*np.log10(np.sqrt(((mus+rain)[i:j]**2).mean())),1))
mix[:int(DUR*SR)].tofile('mix.f32')
