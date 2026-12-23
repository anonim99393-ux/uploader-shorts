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
# hook -> float
for i in range(5): e(bub(1+.2*rng.random()),.15+i*.11,.3,rng.uniform(-.5,.5))
for i in range(4): t=tt(.5); e(np.sin(2*np.pi*(150+i*25)*t*(1+.1*np.exp(-t*20)))*np.exp(-t*8)+hp(nz(.5),2000)*np.exp(-t*60)*.7,A(3)+.75+i*.06,.42,(-.6,.6,-.3,.3)[i])
e(whoosh(1.45,150,2600),A(4)-.1,1.5); [e(bub(rng.uniform(.5,1.5)),A(4)+rng.random()*1.4,.3,rng.uniform(-.8,.8)) for _ in range(26)]
e(splash(1.6),A(4)+1.05,.8); e(sweep(200,520,.35,.5)*np.exp(-tt(.35)*5),A(4)+1.3,.22)
for i in range(5): e(pop(.7+i*.12),A(5)+i*.06,.45)
ele=[A(6)-.55+i*.19 for i in range(12)]
for i,x in enumerate(ele): e(thud(88-i*2,.35,.5),x,.75,(-.4,0,.4)[i%3]); e(pop(.6+i*.06),x,.22)
e(trumpet(),ele[-1]+.28,.33); e(splash(1.2),ele[-1]+.1,.4); e(whoosh(.5,900,200),A(7)-.25,.5)
for i in range(4): x=A(8)+.28+i*.42; e(whoosh(.24,300,1500),x-.24,.5); e(clank(430-i*14),x,.42); e(thud(62,.4),x,.75)
d=B(9)+.2-A(9)-.1; e(fade(hp(nz(d),2600)*(.6+.4*np.sin(tt(d)*37)),.2,.3),A(9)+.1,.10); e(thud(48,.7,.3),B(9)-.02,.85)
# pressure
for i in range(9): e(pop(.55+i*.05),A(12)+.3+i*.06,.32)
e(creak(1.3,60,85),A(14)-.05,.35); e(crackle(A(16)-A(15)+.5,46),A(15)-.45,.5)
e(glass(),A(16),.5); e(thud(55,.6,.8),A(16),.9); e(rush(2.1),A(16)+.05,.27)
for i in range(4): x=A(17)+.55+i*.3; e(whoosh(.3,1400,300),x-.3,.45); e(clank(330+i*45,.7),x,.24); e(thud(75,.3),x,.5)
for i in range(8): e(bub(1.4-i*.09),A(18)+i*.18,.22,(-1)**i*.5)
e(pop(.7),A(19)+.1,.5); [e(thud(210,.13,.7),A(19)+1.5+.11+i*.449,.5) for i in range(3) if A(19)+1.6+i*.449<A(20)]
for i in range(7): e(pop(.6+i*.06),A(20)+i*.05,.28)
e(sweep(500,760,.16)*np.exp(-tt(.16)*9),A(21),.3)
# door
[e(bub(rng.uniform(.8,1.4)),A(23)+i*.13,.25) for i in range(7)]; e(creak(.55,120,220),A(24)+.2,.4); e(rush(2.2),A(25),.28); e(thud(58,.5,.8),A(25),.75)
[e(bub(rng.uniform(.5,1.4)),A(25)+rng.random()*1.2,.3,rng.uniform(-.8,.8)) for _ in range(16)]
e(whoosh(1.2,200,1800),A(26),.8); [e(pop(.7+i*.13),A(26)+.12+i*.17,.4) for i in range(6)]; e(thud(80,.3),A(26)+1.2,.6); e(splash(.9),A(26)+1.0,.25)
x=A(27)+.1
while x<B(27): e(thud(170,.09,1.),x,.32,.2); x+=.242
# air
for x in(A(29)+.2,A(29)+1.35,A(40)+.1): e(snore(),x,.42)
t=tt(.5); e((np.sin(2*np.pi*1900*t)+np.sin(2*np.pi*2500*t))*(np.sin(2*np.pi*9*t)>0)*np.exp(-t*3),A(30)-.1,.10)
e(sweep(420,250,1.3)*(1+.5*np.sin(tt(1.3)*30))*np.exp(-tt(1.3)*1.2)*.6,A(32),.16)
for i in(0,1): e(whoosh(1.5,180,1400),A(34)+.25+i*.2,.6,(-.4,.3)[i]); e(clank(600+i*90,.5),B(34)-.12+i*.12,.2)
e(fade(bp(nz(B(35)-A(35)),1200,5000),.2,.3),A(35),.10,-.4); e(fade(bp(nz(B(36)-A(36)),300,1300),.2,.3),A(36),.2,.4); e(splash(.9),A(37),.3)
e(whoosh(2.4,130,420),A(39)-.3,.8,-.2)
# creak + rust
e(creak(.85,70,120),A(41)-.02,.95); e(swell(1.2),A(41),.35)
x=A(42)+.05
while x<A(43)+1.0: e(tick(),x,.35); x+=max(.045,.17-.09*(x-A(42)))
e(crackle(1.2,28),A(43)+.2,.25); e(creak(1.6,50,75),A(44)+.2,.5); e(fail(),A(44)+.9,.16)
e(whoosh(.5,300,1200),A(45)+.35,.4); e(clank(700,.8),A(45)+1.05,.4); e(thud(110,.25),A(45)+1.05,.6)
for i in range(16): e(bub(rng.uniform(1.6,2.6)),A(46)+rng.random()*2.4,.10,rng.uniform(-.4,.4))
e(sweep(900,240,.45),A(48)+.1,.14); e(clank(760,.8),A(49)+.5,.42); e(thud(120,.25),A(49)+.5,.6)
# finale
for j,m in enumerate([60,64,67,72,76]): t=tt(1.6); e((np.sin(2*np.pi*f(m)*t)+.4*np.sin(4*np.pi*f(m)*t))*np.exp(-t*2.6),A(51)+j*.07,.13)
e(splash(1.0),A(52),.25); e(pop(.8),A(52)+.5,.5); e(swell(2.4),A(54)-.1,.26); e(whoosh(1.4,120,500),A(54),.8,.5); e(swell(2.0),A(55)-.1,.22)
for i in range(6): e(thud(52,.16,.1),A(55)+i*.28+(i%2)*.0,.45)
e(whoosh(.4,1500,300),A(57)-.1,.5); e(clank(480,.7),A(57)+.32,.24)
dd=B(58)-A(58); [e(pop(.9+i*.18),A(58)+dd*k,.6,(-.6,-.2,.2,.6)[i]) for i,k in enumerate([.27,.40,.55,.72])]
for i in(10,22,28,37,50): e(ding(),A(i)+.45,.17)
for i in(4,16,25,32,43): e(fail(),A(i)+.12+(1.1 if i==4 else .5 if i in(16,25) else 0),.17)
# ---- ambience: muffled sea below, open surf above
above=[(A(4)+1.2,A(5)),(A(6)-.7,A(7)),(A(26)+1.1,A(27)),(A(37),A(38)-.1),(A(52),A(53))]; g=np.zeros(N)
for a,b in above: g[int(a*SR):int(b*SR)]=1
g=uniform_filter1d(g,int(.12*SR)); t=np.arange(N)/SR
for c in(0,1): bus['amb'][:N,c]+=lp(rng.standard_normal(N),240)*(1-g)*.085*(1+.3*np.sin(t*.8+c))+bp(rng.standard_normal(N),500,3500)*g*.035*(1+.6*np.sin(t*1.7+c))
for _ in range(110): add('amb',bub(rng.uniform(.6,1.6)),rng.random()*DUR,.05,rng.uniform(-.9,.9))
# ---- music: marimba + uke + bass + shaker, 112 bpm; stops for the gags, sparse at night
def mar(m,d=.7): t=tt(d); return (np.sin(2*np.pi*f(m)*t)+.28*np.sin(2*np.pi*f(m)*3.93*t)*np.exp(-t*22)+.12*np.sin(2*np.pi*f(m)*9.2*t)*np.exp(-t*45))*np.exp(-t*6.5)
def ks(m,d=.8,br=.5):
    n=int(SR/f(m)); y=np.zeros(int(d*SR)); y[:n]=lp(rng.uniform(-1,1,n),5200); 
    for k in range(n,len(y),n): s=y[k-n:k]; q=.996*(br*s+(1-br)*np.roll(s,1)); y[k:k+n]=q[:len(y)-k]
    return fade(y*np.exp(-tt(d)*2.2),.001,.05)
def bas(m,d=.45): t=tt(d); return fade((np.sin(2*np.pi*f(m)*t)+.3*np.sin(4*np.pi*f(m)*t))*np.exp(-t*4),.005,.05)
def shk(): return hp(nz(.06),5000)*np.sin(np.pi*np.linspace(0,1,int(.06*SR)))
def wood(p): t=tt(.08); return np.sin(2*np.pi*p*t)*np.exp(-t*60)
CH=[(60,64,67),(57,60,64),(65,69,72),(67,71,74)]; CK=[(57,60,64),(65,69,72),(60,64,67),(67,71,74)]; mel=[[0,2,1,2,0,2,1,2],[2,1,0,1,2,1,0,2],[0,1,2,1,0,1,2,2]]
cache={}
def C(fn,*a):
    k=(fn.__name__,)+a
    if k not in cache: cache[k]=fn(*a)
    return cache[k]
mute=[(A(3)+.7,A(4)+1.2),(A(14)+.1,A(17)-.1),(A(25)-.05,A(26)),(A(40)+.9,A(42)),(A(54)+.2,A(56)-.15)]; soft=[(A(29)-.1,A(30)-.1),(A(31),A(34)),(A(42),A(45)),(A(53),A(54)+.2)]
bt=60/112
for b in range(int(DUR/(4*bt))+1):
    t0=b*4*bt; sec=b//4; ch=(CH if sec%3!=1 else CK)[b%4]; root=ch[0]-24 if ch[0]>=60 else ch[0]-12
    ev=[(k*bt/2,'m',k) for k in range(8)]+[(p*bt,'u',p) for p in(.0,1,1.5,2.5,3,3.5)]+[(0,'b',0),(2*bt,'b',7),(3.5*bt,'b',0)]+[(k*bt/2,'s',k) for k in range(8)]+[(bt,'w',0),(3*bt,'w',1)]
    for o,k,v in ev:
        x=t0+o
        if x>DUR-1.4 or any(a<=x<=c for a,c in mute): continue
        so=any(a<=x<=c for a,c in soft)
        if so and k in'usw': continue
        if k=='m' and (not so or v%2==0): n=ch[mel[sec%3][v]]+12*(1+(v in(3,6) and sec%2)); add('mus',C(mar,n),x,.20 if v%2==0 else .14,.25)
        elif k=='u': [add('mus',C(ks,n+12 if n<62 else n),x+j*.013,.10,-.35) for j,n in enumerate(ch)]
        elif k=='b': add('mus',C(bas,root+v),x,.34)
        elif k=='s': add('mus',shk(),x,.035+.025*(v%2),.5)
        elif k=='w': add('mus',C(wood,900+300*v),x,.10,-.5)
for j,m in enumerate((60,64,67,72)): add('mus',mar(m+12,1.4),DUR-1.25+j*.06,.2)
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
