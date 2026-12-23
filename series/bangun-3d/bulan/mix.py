import numpy as np, soundfile as sf, json, subprocess, re
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.ndimage import uniform_filter1d, maximum_filter1d
SR=48000; TL=json.load(open('timeline.json')); DUR=TL['dur']; N=int(DUR*SR); P=TL['p']; A=lambda i:P[i]['a']; B=lambda i:P[i]['b']
rng=np.random.default_rng(3); tt=lambda d:np.arange(int(d*SR))/SR; nz=lambda d:rng.standard_normal(int(d*SR))
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def lp(x,c,o=2): return sosfilt(butter(o,c,'low',fs=SR,output='sos'),x)
def hp(x,c,o=2): return sosfilt(butter(o,c,'high',fs=SR,output='sos'),x)
def fade(x,a=.005,r=.03):
    n=len(x); a=min(n,int(a*SR)); r=min(n,int(r*SR)); x=x.copy(); x[:a]*=np.linspace(0,1,a); x[-r:]*=np.linspace(1,0,r); return x
def sweep(f0,f1,d,k=1.): t=tt(d); u=(t/d)**k; return np.sin(2*np.pi*np.cumsum(f0*(f1/f0)**u)/SR)
bus={k:np.zeros((N+SR*3,2)) for k in('mus','sfx','amb')}
def add(b,x,t,g=1.,pan=0.):
    i=int(t*SR); x=np.asarray(x); 
    if i<0: x=x[-i:]; i=0
    x=x[:len(bus[b])-i]; l,r=np.cos((pan+1)*np.pi/4)*1.414,np.sin((pan+1)*np.pi/4)*1.414
    bus[b][i:i+len(x),0]+=x*g*l; bus[b][i:i+len(x),1]+=x*g*r
f=lambda m:440*2**((m-69)/12)
# ---- sound effects
def pop(p=1.): return fade(sweep(300*p,900*p,.09)*np.exp(-tt(.09)*22))
def bub(p=1.): return fade(sweep(380*p,1100*p,.07,.6)*np.exp(-tt(.07)*30))
def whoosh(d,lo,hi):
    x=nz(d); t=tt(d); y=np.zeros_like(x); n=8
    for k in range(n): c=lo*(hi/lo)**((k+.5)/n); w=np.exp(-((t/d*n-k-.5)**2)/1.2); y+=bp(x,c*.7,c*1.4)*w
    return y*np.sin(np.pi*np.clip(t/d,0,1))**.7
def thud(fr=70,d=.4,n=.4): t=tt(d); return np.sin(2*np.pi*np.cumsum(fr*(1+1.5*np.exp(-t*28)))/SR)*np.exp(-t*9)+lp(nz(d),700)*np.exp(-t*30)*n
def clank(fr=520,d=1.1): t=tt(d); return sum(np.sin(2*np.pi*fr*k*t+k)*np.exp(-t*(5+3*i))*g for i,(k,g) in enumerate([(1,.7),(2.76,.5),(5.4,.35),(8.9,.2)]))+hp(nz(d),2500)*np.exp(-t*70)*.6
def ding():
    o=np.zeros(int(1.3*SR))
    for j,m in enumerate([76,83,88]): t=tt(1.3-j*.075); o[int(j*.075*SR):][:len(t)]+=(np.sin(2*np.pi*f(m)*t)+.35*np.sin(2*np.pi*f(m)*3*t)*np.exp(-t*9))*np.exp(-t*4.5)
    return o
def fail():
    o=np.zeros(int(.75*SR))
    for j,m in enumerate([57,51]): t=tt(.3+.12*j); x=np.tanh(2.2*np.sin(2*np.pi*f(m)*t*(1-.02*j*t))+.8*np.sin(4*np.pi*f(m)*t)); o[int(j*.2*SR):][:len(t)]+=fade(lp(x,1500),.01,.1)
    return o
def splash(d=1.4): t=tt(d); return (bp(nz(d),500,5000)*np.exp(-t*3.2)+lp(nz(d),300)*np.exp(-t*7)*2)*np.minimum(1,t*40)
def glass(d=1.3):
    o=hp(nz(d),2500)*np.exp(-tt(d)*9)*.9
    for _ in range(60): s=rng.random()**2*.8; fr=rng.uniform(2200,9000); t=tt(.25); x=np.sin(2*np.pi*fr*t)*np.exp(-t*rng.uniform(15,50))*rng.uniform(.08,.35); i=int(s*SR); o[i:i+len(x)]+=x[:len(o)-i]
    return o
def crackle(d,n):
    o=np.zeros(int(d*SR)+2000)
    for _ in range(n): i=int(rng.random()**.6*d*SR); x=hp(nz(.02),1800)*np.exp(-tt(.02)*250)*rng.uniform(.3,1); o[i:i+len(x)]+=x
    return o
def creak(d,f0=95,f1=140):
    t=tt(d); fr=f0+(f1-f0)*(t/d)+18*np.sin(t*9); ph=np.cumsum(fr)/SR; x=(ph%1<.09).astype(float)*(1+.5*np.sin(t*31)); return fade(bp(x,300,2400)*2.6+bp(x,700,900)*3,.05,.15)
def trumpet():
    d=.95; t=tt(d); fr=330+260*np.sin(np.pi*np.clip(t/d,0,1))**.8+14*np.sin(t*70); ph=2*np.pi*np.cumsum(fr)/SR; x=sum(np.sin(ph*k)/k**.7 for k in range(1,14)); return fade(np.tanh(bp(x,500,3200)*.9)*(.7+.3*np.sin(t*70)),.04,.2)
def rush(d,a=3.): t=tt(d); return (bp(nz(d),200,3500)+lp(nz(d),250)*2.2)*np.minimum(1,t*25)*np.exp(-t*a/d)
def snore(): 
    t=tt(1.0); x=((np.cumsum(38+8*np.sin(t*3))/SR)%1)-.5; return fade(bp(x,120,900)*np.sin(np.pi*t)**2*2,.05,.1)
def tick(): return bp(nz(.03),1800,4500)*np.exp(-tt(.03)*180)*2
def swell(d=1.5): t=tt(d); return fade((np.sin(2*np.pi*46*t)+.6*np.sin(2*np.pi*69.3*t)+.4*np.sin(2*np.pi*49*t))*np.sin(np.pi*t/d)**.6,.1,.3)
e=lambda *a,**k: add('sfx',*a,**k)

def boom(d=1.6): t=tt(d); return np.tanh((np.sin(2*np.pi*np.cumsum(46+70*np.exp(-t*14))/SR)*np.exp(-t*3.2)*1.6+lp(nz(d),900)*np.exp(-t*6)*1.6)*1.3)
def hiss(d,lo=1800,hi=9000): return fade(bp(nz(d),lo,min(hi,20000)),.05,.25)
def zap(): return fade(sweep(2600,180,.22,.5)*np.exp(-tt(.22)*7)+hp(nz(.22),3000)*np.exp(-tt(.22)*30)*.6)
def laser(): return whoosh(.32,4500,500)
def stretch(d=.6): t=tt(d); return fade(sweep(140,420,d,1.6)*(.6+.4*np.sin(t*60)),.03,.1)
def shovel(): return bp(nz(.32),500,3500)*np.sin(np.pi*np.linspace(0,1,int(.32*SR)))**2
def beep(m=84,d=.09): t=tt(d); return fade(np.sin(2*np.pi*f(m)*t)+.3*np.sin(4*np.pi*f(m)*t),.004,.02)
def grind(d): t=tt(d); return fade(bp(nz(d),900,5200)*(.45+.55*(np.sin(t*50)>.1))+bp(nz(d),200,600)*.8,.05,.15)
def boing(): t=tt(.7); return np.sin(2*np.pi*np.cumsum(230+160*np.exp(-t*3)*np.sin(t*34))/SR)*np.exp(-t*4.5)
e=lambda *a,**k: add('sfx',*a,**k)
# hook, explosion
for j,m in enumerate([72,79,84,91]): t=tt(1.2); e((np.sin(2*np.pi*f(m)*t)+.3*np.sin(6*np.pi*f(m)*t)*np.exp(-t*8))*np.exp(-t*4),.12+j*.09,.10)
e(hiss(A(4)-A(2)-.6)*np.linspace(.3,1,len(hiss(A(4)-A(2)-.6))),A(2)+.6,.16); e(creak(1.7,70,190),A(3)+.3,.45); e(stretch(1.6),A(3)+.3,.10)
e(boom(),A(4)+.06,1.05); e(glass(),A(4)+.08,.35); [e(clank(rng.uniform(180,420),.7),A(4)+.4+i*.3,.22,rng.uniform(-.7,.7)) for i in range(5)]; e(whoosh(1.4,900,200),A(4)+.3,.6)
for i in range(5): e(pop(.7+i*.1),A(6)+.5+i*.06,.4)
e(stretch(1.1),A(6)+.25,.14)
for i,d in enumerate((.42,.95)): e(thud(74-i*6,.45,.6),A(8)+d,.95); e(pop(.6),A(8)+d,.25)
e(trumpet(),A(8)+1.1,.30); e(creak(1.4,80,120),A(9)+.2,.35)
# inflate, arrows, meteor
for i in range(6): e(shovel(),A(10)+.3+i*.72,.10)
e(hiss(.9,400,3500),A(12)+.1,.4); e(sweep(110,330,.7,.6)*np.exp(-tt(.7)*2),A(12)+.1,.4); e(boing(),A(12)+.55,.3)
for i in range(9): e(pop(.7+i*.05),A(13)+i*.05,.26)
for i in range(3): e(stretch(.35),A(13)+.3+i*.7,.12)
e(fade(whoosh(A(20)-A(18),2400,300),.5,.01),A(18)+.1,.45); e(laser(),A(20)-.2,.6); e(thud(120,.35,1.),A(20)+.03,.9); e(hiss(A(22)-A(20)),A(20)+.05,.20)
dg=B(22)-A(22); e(fade(lp(nz(dg),1400)*(.6+.4*np.sin(tt(dg)*21)),.2,.3),A(22)+.1,.42); [e(shovel(),A(22)+.15+i*.62,.35) for i in range(5)]
for i,d in enumerate([.1,.42,.75,1.1,1.45,1.85]): e(laser(),A(23)+d-.3,.25,(-.5,.5)[i%2]); e(thud(95,.25,.8),A(23)+d,.6,(-.5,.5)[i%2])
for i in range(7): e(zap(),A(24)+.1+i*.17,.10,(-1)**i*.5)
# door, airlock
for i in range(6): e(thud(150,.08,.9),A(26)+.15+i*.26,.22)
e(clank(260,.6),A(27)+.12,.35); e(boom(1.0),A(28)-.05,.5); e(hiss(2.3,300,5000),A(28)-.05,.55); e(whoosh(1.5,600,180),A(28),.7)
e(sweep(700,200,.6),A(29)+.05,.14); e(clank(220,.7),A(30)+.05,.4); e(clank(300,.6),A(30)+.3,.3)
e(beep(79),A(31),.2); e(thud(70,.35,.7),A(32)+.28,.7); e(clank(200,.6),A(32)+.28,.3); e(hiss(A(34)-A(33)),A(33),.33); e(beep(84),A(34)+.3,.2); e(beep(88),A(34)+.42,.2); e(clank(330,.6),A(34)+.45,.3)
# night, move
e(sweep(330,80,1.2)*np.exp(-tt(1.2)*1.5),A(36)+.2,.25)
x=A(37); 
while x<B(37)-.05: e(tick(),x,.4); x+=(B(37)-A(37))/14
e(sweep(420,60,.8)*np.exp(-tt(.8)*2),A(38)+.15,.35); e(fade(bp(nz(A(40)-A(39)),250,900)*(.6+.4*np.sin(tt(A(40)-A(39))*3)),.3,.3),A(39),.38)
for i in range(26): e(thud(900,.03,.5),A(39)+.3+i*.075,.10)
for i in range(5): e(thud(85,.25,.8),A(40)+.15+i*.6,.45); e(shovel(),A(40)+.3+i*.6,.32)
e(creak(2.2,60,80),A(40)+.3,.3); e(whoosh(1.9,200,900),A(42)+.3,.6)
for j,m in enumerate([60,64,67,71,74,79]): t=tt(1.8); e((np.sin(2*np.pi*f(m)*t)+.4*np.sin(4*np.pi*f(m)*t))*np.exp(-t*2.2),A(42)+.9+j*.06,.10)
e(beep(76,.06),A(44)+.05,.2); e(sweep(200,560,.9,.7)*np.exp(-tt(.9)*1.6),A(45)+.05,.25); e(thud(180,.15,.6),A(45)+1.0,.5); e(thud(80,.3,.6),A(45)+2.15,.5)
for i in range(4): e(thud(150,.08,.9),A(46)+.2+i*.27,.22)
for i in range(4): e(creak(.32,130,210),A(47)+.1+i*.42,.5); e(thud(100,.15,.8),A(47)+.38+i*.42,.4)
# dust, seal
for i in range(9): e(shovel(),A(48)+.1+i*.36,.16,rng.uniform(-.5,.5))
for i in range(14): fr=rng.uniform(2500,6500); t=tt(.5); e(np.sin(2*np.pi*fr*t)*np.exp(-t*11),A(50)+.05+i*.13,.07,rng.uniform(-.7,.7))
e(grind(B(51)-A(51)),A(51),.38); e(hiss(1.2),A(51)+.8,.13)
# suitport
e(clank(240,.7),A(52)+.05,.4); e(pop(.8),A(52)+.35,.45); e(pop(1.),A(52)+.6,.45); [e(thud(150,.07,.9),A(54)+.05+i*.2,.25) for i in range(4)]; e(hiss(.35),A(54)+.8,.25); e(clank(420,.5),A(54)+.95,.35); e(beep(88),A(54)+1.05,.2)
for i in range(5): e(shovel(),A(55)+i*.2,.10); e(pop(1.2),A(56),.3)
# finale
for j,m in enumerate([60,64,67,72,76]): t=tt(1.6); e((np.sin(2*np.pi*f(m)*t)+.4*np.sin(4*np.pi*f(m)*t))*np.exp(-t*2.6),A(57)+j*.07,.12)
e(fade(lp(nz(2.5),700)*1.5+lp(nz(2.5),150)*3,.3,.5),A(58),.38,-.5); e(thud(60,.5,.6),A(58)+2.2,.6,-.4)
for i in range(3): e(bub(1+.2*i),A(60)-.05+i*.08,.35)
e(boing(),A(60)+.25,.22); e(sweep(300,900,.8)*np.exp(-tt(.8)*2),A(61),.10); t=tt(1.7); e(fade((np.sin(2*np.pi*f(64)*t)+np.sin(2*np.pi*f(60)*t))*np.exp(-t*1.2),.1,.3),A(62),.06)
e(whoosh(.4,1500,300),A(64)-.1,.5); e(clank(480,.7),A(64)+.32,.22)
dd=B(65)-A(65); [e(pop(.9+i*.18),A(65)+dd*k,.6,(-.6,-.2,.2,.6)[i]) for i,k in enumerate([.27,.40,.55,.72])]
for i in(15,25,35,43,56): e(ding(),A(i)+.45,.17)
for i,d in((4,1.0),(21,.12),(29,.15),(51,.15)): e(fail(),A(i)+d,.16)
# ---- ambience: a low station hum, no air outside
t=np.arange(N)/SR
for c in(0,1): bus['amb'][:N,c]+=(np.sin(2*np.pi*55*t)+.5*np.sin(2*np.pi*82.6*t+c))*.012*(1+.4*np.sin(t*.5))+lp(rng.standard_normal(N),160)*.05
# ---- music: electric piano arpeggio, warm pad, soft kick/snap, 104 bpm
def ep(m,d=.8): t=tt(d); return fade(np.sin(2*np.pi*f(m)*t+1.4*np.sin(2*np.pi*f(m)*t)*np.exp(-t*5))*np.exp(-t*3.6)+.12*np.sin(2*np.pi*f(m)*7*t)*np.exp(-t*18),.003,.08)
def pad(m,d): t=tt(d); return fade(sum(np.sin(2*np.pi*f(m)*(1+q)*t+p)+.35*np.sin(4*np.pi*f(m)*(1+q)*t+p) for q,p in((-.0022,0),(0,1),(.0025,2))),.5,.6)
def star_(m): t=tt(1.3); return np.sin(2*np.pi*f(m)*t)*np.exp(-t*4)*(1+.4*np.sin(t*38))
def bas(m,d=.5): t=tt(d); return fade((np.sin(2*np.pi*f(m)*t)+.35*np.sin(4*np.pi*f(m)*t))*np.exp(-t*3.2),.005,.06)
def kik(): t=tt(.3); return np.sin(2*np.pi*np.cumsum(48+80*np.exp(-t*34))/SR)*np.exp(-t*10)
def snap(): t=tt(.12); return bp(nz(.12),1200,5200)*np.exp(-t*34)
def shk(): return hp(nz(.05),6000)*np.sin(np.pi*np.linspace(0,1,int(.05*SR)))
CH=[(57,60,64,67),(53,57,60,64),(60,64,67,71),(55,59,62,69)]; CK=[(62,65,69,72),(55,59,62,65),(60,64,67,71),(57,60,64,67)]; pat=[[0,2,1,3,2,1,3,2],[3,1,2,0,3,1,2,1],[0,1,2,3,2,3,1,2]]; cache={}
def C(fn,*a):
    k=(fn.__name__,)+a
    if k not in cache: cache[k]=fn(*a)
    return cache[k]
mute=[(A(3)+.9,A(6)-.05),(A(20)-.1,A(21)+.1),(A(28)-.1,A(30)-.1),(A(47)-.05,A(48)-.05),(A(62)+.0,A(63)-.2)]; soft=[(A(18),A(20)),(A(36)+.2,A(40)),(A(48),A(52)),(A(59),A(62))]; bt=60/104
for b in range(int(DUR/(4*bt))+1):
    t0=b*4*bt; sec=b//4; ch=(CK if sec%3==2 else CH)[b%4]; root=ch[0]-24 if ch[0]>=57 else ch[0]-12; p=pat[sec%3]
    if t0<DUR-2.5 and not any(a-.3<=t0<=c for a,c in mute): [add('mus',C(pad,n-12 if n>64 else n,4*bt+.5),t0,.020,(-.4,.4,-.2,.2)[j]) for j,n in enumerate(ch)]
    ev=[(k*bt/2,'e',k) for k in range(8)]+[(0,'b',0),(1.5*bt,'b',0),(2.5*bt,'b',7)]+[(0,'k',0),(2*bt,'k',0),(2.5*bt,'k',1)]+[(bt,'n',0),(3*bt,'n',0)]+[((k+.5)*bt/1,'s',k) for k in range(4)]+([(3*bt,'*',0),(3.25*bt,'*',1)] if b%2 else [])
    for o,k,v in ev:
        x=t0+o
        if x>DUR-1.5 or any(a<=x<=c for a,c in mute): continue
        so=any(a<=x<=c for a,c in soft)
        if so and k in'kns': continue
        if k=='e' and (not so or v%2==0): add('mus',C(ep,ch[p[v]]+12),x,.17 if v%2==0 else .12,.25 if v%2 else -.25)
        elif k=='b': add('mus',C(bas,root+v),x,.30)
        elif k=='k': add('mus',C(kik),x,.42-.15*v)
        elif k=='n': add('mus',snap(),x,.22)
        elif k=='s': add('mus',shk(),x,.07,.4)
        elif k=='*': add('mus',C(star_,ch[2+v]+24),x,.06,.6)
for j,m in enumerate((60,64,67,71,76)): add('mus',ep(m+12,1.6),DUR-1.3+j*.06,.16)
# ---- voice: high-pass, compress, level
v=sf.read('vo/vo.wav')[0][:N]; v=np.pad(v,(0,N-len(v))); v=hp(v,85); pk=maximum_filter1d(np.abs(v),int(.004*SR)); en=np.sqrt(np.maximum(uniform_filter1d(v**2,int(.05*SR)),0))+1e-6; th=.09; gr=np.where(en>th,(en/th)**-.5,1.); v=v*uniform_filter1d(gr,int(.01*SR)); act=en>.02; v*=.135/np.sqrt((v[act]**2).mean())
env=uniform_filter1d(maximum_filter1d((en>.018).astype(float),int(.25*SR)),int(.16*SR)); m=bus['mus'][:N]; s=bus['sfx'][:N]; am=bus['amb'][:N]
# small room reverb on music
ir=np.exp(-tt(.7)*7)*rng.standard_normal(int(.7*SR)); ir/=np.sqrt((ir**2).sum()); wet=np.stack([fftconvolve(m[:,c],ir)[:N] for c in(0,1)],1); m=m+.16*wet
rms=lambda x,w:20*np.log10(np.sqrt((x[w]**2).mean())+1e-9)
m*=10**((rms(v,act)-11.5-rms(m.mean(1),act))/20); m*=(1+.55*(1-env))[:,None]; m*=.92; s*=(.78+.22*(1-env))[:,None]
mix=v[:,None]+m+s*.62+am; mix=np.tanh(mix*.95)/.95
for i in range(0,int(DUR)-9,10): w=np.zeros(N,bool); w[i*SR:(i+10)*SR]=1; print(f'{i:3d}s vo {rms(v,w&act):.1f} mus {rms(m.mean(1),w):.1f} sfx {rms(s.mean(1)*.62,w):.1f}')
sf.write('out/pre.wav',mix,SR,subtype='FLOAT')
r=subprocess.run(['ffmpeg','-hide_banner','-i','out/pre.wav','-af','loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr; I=float(re.search(r'"input_i" : "([-\d.]+)"',r)[1])
subprocess.run(['ffmpeg','-v','error','-y','-i','out/pre.wav','-af',f'volume={-14-I+.05}dB,alimiter=limit=0.76:attack=3:release=60:level=0','-ar','48000','out/mix.wav'],check=True)
r=subprocess.run(['ffmpeg','-hide_banner','-i','out/mix.wav','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; print(re.findall(r'I:\s+[-\d.]+ LUFS',r)[-1],re.findall(r'Peak:\s+[-\d.]+ dBFS',r)[-1],len(mix)/SR)
