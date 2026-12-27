import json,sys,wave,re,subprocess,functools
import numpy as np
from scipy.signal import lfilter,butter,sosfilt
from scipy.ndimage import uniform_filter1d,maximum_filter1d
SR=48000; rng=np.random.default_rng(3)
def tt(d): return np.arange(int(d*SR))/SR
def f(m): return 440*2**((m-69)/12)
def bp(x,lo,hi): return sosfilt(butter(2,[lo/(SR/2),min(.99,hi/(SR/2))],'band',output='sos'),x)
def lp(x,c): return sosfilt(butter(2,c/(SR/2),output='sos'),x)
def hp(x,c): return sosfilt(butter(2,c/(SR/2),'high',output='sos'),x)
def env(n,a=.004,r=.05):
    e=np.ones(n); a=min(n,int(a*SR)); r=min(n,int(r*SR)); e[:a]=np.linspace(0,1,a); e[n-r:]*=np.linspace(1,0,r); return e
nz=lambda n: rng.standard_normal(n)
@functools.lru_cache(None)
def note(k,m,d):
    t=tt(d); w=2*np.pi*f(m)*t; h=lambda a: sum(v*np.sin((i+1)*w) for i,v in enumerate(a))
    if k=='pizz': return h([1,.5,.25,.1])*np.exp(-t*9)*env(len(t))
    if k=='nylon': return h([1,.6,.35,.2,.1])*np.exp(-t*4.5)*env(len(t))
    if k=='twang': return np.tanh(1.6*h([1,.7,.6,.45,.3,.2])*np.exp(-t*3.2)*(1+.15*np.sin(2*np.pi*5.5*t)))*env(len(t))
    if k=='harp': return h([.7,.8,.7,.6,.5,.4,.3])*np.exp(-t*5)*env(len(t),.001)
    if k=='mar': return (np.sin(w)+.35*np.sin(3.93*w)*np.exp(-t*25))*np.exp(-t*7)*env(len(t),.002)
    if k=='bell': return (np.sin(w)+.45*np.sin(2.76*w)*np.exp(-t*4)+.2*np.sin(5.4*w)*np.exp(-t*8))*np.exp(-t*3.5)*env(len(t),.002)
    if k=='piano': return h([1,.55,.35,.2,.12,.06])*np.exp(-t*4)*env(len(t),.002)
    if k=='brass': x=sum(np.sin((i+1)*w)/(i+1) for i in range(9)); return lp(x,2600)*env(len(t),.02,.06)
    if k=='pad': x=sum(np.sin((i+1)*w*(1+q))/(i+1) for i in range(6) for q in (0,.004,-.004)); return lp(x,900)*env(len(t),.25,.3)*.5
    if k=='sbass': x=sum(np.sin((i+1)*w)/(i+1) for i in range(10)); return lp(x,700)*np.exp(-t*3)*env(len(t),.004,.03)
    if k=='bass': return np.tanh(1.5*h([1,.3]))*np.exp(-t*3)*env(len(t),.005,.04)
    if k=='lead': x=sum(np.sin((2*i+1)*w)/(2*i+1) for i in range(6)); return lp(x,3000)*env(len(t),.01,.08)*(1+.0*t)
    if k=='whis': v=2*np.pi*f(m)*t+.9*np.sin(2*np.pi*5.5*t)*np.clip(t*3,0,1); return (np.sin(v)+.06*lp(nz(len(t)),4000))*env(len(t),.05,.08)
@functools.lru_cache(None)
def drum(k):
    if k=='kick': t=tt(.3); return np.sin(2*np.pi*(48*t+ (90/28)*(1-np.exp(-t*28))))*np.exp(-t*10)
    if k=='snare': t=tt(.22); return (hp(nz(len(t)),1500)*.6+np.sin(2*np.pi*190*t)*.5)*np.exp(-t*18)
    if k=='gate': t=tt(.3); return (bp(nz(len(t)),300,6000)*.9+np.sin(2*np.pi*170*t)*.6)*np.exp(-t*7)*env(len(t),.001,.06)
    if k=='hat': t=tt(.05); return hp(nz(len(t)),7000)*np.exp(-t*70)
    if k=='shk': t=tt(.09); return hp(nz(len(t)),5000)*np.sin(np.pi*t/.09)*.6
    if k=='slb': t=tt(.16); return sum(np.sin(2*np.pi*q*t) for q in (5200,6700,7900,9300))*np.exp(-t*26)*.35+hp(nz(len(t)),7000)*np.exp(-t*40)*.3
    if k=='clap': t=tt(.16); return bp(nz(len(t)),900,5000)*(np.exp(-t*30)+.7*np.exp(-np.maximum(0,t-.014)*34)*(t>.014))
    if k=='wood': t=tt(.09); return np.sin(2*np.pi*900*t)*np.exp(-t*55)
    if k=='tom': t=tt(.35); return np.sin(2*np.pi*(80*t+.8*(1-np.exp(-t*20))))*np.exp(-t*8)
CH=dict(C=[60,64,67],Am=[57,60,64],F=[53,57,60],G=[55,59,62],Em=[52,55,59],D=[50,54,57],Dm=[50,53,57],E=[52,56,59],Bb=[58,62,65],Eb=[51,55,58],Cm=[48,51,55],Gm=[55,58,62],Ab=[56,60,63],Bm=[59,62,66],A=[57,61,64],Fm=[53,56,60])
def add(b,x,t0,g):
    i=int(t0*SR)
    if i<0 or i>=len(b): return
    x=x[:len(b)-i]; b[i:i+len(x)]+=x*g
def music(kind,bpm,prog,N,dur,end):
    m=np.zeros(N); bt=60/bpm; bar=4*bt; R=np.random.default_rng(len(kind)*7+bpm); mot=[[int(R.integers(0,3)) if R.random()<q else None for q in (1,.4,.7,.4,.9,.4,.6,.5)] for _ in range(4)]
    for b in range(int(dur/bar)+1):
        t0=b*bar
        if t0>dur-1.0: break
        c=CH[prog[b%len(prog)]]; r=c[0]-12 if c[0]>=54 else c[0]; s=lambda k:t0+k*bt/2; ph=(b//4)%4; M=mot[b%2+2*(b%8>=4)]; A=lambda k,mm,d,T,g: add(m,note(k,mm,round(d,2)),T,g); Dm=lambda k,T,g: add(m,drum(k),T,g)
        if kind=='stadium':
            for k in range(4): Dm('kick',s(2*k),.55)
            for k in (2,6): Dm('clap',s(k),.4)
            for k in range(8): Dm('hat',s(k),.16); A('sbass',r-12+(12 if k%2 else 0),bt*.45,s(k),.22)
            for k,d in ((0,.7),(3,.35),(5,.7)):
                for n in c: A('brass',n,d*bt,s(k),.075)
        elif kind=='rag':
            for k in (0,4): A('piano',r-12+(7 if k else 0),.5,s(k),.34)
            for k in (2,6):
                for n in c: A('piano',n,.3,s(k),.1)
            for k,q in enumerate(M):
                if q is not None: A('piano',c[q]+12+(12 if k==4 else 0),.4,s(k)+(bt*.08 if k%2 else 0),.17)
            Dm('wood',s(2),.1);Dm('wood',s(6),.1)
        elif kind=='bossa':
            for k in (0,3,4,6): 
                for j,n in enumerate(c): A('nylon',n,.6,s(k)+j*.012,.10)
            A('bass',r-12,bt*1.3,s(0),.33);A('bass',r-5,bt*1.2,s(3),.25);A('bass',r-12,bt*.9,s(5),.25)
            for k in range(8): Dm('shk',s(k),.13+.07*(k%2==0))
            for k in (0,3,6): Dm('wood',s(k),.09)
            for k,q in enumerate(M):
                if q is not None and ph%2: A('mar',c[q]+24,.5,s(k),.11)
        elif kind=='court':
            for k in range(8): A('harp',c[[0,1,2,1,0,2,1,2][k]]+12,.5,s(k),.10); A('harp',c[[2,0,1,0,2,1,0,1][k]]+24,.3,s(k)+bt/4,.045)
            A('harp',r-12,1.0,s(0),.2);A('harp',r,.6,s(4),.14)
            if b%4==3: Dm('tom',s(6),.3);Dm('tom',s(7),.35)
        elif kind=='forest':
            for n in c: A('pad',n,bar,t0,.045)
            for k,q in enumerate([0,2,1,2,0,2,1,2]): A('mar',c[q]+12,.5,s(k),.15)
            for k,q in enumerate(M):
                if q is not None and k%2==0: A('bell',c[q]+24,.9,s(k),.05)
            A('bass',r-12,bt*1.8,s(0),.26);A('bass',r-12,bt,s(5),.2);Dm('kick',s(0),.25);Dm('shk',s(2),.16);Dm('shk',s(6),.16)
        elif kind=='west':
            for k in range(8): Dm('wood',s(k),.12 if k%2==0 else .06); Dm('wood',s(k)+bt/4,.05)
            A('twang',r-12,.8,s(0),.15);A('twang',r-12,.4,s(3),.1);A('twang',r-5,.6,s(4),.12);A('twang',r-2 if r%12 else r,.4,s(6),.09)
            for n in c: A('nylon',n,.3,s(2),.07);A('nylon',n,.3,s(6),.07)
            if ph%2==0:
                for k,q in enumerate(M):
                    if q is not None and k%2==0: A('whis',c[q]+24,bt*.95,s(k),.05)
            Dm('tom',s(0),.25)
        elif kind=='toy':
            for k,q in enumerate([0,2,1,2,0,2,1,2]): A('pizz',c[q]+(0 if k%2 else 12),.35,s(k),.17)
            A('pizz',r-12,.5,s(0),.32);A('pizz',r-12,.5,s(4),.26)
            for k,q in enumerate(M):
                if q is not None and ph%2: A('bell',c[q]+24,.6,s(k),.06)
            for k in (2,6): Dm('snare',s(k),.07)
            for k in range(8): Dm('hat',s(k),.06)
        elif kind=='wave':
            for k in range(8): A('sbass',r-12,bt*.45,s(k),.27)
            for n in c: A('pad',n,bar,t0,.075)
            for k in (0,4): Dm('kick',s(k),.5)
            for k in (2,6): Dm('gate',s(k),.26)
            for k in range(16): A('lead',c[[0,1,2,1][k%4]]+(24 if k%8>3 else 12),bt*.22,t0+k*bt/4,.03)
        elif kind=='xmas':
            for k in range(8): Dm('slb',s(k),.16 if k%2==0 else .10)
            for k,q in enumerate(M):
                if q is not None: A('bell',c[q]+24,.8,s(k),.085)
            A('bass',r-12,bt*.9,s(0),.28);A('bass',r-5,bt*.9,s(4),.22)
            for k in (2,6):
                for n in c: A('pizz',n+12,.3,s(k),.1)
        elif kind=='uke':
            for k in (0,2,3,5,6):
                for j,n in enumerate(c): A('nylon',n+12,.4,s(k)+j*.01,.075)
            A('bass',r-12,bt*.9,s(0),.3);A('bass',r-5,bt*.9,s(4),.24);Dm('kick',s(0),.3);Dm('kick',s(4),.24);Dm('clap',s(2),.18);Dm('clap',s(6),.18)
            for k,q in enumerate(M):
                if q is not None and ph%2: A('bell',c[q]+24,.6,s(k),.06)
        elif kind=='gamelan':
            P=[62,63,65,69,70]; B=lambda n,T,g,d=1.6: add(m,note('bell',n,d),T,g)
            for k,q in enumerate([0,2,1,3,0,4,3,2]): B(P[q]+(12 if b%4==3 and k>4 else 0),s(k),.085,.9)
            for k in range(16): B(P[[0,1,2,3,2,1,3,4][k%8]]+12,t0+k*bt/4,.028,.3)
            B(38 if b%2==0 else 43,s(0),.30,2.4); B(50,s(4),.12,1.8)
            for k in (0,3,6): Dm('tom',s(k),.20)
            for k in (2,5,7): Dm('wood',s(k),.07)
        elif kind=='noir':
            for k,n in enumerate([r-12,c[1]-12 if c[1]>=52 else c[1],c[2]-12 if c[2]>=52 else c[2],r-11]): A('bass',n,bt*.95,s(2*k),.34)
            for k in range(8): Dm('shk',s(k)+(bt*.1 if k%2 else 0),.13 if k%2==0 else .07)
            for k in (3,7): Dm('hat',s(k)+bt*.1,.12)
            for n in c+[c[0]+10]: A('piano',n,.9,s(3)+bt*.1,.05)
            for k,q in enumerate(M):
                if q is not None and ph%2==0 and k%2==0: A('whis',c[q]+12,bt*.9,s(k),.045)
    for j,n in enumerate(CH[end]): add(m,note('bell' if kind!='west' else 'twang',n+12,1.6),dur-1.15+j*.03,.13)
    if kind=='rag': m=bp(m,180,4200)*1.25+hp(nz(N),2500)*.004+(rng.random(N)>.99985)*nz(N)*.10
    return m
def sfx(k):
    if k=='whoosh': t=tt(.45); x=nz(len(t)); return bp(x,300,2200)*np.sin(np.pi*t/.45)**2*1.6
    if k=='pop': t=tt(.1); return np.sin(2*np.pi*(500*t+2500*t*t))*np.exp(-t*38)
    if k=='ding': return note('bell',84,1.2)
    if k=='ding2': return note('bell',79,1.0)*.8
    if k=='thud': t=tt(.4); return np.sin(2*np.pi*(55*t+2.2*(1-np.exp(-t*24))))*np.exp(-t*9)*1.2+lp(nz(len(t)),500)*np.exp(-t*20)*.9
    if k=='slap': t=tt(.2); return bp(nz(len(t)),500,5000)*np.exp(-t*40)*2+np.sin(2*np.pi*140*t)*np.exp(-t*25)
    if k=='gavel': t=tt(.25); return (np.sin(2*np.pi*420*t)+.6*np.sin(2*np.pi*930*t))*np.exp(-t*42)*1.2+lp(nz(len(t)),1400)*np.exp(-t*60)*1.5
    if k=='glass': t=tt(1.0); x=sum(np.sin(2*np.pi*q*t+i)*np.exp(-t*(7+i*1.3)) for i,q in enumerate((2300,3170,4230,5400,6900,8100)))*.3; x+=hp(nz(len(t)),4000)*np.exp(-t*16)*1.1; 
    if k=='glass': 
        for i in range(9): add(x,note('bell',96+int(rng.integers(0,14)),.25),.08+i*.055+rng.random()*.03,.16)
        return x
    if k=='ring': t=tt(.7); return (np.sin(2*np.pi*1900*t)+.7*np.sin(2*np.pi*2350*t)+.4*np.sin(2*np.pi*4100*t))*(np.sin(2*np.pi*24*t)>0)*.35*env(len(t),.003,.1)
    if k=='boing': t=tt(.5); return np.sin(2*np.pi*(170*t)+7*np.sin(2*np.pi*8*t)*np.exp(-t*4))*np.exp(-t*5)
    if k=='crowd': t=tt(2.2); x=sum(bp(nz(len(t)),a,a*1.6) for a in (400,700,1100)); return x*np.sin(np.pi*np.clip(t/2.2,0,1))**.7*.9*(1+.2*np.sin(2*np.pi*6*t))
    if k=='gun': t=tt(.5); return bp(nz(len(t)),200,6000)*np.exp(-t*18)*2.4+np.sin(2*np.pi*70*t)*np.exp(-t*14)
    if k=='step': t=tt(.3); return np.sin(2*np.pi*(48*t))*np.exp(-t*13)*1.4+lp(nz(len(t)),300)*np.exp(-t*18)
    if k=='sizzle': t=tt(1.8); return hp(nz(len(t)),3000)*(.5+.5*uniform_filter1d(rng.random(len(t)),200))*np.exp(-t*1.5)*.8+(rng.random(len(t))>.9985)*nz(len(t))*1.2*np.exp(-t*1.4)
    if k=='crunch': t=tt(.5); x=np.zeros(len(t)); [add(x,bp(nz(int(.03*SR)),1500,9000)*np.exp(-tt(.03)*90),i*.032+rng.random()*.012,2.2*(1-i/16)) for i in range(13)]; return x
    if k=='drip': t=tt(.18); return np.sin(2*np.pi*(700*t+3600*t*t))*np.exp(-t*24)
    if k=='splash': t=tt(.7); return hp(nz(len(t)),900)*np.exp(-t*7)*.8+np.sin(2*np.pi*(500*t+700*t*t))*np.exp(-t*12)*.4
    if k=='steam': t=tt(1.2); return hp(nz(len(t)),2500)*np.sin(np.pi*t/1.2)**.6*.55
    if k=='err': t=tt(.45); return np.tanh(3*np.sin(2*np.pi*150*t))*(np.sin(2*np.pi*4.4*t)>-.2)*.5*env(len(t),.004,.05)
    if k=='zap': t=tt(.35); return np.sin(2*np.pi*(200*t+160*(1-np.exp(-t*8))))*np.exp(-t*7)*.8
    if k=='down': t=tt(.9); return np.sin(2*np.pi*(620*t-240*t*t))*env(len(t),.02,.2)*.6
    if k=='up': t=tt(.5); return np.sin(2*np.pi*(320*t+520*t*t))*env(len(t),.02,.1)*.5
    if k=='click': t=tt(.05); return bp(nz(len(t)),1500,6000)*np.exp(-t*120)*2
    if k=='on': return np.r_[sfx('click'),note('bell',76,.5)*.5]
    if k=='hum': t=tt(1.0); return lp(np.tanh(2*np.sin(2*np.pi*100*t)),500)*env(len(t),.02,.6)*.4
    if k=='tick': t=tt(.05); return np.sin(2*np.pi*2400*t)*np.exp(-t*140)
    if k=='wind': t=tt(2.6); return bp(nz(len(t)),250,900)*np.sin(np.pi*t/2.6)*1.3*(1+.4*np.sin(2*np.pi*1.3*t))
    if k=='crack': t=tt(1.4); x=lp(nz(len(t)),700)*np.exp(-t*4)*2; [add(x,bp(nz(int(.05*SR)),600,5000)*np.exp(-tt(.05)*60),rng.random()*.5,2.4) for _ in range(12)]; return x
    if k=='metal': t=tt(.9); return sum(np.sin(2*np.pi*q*t)*np.exp(-t*(4+i)) for i,q in enumerate((210,317,523,811,1290)))*.35
    if k=='creak': t=tt(1.0); q=np.cumsum(2*np.pi*(180+70*np.sin(2*np.pi*3*t)+40*uniform_filter1d(rng.random(len(t)),900))/SR); return lp(np.sign(np.sin(q)),1200)*env(len(t),.05,.2)*.5
    if k=='engine': t=tt(2.4); return lp(np.sign(np.sin(2*np.pi*46*t))+.5*nz(len(t)),260)*env(len(t),.3,.5)*.8
    if k=='hammer': x=np.zeros(int(.6*SR)); [add(x,sfx('gavel'),i*.2,.7) for i in range(3)]; return x
    if k=='sparkle': x=np.zeros(int(.9*SR)); [add(x,note('bell',n,.5),i*.07,.45) for i,n in enumerate((84,88,91,96))]; return x
    if k=='sad': x=np.zeros(int(1.7*SR)); [add(x,note('brass',n,.38),i*.36,.35) for i,n in enumerate((58,57,56,55))]; return x
    if k=='jet': t=tt(1.2); return bp(nz(len(t)),300,3000)*np.sin(np.pi*t/1.2)**2*1.7
    if k=='squeak': t=tt(.25); return np.sin(2*np.pi*(900*t+1600*t*t))*env(len(t),.02,.08)*.4
    if k=='rev': t=tt(.7); return hp(nz(len(t)),1200)*(t/.7)**3*1.0
    raise SystemExit('sfx? '+k)
from cues import C
slug,video,out=sys.argv[1:4]; cfg=C[slug]; TL=json.load(open(f'{slug}/timeline.json')); L=TL['lines']; dur=TL['dur']; N=int(dur*SR); vo=np.load(f'{slug}/vo.npy').astype(float); vo=np.pad(vo,(0,max(0,N-len(vo))))[:N]
def at(i,w):
    for c in L[i]['chunks']:
        j=c['t'].lower().find(w.lower())
        if j>=0: return c['s']+(c['e']-c['s'])*j/len(c['t'])
    raise SystemExit(f'cue? {slug} {i} {w}')
fx=np.zeros(N)
for q in cfg['fx']:
    i,w,o,k,gn=q; T=(at(i,w) if w else L[i]['s'])+o; add(fx,sfx(k),max(0,T),gn)
last=cfg.get('cta',len(L)-1)
for w,o in (('like',0),('komen',0),('share',0),('follow',0),('subscribe',0)): add(fx,sfx('ding' if w=='subscribe' else 'pop'),at(last,w)-.06,.22 if w=='subscribe' else .35)
mu=music(cfg['kind'],cfg['bpm'],cfg['prog'],N,dur,cfg['end'])
for a,b,gn in cfg.get('sec',[]):
    T=lambda q:(at(*q[:2]) if q[1] else L[q[0]]['s'])+q[2]; e=np.zeros(N); e[int(T(a)*SR):int(T(b)*SR)]=1; mu*=1-(1-gn)*uniform_filter1d(e,int(.25*SR))
rm=lambda x: np.sqrt(np.mean(x**2)+1e-12)
e=uniform_filter1d(maximum_filter1d(np.abs(vo),int(.01*SR)),int(.02*SR)); thr=.22; v=vo*np.where(e>thr,(thr+(e-thr)/2.5)/np.maximum(e,1e-6),1)
act=np.abs(v)>.02; vr=np.sqrt(np.mean(v[act]**2)); mu*=vr*10**(-11.5/20)/rm(mu)*cfg.get('g',1)
sp=uniform_filter1d(maximum_filter1d((np.abs(vo)>.025).astype(float),int(.12*SR)),int(.2*SR)); duck=1-.42*np.clip(sp,0,1)
mix=v+mu*duck+fx*(1-.25*np.clip(sp,0,1))*vr*3.0*cfg.get('fg',1); f1=int(.35*SR); mix[-f1:]*=np.linspace(1,0,f1); mix=np.tanh(mix/np.percentile(np.abs(mix),99.9)*.9)
w=wave.open(f'{slug}/mix.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.stack([mix,mix],1)*30000).astype('<i2').tobytes()); w.close()
o=subprocess.run(['ffmpeg','-hide_banner','-i',f'{slug}/mix.wav','-af','loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr; j=json.loads(o[o.rindex('{'):o.rindex('}')+1]); G=-14-float(j['input_i'])
for _ in range(3):
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',f'{slug}/mix.wav','-af',f'volume={G:.2f}dB,alimiter=limit=0.82:attack=3:release=60:level=false','-ar','48000',f'{slug}/final.wav'],check=True)
    o=subprocess.run(['ffmpeg','-hide_banner','-i',f'{slug}/final.wav','-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr; I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',o)[-1])
    if abs(I+14)<.25: break
    G+=-14-I
print(slug,'LUFS',I,'dur',round(dur,2))
if video!='-':
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',video,'-i',f'{slug}/final.wav','-map','0:v','-map','1:a','-c:v','libx264','-crf',str(cfg.get('crf',21)),'-preset','medium','-maxrate','9M','-bufsize','18M','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',out],check=True)
