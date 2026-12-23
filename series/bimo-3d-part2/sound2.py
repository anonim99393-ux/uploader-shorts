"""Part 2 sound: the same three layers and mixer as Part 1 (sound.py), with its own places, foley and score."""
import sound as S; from sound import *
S.SP=[(0,39,'room'),(39,52,'lobby'),(52,END+4,'street')]
def boil(d,lo,hi,rate): x=flt(nse(d)*(rng.random(int(d*SR))<rate)*5,'band',[lo,hi]); return x
def rattle(d=.2,f=1100): 
    n=max(2,int(d*28)); y=np.zeros(int((d+.1)*SR))
    for i in range(n): q=tink(f*R(.85,1.15),.05)*R(.4,1); j=int(i*d/n*SR); y[j:j+len(q)]+=q
    return y
def cup(f=2350,d=.9): t=tt(d); return sum(a*np.sin(2*np.pi*f*k*t)*np.exp(-t*c) for k,a,c in((1,1,7),(1.52,.6,9),(2.61,.45,13),(3.9,.2,20)))*.35
def sfx():
    b=new(); J=json.load(open('vc/pose.json')); T_=np.arange(N)/SR
    f_=np.zeros(int(END*24)+2)
    for n,a,e in SHOTS: q=np.abs(np.gradient(np.array(J['shots'][n]['spin'])))*24*.133; i=round(a*24); f_[i:i+len(q)]=q
    sp=np.interp(T_*24,np.arange(len(f_)),np.minimum(f_,4)); k=int(.06*SR); w=np.hanning(k)/np.hanning(k).sum(); sp=fftconvolve(sp,w,'same'); on=(T_>=39)
    fr=(74+58*np.minimum(sp,4))*(1+.02*fftconvolve(rng.standard_normal(N),np.hanning(4000)/60,'same')); ph=2*np.pi*np.cumsum(fr)/SR; add(b,(np.sin(ph)+.5*np.sin(2.01*ph)+.25*np.sin(3.98*ph))*np.minimum(1,sp*1.5)*(.5+.13*sp)*.12*on,0,1)
    add(b,flt(rng.standard_normal(N),'band',[140,900])*np.minimum(1,sp/2.5)*.05*((T_>=39)&(T_<52)),0,1); add(b,flt(rng.standard_normal(N),'band',[900,5200])*np.minimum(1,sp/2.5)*.050*(T_>=52),0,1)   # wet tyres
    t=39.6   # one dry bearing: irregular, follows the wheel
    while t<102:
        s=sp[int(t*SR)]
        if s>.25: add(b,creak(R(.07,.16),R(620,1050)),t,R(.06,.16),R(-.2,.2))
        t+=R(.34,.95)/max(.5,min(1.6,s+.3))
    # room
    rt=flt(nse(39.6),'low',220)*.030; add(b,rt*ramp(39.6,.6,.5),0,1); [add(b,tink(2600 if i%2 else 2200,.05),.7+i,.10,.5) for i in range(38)]
    hum=tt(31.7); add(b,(np.sin(2*np.pi*100*hum)+.5*np.sin(2*np.pi*200*hum)+.2*np.sin(2*np.pi*300*hum+np.sin(2*np.pi*.3*hum)))*np.interp(hum,[0,.6,4,31.6,31.7],[0,1,.55,.5,0])*.05,2.25,1)
    [add(b,swish(R(.12,.2),300,1500),t_,.22) for t_ in(.4,1.0)]; add(b,servo(.7,220,300),1.2,.35); add(b,clank(850,.12),2.22,.9); add(b,tink(1250,.18),2.25,.7); add(b,tink(1760,.4),2.6,.35)
    for t0,y,z,sz,c in J['F9']:
        if t0<39: add(b,boom(0),t0+.05,.16,(y+2.7)/2)
    add(b,ding(76),8.75,.62,.7); add(b,ding(72),9.28,.62,.7)
    [add(b,flt(thud(R(70,82),.15),'low',600),t_,.42,.1+.1*i) for i,t_ in enumerate((10.8,11.2,11.62,12.0,12.4))]; add(b,creak(.5,320),12.9,.18,.8); add(b,clank(420,.2),13.9,.2,.8); [add(b,flt(thud(R(70,82),.15),'low',600),t_,.42,.8-.16*i) for i,t_ in enumerate((14.7,15.05,15.42,15.8))]
    add(b,swish(.4,300,1400),15.0,.3,.5); add(b,rattle(.10,900),16.3,.12,.3); add(b,swish(.3,300,1600),19.1,.25); add(b,swish(.35,300,1500),21.1,.25,.3)
    add(b,boil(.9,2500,8000,.05)*np.exp(-tt(.9)*3.2)+flt(nse(.9),'band',[1800,7000])*np.exp(-tt(.9)*5)*.5,30.9,.42); add(b,servo(.3,300,220),30.7,.4)
    add(b,servo(.5,210,300),32.8,.4); add(b,thud(230,.10),33.72,.7); add(b,tink(900,.2),33.74,.5); add(b,rattle(.12,700),34.6,.22); add(b,servo(.6,190,280),37.1,.45); add(b,thud(150,.10),38.0,.3); add(b,rattle(.12,1300),38.1,.16)
    # hallway: the draught whistles under the door, lamps creak, paper
    hg=np.interp(T_*24,np.arange(len(J['hg'])),J['hg']); wd=flt(rng.standard_normal(N),'band',[180,760]); cen=np.sin(2*np.pi*np.cumsum(430+190*hg+30*fftconvolve(rng.standard_normal(N),np.hanning(9000)/95,'same'))/SR)*fftconvolve(np.abs(rng.standard_normal(N)),np.hanning(2400)/1500,'same')
    g=((T_>=38.6)&(T_<52)); add(b,(wd*.16*hg+cen*.035*hg**1.5)*fftconvolve(g.astype(float),np.hanning(12000)/6000,'same'),0,1)
    for t_ in(39.9,41.0,42.5,43.0,44.2,45.3,47.1,48.8,50.4): add(b,creak(R(.2,.45),R(480,700)),t_,R(.12,.24),R(-.7,.7))
    [add(b,flt(nse(.25)*(rng.random(int(.25*SR))<.10)*3,'band',[900,5200])*np.sin(np.pi*tt(.25)/.25),t_,R(.18,.34),R(-.8,.8)) for t_ in np.arange(39.4,51.5,.83)+rng.uniform(0,.4,15)]
    add(b,thud(120,.12),42.25,.35); add(b,clank(220,.35),47.9,.5); add(b,creak(.9,240),48.4,.5); add(b,thud(70,.3,1.6),49.38,.7); add(b,creak(1.2,210),49.6,.6); add(b,clank(140,.9),50.6,.8,.2)
    # roof: rain on concrete, on metal, later on the tarp overhead; wind with gusts
    d=END-50.2; t=tt(d)+50.2; rn=flt(nse(d),'high',1400)*.030+boil(d,1800,8500,.0022)*.26+boil(d,500,1800,.0006)*.35; lv=np.interp(t,[50.2,51.2,102,112,END],[.35,1,.95,.62,.55]); add(b,rn*lv,50.2,1); tarp=boil(d,240,1100,.0011)*1.1+boil(d,700,2400,.0010)*.5; add(b,tarp*np.interp(t,[50.2,100,105,END],[0,0,1,.95])*.55,50.2,.8,.15)
    r2=np.interp(T_*24,np.arange(len(J['rw'])),J['rw'])*(T_>=51.2); lo=flt(rng.standard_normal(N),'band',[60,340]); mi=flt(rng.standard_normal(N),'band',[330,1250]); add(b,lo*.26*r2+mi*.085*r2**2,0,1,-.12); add(b,flt(rng.standard_normal(N),'band',[60,300])*.18*r2,0,1,.35)
    [add(b,flt(nse(.18),'band',[250,2200])*np.exp(-tt(.18)*22)*1.6,t_,R(.12,.30),R(-.8,.8)) for t_ in np.cumsum(rng.uniform(.25,1.5,70))+58 if t_<100]     # wet cloth on the line, tarp
    for t0,y,z,sz,c in J['FAR']:
        if t0>52: add(b,flt(boom(0),'low',300),t0+.9,R(.10,.17),y/20)
    add(b,creak(.5,430),61.95,.5); add(b,squeak(.35,900,-200),62.2,.35); [add(b,swish(.25,400,2200),t_,.32,R(-.4,.4)) for t_ in(62.2,62.9,63.7,64.5)]; add(b,thud(95,.22,1.6),63.3,.7); add(b,thud(100,.2,1.4),65.3,.65); add(b,rattle(.35,1000),62.1,.22)
    # the box gets away
    add(b,swish(.7,250,1800),68.0,.9); add(b,rattle(.3,1050),67.7,.25); add(b,thud(170,.16,1.8),68.82,.9); add(b,thud(190,.12,1.5),69.12,.45); sl=tt(5.6); add(b,flt(nse(5.6),'band',[420,2600])*np.interp(sl,[0,.1,2.4,5.3,5.6],[0,1,.6,.25,0])*.24,68.8,1,.15)
    t=69.1
    while t<74.2: add(b,tok(),t,R(.10,.30),R(-.1,.3)); t+=R(.13,.42)
    add(b,flt(nse(1.5),'band',[420,2400])*np.linspace(1,0,int(1.5*SR))*.16,74.5,1); add(b,creak(.8,560),75.05,.35); add(b,rattle(.5,900),75.3,.16)
    add(b,thud(120,.22,2.2),76.04,1.15); add(b,thud(210,.10,1.4),76.07,.6); add(b,rattle(.12,800),76.08,.25)
    # brakes on wet concrete
    x=tt(1.6); f=np.interp(x,[0,.25,1.1,1.6],[1250,1480,980,620]); q=2*np.pi*np.cumsum(f*(1+.012*np.sin(2*np.pi*37*x)))/SR; add(b,(np.sin(q)+.5*np.sin(2*q+.5)+.25*np.sin(3*q))*np.interp(x,[0,.06,1.0,1.6],[0,1,.7,0])*.16*(.75+.25*np.sin(2*np.pi*23*x)),81.35,.75); add(b,flt(nse(1.8),'band',[700,6000])*np.interp(tt(1.8),[0,.15,1.0,1.8],[0,1,.6,0])*.55,81.38,.8); add(b,thud(85,.2,1.3),83.1,.6)
    [add(b,tink(2100,.06),t_,.10) for t_ in(83.9,84.2,84.7)]; add(b,flt(thud(140,.12),'low',900),93.35,.35); add(b,flt(thud(145,.12),'low',900),94.05,.35); add(b,servo(.45,190,270),94.4,.45); add(b,swish(.3,300,1500),94.9,.3); add(b,thud(150,.12),95.7,.35); add(b,rattle(.12,1200),95.75,.12)
    # the corner under the tarp
    add(b,creak(.7,300),103.9,.40,.2); add(b,creak(.4,360),104.8,.3,.2); add(b,swish(.6,200,1300),104.2,.4,.2); add(b,servo(.5,200,290),111.6,.4); add(b,swish(.4,300,1500),112.6,.3,.2); add(b,thud(150,.12),113.7,.35,.2)
    add(b,creak(.35,620),120.55,.32,.1); add(b,thud(190,.10),121.3,.3,.1); add(b,rattle(.2,1500),121.45,.2); add(b,tink(2100,.25),122.1,.3); add(b,flt(nse(.5),'band',[1200,5000])*np.exp(-tt(.5)*7),122.2,.35); [add(b,cel(m,1.8),122.35+.10*i,.10) for i,m in enumerate((76,79,83))]
    add(b,swish(.5,200,1100),128.6,.25,.2); add(b,flt(nse(.55),'band',[1500,5200])*np.sin(np.pi*tt(.55)/.55)*(1+.8*np.sin(2*np.pi*19*tt(.55))),129.75,.24,.15); add(b,breath_out(),131.5,.35,.15)
    add(b,cup(),133.0,.62,.3); add(b,thud(210,.08),133.0,.35,.3); add(b,cup(2720,.6),133.16,.20,.3); add(b,swish(.5,200,1100),134.3,.28,.1); [add(b,flt(thud(180,.08),'low',1100),t_,.28) for t_ in(135.3,135.62,136.0)]
    [add(b,servo(.16,330+20*(i%2),410),140.5+.42*i,.16,-.2) for i in range(14)]
    return b
def breath_out(d=1.1): t=tt(d); return flt(nse(d),'band',[350,1600])*np.sin(np.pi*np.minimum(1,t/d))**1.2*.6
def bgm():
    b=new(); TH=[64,67,69,71,74,71,69,67]
    Am=(57,60,64,67); F=(53,57,60,64); C=(55,60,64,67); G=(55,59,62,67); Em=(52,55,59,64); Dm=(50,57,62,65)
    def run(t0,t1,bpm,pr,g=1,tune=None):
        q=60/bpm; i=0; t=t0
        while t<t1-.05:
            c=pr[(i//8)%len(pr)]; k=g*min(1,(i+3)/8)*R(.8,1.05)
            if rng.random()>.12: add(b,pizz(c[(i*3+i//8)%len(c)]+12*(rng.random()<.3)),t+R(-.006,.006),.30*k,R(-.4,.4))
            if i%8 in(0,5): add(b,bass(c[0]-12),t,.5*k)
            if tune and i%2==0 and (i//2)%16<len(TH): add(b,cel(TH[(i//2)%16]+tune,1.2),t,.20*k,.2)
            t+=q/2; i+=1
    # home, cut short by the bell
    add(b,pad((48,55,60,64),5.6,1.2,.25,1200),2.4,.8); [add(b,piano(m,2.6),3.1+x,.26) for m,x in zip(TH[:6],(0,.72,1.4,2.1,3.3,4.2))]
    [add(b,pizz(m,.8),t,.36) for m,t in((52,11.6),(51,12.3),(50,13.0))]; run(14.6,16.7,100,[C],.55); [add(b,pizz(m,.6),t,.24) for m,t in((55,20.4),(59,20.7),(52,23.4),(50,24.0),(49,24.6))]
    for i,(m,t) in enumerate(((45,26.6),(44,28.7),(45,29.9),(43,32.2),(45,34.8))): add(b,bass(m,.8),t,.65); add(b,pizz(m+12,.5),t+.35,.18)
    add(b,pad((41,48,57,60),3.2,1.0,1.2,1200),35.8,.6); [add(b,pizz(m,.6),37.5+.2*i,.34) for i,m in enumerate((55,60,64,67))]
    run(39.2,49.2,116,[Em,Am,C,Em],.62); add(b,pad((40,47,52,55),3.4,1.6,1.0,900),49.0,.7)
    add(b,pad((45,52,59,64),6.8,1.2,1.4,1600),52.2,.9); [add(b,cel(m,2.6),53.4+.55*i,.14,R(-.6,.6)) for i,m in enumerate((71,76,79,83,86))]
    run(58.7,61.6,104,[Am],.5); add(b,pad((44,50,53,59),4.2,.06,1.0,1700),61.75,.62); [add(b,pizz(m,.4),62.0+.33*i,.26-.012*i) for i,m in enumerate((65,62,59,56,59,62,59,56,53,50))]
    add(b,pad((45,52),1.4,.5,.2,900),66.8,.5); add(b,bass(38,1.0),68.25,.8); run(68.7,76.0,152,[Dm,Em],.95); [add(b,cel(m,.9),70.2+.79*i,.16) for i,m in enumerate((74,77,76,79,77,81))]
    for i,(m,t) in enumerate(((43,77.6),(50,78.3),(47,79.0),(45,80.0))): add(b,bass(m,.7),t,.75)      # the cat's tune from Part 1
    run(81.1,82.8,160,[Dm],.8); add(b,bass(36,1.0),83.15,.7)
    for i,(m,t) in enumerate(((43,87.2),(50,88.0),(47,88.8),(50,89.6),(45,90.4),(52,91.2),(43,92.8),(50,93.6))): add(b,bass(m,.7),t,.6); (i%2 and add(b,pizz(m+24,.5),t+.32,.16))
    add(b,pad((48,55,60,64),2.6,.8,.8,1300),94.9,.6); run(96.6,102,98,[C,F],.5,12)
    add(b,pad((45,52,57,60),8,2,1.6,1000),102.4,.75); [add(b,piano(m,3),104.8+1.35*i,.22) for i,m in enumerate((64,67,71,69))]
    add(b,pad((41,53,57,60),8.6,1.8,1.6,1100),110.6,.8); [add(b,piano(m,3.4),112.9+x,.22) for m,x in zip((69,67,64,65,69,72),(0,1.0,4.9,5.7,6.5,7.2))]
    P=[(60,64,67),(55,59,62),(57,60,64),(53,57,60),(60,64,67),(55,59,62),(53,57,60),(60,64,67)]; t=120.4
    for i,c in enumerate(P):
        L=2.95; g=.62+.03*i; add(b,pad(tuple(m-12 for m in c),L,.7,1.4,1100+60*i),t,.68*g); [add(b,piano(c[k],2.6),t+j*L/4+R(0,.03),.24*g,-.2+.13*j) for j,k in enumerate((0,1,2,1)) if rng.random()>.15]; t+=L
    [add(b,cel(m+12,2.6),122.9+x,.15) for m,x in zip(TH,(0,.7,1.4,2.1,3.2,3.9,4.6,5.4))]; [add(b,cel(m+12,2.6),139.6+x,.16) for m,x in zip(TH[:5],(0,.65,1.3,1.95,2.9))]
    add(b,pad((36,48,55,64,67),2.6,1.0,1.8,1300),144.4,.85); [add(b,piano(m,4),145.0+.11*i,.24) for i,m in enumerate((48,55,60,64,67,72))]
    return b
def dialog():
    b=new(); add(b,np.load('vc/bimo.npy')[:N],0,.80); add(b,np.load('vc/cat.npy')[:N],0,.95,.15)
    for k,t,_ in SARI+RAKA:
        w=wave.open(f'vo/{k}.wav'); x=resample_poly(np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768,2,1); x=flt(x,'high',80 if k[0]=='k' else 95); x=x/np.sqrt(np.mean(x[np.abs(x)>.02]**2))*.155; x=np.tanh(x*1.5)/1.5; add(b,x,t,1.15,.12)
    return b
S.sfx,S.bgm,S.dialog=sfx,bgm,dialog
if __name__=='__main__': S.main()
