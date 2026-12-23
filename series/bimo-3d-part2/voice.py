"""Bimo's voice: chirps with vowels, breath and mood; the cat; per-frame loudness for the LED mouth. -> vc/bimo.npy, vc/cat.npy, vc/env.json"""
import numpy as np, json
from scipy.signal import butter,sosfilt,lfilter
from story import *
SR=48000; rng=np.random.default_rng(11); tt=lambda d: np.arange(int(d*SR))/SR
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def res(x,f,bw):   # one formant
    r=np.exp(-np.pi*bw/SR); a=[1,-2*r*np.cos(2*np.pi*f/SR),r*r]; return lfilter([1-r],a,x)
VOW=dict(o=(480,950),a=(850,1500),e=(520,2100),i=(340,2600),u=(360,780))
def syl(d,f,v='a',vib=0,br=.06,buzz=.25,at=.012,rel=.05,shape=None):
    """f: pitch points; v: vowel, or two for a glide"""
    t=tt(d); u=t/d; p=np.interp(u,np.linspace(0,1,len(f)),np.log2(np.array(f,float))); p=2**np.convolve(np.pad(p,400,'edge'),np.hanning(801)/np.hanning(801).sum(),'valid')[:len(t)]
    p=p*.80; p=p*(1+vib*np.sin(2*np.pi*(7.5+rng.uniform(-1,1))*t+rng.uniform(0,6))*np.minimum(1,u*3)); p*=1+.004*np.cumsum(rng.standard_normal(len(t)))/np.sqrt(np.arange(1,len(t)+1))
    ph=2*np.pi*np.cumsum(p)/SR; s=np.sin(ph)+.34*np.sin(2*ph)+.12*np.sin(3*ph+.4)+buzz*.45*np.tanh(1.6*np.sin(ph+.5*np.sin(2*ph)))
    s=s+br*8*bp(rng.standard_normal(len(t)),900,5200)
    v0,v1=(v[0],v[-1]); F0,F1=np.array(VOW[v0]),np.array(VOW[v1]); A=sum(res(s,f_,110+30*i) for i,f_ in enumerate(F0)); B=sum(res(s,f_,110+30*i) for i,f_ in enumerate(F1))
    A/=np.abs(A).max()+1e-9; B/=np.abs(B).max()+1e-9; y=(A*(1-u)+B*u)*.62+s/np.abs(s).max()*.38
    e=np.minimum(1,t/at)*np.minimum(1,(d-t)/rel); return y*e*(shape(u) if shape else 1)
def seq(*parts):
    n=int(max(a for a,_,_ in parts)*SR)+int(max(len(x) for _,x,_ in parts))+10; y=np.zeros(n)
    for a,x,g in parts: i=int(a*SR); y[i:i+len(x)]+=x*g
    return y
def breath(d,f0=700,f1=2600,up=True): t=tt(d); u=t/d; x=rng.standard_normal(len(t)); a=bp(x,f0,f0*2.4); b=bp(x,f1,f1*1.7); k=u if up else 1-u; return (a*(1-k)+b*k)*np.sin(np.pi*u)**1.1*1.5
R=lambda a,b: rng.uniform(a,b)
def babble(d,lo,hi,rate,ups=.5,v='aeiou',br=.06,buzz=.3,drop=0,vib=.0):
    P=[];t=0
    while t<d-.06:
        L=min(R(.6,1.25)/rate,d-t); k=1-drop*t/d; f=R(lo,hi)*k; g=f*(2**(R(.15,.7)*(1 if rng.random()<ups else -1))); w=rng.choice(list(v)); w2=rng.choice(list(v)); mid=[f,g] if rng.random()<.6 else [f,g,R(lo,hi)*k]
        P.append((t,syl(L*R(.72,.95),mid,w+w2,vib,br,buzz,.008,.03),R(.7,1))); t+=L*R(1.0,1.15)
    return seq(*P)
def make(k,d):
    if k=='alert': return seq(*[(i*d/3,syl(d/3*.62,[1250,1290],'i',0,.01,.5,.004,.02),.85) for i in range(3)])
    if k=='panic': return babble(d,820,1500,9.5,.6,'aei',.07,.3)
    if k=='urge': return seq((0,syl(d*.32,[620,980],'oa'),.9),(d*.40,syl(d*.22,[900,1150],'ae'),.9),(d*.68,syl(d*.30,[980,1500],'ai'),1))
    if k=='yelp': return syl(d,[900,2050,1500],'ai',.02,.05,.35,.006,.08)
    if k=='phew': return seq((0,syl(d*.8,[1050,620,430],'au',.012,.22,.12,.02,.25),.8),(d*.15,breath(d*.8,900,1900,False),.35))
    if k=='whoa': return syl(d,[620,1350,1050,1500,820],'ua',.05,.05,.3,.02,.12)
    if k=='whoa_low': return seq((0,syl(d*.9,[1250,980,640,400],'ou',.02,.10,.18,.05,.4),1))
    if k=='protest': return babble(d,480,760,7,.3,'eau',.05,.7)
    if k=='rant': return seq((0,babble(d*.36,520,860,8,.4,'eau',.05,.75),1),(d*.42,babble(d*.26,640,1000,9,.5,'aei',.05,.75),1),(d*.74,syl(d*.24,[900,1250,560],'eo',.03,.05,.9),1.05))
    if k=='ask': return syl(d,[560,600,1080],'ui',.0,.05,.15,.02,.07)
    if k=='askself': return seq((0,syl(d*.3,[640,760],'ue'),.8),(d*.45,syl(d*.5,[620,700,1240],'ui',.01,.05,.12),1))
    if k=='gulp': return seq((0,syl(d*.3,[900,560],'eo'),.8),(d*.42,syl(d*.12,[340,210],'u',0,.02,.1,.004,.02),1.2),(d*.66,syl(d*.32,[420,330],'uo',.03,.1),.6))
    if k=='greet': return seq((0,syl(d*.36,[840,1120],'aa'),.9),(d*.46,syl(d*.44,[1180,940],'oa',.015),.9))
    if k=='sad': return seq((0,syl(d*.42,[900,760],'au',.015,.1,.12),.8),(d*.46,syl(d*.52,[700,430],'ou',.03,.12,.12,.02,.2),.8))
    if k=='hum': return seq(*[(i*d/4,syl(d/4*.8,[f,f*1.02],'u',.0,.05,.08),.6) for i,f in enumerate((660,784,880,784))])
    if k=='breath': return seq((0,breath(d*.45,600,2400,True),.8),(d*.5,breath(d*.5,900,1700,False),.7),(d*.52,syl(d*.4,[520,360],'ou',0,.3,.05,.05,.2),.35))
    if k=='brave': return seq((0,syl(d*.22,[620,640],'a',0,.03,.6),1),(d*.30,syl(d*.22,[780,800],'a',0,.03,.6),1),(d*.60,syl(d*.38,[930,1250],'ai',.01,.03,.5),1))
    if k=='ouch': return syl(d,[1500,700],'ao',.0,.06,.5,.004,.12)
    if k=='grr': return syl(d,[190,260,230],'eo',.06,.12,1.6,.03,.1)
    if k=='pant':
        P=[];t=0
        while t<d-.2: q=R(.17,.23); P+=[(t,breath(q,700,2600,True),.6),(t+q,syl(q*.95,[R(520,620),R(400,470)],'ea',0,.35,.08,.01,.08),.75)]; t+=2*q+R(.0,.05)
        return seq(*P)
    if k=='weakpant':
        P=[];t=0
        while t<d-.35: q=R(.30,.40); P+=[(t,breath(q,500,1700,True),.55),(t+q,syl(q*1.1,[R(400,450),R(270,310)],'eu',.03,.4,.1,.02,.15),.7)]; t+=2.25*q+R(0,.12)
        return seq(*P)
    if k=='effort': return seq((0,syl(d*.72,[420,560,720],'ue',.035,.1,.8,.05,.05),.9),(d*.78,syl(d*.2,[760,520],'ea',0,.2,.3),.8))
    if k=='tada': return seq((0,syl(d*.2,[780,790],'a'),.9),(d*.3,syl(d*.66,[1170,1180,1210],'ai',.03,.03,.2,.01,.2),1))
    if k=='plead': return seq((0,syl(d*.2,[760,900],'ea'),.9),(d*.25,syl(d*.2,[700,860],'oa'),.9),(d*.52,syl(d*.46,[980,1180,760],'iu',.05,.09,.12,.02,.2),1))
    if k=='scream': return syl(d,[700,2300,2100,2350,1300],'ai',.06,.06,.5,.008,.2)
    if k=='whine': return syl(d,[900,1080,980,1160,1010,880],'iu',.045,.08,.12,.08,.3)
    if k=='awe': return syl(d,[520,860,980,900],'ua',.012,.10,.08,.08,.35)
    if k=='lowbat': return seq((0,syl(d*.35,[640,630],'i',0,.01,.5,.004,.03),.8),(d*.5,syl(d*.42,[480,430],'i',0,.02,.5,.004,.05),.8))
    if k=='weakbrave': return seq((0,syl(d*.3,[430,470],'a',.02,.2,.3),.8),(d*.45,syl(d*.5,[520,640],'ai',.03,.2,.3,.02,.2),.8))
    if k=='weakask': return syl(d,[380,400,620],'ui',.03,.22,.1,.04,.2)
    if k=='weaktada': return seq((0,syl(d*.2,[560,570],'a',.02,.2),.8),(d*.3,syl(d*.6,[790,800,690],'ai',.05,.2,.1,.02,.35),.9))
    if k=='weakhappy': return seq((0,syl(d*.35,[560,620],'ue',.02,.2),.7),(d*.45,syl(d*.5,[660,560],'ie',.03,.25,.08,.02,.25),.6))
    if k=='down': return syl(d,[620,600,430,260,120,62],'au',.02,.14,.5,.03,.5,lambda u:1-.5*u)
    if k=='boot': return seq(*[(d*x,syl(d*.12,[f,f*1.03],'u',0,.02,.1),.5+.12*i) for i,(x,f) in enumerate(((0,330),(.2,440),(.38,554),(.54,660)))],(d*.72,syl(d*.27,[700,1240],'ui',.01,.05,.12),1))
    if k=='happy': return seq((0,syl(d*.2,[880,1000],'ea'),.9),(d*.24,syl(d*.2,[1050,1190],'ai'),.9),(d*.5,syl(d*.48,[1250,1480,1320],'ia',.03),1))
    if k=='love': return seq((0,syl(d*.34,[620,900],'ua',.01,.12,.08,.04,.1),.8),(d*.34,syl(d*.64,[1080,1180,960,880],'ao',.05,.10,.08,.05,.4),1))
    if k=='purr': return syl(d,[520,640,600,560],'uo',.05,.10,.1,.1,.5,lambda u:.72+.28*np.sin(2*np.pi*u*1.6*15))
    if k=='hum2': return seq(*[(d*x,syl(d*L*.9,[f,f*1.02],v,.012,.06,.08,.03,.06),.55) for x,L,f,v in((0,.18,520,'u'),(.2,.16,620,'uo'),(.38,.14,700,'o'),(.55,.42,620,'ou'))])
    if k=='bliss': return seq((0,breath(d*.22,500,1700,True),.5),(d*.2,syl(d*.72,[560,880,980,900,700,520],'ea',.022,.14,.08,.10,.6),1))
    if k=='eep': return syl(d,[1000,1750,1650],'i',.01,.05,.2,.005,.05)
    if k=='groan': return syl(d,[560,600,520,400,300],'eo',.05,.14,.6,.08,.35)
    if k=='whimper': return seq((0,syl(d*.3,[820,900],'iu',.03,.08,.1),.8),(d*.36,syl(d*.26,[900,820],'iu',.04,.08,.1),.8),(d*.66,syl(d*.34,[860,640],'uo',.05,.12,.1,.02,.2),.8))
    if k=='hmm': return syl(d,[420,390,440,470],'u',.01,.05,.35,.05,.15)
    if k=='huff': return seq((0,breath(d*.34,500,1900,True),.7),(d*.36,breath(d*.6,1500,4200,False),1.5),(d*.36,syl(d*.42,[520,430,300],'eu',.02,.5,.7,.01,.2),.8))
    if k=='grumble': return seq((0,babble(d*.42,330,520,7.5,.35,'euo',.09,.9),.9),(d*.48,babble(d*.26,300,470,8.5,.3,'eou',.09,.9),.8),(d*.78,syl(d*.22,[520,380],'eo',.03,.2,.9,.01,.12),1))
    if k=='sigh': return seq((0,breath(d*.3,600,2200,True),.6),(d*.3,syl(d*.66,[720,560,400,320],'au',.015,.30,.1,.03,.4),.8))
    if k=='ok': return seq((0,syl(d*.34,[470,500],'o',0,.05,.4),.8),(d*.44,syl(d*.5,[560,700,640],'ea',.01,.06,.3),.9))
    if k=='brr': n=max(4,int(d*17)); return seq(*[(i*d/n,syl(d/n*.86,[R(520,640),R(480,560)],'eu',0,.16,.5,.004,.012),R(.6,1)) for i in range(n)])
    if k=='mutter': return babble(d,360,620,6.5,.45,'uoe',.08,.6,.15)
    if k=='gasp': return seq((0,breath(d*.5,700,3000,True),1.0),(d*.34,syl(d*.5,[900,1350],'ai',.01,.12,.15),.8))
    if k=='wobble': n=7; return seq(*[(i*d/n,syl(d/n*.95,[700,1150-60*i,720],'ua',.0,.06,.3,.01,.03),1-.07*i) for i in range(n)])
    if k=='shriek': return syl(d,[800,1900,2100,1500],'ai',.05,.06,.3,.006,.15)
    if k=='nonono': n=9; q=[0]; [q.append(q[-1]+R(.30,.48)) for _ in range(n)]; return seq(*[(q[i]*d/q[-1],syl((q[i+1]-q[i])*d/q[-1]*.72,[R(980,1300),R(640,840)],'eo' if i%3 else 'ao',.0,.08,.4,.008,.04),R(.75,1)) for i in range(n)])
    if k=='timid': return seq((0,syl(d*.2,[640,680],'u',0,.1,.1),.6),(d*.34,syl(d*.2,[620,700],'ue',0,.1,.1),.7),(d*.66,syl(d*.34,[660,840],'ui',.02,.1,.1,.02,.12),.8))
    if k=='sorry': return seq((0,syl(d*.34,[860,760,820],'ao',.02,.08,.1),.9),(d*.42,syl(d*.52,[780,900,560],'iu',.03,.12,.1,.02,.25),.9))
    if k=='giggle': n=max(3,int(d*6.5)); return seq(*[(i*d/n,syl(d/n*.62,[R(900,1050)+40*(i%2),R(1080,1250)],'ei',0,.12,.12,.006,.04),1-.4*i/n) for i in range(n)])
    if k=='hello': return seq((0,syl(d*.38,[700,980],'a',0,.05,.2),.9),(d*.46,syl(d*.5,[1020,820],'o',.015,.06,.2,.01,.15),.9))
    if k=='offer': return seq((0,syl(d*.22,[640,760],'ea',0,.06,.2),.9),(d*.28,syl(d*.2,[720,820],'oa',0,.06,.2),.9),(d*.55,syl(d*.42,[820,1150,1080],'ai',.02,.06,.15,.01,.15),1))
    if k=='content': return syl(d,[520,640,700,620,500],'uo',.02,.12,.06,.12,.5)
    if k=='bye': return seq((0,syl(d*.3,[820,1000],'a',.01,.08,.05,.03),.9),(d*.36,syl(d*.26,[780,960],'a',.01,.08,.05,.03),.8),(d*.66,syl(d*.34,[900,1080,960],'ao',.02,.10,.05,.03,.25),1))
    raise KeyError(k)
def cat(k):
    if k=='growl':
        d=1.5; t=tt(d); u=t/d; p=np.interp(u,[0,.4,1],[86,112,92])*(1+.02*np.sin(2*np.pi*5*t)); ph=2*np.pi*np.cumsum(p)/SR; g=sum(np.sin(h*ph)/h**.6 for h in range(1,26))+.6*rng.standard_normal(len(t)); y=sum(res(g,f_,120)*a for f_,a in((420,1),(1100,.6),(2300,.25))); return y/np.abs(y).max()*np.sin(np.pi*u)**.6*(.6+.4*np.sin(2*np.pi*27*t)**2)
    if k=='purr':
        d=4.6; t=tt(d); g=np.zeros(len(t)); c=0.
        while c<d-.05: i=int(c*SR); m=min(len(t)-i,int(.030*SR)); w=np.hanning(m); g[i:i+m]+=w*(rng.standard_normal(m)*.7+np.sin(2*np.pi*115*np.arange(m)/SR)*.8)*R(.8,1.1); c+=1/ (25+1.5*np.sin(c*2))
        br=.62+.38*np.sin(2*np.pi*t/1.55); return lp(g,520)*br*np.sin(np.pi*t/d)**.35
    if k=='snort': t=tt(.5); u=t/.5; x=rng.standard_normal(len(t)); return (bp(x,300,900)+.9*bp(x,1500,4200)*np.exp(-u*5))*np.minimum(1,t/.02)*np.exp(-u*3.6)*.9
    if k=='mrrh': f=[210,250,205]; d=.75; am=lambda u:.55+.45*np.sin(2*np.pi*27*d*u)
    elif k=='meow': f=[395,470,440,350]; d=.95; am=lambda u:np.sin(np.pi*np.minimum(1,u*1.05+.03))**.5
    t=tt(d); u=t/d; p=np.interp(u,np.linspace(0,1,len(f)),f)*(1+.006*np.sin(2*np.pi*6*t)); ph=2*np.pi*np.cumsum(p)/SR; g=sum(np.sin(h*ph)/h**.9 for h in range(1,22))+.25*rng.standard_normal(len(t))
    # m - e - ow: the mouth opens, then closes
    if k=='meow': w=[np.clip(1-u/.14,0,1),np.clip(1-np.abs(u-.32)/.24,0,1),np.clip(1-np.abs(u-.62)/.24,0,1),np.clip((u-.7)/.25,0,1)]; Fm=[(280,1000,2400),(620,2050,3100),(900,1500,2900),(480,900,2600)]
    else: w=[np.ones(len(t))]; Fm=[(330,900,2300)]
    y=sum(wi*sum(res(g,f_,90+50*i)*(1,.8,.45)[i] for i,f_ in enumerate(F)) for wi,F in zip(w,Fm)); return y/np.abs(y).max()*am(u)*np.minimum(1,t/.03)*np.minimum(1,(d-t)/.1)
if __name__=='__main__':
    N=int((END+3)*SR); B=np.zeros(N); C=np.zeros(N)
    for t,k,d,g in VOICE:
        y=make(k,d); y=y/(np.sqrt(np.mean(y[np.abs(y)>.05*np.abs(y).max()]**2))+1e-9)*.16*g; i=int(t*SR); y=.65*lp(y,3800)+.35*lp(y,7500); pk=np.abs(y).max(); y=y*min(1,.55/pk); B[i:i+len(y)]+=y
    for t,k in CATV: y=cat(k); i=int(t*SR); C[i:i+len(y)]+=y/np.sqrt(np.mean(y**2))*.12
    np.save('vc/bimo.npy',B.astype(np.float32)); np.save('vc/cat.npy',C.astype(np.float32))
    def env(x): h=SR//24; n=int(END*24)+24; r=np.array([np.sqrt(np.mean(x[max(0,i*h-h//2):i*h+h//2+1]**2)) for i in range(n)]); return (np.clip(r/(np.percentile(r[r>.01],85)+1e-9),0,1.1)).round(3).tolist()
    import wave; from scipy.signal import resample_poly
    S_=np.zeros(N); D={}
    for k,t,_ in SARI:
        w=wave.open(f'vo/{k}.wav'); x=resample_poly(np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768,2,1); i=int(t*SR); S_[i:i+len(x)]+=x
    import os,sys
    RK=np.zeros(N)
    for k,t,_ in RAKA:
        w=wave.open(f'vo/{k}.wav'); x=resample_poly(np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768,2,1); i=int(t*SR); RK[i:i+len(x)]+=x
    new=dict(bimo=env(B),cat=env(C),sari=env(S_),raka=env(RK))
    if not os.path.exists('vc/env.json') or 'env' in sys.argv: json.dump(new,open('vc/env.json','w'))
    else: o=json.load(open('vc/env.json')); print('mulut vs suara baru, korelasi',round(float(np.corrcoef(o['bimo'],new['bimo'])[0,1]),3))
    w=wave.open('vc/bimo.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(B+C,-1,1)*32000).astype(np.int16).tobytes()); w.close(); print('voice ok',np.abs(B).max())
