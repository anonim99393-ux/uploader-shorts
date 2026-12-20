# usage: python mix.py <slug> <style hp|nasi|wa>  -> ../<slug>/mix.wav
import json,sys,subprocess,numpy as np
from scipy.ndimage import uniform_filter1d,maximum_filter1d
SR=48000
slug,sty=sys.argv[1],sys.argv[2]
tl=json.load(open(f'../{slug}/tl.json'));DUR=tl['DUR'];N=int(DUR*SR)
def dec(p):
    r=subprocess.run(['ffmpeg','-v','0','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(r,np.float32).astype(np.float64)
T=lambda s:np.arange(int(s*SR))/SR
def env(n,a=.005,r=.1):
    e=np.ones(n);na=int(a*SR);nr=min(int(r*SR),n)
    if na:e[:na]=np.linspace(0,1,na)
    if nr:e[-nr:]*=np.linspace(1,0,nr)
    return e
def add(buf,x,t0,g=1.):
    i=int(t0*SR)
    if i>=len(buf):return
    x=x[:len(buf)-i];buf[i:i+len(x)]+=x*g
rng=np.random.default_rng(1)
# ---------- voice ----------
vo=np.zeros(N)
for l in tl['lines']:
    v=dec(f"../{slug}/vo/{l['n']}.mp3");add(vo,v,l['start'])
# gentle compression
e=maximum_filter1d(np.abs(vo),int(.01*SR));e=uniform_filter1d(e,int(.02*SR))+1e-6
thr=.25;g=np.where(e>thr,(thr+(e-thr)/3)/e,1.);vo=vo*g*2.0
# ---------- instruments ----------
def note(f):return 440*2**((f-69)/12)
def pluck(f,d,br=1.):
    t=T(d);x=np.sin(2*np.pi*f*t)+.4*br*np.sin(4*np.pi*f*t)+.15*br*np.sin(6*np.pi*f*t);return x*np.exp(-t*6)*env(len(t),.003,.03)
def saw(f,d):
    t=T(d);x=sum(np.sin(2*np.pi*f*k*t)/k for k in range(1,8));x+=sum(np.sin(2*np.pi*f*1.006*k*t)/k for k in range(1,8));return x*.3*env(len(t),.08,.2)
def bass(f,d):
    t=T(d);return (np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*np.exp(-t*3)*env(len(t),.005,.05)
def kick():
    t=T(.25);f=50+120*np.exp(-t*30);return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*12)
def hat(d=.05):
    x=rng.standard_normal(int(d*SR));x=np.diff(x,prepend=0);return x*np.exp(-T(d)*60)*.3
def clap():
    x=rng.standard_normal(int(.15*SR));return x*np.exp(-T(.15)*25)*.4
mus=np.zeros(N)
if sty=='hp':
    bpm=100;prog=[(57,[57,60,64]),(53,[53,57,60]),(48,[48,52,55]),(55,[55,59,62])]
elif sty=='nasi':
    bpm=104;prog=[(48,[60,64,67]),(53,[60,65,69]),(57,[60,64,69]),(55,[59,62,67])]
else:
    bpm=120;prog=[(48,[60,64,67]),(57,[60,64,69]),(53,[60,65,69]),(55,[59,62,67])]
beat=60/bpm;bar=beat*4;nb=int(DUR/bar)+1
for b in range(nb):
    t0=b*bar;root,ch=prog[b%4]
    if sty=='hp':
        for c in ch:add(mus,saw(note(c),bar),t0,.10)
        for k in range(8):add(mus,pluck(note(ch[k%3]+12),beat/2,1.5),t0+k*beat/2,.22)
        for k in range(4):add(mus,kick(),t0+k*beat,.5);add(mus,hat(),t0+k*beat+beat/2,.5)
        add(mus,bass(note(root-12),bar*.9),t0,.5)
    elif sty=='nasi':
        for k in range(8):
            c=ch[[0,1,2,1,0,2,1,2][k]];add(mus,pluck(note(c),beat*.9,.6),t0+k*beat/2,.28)
        add(mus,bass(note(root-12),beat*1.8),t0,.5);add(mus,bass(note(root-12+7),beat*1.8),t0+2*beat,.45)
        for k in range(4):add(mus,hat(.03),t0+k*beat+beat/2,.35)
    else:
        for k in range(4):
            add(mus,bass(note(root-12+[0,7,12,7][k]),beat*.8),t0+k*beat,.5)
            if k%2:add(mus,clap(),t0+k*beat,.35)
            else:add(mus,kick(),t0+k*beat,.45)
            for c in ch:add(mus,pluck(note(c+12),beat*.4,1.),t0+k*beat+beat/2,.12)
# fade in/out music
mus*=np.minimum(1,np.arange(N)/(SR*.3));fo=int(1.2*SR);mus[-fo:]*=np.linspace(1,0,fo)
# duck under voice
sp=uniform_filter1d((np.abs(vo)>.02).astype(float),int(.3*SR));duck=1-.55*np.clip(sp*3,0,1)
mus=mus/np.max(np.abs(mus))*.16*{'hp':1.7,'nasi':1.0,'wa':1.1}[sty]*duck
# ---------- sfx ----------
fx=np.zeros(N)
def whoosh():
    x=rng.standard_normal(int(.4*SR));t=T(.4);out=np.zeros_like(x);a=0;c=np.linspace(.02,.25,len(x));c=np.concatenate([c[:len(c)//2],c[len(c)//2:][::-1]])
    for i in range(len(x)):a+=c[i]*(x[i]-a);out[i]=a
    return out*np.sin(np.pi*t/.4)*.8
def ding(f=1568):
    t=T(.6);return (np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.01*t))*np.exp(-t*7)*.5
def popx():
    t=T(.12);f=300+900*t/.12;return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*25)*.7
def thud():
    t=T(.35);return (np.sin(2*np.pi*90*t)*np.exp(-t*14)+rng.standard_normal(len(t))*np.exp(-t*40)*.4)*.9
W=whoosh()
def wt(n,pre,k=0):
    l=[x for x in tl['lines'] if x['n']==n][0];ws=[w for w in l['words'] if w[0].lower().strip('[],.!?:').startswith(pre)]
    return ws[min(k,len(ws)-1)][1] if ws else l['start']
for l in tl['lines'][1:]:add(fx,W,l['start']-.25,.5)
ev={'hp':[('stamp',1,'stop'),('pop',2,'ngecas'),('pop',2,'maps'),('pop',2,'layar'),('stamp',2,'sekaligus'),('ding',3,'holder'),('stamp',3,'bukan'),('pop',4,'lepas'),('ding',4,'keluar'),('ding',5,'berangkat'),('pop',5,'tutup'),('stamp',6,'kulkas'),('stamp',6,'ngembun'),('ding',7,'follow')],
    'nasi':[('stamp',1,'jangan'),('pop',1,'tiga'),('pop',1,'lima'),('pop',2,'dingin'),('ding',2,'butirannya'),('pop',3,'tumis'),('pop',3,'masukin'),('pop',3,'aduk'),('pop',3,'kecap'),('stamp',3,'beres'),('pop',4,'rebus'),('pop',4,'aduk'),('pop',4,'taburi'),('pop',5,'kepal'),('pop',5,'olesi'),('ding',5,'garing'),('pop',6,'kulkas'),('pop',6,'maksimal'),('pop',6,'panaskan'),('stamp',6,'buang'),('ding',7,'follow')],
    'wa':[('ding',1,'desember'),('ding',1,'mulai'),('stamp',1,'plus'),('pop',2,'stiker'),('stamp',2,'dua'),('pop',3,'om'),('pop',3,'katanya'),('stamp',3,'sial'),('pop',4,'tante'),('stamp',4,'dibaca'),('pop',5,'lima'),('stamp',5,'sepakat'),('whoosh',6,'santai'),('stamp',6,'jangan'),('ding',6,'cek'),('ding',7,'bisukan'),('ding',8,'follow')]}[sty]
for kind,n,pre in ev:
    t0=wt(n,pre)
    add(fx,{'stamp':thud(),'pop':popx(),'ding':ding(),'whoosh':W}[kind],t0-.03,.55 if kind!='ding' else .4)
last=tl['lines'][-1]
for i,k in enumerate(['like','komen','share','subscribe']):add(fx,popx(),wt(last['n'],k)-.05,.5);add(fx,ding(1046*2**(i/12*4)),wt(last['n'],k),.3)
mix=vo+mus+fx*.7
for a,b in [(2,5),(10,14),(20,24)]:
    s=slice(int(a*SR),int(b*SR));r=lambda x:20*np.log10(np.sqrt(np.mean(x[s]**2))+1e-9);print(f'{a}-{b}s voice {r(vo):.1f} music {r(mus):.1f} fx {r(fx):.1f}')
mix=mix/np.max(np.abs(mix))*.9
import wave
d=(np.stack([mix,mix],1)*32767).astype('<i2')
with wave.open(f'../{slug}/mix.wav','wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(d.tobytes())
print('ok',DUR)
