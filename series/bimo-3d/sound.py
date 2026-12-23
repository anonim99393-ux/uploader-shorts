"""Three separate layers, then the mix: stems/1_dialog.wav, 2_sfx.wav, 3_bgm.wav (48 kHz stereo) and mix.wav.
The foley follows the animation data (wheel speed, step edges, parcel hops), so it cannot drift from the picture."""
import numpy as np, json, wave, math, os
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
from story import *
SR=48000; N=int(END*SR); PAD=SR*4; rng=np.random.default_rng(3); tt=lambda d: np.arange(int(d*SR))/SR; hz=lambda m: 440*2**((m-69)/12)
def flt(x,k,f,o=2): return sosfilt(butter(o,f,k,fs=SR,output='sos'),x)
def nse(d): return rng.standard_normal(int(d*SR))
new=lambda: np.zeros((N+PAD,2))
def add(b,x,t,g=1,p=0):
    i=int(t*SR)
    if i<0: x=x[-i:]; i=0
    if i>=len(b): return
    x=x[:len(b)-i]; b[i:i+len(x),0]+=x*g*math.cos((p+1)*math.pi/4)*1.3; b[i:i+len(x),1]+=x*g*math.sin((p+1)*math.pi/4)*1.3
R=lambda a,b: rng.uniform(a,b)
def room(x,d,lo,hi,g):
    ir=np.stack([flt(nse(d)*np.exp(-tt(d)*6.9/d),'band',[lo,hi]) for _ in(0,1)],1); ir/=np.sqrt((ir**2).sum(0)); return x+np.stack([fftconvolve(x[:,c],ir[:,c])[:len(x)] for c in(0,1)],1)*g
SP=[(0,18.5,'street'),(18.5,33,'lobby'),(33,180,'stair'),(180,END+4,'room')]
def zones(b,g=1):
    """each place has its own echo"""
    out=np.zeros_like(b); par=dict(street=(.5,500,4000,.10),lobby=(.9,250,4200,.22),stair=(1.9,250,3800,.34),room=(.45,250,5000,.12))
    for a,e,k in SP: s=np.zeros_like(b); i,j=int(a*SR),min(len(b),int(e*SR)); s[i:j]=b[i:j]; j2=min(len(b),j+2*SR); d,lo,hi,w=par[k]; q=room(s[max(0,i):j2],d,lo,hi,w*g); out[i:j2]+=q
    return out
# ================= foley pieces =================
def thud(f=95,d=.2,k=1): t=tt(d); return np.sin(2*np.pi*(f*t-90*t*t))*np.exp(-t*22)*.8+flt(nse(d),'low',900)*np.exp(-t*45)*.5*k
def tok(): t=tt(.09); return flt(nse(.09),'band',[700,2600])*np.exp(-t*70)*1.3+np.sin(2*np.pi*R(240,300)*t)*np.exp(-t*60)*.5
def creak(d=.3,f=700): t=tt(d); p=f*(1+.25*np.sin(np.pi*t/d)+.03*np.cumsum(rng.standard_normal(len(t)))/np.sqrt(np.arange(1,len(t)+1))); ph=np.cumsum(p)/SR; x=((ph*R(.11,.15))%1<.10)*1.0; return flt(x-np.mean(x),'band',[f*.7,f*4])*np.sin(np.pi*t/d)**.7*1.2
def squeak(d=.22,f=1500,k=400): t=tt(d); x=np.sin(2*np.pi*(f*t+k*t*t/d*.5)+2.5*np.sin(2*np.pi*31*t)); return flt(x,'band',[800,5000])*np.sin(np.pi*t/d)**.6*.35
def clank(f=700,d=.5): t=tt(d); return sum(np.sin(2*np.pi*f*k*t+i)*np.exp(-t*(9+4*i)) for i,k in enumerate((1,1.51,2.27,3.13)))*.3
def tink(f,d=.35): t=tt(d); return (np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.71*t))*np.exp(-t*16)*.4
def swish(d=.3,a=500,b=3500): t=tt(d); return flt(nse(d),'band',[a,b])*np.sin(np.pi*t/d)**2*.7
def servo(d,f0,f1): t=tt(d); f=np.linspace(f0,f1,len(t)); ph=2*np.pi*np.cumsum(f)/SR; return (np.sin(ph)+.4*np.sin(2*ph)+.2*np.sin(5*ph))*np.minimum(1,t/.03)*np.minimum(1,(d-t)/.05)*.16
def zap(d=.3): t=tt(d); return flt(nse(d)*(rng.random(len(t))<.07)*3.5,'high',1700)*np.exp(-t*4)
def boom(close=1): d=2.2; t=tt(d); x=flt(nse(d),'low',360)*np.exp(-t*3.2)*2.2+np.sin(2*np.pi*(62*t-9*t*t))*np.exp(-t*7)*.9; c=flt(nse(d)*(rng.random(len(t))<.010),'high',2600)*np.exp(-t*2.0)*np.minimum(1,np.maximum(0,t-.12)/.2)*5; return (x+c) if close else flt(x,'low',420)*1.2
def whistle(d=.75): t=tt(d); return np.sin(2*np.pi*(950*t+820*t*t))*np.sin(np.pi*t/d)*.10+flt(nse(d),'band',[1500,4000])*np.sin(np.pi*t/d)*.05
def ding(m,d=2.6): t=tt(d); f=hz(m); return sum(a*np.sin(2*np.pi*f*k*t)*np.exp(-t*c) for k,a,c in((1,1,1.7),(2.0,.5,2.5),(2.76,.35,4),(5.4,.15,8)))*.45
def ramp(d,a=.5,b=.5): t=tt(d); return np.minimum(1,t/a)*np.minimum(1,(d-t)/b)
def sfx():
    b=new(); J=json.load(open('vc/pose.json')); S=J['shots']
    # motor hum and tyres from the real wheel speed; impacts from the real step edges
    f_=np.zeros(int(END*24)+2); lift=np.zeros_like(f_)
    for n,a,e in SHOTS:
        s=S[n]; sp=np.gradient(np.array(s['spin']))*24*.133; i=round(a*24); f_[i:i+len(sp)]=np.abs(sp); v=np.gradient(np.array(s['z']))*24; lift[i:i+len(sp)]=np.clip(v,0,1.5)
        if s['stairs']:
            z=np.array(s['z']); up=v>.10; k=0
            while k<len(up):
                if up[k]:
                    q=k
                    while q<len(up) and up[q]: q+=1
                    if z[min(q,len(z)-1)]-z[k]>.035: add(b,tok(),a+k/24,.55,R(-.2,.2)); L=(q-k)/24; add(b,creak(max(.18,min(.8,L*.8)),R(420,620)),a+k/24+.03,.24,R(-.2,.2))
                    if z[min(q,len(z)-1)]-z[k]>.10: add(b,thud(R(88,112)),a+q/24,.65); add(b,creak(R(.12,.22),R(260,360)),a+q/24+.05,.22)
                    k=q
                k+=1
            dn=v<-.35; k=0
            while k<len(dn):
                if dn[k]:
                    q=k
                    while q<len(dn) and dn[q]: q+=1
                    add(b,thud(R(80,96)),a+q/24,.75); k=q
                k+=1
        h=np.array(s['bz'])
        if s['box']:
            for k in range(1,len(h)):
                if h[k]<=.002<.010<h[k-1]: add(b,thud(150,.14,1.6),a+k/24,.55); add(b,flt(nse(.12),'band',[300,1600])*np.exp(-tt(.12)*40),a+k/24,.5)
    T_=np.arange(N)/SR; sp=np.interp(T_*24,np.arange(len(f_)),f_); lf=np.interp(T_*24,np.arange(len(lift)),lift); k=int(.05*SR); w=np.hanning(k)/np.hanning(k).sum(); sp=fftconvolve(sp,w,'same'); lf=fftconvolve(lf,w,'same'); wk=np.interp(T_,[0,120,125,152,176,180],[1,1,.8,.65,.5,0]); jit=1+.05*fftconvolve(rng.standard_normal(N),np.hanning(4000)/60,'same')*(1.4-wk)
    fr=(70+62*np.minimum(sp,4)+60*lf)*(.75+.25*wk)*jit; ph=2*np.pi*np.cumsum(fr)/SR; am=np.minimum(1,sp*1.4)*(.45+.55*np.minimum(1,lf*2)+.12*np.minimum(sp,4)); m=(np.sin(ph)+.5*np.sin(2.01*ph)+.25*np.sin(3.98*ph)+.10*np.sign(np.sin(ph)))*am
    roll=flt(rng.standard_normal(N),'band',[120,900])*np.minimum(1,sp/3)*.5; out=(T_<18.5); add(b,m*np.where(out,.10,.13)*wk**.5,0,1); add(b,roll*np.where(out,.10,.06),0,1)
    # rain: outside, then through the walls, then gone before the fireworks
    rn=flt(nse(20),'high',900)*.055+flt(nse(20)*(rng.random(20*SR)<.0035)*6,'band',[1800,8000])*.22+flt(nse(20),'low',500)*.05; add(b,rn*ramp(20,.4,1.2),-.3,.95); far=flt(nse(66),'band',[180,900])*.075; t=tt(66); add(b,far*np.interp(t,[0,1.5,40,66],[0,1,.75,0]),18,1)
    tr=np.arange(0,18.3,1/7.); [add(b,flt(nse(.05),'high',2500)*np.exp(-tt(.05)*70),t_,R(.02,.07),R(-1,1)) for t_ in tr]
    add(b,flt(nse(1.1),'band',[500,6500])*np.exp(-tt(1.1)*4.5),11.52,.55); add(b,thud(70),11.55,.6); add(b,thud(75,.2,1.5),7.15,.8); add(b,squeak(.55,950,-350),14.0,.8); add(b,squeak(.35,1150,-300),14.45,.5); add(b,flt(nse(.8),'band',[900,5000])*np.exp(-tt(.8)*5),14.1,.35)
    add(b,servo(.3,260,420),7.4,.6); add(b,servo(.4,200,330),15.6,.6); add(b,servo(.35,300,210),16.6,.5)
    # lobby and lift
    hum=np.sin(2*np.pi*100*tt(8.5))*.03+flt(nse(8.5),'low',200)*.05; add(b,hum*ramp(8.5,.5,.3),18.6,1); add(b,servo(.5,220,340),25.3,.7); add(b,tink(1900,.12),25.95,.7); add(b,clank(180,.5),26.05,.5)
    t=tt(1.45); add(b,(flt(nse(1.45),'low',260)*1.1+np.sin(2*np.pi*48*t)*.4)*np.sin(np.pi*t/1.45)**.5*(.7+.3*np.sin(2*np.pi*11*t+3*np.sin(5*t))),26.2,.9); add(b,creak(.5,330),26.5,.7); add(b,creak(.35,410),27.2,.6); add(b,zap(.35),27.45,.6); add(b,clank(150,.8),27.6,1.0,.2); add(b,thud(60,.35),27.6,1.0)
    x=ding(64,1.6); t=tt(1.6); x=np.interp(np.cumsum(1-.35*np.minimum(1,t/1.2)),np.arange(len(x)),x); add(b,x,27.85,.45,.3); add(b,swish(.18),31.3,.5); add(b,thud(180,.1),31.38,.35)
    for t_ in(29.8,30.3,30.75,31.0,31.6): add(b,servo(R(.12,.2),R(260,360),R(380,520)),t_,.55,R(-.3,.3))
    air=flt(nse(150),'low',260)*.030; add(b,air*ramp(150,2,1.5),33,1)
    add(b,servo(1.6,170,240),35.0,.45); add(b,servo(.2,300,400),45.1,.5); add(b,thud(140,.14),45.25,.4); add(b,thud(150,.14),45.42,.35); add(b,thud(82,.25,1.4),46.92,1.0); add(b,clank(300,.3),46.93,.5); add(b,creak(.3,500),47.1,.4)
    # the wheel
    for i in range(16): u=i/16; add(b,creak(.06,R(700,950)),59+1.7*u,.12+.20*u,-.2)
    add(b,clank(1250,.3),60.55,.9,-.3)
    for i,(d,g) in enumerate(((.62,.8),(1.15,.6),(1.55,.42),(1.95,.3),(2.5,.18),(3.2,.1))): add(b,tink(2300-90*i),60.55+d,g,-.5)
    add(b,thud(120,.2,1.5),60.92,.8); add(b,clank(420,.35),60.98,.8); add(b,thud(90,.25,1.5),61.28,.9)
    t=60.95; g=.35
    while t<63.35: u=(t-60.95)/2.4; add(b,thud(R(150,180)+90*u,.07),t,.20+.35*u,-.2); t+=.16*(1-u)**.75+.022
    add(b,thud(110,.2,1.5),63.4,.7); add(b,servo(1.1,180,340),64.7,.7); add(b,clank(700,.2),65.95,.5); add(b,servo(1.5,340,220),66.7,.7); add(b,clank(520,.4),68.42,1.0); add(b,tink(1400,.2),68.5,.6); add(b,swish(.5,900,4000),69.15,.4)
    # cat corner
    add(b,servo(.3,280,420),74.95,.5); [add(b,servo(.12,360,460),75.3+.21*i,.4) for i in range(4)]; add(b,servo(.4,240,320),77.0,.5); add(b,swish(.3,300,1400),79.3,.25); add(b,swish(.4,250,1200),87.0,.25)
    # fireworks through glass and hall
    for i,(t0,y,z,sz,c) in enumerate(J['F6']):
        g=.88 if i==0 else (.60 if t0<107 else (.26 if t0<117 else .5)); add(b,whistle(),t0-.74,.9*g if i else .55,y/3); add(b,boom(1 if t0<107 or t0>117 else 0),t0+.03,g,y/3)
    add(b,clank(240,.6),93.62,.4); add(b,thud(85,.3,1.6),94.12,.9); add(b,swish(.25),93.75,.6); add(b,squeak(.5,900,-250),94.2,.6)
    [add(b,creak(R(.25,.45),R(300,420)),t_,.6,R(-.3,.3)) for t_ in(99.9,101.1,102.3,103.6,104.8,106.0)]; [add(b,swish(.28,400,2200),t_,.35,R(-.5,.5)) for t_ in(99.6,100.3,101.2,101.9,102.9,104.1)]
    t=tt(2.7); add(b,flt(nse(2.7),'band',[260,1300])*(.25+.75*t/2.7)*(.75+.25*np.sin(2*np.pi*9*t+2*np.sin(7*t))),107.1,.55); add(b,creak(.7,520),109.6,.5); add(b,servo(.35,300,520),111.3,.7); add(b,thud(150,.16,1.8),111.72,1.0); t=tt(.7); add(b,flt(nse(.7),'band',[300,1500])*np.sin(np.pi*t/.7),112.35,.6); add(b,thud(125,.18,1.6),112.95,.8); add(b,servo(.5,260,200),114.0,.4)
    # last strength
    for t_ in np.cumsum(R(.10,.24)*np.ones(1)).tolist()+[123.6,123.85,124.05,124.4,124.6,124.95,125.1,125.4,125.7,125.85,126.05]: add(b,zap(R(.15,.4)),t_,R(.18,.36),R(-.3,.1))
    [add(b,squeak(R(.2,.4),R(900,1300),R(-300,300)),t_,.24) for t_ in(123.7,124.5,125.3,125.9)]; add(b,thud(80,.2),126.35,.6); add(b,swish(.12,600,3000),133.5,.4); add(b,swish(.12,600,3000),133.66,.4)
    add(b,thud(120,.15,1.8),146.6,.5); [add(b,creak(R(.12,.2),R(700,1000)),t_,.3) for t_ in np.arange(145.4,149.5,.47)+rng.uniform(0,.2,9)]
    add(b,servo(1.3,150,250),152.9,.5); add(b,servo(1.5,140,230),155.0,.5); [add(b,tink(3200,.05),t_,.10) for t_ in np.arange(152.4,160,1.0)]
    # bell, door, power down
    add(b,tink(1500,.10),160.1,.6); add(b,ding(76),160.17,.75,.3); add(b,ding(72),160.68,.75,.3)
    [add(b,thud(R(65,75),.16),162.2+i*.52+R(0,.05),.16+.07*i,.35) for i in range(5)]; add(b,clank(900,.12),164.45,.6,.3); add(b,clank(700,.15),164.62,.7,.3); add(b,creak(1.4,260),164.8,.22,.3); add(b,servo(1.4,190,250),168.7,.5)
    t=tt(1.7); add(b,np.sin(2*np.pi*np.cumsum(190*np.exp(-t*1.2))/SR)*np.exp(-t*.9)*.22,174.1,1); add(b,thud(75,.3),175.55,.6); [add(b,flt(thud(R(70,80),.16),'low',500),176.2+i*.33,.5,.2) for i in range(3)]; add(b,swish(.5,200,1200),176.8,.4)
    # home: clock, charger hum that grows, midnight outside, cardboard
    rt=flt(nse(38),'low',220)*.028; add(b,rt*ramp(38,.8,1.5),179.6,1); [add(b,tink(2600 if i%2 else 2200,.05),180.4+i,.13,.5) for i in range(8)]
    add(b,swish(.4,300,1500),180.9,.3); add(b,clank(850,.12),182.13,.8); add(b,tink(1250,.18),182.16,.7); t=tt(24.5); h=(np.sin(2*np.pi*100*t)+.5*np.sin(2*np.pi*200*t)+.22*np.sin(2*np.pi*300*t+np.sin(2*np.pi*.3*t)))*np.interp(t,[0,.8,5,24,24.5],[0,1,.7,.35,0]); add(b,h*.055,182.25,1); add(b,tink(1760,.4),182.55,.35)
    for i,(t0,y,z,sz,c) in enumerate(J['F7']): add(b,boom(0),t0+.05,(.62 if i<2 else .30) if t0<207 else .42,(y+2.7)/2)
    [add(b,flt(nse(.22)*(rng.random(int(.22*SR))<.12)*3,'band',[500,4200])*np.sin(np.pi*tt(.22)/.22),t_,R(.3,.5),.3) for t_ in(194.9,195.35,195.5,195.75,195.95,196.3,196.5)]; add(b,swish(.4,300,1800),196.5,.35); add(b,tink(900,.15),197.25,.35,.2); add(b,servo(.4,240,330),198.7,.35); add(b,thud(160,.1),199.35,.3); add(b,swish(.5,200,900),204.4,.25); add(b,swish(.7,200,900),210.0,.25)
    return b
# ================= thin score =================
def pizz(m,d=.6): t=tt(d); f=hz(m); return sum(np.sin(2*np.pi*f*h*t)*np.exp(-t*(6+3.2*h))/h**1.2 for h in range(1,7))*np.minimum(1,t/.003)*.5
def piano(m,d=2.4): t=tt(d); f=hz(m); return sum(np.sin(2*np.pi*f*h*(1+.0004*h*h)*t+h)*np.exp(-t*(1.1+.7*h))/h**1.7 for h in range(1,9))*np.minimum(1,t/.006)*.42
def cel(m,d=2): t=tt(d); f=hz(m); return (np.sin(2*np.pi*f*t)*np.exp(-t*2.6)+.3*np.sin(2*np.pi*f*4.01*t)*np.exp(-t*9))*.4*np.minimum(1,t/.003)
def pad(ms,d,a=1.2,r=1.5,br=1100):
    t=tt(d+r); x=np.zeros(len(t))
    for m in ms:
        for dt in(-.06,.0,.055): f=hz(m+dt); ph=2*np.pi*f*t+.006*f/5*np.sin(2*np.pi*4.9*t+m); x+=sum(np.sin(h*ph+h*m)/h**1.15 for h in range(1,8))
    return flt(x,'low',br)*np.minimum(1,t/a)*np.minimum(1,np.maximum(0,(d+r-t)/r))*.045
def bass(m,d=.5): t=tt(d); f=hz(m); return (np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*np.exp(-t*4)*np.minimum(1,t/.008)*.6
def bgm():
    b=new(); TH=[64,67,69,71,74,71,69,67]     # Bimo's little tune, heard hurried, tired, and at last at rest
    def run(t0,t1,bpm,pr,g=1,tune=None):
        q=60/bpm; i=0; t=t0
        while t<t1-.05:
            c=pr[(i//8)%len(pr)]; k=g*min(1,(i+3)/8)*R(.8,1.05)
            if rng.random()>.10: add(b,pizz(c[(i*3+i//8)%len(c)]+12*(rng.random()<.3)),t+R(-.006,.006),.30*k,R(-.4,.4))
            if i%8 in(0,5): add(b,bass(c[0]-12),t,.5*k)
            if tune and i%2==0 and (i//2)%16<len(TH): add(b,cel(TH[(i//2)%16]+tune,1.2),t,.20*k,.2)
            t+=q/2; i+=1
    Am=(57,60,64,67);F=(53,57,60,64);C=(55,60,64,67);G=(55,59,62,67);Dm=(50,57,62,65);E=(52,56,59,62);Em=(52,55,59,64)
    run(.1,13.8,132,[Em,C,Am,G],1,12); add(b,pizz(52,.9),14.6,.5); add(b,pad((40,47,52),3.4,.8),15,.6)
    run(18.9,21.2,104,[C],.8,12); [add(b,pizz(m,.9),t,.4) for m,t in((55,22.5),(54,22.9),(53,23.3))]; [add(b,pizz(m,.7),t,.36) for m,t in((52,25.0),(55,25.4),(59,25.8))]; add(b,pizz(40,1.2),27.9,.6)
    [add(b,pizz(m,.5),29.7+i*.29,.30) for i,m in enumerate((64,63,62,61,64,63,62,59))]
    add(b,pad((40,52,59,64),6.5,2.5,2,900),33.2,.9); [add(b,cel(m,2.6),34.6+i*.9,.15,R(-.6,.6)) for i,m in enumerate((64,67,71,74,76,79))]
    add(b,pad((45,52,60),4.5,1,1.2),40,.7); [add(b,piano(m),40.8+i*1.05,.26) for i,m in enumerate((71,69,67,64))]; [add(b,pizz(m,.6),44.7+i*.22,.40) for i,m in enumerate((52,59,64,67))]
    run(48.2,55.3,100,[Em,Am],.65); [add(b,cel(m,2),56.7+i*.25,.2) for i,m in enumerate((67,71,74))]
    [add(b,pizz(m,.5),61.7+i*.42,.24) for i,m in enumerate((52,53,52,50,49,50))]; run(64.7,68.2,92,[Am,Dm],.5); [add(b,cel(m,1.6),68.75+i*.13,.28) for i,m in enumerate((67,71,74,79))]; run(70.6,72.8,104,[C],.6)
    for i,(m,t) in enumerate(((43,75.2),(50,75.9),(47,76.6),(50,77.9),(45,79.3),(52,80.1),(43,83.3),(50,84.1),(38,86.7))): add(b,bass(m,.7),t,.75); add(b,pizz(m+24,.5),t+.32,.18) if i%2 else None
    add(b,pad((45,52,57),4.0,1.6,.3,800),89.2,.8); add(b,pad((50,56,59,65),5.2,.05,1.2,1900),93.52,.85); [add(b,bass(38,1.0),t,.7) for t in(93.52,94.4)]
    add(b,pad((40,46,52,55),7.5,2.2,.6,1300),99,.8); [add(b,pizz(m,.4),99.3+i*.62,.22+.012*i) for i,m in enumerate((52,55,58,55,53,56,59,56,54,57,60,57))]; t=tt(4.5); add(b,pad((64,65),4.4,3.6,.15,2400),107.2,.75); add(b,pad((48,55,60,64),4.5,.5,1.8),111.8,.85); [add(b,cel(m,2.2),112.2+i*.3,.17) for i,m in enumerate((72,76,79))]
    add(b,pad((48,55,62,67),3.4,1.2,1.4,1500),117.1,.9); [add(b,cel(m,2.4),117.6+i*.42,.17,R(-.5,.5)) for i,m in enumerate((79,83,86,84,91))]
    add(b,pad((40,47,55),13,2,1.5,750),123,.85); [add(b,piano(TH[i]-12,3),129.2+i*1.02,.24-.01*i) for i in range(6)]; add(b,pad((45,52,57,60),5,1.6,1.4,1000),136,.8); add(b,pad((41,53,57,60),4.5,1.4,1.5,1300),140.5,.9); [add(b,piano(m),136.6+i*1.15,.28) for i,m in enumerate((64,67,69,71,72,74,76))]
    add(b,pad((43,50,59,62),7,1.5,2,1100),145,.75); [add(b,piano(m,3),146+i*1.7,.22) for i,m in enumerate((71,69,67))]; add(b,pad((45,52,59),8,3,1.5,700),152,.45)
    add(b,pad((48,55,60,64,67),6,1.5,2,2000),164.9,.95); [add(b,cel(m,2.2),165.6+i*.36,.15) for i,m in enumerate((72,76,79,84))]; add(b,pad((45,52,57),6.5,1.8,2.5,800),173.6,.65); [add(b,piano(m,3.5),175+i*1.5,.20) for i,m in enumerate((67,64,60))]
    P=[(60,64,67),(59,62,67),(57,60,64),(53,57,60),(60,64,67),(55,59,62),(53,57,60),(55,59,65)]
    t=180.6
    for r in range(3):
        for i,c in enumerate(P):
            if t>206: break
            L=2.75; g=.55+.012*(t-180); add(b,pad(tuple(m-12 for m in c),L,.7,1.3,1000),t,.62*g); [add(b,piano(c[k]+R(0,.01),2.4),t+j*L/4+R(0,.03),.24*g,-.2+.13*j) for j,k in enumerate((0,1,2,1)) if rng.random()>.18]; t+=L
    [add(b,cel(m+12,2.6),207.3+x,.17) for m,x in zip(TH,(0,.62,1.24,1.86,2.9,3.6,4.3,5.0))]; add(b,pad((36,48,55,64,67),7.5,1.6,1.8,1400),207,.95); [add(b,piano(m,4),213.2+.12*i,.26) for i,m in enumerate((48,55,60,64,67,72))]
    return b
def dialog():
    b=new(); add(b,np.load('vc/bimo.npy')[:N],0,.80); add(b,np.load('vc/cat.npy')[:N],0,.85,.15)
    for k,t,_ in SARI:
        w=wave.open(f'vo/{k}.wav'); x=resample_poly(np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768,2,1); x=flt(x,'high',90); x=x/np.sqrt(np.mean(x[np.abs(x)>.02]**2))*.15; x=np.tanh(x*1.5)/1.5
        if k=='n1': x=flt(x,'low',1700,3)*1.15     # still behind the door
        add(b,x,t,1.12,.12 if t<180 else .08)
    return b
def main():
    os.makedirs('stems',exist_ok=True); rms=lambda x: np.sqrt(np.mean(x**2)+1e-12)
    D=zones(dialog(),.55)[:N]; X=zones(sfx(),.9)[:N]; M=bgm(); M=room(M,2.2,300,4500,.22)[:N]
    act=D[np.abs(D).max(1)>.02]; D*=.15/rms(act); X*=.054/rms(X); M*=.033/rms(M)
    e=np.abs(D).max(1); k=int(.18*SR); w=np.hanning(k)/np.hanning(k).sum(); e=np.clip(fftconvolve(np.minimum(e,.2),w,'same')/.05,0,1); M*=(1-.66*e)[:,None]; X*=(1-.52*e)[:,None]
    X=np.tanh(X*2.2)/2.2; fd=np.ones(N); q=int(2.0*SR); fd[-q:]=np.linspace(1,0,q)**1.2; D,X,M=[y*fd[:,None] for y in(D,X,M)]; mix=D+X+M; g=.90/np.abs(np.tanh(mix*1.15)/1.15).max()
    def save(f,y): w=wave.open(f,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y,-1,1)*32767).astype(np.int16).tobytes()); w.close()
    save('stems/1_dialog.wav',D*g); save('stems/2_sfx.wav',X*g); save('stems/3_bgm.wav',M*g); save('mix.wav',np.tanh(mix*1.15)/1.15*g)
    db=lambda x: 20*np.log10(rms(x)); sp=e>.6; print('saat dialog (dB): dialog %.1f  sfx %.1f  bgm %.1f'%(db(D[sp]),db(X[sp]),db(M[sp])),'| durasi',len(mix)/SR)
if __name__=='__main__': main()
