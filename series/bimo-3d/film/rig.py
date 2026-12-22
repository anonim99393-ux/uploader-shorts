"""Acting layer over cast/sets: contact physics for wheels, two-bone hands, springs for loose parts, LED moods, faces that talk."""
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/..')
from sets import *
from story import *
ENV=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/../vc/env.json'))
def env(who,T): 
    x=max(0,T*FPS); i=int(x); e=ENV[who]; k=x-i; return (e[i]*(1-k)+e[i+1]*k) if i+1<len(e) else 0
# smooth random, never repeats
_r=np.random.default_rng(5).uniform(-1,1,(64,4096))
def vn(t,s=0,f=1.0): x=t*f+s*13.7+50; i=int(math.floor(x)); k=x-i; k=k*k*(3-2*k); a=_r[s%64]; return a[i%4096]*(1-k)+a[(i+1)%4096]*k
# ---------- extra parts ----------
use('robot')
for i,(a,e,h) in enumerate(ARM):   # telescopic rods, seen only when an arm stretches
    cyl('rod',.024,.17,mat('tip',(.7,.72,.75),.25,.8),a,(0,0,-.085),n=14); cyl('rod2',.022,.16,mat('tip'),e,(0,0,-.08),n=14)
def kids(o,pre): return [c for c in bpy.data.objects if c.parent==o and c.name.startswith(pre)]
SEGS=[(kids(a,'up')[0],kids(e,'fo')[0]) for a,e,h in ARM]
HAP=[torus(f'hap{k}',.052,.0125,LED,EYES,(0,s*.115,-.028),(PI/2,0,PI/2),arc=PI*.86,start=PI*.07,n=16,k=8) for k,s in enumerate((-1,1))]
SQ=[[rbox(f'sq{k}{j}',(.016,.105,.024),.008,LED,EYES,(0,s*.115,0)) for j in(0,1)] for k,s in enumerate((-1,1))]
FT={}
for s_ in('5%','1%','LT 8','!','?'): o=text('ft'+s_,s_,.20 if len(s_)<3 else .17,LED,EYES,(.004,0,.0),(PI/2,0,PI/2),.004); FT[s_]=o
MO=ball('mopen',.036,LED,EYES,(-.002,0,-.088),(.25,1,1),n=20)
use('nenek')
SMILE=[o for o in COLL['nenek'].objects if o.name.startswith('nsm')]; ARC=[o for o in COLL['nenek'].objects if o.name.startswith('neye')]; NBR=[o for o in COLL['nenek'].objects if o.name.startswith('nbr') and not o.name.startswith('nbrg')]
NBR0=[o.location.copy() for o in NBR]
NEY=[];NM=ball('nmo',.030,mat('mo',(.35,.04,.05),.5),NH,(.150,0,.040),(.45,1,.6),n=20); TEE=rbox('ntee',(.010,.034,.009),.003,STK,NH,(.163,0,.052))
for s in(-1,1): e=empty('nev',NH,(.150,s*.063,.150),(0,0,s*.22)); ball('nev1',.0225,mat('nbr0',(.035,.015,.01),.12,coat=1),e,(0,0,0),(.55,.85,1.1),n=20); ball('nev2',.0075,mat('glint',(1,1,1),.3,emit=1.5),e,(.0145,-.008,.011),n=10); NEY.append(e)
NSEG=[(kids(a,'nup')[0],kids(e,'nfo')[0]) for a,e,h in NA]
use('lift'); [rbox('lwz',(.2,8,z1),.01,m_,LF,(-3.3,0,z2),seg=1) for z1,z2,m_ in((.95,.475,TEAL),(2.6,2.25,CREAM))]; [rbox('lwz',(5.6,.2,z1),.01,m_,LF,(-1.2,-3.4,z2),seg=1) for z1,z2,m_ in((.95,.475,TEAL),(2.6,2.25,CREAM))]; rbox('lws',(.26,8,.05),.015,WOODD,LF,(-3.28,0,.96),seg=2); rbox('lws',(5.6,.26,.05),.015,WOODD,LF,(-1.2,-3.38,.96),seg=2); rbox('lgd',(.24,1.5,2.1),.03,WOODD,LF,(-3.26,-.5,1.05),seg=2); [rbox('lgp',(.26,.58,1.7),.02,mat('nightw',(.02,.04,.10),.08,emit=.35,ecol=(.10,.2,.5)),LF,(-3.25,-.5+q*.34,1.12),seg=2) for q in(-1,1)]; light('ll3','POINT',(197.6,1.6,2.2),22,(1,.62,.3),.2)
LGL=rbox('lgl',(.02,1.3,1.8),0,led('lgl',2.2),LF,(1.445,0,.93))
for i,o in enumerate(DL): o['y']=o.location.y
use('room'); rbox('oblab',(.004,.33,.19),.0015,STK,OB,(.189,0,.115),seg=1)
for s_,z,h,m_ in(('JANGAN DIBUKA',.168,.037,INK),('SEBELUM',.135,.033,INK),('00.00',.075,.076,REDP)): text('obl',s_,h,m_,OB,(.193,0,z),(PI/2,0,PI/2),.001)
use('rain'); RNM=mat('rainm',(.5,.65,1),.4,emit=.55,ecol=(.45,.6,1)); _rr=np.random.default_rng(8).uniform(0,1,(420,4)); RAIN=mesh('rain',[(0,0,0)]*4*420,[(4*i,4*i+1,4*i+2,4*i+3) for i in range(420)],RNM)
def rain(t,x0,y0=0,side=(0,1,0),amt=1):
    n=int(420*amt); q=_rr; X=x0-3+((q[:,0]*8-x0)%8); X=np.floor((x0-3)/8)*8+q[:,0]*8; X=np.where(X<x0-3,X+8,X); Y=y0-3+q[:,1]*6; Z=(q[:,2]*4.4-t*(7.5+1.5*q[:,3]))%4.4; L=.13+.10*q[:,3]; s=np.array(side)*.0022; V=np.zeros((420,4,3))
    for j,(a,b) in enumerate(((-1,0),(1,0),(1,1),(-1,1))): V[:,j,0]=X+a*s[0]-b*L*.12; V[:,j,1]=Y+a*s[1]; V[:,j,2]=Z+b*L
    c=np.array(CAM.location); V[np.hypot(X-c[0],Y-c[1])<1.05]=-90   # no drop right in front of the lens
    V[n:]=-90; RAIN.data.vertices.foreach_set('co',V.ravel()); RAIN.data.update()
SETS.append('rain')
# ---------- stairs: the wheel rolls on the real step profile ----------
RW=.133; NOSE=.030
def prof(A,R=RP):
    n=math.floor(A/(2*PI)); r=A-n*2*PI; z=n*H
    if r<A0-NOSE: return z
    x=(r-(A0-NOSE))/DA; i=min(NS,math.floor(x)+1); up=z+i*H/NS; nxt=(1-(x-math.floor(x)))*DA*R   # metres to the next riser
    if i<NS and nxt<.022: up+=(1-nxt/.022)*H/NS
    return up
def wz(A,R):   # height of a wheel centre that rests on the profile
    b=-9
    for q in range(-14,15): d=RW*q/14; b=max(b,prof(A+d/R,R)+math.sqrt(max(0,RW*RW-d*d)))
    return b
TR=.33*RS
def onstairs(A,R=RP,**k):
    zl,zr=wz(A,R-TR),wz(A,R+TR); r=A%(2*PI); return dict(x=R*math.cos(r),y=R*math.sin(r),z=(zl+zr)/2-RW,yaw=A+PI/2,rx=math.atan2(zl-zr,2*TR),A=A,**k)
def rest(floor,i,f=.62):   # resting angle on step i (0 = the landing edge) above a floor
    return (floor-1)*2*PI+A0-NOSE+(i-1+f)*DA
def climb(t,floor,i0,beats,f=.62,f0=None):
    """beats: (start, length, slips) one per step. -> angle, push 0..1, step now, rock"""
    A=rest(floor,i0,f0 or f); push=0; now=i0
    for j,(t0,L,sl) in enumerate(beats):
        i=i0+1+j
        if t<t0: break
        n=(floor-1)*2*PI+A0-NOSE+(i-1)*DA; con=n-(RW+.004)/RP; top=n+.012; R1=rest(floor,i,f); R0=rest(floor,i-1,f0 if j==0 and f0 else f); u=(t-t0)/L; now=i
        P=[(0,R0),(.20,con)]
        if sl: P+=[(.30,lerp(con,top,.42)),(.42,lerp(con,top,.50)),(.50,con-.012),(.60,con)]
        P+=[(P[-1][0]+.04,lerp(con,top,.06)),(.80,top),(.93,R1+.012),(1.0,R1)]
        if u>=1: A=R1; push=0; continue
        for (a,x),(b,y) in zip(P,P[1:]):
            if u<=b:
                k=(u-a)/(b-a); k=k**1.5 if y==top else (1-(1-k)**2 if y>=R1 else k*k*(3-2*k)); A=lerp(x,y,k); break
        push=ss(.14,.24,u)*(1-ss(.76,.86,u)); break
    return A,push,now
# ---------- hands ----------
def solve(target_local,l1,l2,s,pole=(-.5,.8,-.45),mx=1.75):
    p=Vector(target_local); d=p.length; st=cl(d/((l1+l2)*.985),1,mx); a,b=l1*st,l2*st; d=min(d,(a+b)*.999); u=p.normalized()
    e=PI-math.acos(cl((a*a+b*b-d*d)/(2*a*b),-1,1)); f=math.atan2(b*math.sin(e),a+b*math.cos(e)); k=-Vector((pole[0],s*pole[1],pole[2])); w=(k-u*k.dot(u)).normalized()
    v0=Vector((math.sin(f),0,-math.cos(f))); w0=Vector((math.cos(f),0,math.sin(f))); y0=Vector((0,1,0)); y1=-(u.cross(w)); m=Matrix((u,w,y1)).transposed()@Matrix((v0,w0,y0)); return m.to_quaternion(),e,st
def mrob():
    f=lambda o: Matrix.LocRotScale(o.location,o.rotation_euler,o.scale); return f(R)@f(RB)
def arm(i,fk,ik=None):
    """fk=(pitch,spread,elbow); ik=(world point, weight)"""
    s=(-1,1)[i]; a,e,h=ARM[i]; q=Euler((s*fk[1],-fk[0],0)).to_quaternion(); el=fk[2]; st=1
    if ik and ik[1]>.001:
        w=ss(0,1,ik[1]); L=mrob().inverted()@Vector(ik[0])-Vector((0,s*.29,.40)); q2,e2,s2=solve(L,.18,.205,s); q=q.slerp(q2,w); el=lerp(el,-e2,w); st=lerp(1,s2,w)
    a.rotation_euler=q.to_euler(); e.rotation_euler=(0,el,0); e.location=(0,0,-.18*st); h.location=(0,0,-.165*st); SEGS[i][0].scale=(1,1,1+(st-1)*.35); SEGS[i][1].scale=(1,1,1+(st-1)*.35)
def nm(): 
    f=lambda o: Matrix.LocRotScale(o.location,o.rotation_euler,o.scale); return f(N)@f(NB)
def narm(i,fk,ik=None):
    s=(-1,1)[i]; a,e,h=NA[i]; q=Euler((s*fk[1],-fk[0],0)).to_quaternion(); el=-fk[2]; st=1
    if ik and ik[1]>.001:
        w=ss(0,1,ik[1]); L=nm().inverted()@Vector(ik[0])-Vector((-.01,s*.235,.29)); q2,e2,s2=solve(L,.23,.265,s,(-.4,.9,-.5),1.25); q=q.slerp(q2,w); el=lerp(el,-e2,w); st=lerp(1,s2,w)
    a.rotation_euler=q.to_euler(); e.rotation_euler=(0,el,0); e.location=(0,0,-.23*st); h.location=(0,0,-.225*st); NSEG[i][0].scale=NSEG[i][1].scale=(1,1,st)
def sari(T,x,y,z,yaw,bow=0,hy=0,hp=0,hr=0,eyes=1,smile=1,brow=0,R_=((.6,.1,.8),None),L_=((.6,.1,.8),None)):
    """eyes: 1 open, 0 smiling arcs; the mouth follows her voice"""
    N.location=(x,y,z);N.rotation_euler=(0,0,yaw);NB.rotation_euler=(vn(T,31,.35)*.012,bow+vn(T,30,.4)*.012,0);NB.scale=(1,1,1+.004*vn(T,32,.8)); v=env('sari',T)
    NH.rotation_euler=(hr+vn(T,33,.7)*.03,hp-.05*v+vn(T,34,.8)*.025,hy+vn(T,35,.5)*.04); bl=1-max(bump(T,b,.05) for b in(163.9,167.0,169.4,174.6,177.0,179.0,184.1,187.0,190.6,193.0,196.0,199.4,202.1,205.0,208.2,211.0)); op=eyes*bl
    for o in NEY: o.scale=(1,1,max(.06,op)) if eyes>.5 else (.001,)*3
    for o in ARC: o.scale=(1,1,1) if eyes<=.5 else (.001,)*3
    for o,l in zip(NBR,NBR0): o.location=l+Vector((0,0,.010*brow+.006*v))
    m=ss(.12,.5,v); NM.scale=(.45,.75+.35*vn(T,36,5)*m+.25*(1-m),max(.05,1.15*v*(.75+.25*vn(T,37,7)))) if v>.10 else (.001,)*3; TEE.scale=(1,1,1) if v>.35 else (.001,)*3
    for o in SMILE: o.scale=(1,1,1) if v<=.10 else (.001,)*3
    narm(0,*R_); narm(1,*L_)
# ---------- pose ----------
P1=dict(x=0,y=0,z=0,yaw=0,rx=0,pitch=0,roll=0,hp=0,hy=0,hr=0,eye=1,wide=1,worry=0,mode='open',txt=None,glow=1,lx=0,ly=0,col=CY,heart=0,aL=(0,.12,-.35),aR=(0,.12,-.35),ikL=None,ikR=None,point=0,cells=1,cc=WARN,key=1,rim=1,box=1,boxs=0,boxt=0,wind=0,aim=None,offL=(0,0,0),offw=0,wob=0,slip=0,dz=0,ant=1,scale=1,limp=0,cover=1)
def face(p,T):
    m=p['mode'] if not p['txt'] else 'text'; g=p['glow']; v=env('bimo',T); c=(*p['col'],g); hid=(.001,)*3; bl=p['blink']; w=p['worry']; o=p['eye']*bl
    EYES.location=(.224,p['lx'],.225+p['ly'])
    for i,s in enumerate((-1,1)):
        EYE[i].scale=(1,p['wide'],max(.05,o*p['wide']**.5)) if m=='open' else hid; EYE[i].rotation_euler=(s*.24*w,0,0); EYE[i].color=c
        BRW[i].scale=(1,1,1) if m=='open' and abs(w)>.08 else hid; BRW[i].location=(0,s*.115,.080+.030*o+.012*abs(w)); BRW[i].rotation_euler=(-s*.42*w,0,0); BRW[i].color=(*p['col'],g*min(1,abs(w)*1.5))
        HAP[i].scale=(1,1,1) if m=='happy' else hid; HAP[i].color=c
        for j,q in enumerate(SQ[i]): q.scale=(1,1,1) if m=='squint' else hid; q.location=(0,s*.115,.030*(1-2*j)); q.rotation_euler=(-s*(.52 if j==0 else -.52),0,0); q.color=c
        h=p['heart'] if m=='heart' else 0; HRT[i].scale=(.12,.098*h,.098*h) if h>.01 else hid; HRT[i].color=(1,.02,.09,g*.85)
    for k,ob in FT.items(): sz=.20 if len(k)<3 else .17; ob.scale=(sz,)*3 if p['txt']==k else hid; ob.color=(*(WARN if '%' in k or k=='!' else p['col']),g*(1.2 if '%' in k else 1))
    talk=v>.10 and m!='text'; sm=m in('happy','heart') and not talk
    MO.scale=(.25,.62+.45*v,max(.25,1.05*v)) if talk else hid; MO.color=(*p['col'],g*.9); MOU.scale=(1,1-.25*abs(w),1) if not talk and not sm and m!='text' else hid; MOU.color=c; SMI.scale=(1,1,1) if sm else hid; SMI.color=c
def apply(p,T):
    R.location=(p['x'],p['y'],p['z']+p['dz']); R.rotation_euler=(p['rx'],0,p['yaw']); R.scale=(RS*p['scale'],)*3; RB.rotation_euler=(p['roll'],p['pitch'],0); RH.rotation_euler=(p['hr'],p['hp'],p['hy'])
    WH[0][1].rotation_euler=(0,p['spinR'],0); WH[1][1].rotation_euler=(0,p['spinL'],0); w=WH[1][0]; w.location=(0,.33,.2); w.rotation_euler=(p['wob'],0,0)
    if p['offw']: M=(Matrix.LocRotScale(R.location,R.rotation_euler,R.scale)).inverted(); q=M@Vector(p['offL'][0]); w.location=q; w.rotation_euler=p['offL'][1]
    face(p,T); arm(0,p['aR'],p['ikR']); arm(1,p['aL'],p['ikL']); FING.scale=BTIP.scale=(max(p['point'],.001),)*3; ARM[0][2].rotation_euler=(0,0,0)
    if p['aim'] is not None and p['point']>.01:   # the finger points at what it touches
        a,e,h=ARM[0]; L=lambda o: Matrix.LocRotScale(o.location,o.rotation_euler,o.scale); d=((mrob()@L(a)@L(e)).inverted()@Vector(p['aim'])-h.location).normalized(); h.rotation_euler=Quaternion().slerp(d.to_track_quat('-Z','Y'),ss(0,1,p['point'])).to_euler()
    # the parcel: slides on the rack, tips over the rack's back edge, hops when the rack drops away under it
    if p['box']:
        sl,th=p['boxs'],p['boxt']; px,pz=-.53,.117; dx=-.38-sl-px; BX.location=(px+dx*math.cos(th),p['boxy'],pz-dx*math.sin(th)+p['bz']/RS); BX.rotation_euler=(p['br'],th+p['bt'],0)
    else: BX.location=(-.38,0,-60)
    for i,c in enumerate(CELL): c.color=(*p['cc'],.035+cl(p['cells']-i))
    ANTB.color=(*p['cc'],.05+p['ant']); ANT.rotation_euler=(p['ar'],p['ap'],0); SCF.rotation_euler=(0,p['sf'],p['sw']); SC2.rotation_euler=(0,p['sf2'],p['sw']*1.6); CAP.rotation_euler=(p['ar']*.12,-.10+p['ap']*.10,.06)
    RKEY.data.energy=16*p['key']; RRIM.data.energy=22*p['rim']
def spring(target,force,hz_,ze,dt=1/FPS,sub=6):
    y=target[0];v=0;out=[];w=2*PI*hz_; n=len(target)
    for i in range(n):
        for q in range(sub):
            k=q/sub; j=min(n-1,i+1); tg=lerp(target[i],target[j],k); f=lerp(force[i],force[j],k); a=w*w*(tg-y)-2*ze*w*v+f; v+=a*dt/sub; y+=v*dt/sub
        out.append(y)
    return np.array([target[0]]+out[:-1])
def bake(fn,d,T0,seed=0):
    """fn(t)->pose. Runs a short lead-in, then the springs; returns one dict per frame."""
    lead=12; n=round(d*FPS); F=[dict(P1,**fn((i-lead)/FPS)) for i in range(n+lead+1)]; m=len(F); g=lambda k: np.array([f[k] for f in F],float)
    if 'A' in F[0]:   # the axle has a little give: no hard rocking when one wheel meets the edge first
        h=np.hanning(9)[1:-1]; h/=h.sum(); rs=np.convolve(np.pad(g('rx'),3,'edge'),h,'valid'); [q.__setitem__('rx',float(v)) for q,v in zip(F,rs)]
    x,y,z,yaw=g('x'),g('y'),g('z')+g('dz'),np.unwrap(g('yaw')); dt=1/FPS; fx=np.cos(yaw);fy=np.sin(yaw); D=lambda a: np.gradient(a,dt); vx,vy,vz=D(x),D(y),D(z); fw=vx*fx+vy*fy; sm=lambda a: np.convolve(np.pad(a,2,'edge'),[.1,.2,.4,.2,.1],'valid')
    af=np.clip(sm(D(vx)*fx+D(vy)*fy),-14,14); asd=np.clip(sm(-D(vx)*fy+D(vy)*fx),-14,14); az=np.clip(sm(D(vz)),-22,22); wy=D(yaw)
    pit=spring(g('pitch'),-af*2.2,2.3,.38); rol=spring(g('roll'),asd*1.6,2.4,.38); hp=spring(g('hp'),-af*2.4-D(D(pit))*.12,2.9,.55); hy=spring(g('hy'),0*af,2.6,.62); hr=spring(g('hr'),asd*2,2.6,.5)
    ha=af-D(D(pit))*.3; ap=spring(0*x,-ha*11-D(D(hp))*.5,3.4,.10); ar=spring(0*x,(asd-D(D(hy))*.06)*9,3.4,.10); wind=g('wind'); gust=np.array([vn(i/FPS,seed+7,2.3) for i in range(m)])
    sf=spring(.10+np.clip(fw,0,4)*.27+wind*.3+gust*.12*np.clip(fw,0,3),-af*3-az*1.2,1.5,.30); sf2=spring(sf*.7,-az*2.5,2.0,.22); sw=spring(gust*.16*np.clip(fw,0,3)-wy*.12,-asd*3,1.4,.28)
    bt=spring(0*x,af*2.0,4.5,.16); br=spring(0*x,-asd*2.4+D(rol)*0,4.2,.16); bt=np.clip(bt,-.10,.05); br=np.clip(br,-.10,.10)
    # parcel height: free fall whenever the rack drops faster than gravity
    bz=np.zeros(m); h=0;v=0;S_=8; zz=np.interp(np.arange(m*S_)/S_,np.arange(m),z); rv=np.gradient(zz,dt/S_); pz=zz[0]; pv=rv[0]
    for i in range(m*S_):
        pv-=9.8*dt/S_; pz+=pv*dt/S_
        if pz<=zz[i]: pz=zz[i]; pv=max(rv[i],-(pv-rv[i])*.18+rv[i])
        if i%S_==0: bz[i//S_]=min(.12,max(0,pz-zz[i]))
    # wheels turn exactly as far as they roll
    cw=[]
    for s in(1,-1): wx=x-s*TR*fy; wyy=y+s*TR*fx; dz=np.diff(z,prepend=z[0]); ds=np.hypot(np.diff(wx,prepend=wx[0]),np.diff(wyy,prepend=wyy[0])); sg=np.sign(np.diff(wx,prepend=wx[0])*fx+np.diff(wyy,prepend=wyy[0])*fy); cw.append(np.cumsum(np.hypot(ds,dz)*np.where(sg==0,1,sg))/RW+g('slip'))
    rnd=random.Random(seed+99); bls=[];t=rnd.uniform(.4,1.6)
    while t<d: bls.append(t); t+=rnd.choice([.22,1.4,2.1,2.9,3.6])*rnd.uniform(.8,1.2)
    out=[]
    for i,f in enumerate(F[lead:lead+n]):
        j=i+lead; T=T0+i/FPS; tt_=i/FPS; f.update(pitch=pit[j]+vn(T,1,.9)*.012,roll=rol[j]+vn(T,2,.8)*.010,hp=hp[j]+vn(T,3,1.1)*.022,hy=hy[j]+vn(T,4,.7)*.045,hr=hr[j]+vn(T,5,.8)*.030,ap=ap[j],ar=ar[j],sf=min(1.5,sf[j]),sf2=sf2[j],sw=sw[j],bt=bt[j],br=br[j],bz=bz[j]+(0),boxy=0,spinL=cw[0][j],spinR=cw[1][j],vel=fw[j],blink=f.get('blink',1-max([bump(tt_,b,.05) for b in bls]+[0]))); out.append(f)
    return out
