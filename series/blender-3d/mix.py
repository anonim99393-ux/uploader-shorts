"""Score, foley and voice for the film, all synthesised with numpy/scipy. -> mix.wav (48 kHz stereo)"""
import numpy as np, wave, json, math
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
SR=48000; T=216.0; N=int(T*SR); rng=np.random.default_rng(4)
MUS=np.zeros((N+SR*6,2)); FX=np.zeros((N+SR*6,2)); VO=np.zeros(N+SR*6)
def add(b,x,t,g=1,p=0):
    i=int(t*SR)
    if i<0 or i>=len(b): return
    x=x[:len(b)-i]; b[i:i+len(x),0]+=x*g*math.cos((p+1)*math.pi/4)*1.2; b[i:i+len(x),1]+=x*g*math.sin((p+1)*math.pi/4)*1.2
tt=lambda d: np.arange(int(d*SR))/SR
hz=lambda m: 440*2**((m-69)/12)
def flt(x,k,f,o=2): return sosfilt(butter(o,f,k,fs=SR,output='sos'),x)
def noise(d): return rng.standard_normal(int(d*SR))
# instruments
def pizz(m,d=.6,b=1): t=tt(d); f=hz(m); return sum(np.sin(2*np.pi*f*h*t)*np.exp(-t*(6+3.2*h))/h**1.2 for h in range(1,7))*np.minimum(1,t/.003)*.5*b
def piano(m,d=2.2,v=1): t=tt(d); f=hz(m); return sum(np.sin(2*np.pi*f*h*(1+.0004*h*h)*t+h)*np.exp(-t*(1.1+.7*h))/h**1.5*(.9 if h>3 else 1) for h in range(1,9))*np.minimum(1,t/.004)*.42*v
def bell(m,d=1.6): t=tt(d); f=hz(m); return (np.sin(2*np.pi*f*t)*np.exp(-t*3)+.45*np.sin(2*np.pi*f*3.01*t)*np.exp(-t*6)+.2*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*10))*.4*np.minimum(1,t/.002)
def strings(ms,d,a=.8,r=1.0,bright=1400):
    t=tt(d+r); x=np.zeros(len(t))
    for m in ms:
        for dt in(-.07,.05,.0): f=hz(m+dt); ph=2*np.pi*f*t+.004*f*np.sin(2*np.pi*5.1*t+m)/5; x+=sum(np.sin(h*ph+h*m)/h for h in range(1,9))
    return flt(x,'low',bright)*np.minimum(1,t/a)*np.minimum(1,np.maximum(0,(d+r-t)/r))*.045
def bass(m,d=.45): t=tt(d); f=hz(m); return (np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)+.1*np.sin(6*np.pi*f*t))*np.exp(-t*4.2)*np.minimum(1,t/.006)*.7
def kick(): t=tt(.3); return np.sin(2*np.pi*(48*t+26*(1-np.exp(-t*30))/3))*np.exp(-t*13)*.9
def hat(d=.05): return flt(noise(d+.02),'high',7500)*np.exp(-tt(d+.02)*60)*.14
def snap(): x=noise(.12)*np.exp(-tt(.12)*45); return flt(x,'band',[1200,5200])*.55
def tick(f=1900): t=tt(.05); return np.sin(2*np.pi*f*t)*np.exp(-t*120)*.5
def chase(t0,t1,bpm,prog,lv=1,drums=1,lead=None):
    b=60/bpm; n=int((t1-t0)/b*2)
    for i in range(n):
        t=t0+i*b/2; ch=prog[(i//8)%len(prog)]; g=lv*min(1,(i+4)/8)
        add(MUS,pizz(ch[[1,2,3,2,1,3,2,3][i%8]]+12),t,.34*g,-.35 if i%2 else .35)
        if i%4==0: add(MUS,bass(ch[0]-12),t,.62*g)
        if i%8==6: add(MUS,bass(ch[0]-5),t,.40*g)
        if drums:
            if i%4==0: add(MUS,kick(),t,.45*g)
            if i%4==2: add(MUS,snap(),t,.30*g*drums,.1)
            add(MUS,hat(),t,(.5 if i%2 else .28)*g*drums,.3)
        if lead and i%16 in lead: add(MUS,bell(lead[i%16]+(0 if (i//16)%2 else 0)),t,.20*g,.2)
Am=(57,60,64,69);F=(53,57,60,65);C=(48,55,60,64);G=(55,59,62,67);Dm=(50,57,62,65);E=(52,56,59,64);Em=(52,55,59,64);Cb=(60,64,67,72)
chase(0,19.6,126,[Am,F,Dm,E],1,1,{0:76,3:77,6:76,10:72,13:71})
# lobby: sparse, comic
for i,(m,t) in enumerate([(57,20.4),(60,21.2),(64,22),(63,22.8),(57,27.2),(60,28),(56,32.1),(55,32.45),(54,32.8)]): add(MUS,pizz(m,.9),t,.5,.2*(-1)**i)
add(MUS,strings((45,52,57),6,1.2),20,.7); add(MUS,strings((44,52,56),5.5,.8),27.5,.6)
add(MUS,strings((45,57,64),10,2.5,1.5,1000),33,1.0); [add(MUS,bell(m,2.4),33.5+i*1.15,.16,.5*(-1)**i) for i,m in enumerate([69,72,76,81,84,88,93,96])]
add(MUS,strings((41,53,60),5,1),43.4,.8); [add(MUS,pizz(m,.8),43.8+i*.6,.4) for i,m in enumerate([65,64,60,57,60,53,55])]
chase(48.6,55,108,[F,G],.7,.5)
chase(55,64.6,112,[C,G,Am,F],.85,.6,{0:79,4:76,8:74,12:72}); [add(MUS,pizz(m,.5),70.6+i*.27,.42) for i,m in enumerate([60,64,67,72,76])]; chase(72.4,75,112,[C],.8,.6)
def cato(t0,t1):   # the cat: lazy tuba-like bass and a clarinet-ish line
    b=.55
    for i in range(int((t1-t0)/b)):
        t=t0+i*b; add(MUS,bass([43,50,47,50,45,52,48,52][i%8]-7,.5),t,.75)
        if i%2: add(MUS,pizz([67,71,74,71,69,72,76,72][i%8]),t,.26,.3)
    for i,(m,d) in enumerate([(74,2),(73,1),(74,1),(79,3),(76,1),(74,2),(71,2),(72,1),(71,1),(72,1),(76,3),(74,2),(72,1),(69,3)]*3):
        s=sum(x[1] for x in ([(74,2),(73,1),(74,1),(79,3),(76,1),(74,2),(71,2),(72,1),(71,1),(72,1),(76,3),(74,2),(72,1),(69,3)]*3)[:i]); t=t0+1.1+s*b/2
        if t>t1-.6: break
        q=tt(d*b/2*.95); x=sum(np.sin(2*np.pi*hz(m-12)*h*q)/h**1.1 for h in(1,3,5,7))*np.minimum(1,q/.03)*np.minimum(1,(q[-1]-q)/.05+.0)*.16; add(MUS,x,t,.62,-.25)
cato(75,94.6)
chase(95.2,98.2,112,[Dm],.55,.4)
add(MUS,strings((50,57,62,65),8,.15,1.2,2200),98.3,.8); chase(98.6,115.6,138,[Dm,Dm,E,E],.70,.7); add(MUS,strings((52,56,62),9,2.2,1,2000),106,.7)
t=tt(6.2); add(MUS,strings((45,46,52),6.2,3.5,.3,1500),116,.85); [add(MUS,pizz(m,.4),116.4+i*.42,.18+.02*i) for i,m in enumerate([57,58,57,58,59,60,61,62,63,64,65])]
add(MUS,strings((53,57,60,65),4,.4,1.2),122.2,.8); [add(MUS,bell(m),122.3+i*.22,.18) for i,m in enumerate([72,77,81,84])]
chase(126,134.6,92,[F,C],.6,.35)
add(MUS,strings((45,52,60),11,1.5,1,900),135,.95); [add(MUS,piano(m),135.6+i*1.25,.34) for i,m in enumerate([69,64,60,64,57,60,59,56])]
add(MUS,strings((41,53,57,60),6,2,1,1200),145.5,.95); add(MUS,strings((43,55,59,62),6,1.5,1.2,1500),151,1.0); [add(MUS,piano(m),145.8+i*.95,.36) for i,m in enumerate([65,69,72,69,67,71,74,71,79,74])]
add(MUS,strings((48,55,60,64),8.5,1.8,1.2,1300),156.4,.9); [add(MUS,piano(m),156.8+i*1.05,.36) for i,m in enumerate([72,76,79,76,74,71,67])]
add(MUS,strings((45,57,60),9,3,1,1100),165,.8); add(MUS,strings((52,56,59,62),6.3,4,.25,1700),172.4,.9)
for i in range(26): add(MUS,kick(),165.4+i*.52,.10+.012*i)
# door opens: warm swell; dark; silence; then home
add(MUS,strings((48,55,60,64,67),3.6,1.2,1.6,2600),180.2,1.25); add(MUS,strings((45,52,57),4.6,1.6,1.4,900),184.6,.7); [add(MUS,piano(m,3),184.8+i*1.2,.30) for i,m in enumerate([69,64,60])]
P=[(60,64,67,72),(59,62,67,74),(57,60,64,72),(53,57,60,69),(60,64,67,76),(55,59,62,74),(53,57,60,72),(55,59,65,71)]
for i,c in enumerate(P):
    t0=190.3+i*2.7
    if t0>211: break
    L=2.7; add(MUS,strings(tuple(m-12 for m in c[:3])+(c[2],),L,.5,1.1,1500),t0,.55+.05*i); add(MUS,bass(c[0]-24,1.4),t0,.40)
    for j,k in enumerate((0,1,2,3,2,1)): add(MUS,piano(c[k]+(12 if k==3 else 0)*0,2),t0+j*L/6,.34 if j else .46,-.2+.1*j)
    if t0>202: [add(MUS,bell(c[k]+12),t0+j*L/4,.14,.4*(-1)**j) for j,k in enumerate((3,2,1,2))]
add(MUS,strings((36,48,55,60,64),2.0,.2,1.8,2200),211.3,.8); [add(MUS,bell(m,2.4),211.3+.09*i,.22) for i,m in enumerate([72,76,79,84,88])]
# ---------------- foley ----------------
def whirr(d,f0,f1,g=1,rough=.3): t=tt(d); f=np.linspace(f0,f1,len(t)); ph=2*np.pi*np.cumsum(f)/SR; return (np.sign(np.sin(ph))*.12+np.sin(ph)*.5+np.sin(2.02*ph)*.25)*(1-rough+rough*np.sin(2*np.pi*17*t))*np.minimum(1,t/.06)*np.minimum(1,(d-t)/.08)*.22*g
def thud(f=95,d=.18): t=tt(d); return np.sin(2*np.pi*(f*t-70*t*t))*np.exp(-t*24)*.8+flt(noise(d),'low',900)*np.exp(-t*50)*.5
def squeak(d=.22,f=1500,k=500): t=tt(d); x=np.sin(2*np.pi*(f*t+k*t*t/d*.5)+2.5*np.sin(2*np.pi*31*t)); return flt(x,'band',[800,5000])*np.sin(np.pi*t/d)**.6*.20
def beep(f,d=.09): t=tt(d); return np.sin(2*np.pi*f*t)*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.02)*.3
def boom(): d=1.7; t=tt(d); x=flt(noise(d),'low',420)*np.exp(-t*3.6)*1.5; c=flt(noise(d),'high',3000)*(rng.random(len(t))<.012)*np.exp(-t*2.1)*np.minimum(1,t/.25)*3.2; return x+c
def whistle(d=.7): t=tt(d); return np.sin(2*np.pi*(900*t+900*t*t))*np.sin(np.pi*t/d)*.10
def zap(d=.35): t=tt(d); return flt(noise(d)*(rng.random(len(t))<.09)*3,'high',1800)*np.exp(-t*5)*.8
def clank(f=700,d=.5): t=tt(d); return sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(9+4*i)) for i,k in enumerate((1,1.51,2.27,3.13)))*.22
def swish(d=.3): t=tt(d); return flt(noise(d),'band',[500,3500])*np.sin(np.pi*t/d)**2*.35
def ding(m): t=tt(2.6); f=hz(m); return sum(a*np.sin(2*np.pi*f*k*t)*np.exp(-t*c) for k,a,c in((1,1,1.7),(2.0,.5,2.5),(2.76,.35,4),(5.4,.15,8)))*.42
def meow(d=.75): t=tt(d); f=430+260*np.sin(np.pi*np.minimum(1,t/d*1.15))-120*t/d; ph=2*np.pi*np.cumsum(f)/SR; x=sum(np.sin(h*ph)/h for h in range(1,12)); return flt(x,'band',[650,2600])*np.sin(np.pi*t/d)**.7*.28
def purr(d): t=tt(d); return flt(noise(d),'low',260)*(.5+.5*np.sign(np.sin(2*np.pi*24*t)))*(.5+.5*np.sin(2*np.pi*.42*t))*.5
# street
t=tt(20.5); amb=flt(noise(20.5),'low',700)*.05+flt(noise(20.5),'band',[2500,7000])*.018; add(FX,amb*np.minimum(1,(20.5-t)/1.2),0,1)
add(FX,whirr(15.6,190,215,1,.35),0,.42); add(FX,whirr(1.7,215,70),15.6,.5); add(FX,squeak(.5,900,-300),16.55,1); add(FX,flt(noise(.9),'band',[700,6000])*np.exp(-tt(.9)*5)*.6,13.15,.8); [add(FX,thud(130),x,.35) for x in(1.1,3.4,5.6,8.0,9.7,13.2)]
for x in np.arange(.9,20,1.57): add(FX,beep(1250,.07),x,.22); add(FX,beep(1250,.07),x+.12,.22)
add(FX,beep(900,.12),18.2,.35); add(FX,beep(700,.16),18.36,.35)
# lobby
add(FX,whirr(2.5,150,90),20,.4); add(FX,squeak(.25,1000,300),22.5,.6); add(FX,beep(620,.16),24.7,.4); add(FX,beep(470,.25),24.88,.4)
for x in np.arange(20.3,29,.74): add(FX,flt(noise(.09),'high',4000)*.10,x,.5)
add(FX,tick(900),28.0,.8); add(FX,zap(.6),28.03,.9); add(FX,clank(480),28.3,.4); add(FX,clank(330,.9),29.2,.7); [add(FX,squeak(.28,700,-200),29.5+i*.42,.55*.7**i,.3) for i in range(5)]; add(FX,beep(520,.2),30.4,.4); add(FX,beep(390,.35),30.62,.4)
add(FX,flt(noise(11),'low',300)*.05*np.minimum(1,tt(11)/2),33,1); add(FX,beep(700,.12),35.2,.3); add(FX,beep(980,.2),35.35,.3)
for x in(44.2,45.3,46.4,47.5): add(FX,beep(1250,.07),x,.2)
add(FX,beep(300,.12),45.95,.5); [add(FX,beep(f,.09),48.1+i*.1,.32) for i,f in enumerate((520,660,880))]; add(FX,whirr(1.1,90,170),49.6,.5)
def steps(t0,rate,u0,u1,g=1,sq=0):
    k=math.floor(u0)
    while k<u1:
        a=t0+(k+.30-u0)/rate; b=t0+(k+.86-u0)/rate
        if a>=t0: add(FX,whirr(.5/rate,120,230),a,.45*g)
        if b>=t0: add(FX,thud(105+15*(k%2)),b,.85*g); (sq and add(FX,squeak(.16,1350+90*(k%3),500),b+.05,.7*sq))
        k+=1
steps(51,1.25,0,5); steps(55,1.12,9.4,16,1,1); add(FX,whirr(1.6,130,60),61,.4)
t=tt(1.5); add(FX,flt(noise(1.5)*(np.sin(2*np.pi*13*t)>.4),'band',[600,2600])*.35*t/1.5,63.5,1); add(FX,clank(1250,.35),65.0,.9); [add(FX,clank(1500+90*i,.2),65.5+.28*i,.45*.75**i,-.4) for i in range(4)]
add(FX,whirr(.6,300,120),65.0,.5); [add(FX,thud(150-12*i),x,.8*.88**i,.35) for i,x in enumerate((65.45,65.95,66.55,67.1))]; add(FX,beep(880,.1),65.9,.4); add(FX,beep(880,.1),66.05,.4); add(FX,swish(),69.4,.8); add(FX,clank(620,.4),70.5,.9); [add(FX,beep(f,.1),71.3+.1*i,.35) for i,f in enumerate((660,880,1100))]
steps(72.4,1.2,0,3.1); steps(75,.27,1.3,4.6,.9,.5); add(FX,beep(780,.1),80.4,.35); add(FX,beep(1040,.14),80.54,.35); add(FX,beep(520,.2),83.5,.35); add(FX,purr(17),77,.55); steps(87,.62,4.6,9.5,.6,.4); add(FX,meow(1.5)*.8,90.7,.9)
# fireworks
B=[95+x for x in(3.3,4.1,5.0,6.1,7.4,8.6,9.9)]+[105+x for x in(0,1.0,2.2,3.5,4.8,6.1,7.4,8.8)]+[116+x for x in(.2,1.7,3.4,5,6.8)]
for i,x in enumerate(B): add(FX,whistle(),x-.72,.7,.5*(-1)**i); add(FX,boom(),x+.02,.62 if x<116 else .34,.5*(-1)**i)
add(FX,whirr(3.0,150,110),95,.4); add(FX,beep(1500,.12),98.4,.55); add(FX,beep(1900,.16),98.52,.55); add(FX,squeak(.4,900,700),98.9,.9); [add(FX,squeak(.3,1000+120*i,-300 if i%2 else 400),99.7+i*.84,.55) for i in range(6)]
[add(FX,whirr(.5,140,260 if i%2 else 90),105.5+i*.95,.40) for i in range(9)]; t=tt(4.2); add(FX,flt(noise(4.2),'band',[300,1400])*np.sin(np.pi*t/4.2)*.28*(.6+.4*np.sin(2*np.pi*7*t)),106.1,1)
t=tt(3.3); add(FX,flt(noise(3.3),'band',[260,1200])*(t/3.3)*.42,116.3,1); [add(FX,tick(800),x,.5) for x in(119.0,119.5,119.9)]; add(FX,swish(.25),120.0,1); add(FX,thud(120),120.45,1.0); add(FX,swish(.4),121.1,.6); add(FX,thud(90),121.9,.8); [add(FX,beep(f,.12),122.8+.12*i,.32) for i,f in enumerate((700,880))]; t=tt(1.2); add(FX,flt(noise(1.2),'band',[400,1500])*np.sin(np.pi*t/1.2)*.18,123.6,1)
steps(126,.95,1,9.5,.8,.8); [add(FX,beep(1250,.07),x,.25) for x in(127.5,127.62,129.9,130.02,132.3,132.42)]
# last breath
for x in np.arange(135,145.4,.909): add(FX,zap(.62),x,.55); add(FX,whirr(.66,70,95,1,.8),x,.55)
[add(FX,beep(1250-25*i,.08),136+i*1.6,.28) for i in range(6)]; add(FX,thud(80),143.4,.9); steps(145.5,.52,10.2,15.6,.95,.9); add(FX,whirr(4.4,95,60,1,.7),156,.45); add(FX,squeak(.3,900,-300),160.5,.6); [add(FX,beep(900-60*i,.10),158+i*1.9,.25) for i in range(4)]
# bell
t=tt(4.3); add(FX,whirr(4.3,170,260,1,.9),166.2,.20); 
for i,x in enumerate((174.4,175.4,176.4,177.4,178.4)): add(FX,tick(1500),x,.9); add(FX,tick(1100),x+.5,.45); add(FX,kick(),x,.6)
add(FX,ding(79),178.72,.95); add(FX,ding(75),179.22,.95); add(FX,clank(260,.3),180.3,.5); t=tt(1.7); add(FX,squeak(1.5,420,160),180.6,.5)
t=tt(1.3); ph=2*np.pi*np.cumsum(520*np.exp(-t*1.5))/SR; add(FX,np.sin(ph)*np.exp(-t*.8)*np.minimum(1,(1.3-t)/.2)*.32,183.5,.8)
# midnight and home
for i,x in enumerate(np.arange(190,212,1.02)): add(FX,flt(boom(),'low',1500),x,.16 if x<203 else .20,-.6)
add(FX,tick(700),192.4,.8); add(FX,clank(900,.2),192.45,.4); [add(FX,beep(f,.13),192.9+.13*i,.36) for i,f in enumerate((523,659,784,1047))]; t=tt(3); add(FX,np.sin(2*np.pi*(180*t+20*t*t))*.05*np.minimum(1,(3-t)/.3),193.2,1)
add(FX,swish(.7),196.9,.5); [add(FX,beep(f,.1),199.0+.1*i,.28) for i,f in enumerate((784,988))]; [add(FX,bell(m),203.6+.07*i,.40) for i,m in enumerate((84,88,91,96))]
# ---------------- voice ----------------
CUE=dict(a1=.35,a2=3.15,a3=6.5,b1=22.4,b2=28.9,c1=57.2,c2=78.0,d1=98.9,d2=109.6,e1=136.8,e2=148.0,f5=174.35,f4=175.35,f3=176.35,f2=177.35,f1=178.35,fd=183.0,fg=183.95,g1=192.3,g2=198.0,h1=203.4,h2=205.2,h3=206.5,i1=210.6)
if __name__=='__main__':
    seg=[]
    for k,t in CUE.items():
        w=wave.open(f'v/{k}.wav'); x=resample_poly(np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)/32768,2,1); x=flt(x,'high',75); r=np.sqrt(np.mean(x[np.abs(x)>.02]**2)); x=np.tanh(x*(.17/r)*1.25)/1.1; i=int(t*SR); VO[i:i+len(x)]+=x; seg.append((t,t+len(x)/SR))
    ir=noise(1.5)*np.exp(-tt(1.5)*4.2); ir=flt(ir,'band',[250,5000]); ir/=np.sqrt(np.sum(ir**2))
    for b,g in((MUS,.20),(FX,.13)):
        for c in(0,1): b[:,c]+=fftconvolve(b[:,c],ir)[:len(b)]*g
    env=np.zeros(len(VO)); [env.__setitem__(slice(int((a-.12)*SR),int((b+.10)*SR)),1) for a,b in seg]; k=int(.22*SR); env=np.convolve(env,np.hanning(k)/np.hanning(k).sum(),'same')
    rm=lambda x: np.sqrt(np.mean(x**2)+1e-9)
    M=MUS*(1-.55*env[:,None]); X=FX*(1-.45*env[:,None]); M*=.075/rm(M[:N]); X*=.060/rm(X[:N]); out=(M+X+VO[:,None]*1.05)[:N]
    f=int(1.0*SR); out[-f:]*=np.linspace(1,0,f)[:,None]**1.3; out=np.tanh(out*1.1)/1.1; out/=np.abs(out).max()/.92
    w=wave.open('mix.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype(np.int16).tobytes()); w.close(); print('mix ok',seg[-1])
