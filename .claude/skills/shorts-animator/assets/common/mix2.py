# usage: python3 mix2.py <dir> <preset> <music_gain>   ; reads <dir>/timeline.json, <dir>/sfx.json [[t,type,gain]]
import json,wave,sys,numpy as np
from scipy.ndimage import uniform_filter1d, maximum_filter1d
from scipy.signal import butter, sosfilt
d,preset,MG=sys.argv[1],sys.argv[2],float(sys.argv[3])
SR=48000;T=json.load(open(f'{d}/timeline.json'));S=T['S'];DUR=T['DUR'];N=int(SR*(DUR+.5));t=np.arange(N)/SR
rng=np.random.default_rng(7)
def rd(f):
    w=wave.open(f);sr=w.getframerate();x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
    if w.getnchannels()==2:x=x[::2]
    assert sr==SR,(f,sr);return x
def add(buf,s,at,g=1.0):
    a=int(at*SR)
    if a<0:s=s[-a:];a=0
    n=min(len(s),len(buf)-a)
    if n>0:buf[a:a+n]+=s[:n]*g
def lp(x,f,o=2):return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2):return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def env(n,att=.005,dec=.3):tt=np.arange(n)/SR;return np.minimum(1,tt/att)*np.exp(-tt/dec)
mtof=lambda m:440*2**((m-69)/12)
vo=np.zeros(N)
for f,s in zip(T['F'],S):add(vo,rd(f),s)
def tone(f,d,kind='sine',dec=.4,att=.004):
    n=int(SR*d);tt=np.arange(n)/SR
    if kind=='sine':x=np.sin(2*np.pi*f*tt)
    elif kind=='marimba':x=np.sin(2*np.pi*f*tt)+.25*np.sin(2*np.pi*f*4*tt)*np.exp(-tt*30)
    elif kind=='bell':x=np.sin(2*np.pi*f*tt)+.35*np.sin(2*np.pi*f*2.76*tt)*np.exp(-tt*6)
    elif kind=='tri':x=2*np.abs(2*((f*tt)%1)-1)-1
    elif kind=='pluck':
        p=max(2,int(SR/f));buf=rng.uniform(-1,1,p);x=np.zeros(n)
        for i in range(n):x[i]=buf[i%p];buf[i%p]=.5*(buf[i%p]+buf[(i+1)%p])*.996
        return x*env(n,att,dec*3)
    return x*env(n,att,dec)
def kick(): n=int(SR*.25);tt=np.arange(n)/SR;return np.sin(2*np.pi*(50+90*np.exp(-tt*30))*tt)*env(n,.002,.12)
def hat(d=.04): n=int(SR*d);return hp(rng.standard_normal(n),7000)*env(n,.001,d/3)
def snare(): n=int(SR*.2);return (hp(rng.standard_normal(n),1500)*.7+np.sin(2*np.pi*190*np.arange(n)/SR)*.4)*env(n,.002,.07)
P={'manual':dict(bpm=112,prog=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],lead='marimba',bass='tri',drums=('kick','hat','wood')),
   'sketch':dict(bpm=100,prog=[[53,57,60],[48,52,55],[50,53,57],[46,50,53]],lead='pluck',bass='sine',drums=('kick','shaker')),
   'map':dict(bpm=92,prog=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],lead='bell',bass='sine',drums=('kick','hat','snare'))}[preset]
beat=60/P['bpm'];bar=4*beat;mus=np.zeros(N)
pat=[0,2,1,2,0,2,1,2]
cache={}
def note(m,kind,d,dec):
    k=(m,kind,d,dec)
    if k not in cache:cache[k]=tone(mtof(m),d,kind,dec)
    return cache[k]
for b in range(int(DUR/bar)+1):
    t0=b*bar;ch=P['prog'][b%4]
    add(mus,note(ch[0]-24,P['bass'],bar*.9,.8),t0,.35);add(mus,note(ch[0]-24,P['bass'],bar*.45,.5),t0+bar/2,.25)
    for k in range(8):
        m=ch[pat[k]]+12+(12 if k in (3,7) and b%2 else 0)
        add(mus,note(m,P['lead'],.6,.25 if P['lead']!='bell' else .5),t0+k*beat/2,.16 if P['lead']!='pluck' else .22)
    for k in range(4):
        if 'kick' in P['drums'] and k in (0,2):add(mus,kick(),t0+k*beat,.45)
        if 'snare' in P['drums'] and k in (1,3):add(mus,snare(),t0+k*beat,.18)
        for h in (0,.5):
            if 'hat' in P['drums']:add(mus,hat(),t0+(k+h)*beat,.10)
            if 'shaker' in P['drums']:add(mus,hat(.07),t0+(k+h)*beat,.08 if h else .05)
            if 'wood' in P['drums'] and h and k%2:add(mus,note(84,'marimba',.15,.04),t0+(k+h)*beat,.10)
fx=np.zeros(N)
def sfx(kind):
    if kind=='click':
        x=np.zeros(int(SR*.05));x[:int(SR*.004)]=rng.standard_normal(int(SR*.004));return hp(x,1500)*.8
    if kind=='pop':x=tone(900,.12,'sine',.03)*.8;x[:3840]+=tone(1400,.08,'sine',.02)*.4;return x
    if kind=='thud':x=lp(rng.standard_normal(int(SR*.3)),300)*env(int(SR*.3),.002,.08)*2;x[:len(kick())]+=kick()*.6;return x
    if kind=='rumble':n=int(SR*1.6);return lp(rng.standard_normal(n),160)*np.sin(np.pi*np.arange(n)/n)*1.4
    if kind=='whoosh':n=int(SR*.5);tt=np.arange(n)/SR;return lp(hp(rng.standard_normal(n),400),3000)*np.sin(np.pi*tt/.5)**2*.6
    if kind=='ding':return sum(tone(mtof(m),1.2,'bell',.5)*.5 for m in (84,88))
    if kind=='buzz':n=int(SR*.35);tt=np.arange(n)/SR;return np.sign(np.sin(2*np.pi*110*tt))*env(n,.005,.15)*.35
    if kind=='wobble':n=int(SR*.9);tt=np.arange(n)/SR;return np.sin(2*np.pi*(220+60*np.sin(2*np.pi*7*tt))*tt)*np.exp(-tt*2.5)*.5
    if kind=='scribble':n=int(SR*.6);x=hp(rng.standard_normal(n),2500)*(0.5+0.5*np.abs(np.sin(2*np.pi*9*np.arange(n)/SR)))*np.exp(-np.arange(n)/SR*2);return x*.35
    if kind=='blip':return tone(mtof(79),.4,'bell',.25)
    if kind=='horn':n=int(SR*.5);tt=np.arange(n)/SR;return (np.sign(np.sin(2*np.pi*370*tt))+np.sign(np.sin(2*np.pi*466*tt)))*.15*np.minimum(1,tt/.01)*np.minimum(1,(.5-tt)/.05)
    if kind=='tick':return tone(2200,.03,'sine',.008)*.6
    if kind=='chime':return sum(tone(mtof(m),1.5,'bell',.6)*.3 for m in (72,76,79,84))
    raise ValueError(kind)
for c in json.load(open(f'{d}/sfx.json')):
    tm,k=c[0],c[1];g=c[2] if len(c)>2 else 1;add(fx,sfx(k),tm,g)
e=maximum_filter1d(uniform_filter1d(np.abs(vo),int(SR*.05)),int(SR*.3));duck=uniform_filter1d(1-.6*np.clip(e/.05,0,1),int(SR*.15))
musd=mus*MG*duck
out=hp(vo+musd+fx*.7,40)
def db(x):return 20*np.log10(np.sqrt(np.mean(x**2))+1e-9)
for a in (S[1],S[len(S)//2]):
    sl=slice(int(a*SR),int((a+3)*SR));print(f'{a:.1f}s voice {db(vo[sl]):.1f} music {db(musd[sl]):.1f}')
w=wave.open(f'{d}/mix.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(out/max(1,np.abs(out).max()/.9),-1,1)*32767).astype(np.int16).tobytes());w.close()
