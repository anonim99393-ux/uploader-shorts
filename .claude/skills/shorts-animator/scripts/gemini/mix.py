import json,sys,subprocess,numpy as np,re
from scipy.ndimage import uniform_filter1d,maximum_filter1d
SR=48000
proj=sys.argv[1]; video=sys.argv[2]; out=sys.argv[3]
cfg=json.load(open(f'{proj}/audio.json')); TL=json.load(open(f'{proj}/timeline.json'))
vo=np.load(f'{proj}/vo.npy').astype(np.float64); N=len(vo); DUR=TL['dur']; N=int((DUR+0.3)*SR); vo=np.pad(vo,(0,max(0,N-len(vo))))[:N]
def tt(d): return np.arange(int(d*SR))/SR
def adsr(n,a=.005,r=.2):
    e=np.ones(n); na=min(n,int(a*SR)); nr=min(n,int(r*SR)); e[:na]=np.linspace(0,1,na)
    if nr: e[-nr:]*=np.linspace(1,0,nr)
    return e
def f(m): return 440*2**((m-69)/12)
def lp(x,c):
    a=np.exp(-2*np.pi*c/SR); y=np.zeros_like(x); s=0.
    # vectorized one-pole via lfilter
    from scipy.signal import lfilter
    return lfilter([1-a],[1,-a],x)
rng=np.random.default_rng(1)
def pluck(m,d=.6,b=1.):
    t=tt(d); fr=f(m); x=sum(np.sin(2*np.pi*fr*k*t)*(b**(k-1))/k**1.3 for k in range(1,6)); return x*np.exp(-t*7)
def bell(m,d=1.2):
    t=tt(d); fr=f(m); return (np.sin(2*np.pi*fr*t)+.4*np.sin(2*np.pi*fr*2.76*t)+.2*np.sin(2*np.pi*fr*5.4*t))*np.exp(-t*4)
def epiano(m,d=1.6):
    t=tt(d); fr=f(m); mod=np.sin(2*np.pi*fr*t)*1.2*np.exp(-t*3); return np.sin(2*np.pi*fr*t+mod)*np.exp(-t*1.6)*adsr(len(t),.01,.3)
def bass(m,d=.4):
    t=tt(d); fr=f(m); return np.tanh(np.sin(2*np.pi*fr*t)*1.5)*np.exp(-t*4)*adsr(len(t),.005,.05)
def kick():
    t=tt(.35); return np.sin(2*np.pi*(50+90*np.exp(-t*30))*t)*np.exp(-t*9)
def snare(): t=tt(.25); return (lp(rng.standard_normal(len(t)),4000)*.7+np.sin(2*np.pi*190*t)*.4)*np.exp(-t*16)
def hat(): t=tt(.06); return (rng.standard_normal(len(t))-lp(rng.standard_normal(len(t)),6000))*np.exp(-t*60)*.5
def shaker(): t=tt(.09); return (rng.standard_normal(len(t))-lp(rng.standard_normal(len(t)),3000))*np.sin(np.pi*np.linspace(0,1,len(t)))*.35
def clap(): t=tt(.18); n=rng.standard_normal(len(t)); e=np.exp(-t*25)+.6*np.exp(-np.maximum(0,t-.012)*30)*(t>.012); return (n-lp(n,1200))*e*.6
def brass(m,d=.25):
    t=tt(d); fr=f(m); x=sum(np.sin(2*np.pi*fr*k*t)/k**.8 for k in range(1,9)); return np.tanh(x*.7)*adsr(len(t),.012,.08)
def wood(): t=tt(.1); return np.sin(2*np.pi*1150*t)*np.exp(-t*55)+np.sin(2*np.pi*1730*t)*np.exp(-t*80)*.5
def add(buf,x,t0,g=1.):
    i=int(t0*SR)
    if i>=len(buf) or i+len(x)<0: return
    if i<0: x=x[-i:]; i=0
    x=x[:len(buf)-i]; buf[i:i+len(x)]+=x*g
CH={'C':[60,64,67],'Am':[57,60,64],'F':[53,57,60],'G':[55,59,62],'Em':[52,55,59],'D':[50,54,57],'Dm':[50,53,57],'E':[52,56,59],
    'Am7':[57,60,64,67],'Fmaj7':[53,57,60,64],'Cmaj7':[48,52,55,59],'G6':[55,59,62,64],'Em7':[52,55,59,62],'Dm7':[50,53,57,60]}
def music():
    m=np.zeros(N); bpm=cfg['bpm']; beat=60/bpm; bar=4*beat; prog=cfg['prog']; kind=cfg['kind']
    nb=int(DUR/bar)+1; silent=cfg.get('silent',[])
    for b in range(nb):
        t0=b*bar; 
        if any(a<=t0+bar/2<=c for a,c in silent): continue
        ch=CH[prog[b%len(prog)]]; root=ch[0]-12 if ch[0]>=55 else ch[0]
        last=t0+bar>DUR-1.2
        if kind=='pizz':
            for k in range(8):
                n=ch[[0,1,2,1,0,2,1,2][k]]+12; add(m,pluck(n,.5,.6),t0+k*beat/2,.22)
            if b%2==0: add(m,bell(ch[2]+24,1.2),t0,.08)
            add(m,bass(root-12,.5),t0,.35); add(m,bass(root-12+7,.4),t0+2*beat,.28)
            for k in range(8): add(m,shaker(),t0+k*beat/2,.12+.08*(k%2))
        elif kind=='uke':
            pat=[0,1,1.5,2.5,3,3.5]
            for p in pat:
                for j,n in enumerate(ch): add(m,pluck(n+12,.45,.8),t0+p*beat+j*.012,.13)
            add(m,bass(root-12,.45),t0,.35); add(m,bass(root-12,.35),t0+2*beat,.3)
            for k in [1,3]: add(m,clap(),t0+k*beat,.22)
            for k in range(8): add(m,hat(),t0+k*beat/2,.1)
            if b%4==3: add(m,bell(ch[1]+24),t0+3*beat,.08)
        elif kind=='lofi':
            for j,n in enumerate(ch): add(m,epiano(n,bar*.95),t0+j*.02,.12)
            add(m,bass(root-12,beat*1.5),t0,.35); add(m,bass(root-12+7,beat),t0+2.5*beat,.25)
            for k in [0,2.5]: add(m,kick(),t0+k*beat,.5)
            for k in [1,3]: add(m,snare(),t0+k*beat+.02,.22)
            for k in range(8): add(m,hat(),t0+k*beat/2+(0.03 if k%2 else 0),.12)
        elif kind=='spy':   # 60s spy jazz: walking bass, vibraphone, brushes, finger snaps, brass stab every 4 bars
            for k,st in enumerate([0,3,7,6] if b%2==0 else [5,4,3,2]): add(m,bass(root-12+st,beat*.95),t0+k*beat,.42)
            for p,n in [(0.5,ch[0]+12),(1.5,ch[1]+12),(2,ch[2]+12),(3.5,ch[1]+13)]: add(m,bell(n+12,.9),t0+p*beat,.05)
            for k in [1,3]: add(m,clap(),t0+k*beat,.2)
            for p in [0,1,1.67,2,3,3.67]: add(m,shaker(),t0+p*beat,.16)
            if b%4==0:
                for n in (ch[0],ch[1],ch[2]+12): add(m,brass(n+12,.22),t0,.13); add(m,brass(n+13,.16),t0+1.5*beat,.09)
        elif kind=='koto':  # plucked in-scale pattern + soft taiko
            sc=[0,1,5,7,8,12,13,17]; pat=[0,2,3,4,3,5,3,2] if b%2==0 else [5,4,3,2,1,2,0,2]
            for k,q in enumerate(pat): add(m,pluck(root+12+sc[q],.9,.75),t0+k*beat/2,.26)
            add(m,pluck(root,1.2,.6),t0,.3); add(m,kick(),t0,.55); add(m,kick(),t0+2.5*beat,.35)
            for k in (1,3): add(m,wood(),t0+k*beat,.16)
        elif kind=='edm':   # festival: four on the floor, off-beat bass, supersaw stabs
            for k in range(4): add(m,kick(),t0+k*beat,.6); add(m,bass(root-12,beat*.45),t0+(k+.5)*beat,.4); add(m,hat(),t0+(k+.5)*beat,.2)
            for k in (1,3): add(m,clap(),t0+k*beat,.3)
            for p in (0,.75,1.5,2.5,3.25):
                for n in ch: add(m,brass(n+12,.2),t0+p*beat,.05)
            if b%2: add(m,bell(ch[2]+24,.8),t0+2*beat,.06)
        elif kind=='blip':  # small robots at work: clean sequenced plucks, soft kick, clicks
            for k in range(16): add(m,pluck(ch[[0,2,1,2,0,1,2,1][k%8]]+(24 if k%4==3 else 12),.18,.9),t0+k*beat/4,.13)
            add(m,bass(root-12,beat*.8),t0,.34); add(m,bass(root-12,beat*.4),t0+1.5*beat,.26); add(m,bass(root-5,beat*.6),t0+3*beat,.26)
            for k in (0,2): add(m,kick(),t0+k*beat,.4)
            for k in (1,3): add(m,wood(),t0+k*beat,.22)
        elif kind=='deco':  # 1930s hotel swing: stride piano, brushes, muted brass answer
            add(m,bass(root-12,beat*.8),t0,.42); add(m,bass(root-5,beat*.8),t0+2*beat,.36)
            for k in (1,3):
                for n in ch: add(m,epiano(n+12,beat*.35),t0+k*beat,.13)
            for p in (0,1,1.67,2,3,3.67): add(m,shaker(),t0+p*beat,.2)
            if b%4>1:
                for p,n in ((0,ch[2]+12),(.67,ch[1]+12),(1.67,ch[2]+12),(2.67,ch[0]+24)): add(m,brass(n,.2),t0+p*beat,.07)
        elif kind=='waltz': # plucked court waltz (3 beats per bar inside a 4-beat grid of 3/4 length)
            q=bar/3
            add(m,pluck(root-12,.9,.7),t0,.42)
            for k in (1,2):
                for n in ch: add(m,pluck(n+12,.4,.95),t0+k*q,.13)
            for k,n in enumerate((ch[2]+24,ch[1]+24,ch[0]+24,ch[1]+24,ch[2]+24,ch[2]+26)[:6] if b%2 else (ch[0]+24,ch[2]+24,ch[1]+24)): add(m,pluck(n,.5,1.),t0+k*q/(2 if b%2 else 1),.1)
    end=DUR-1.0; add(m,sum(bell(n+12,2.5) for n in CH[cfg['end']]),end-0.6,.25)
    if kind=='lofi': m+=lp(rng.standard_normal(N),2500)*.006+ (rng.random(N)>.9997)*rng.standard_normal(N)*.15
    return m
def sfx(kind):
    if kind=='whoosh': t=tt(.5); n=rng.standard_normal(len(t)); return (lp(n,1500)-lp(n,300))*np.sin(np.pi*t/.5)**2*.8
    if kind=='pop': t=tt(.12); return np.sin(2*np.pi*(900-500*t/.12)*t)*np.exp(-t*40)
    if kind=='ding': return bell(84,1.2)*.6+bell(91,1.2)*.3
    if kind=='boing': t=tt(.6); return np.sin(2*np.pi*(180+120*np.sin(2*np.pi*9*t)*np.exp(-t*3))*t)*np.exp(-t*4)
    if kind=='thud': t=tt(.4); return (np.sin(2*np.pi*(70+50*np.exp(-t*20))*t)*1.2+lp(rng.standard_normal(len(t)),400)*.8)*np.exp(-t*12)
    if kind=='splash': t=tt(.6); n=rng.standard_normal(len(t)); return (n-lp(n,900))*np.exp(-t*8)*.7+np.sin(2*np.pi*(600+900*t)*t)*np.exp(-t*14)*.3
    if kind=='drip': t=tt(.2); return np.sin(2*np.pi*(700+1400*t/.2)*t)*np.exp(-t*25)
    if kind=='buzz': t=tt(1.2); fr=620+40*np.sin(2*np.pi*7*t); ph=np.cumsum(2*np.pi*fr/SR); return np.sign(np.sin(ph))*.25*np.sin(np.pi*t/1.2)*(0.6+0.4*np.sin(2*np.pi*2*t))
    if kind=='tick': t=tt(.05); return lp(rng.standard_normal(len(t)),3000)*np.exp(-t*90)
    if kind=='click': t=tt(.06); return np.sin(2*np.pi*2000*t)*np.exp(-t*120)
    if kind=='stamp': t=tt(.3); return (lp(rng.standard_normal(len(t)),600)*1.2+np.sin(2*np.pi*90*t))*np.exp(-t*18)
    if kind=='crash': t=tt(1.0); return (lp(rng.standard_normal(len(t)),1500)*1.0+np.sin(2*np.pi*(60+40*np.exp(-t*10))*t))*np.exp(-t*5)
    if kind=='sparkle': x=np.zeros(int(.9*SR)); [add(x,bell(n,.5),i*.07,.5) for i,n in enumerate([84,88,91,96])]; return x
    if kind=='notif': x=np.zeros(int(.5*SR)); add(x,bell(88,.4),0,.6); add(x,bell(93,.4),.12,.6); return x
    if kind=='sad': x=np.zeros(int(1.6*SR)); [add(x,pluck(n,.5,.4),i*.3,.7) for i,n in enumerate([67,66,65,64])]; return x
    if kind=='swell': t=tt(1.2); return np.sin(2*np.pi*220*t)*np.sin(np.pi*t/1.2)**2*.3+lp(rng.standard_normal(len(t)),2000)*np.sin(np.pi*t/1.2)**2*.3
    if kind=='zap': t=tt(.35); return np.sin(2*np.pi*(1500*np.exp(-t*8)+200)*t)*np.exp(-t*8)*.6
    if kind=='stab': return sum(brass(n,.35) for n in (52,59,64,70))*.25
    if kind=='bounce': t=tt(.3); return np.sin(2*np.pi*(95+70*np.exp(-t*40))*t)*np.exp(-t*16)+lp(rng.standard_normal(len(t)),2500)*np.exp(-t*70)*.5
    if kind=='squeak': t=tt(.16); return np.sin(2*np.pi*(1900+500*np.sin(t*60))*t)*np.sin(np.pi*t/.16)*.25
    if kind=='brake': t=tt(.7); fr=2100-900*t/.7; ph=np.cumsum(2*np.pi*fr/SR); return (np.sin(ph)*.18+(rng.standard_normal(len(t))-lp(rng.standard_normal(len(t)),2500))*.12)*np.sin(np.pi*t/.7)
    if kind=='honk': t=tt(.45); return np.tanh((np.sin(2*np.pi*392*t)+np.sin(2*np.pi*494*t))*1.2)*.3*adsr(len(t),.01,.08)
    if kind=='taiko': t=tt(.6); return (np.sin(2*np.pi*(62+50*np.exp(-t*25))*t)*1.3+lp(rng.standard_normal(len(t)),500)*.5)*np.exp(-t*7)
    if kind=='cheer': t=tt(1.8); n=rng.standard_normal(len(t)); return (lp(n,2600)-lp(n,500))*np.sin(np.pi*np.minimum(1,t/1.8))**.7*(.8+.2*np.sin(t*37))*.9
    if kind=='heart': t=tt(.5); return np.sin(2*np.pi*55*t)*np.exp(-t*22)*1.3+np.where(t>.2,np.sin(2*np.pi*48*(t-.2))*np.exp(-np.maximum(0,t-.2)*20),0)
    if kind=='coin': return bell(95,.5)*.5+np.pad(bell(100,.8),(int(.07*SR),0))[:int(.5*SR)][:len(bell(95,.5))]*.5
    if kind=='press': t=tt(.35); return (lp(rng.standard_normal(len(t)),900)*.9+np.sin(2*np.pi*75*t))*(np.exp(-t*30)+.6*np.exp(-np.maximum(0,t-.15)*30)*(t>.15))
    if kind=='ticktock': x=np.zeros(int(1.6*SR)); [add(x,wood(),i*.28,.8 if i%2 else 1.) for i in range(5)]; add(x,bell(84,.4),1.4,.4); return x
    raise SystemExit('sfx?'+kind)
fx=np.zeros(N)
L=TL['lines']
for c in cfg['sfx']:
    t0=(L[c[0]]['s']+c[1]) if isinstance(c[0],int) else c[1]
    add(fx,sfx(c[2]),t0,c[3] if len(c)>3 else .5)
amb=np.zeros(N)
if cfg.get('rain'):
    n=rng.standard_normal(N); r=(n-lp(n,1500))*.05; 
    for a,b,g in cfg['rain']: 
        e=np.zeros(N); e[int(a*SR):int(b*SR)]=g; e=uniform_filter1d(e,int(.4*SR)); amb+=r*e
mu=music()
# voice compress
env=maximum_filter1d(np.abs(vo),int(.01*SR)); env=uniform_filter1d(env,int(.02*SR))
thr=.25; gain=np.where(env>thr,(thr+(env-thr)/3)/np.maximum(env,1e-6),1.); v=vo*gain*2.0
# duck
sp=uniform_filter1d((np.abs(vo)>.02).astype(float),int(.3*SR)); duck=1-.45*np.clip(sp*2,0,1)
mus=mu*cfg.get('mgain',1.)*duck
for a,b,g in cfg.get('sec',[]): mus[int(a*SR):int(b*SR)]*=g
mix=v+mus+fx*cfg.get('fxgain',1.)+amb
def db(x): return 20*np.log10(np.sqrt(np.mean(x**2))+1e-9)
for l in L[::3]:
    a,b=int(l['s']*SR),int(l['e']*SR); print(f"line {l['i']}: voice {db(v[a:b]):.1f} music {db(mus[a:b]):.1f} diff {db(v[a:b])-db(mus[a:b]):.1f}")
mix=np.tanh(mix*1.0)
st=np.stack([mix,mix],1)
raw=f'{proj}/mix_raw.wav'
import wave
with wave.open(raw,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(st,-1,1)*32767).astype('<i2').tobytes())
o=subprocess.run(['ffmpeg','-i',raw,'-af','loudnorm=I=-14:TP=-2:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr
j=json.loads(o[o.rindex('{'):o.rindex('}')+1])
af=f"loudnorm=I=-14:TP=-2:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
subprocess.run(['ffmpeg','-loglevel','error','-y','-i',video,'-i',raw,'-af',af+',aresample=48000','-map','0:v','-map','1:a','-c:v','libx264','-crf',str(cfg.get('crf',21)),'-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',out],check=True)
o=subprocess.run(['ffmpeg','-i',out,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr
print('LUFS',re.findall(r'I:\s+(-?[\d.]+) LUFS',o)[-1])
