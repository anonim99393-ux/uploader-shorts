from sets import *
# every shot: (name, start, end, setup(), pose(t, d))  t = seconds in the shot, d = its length
SH=[]
def shot(name,a,b):
    def deco(cls): SH.append((name,a,b,cls)); return cls
    return deco
def near(z,k=1,r=4.2):
    for l in LAMPS: l.hide_render=abs(l['z']-z)>r; l.data.energy=30*k
def sparkle(t,p,i=0,rate=9,size=.16,on=1):
    ph=(t*rate+i*.5)%1; o=SPK[i]; o.location=p; o.scale=(size*(.25+.75*ph),)*3; o.rotation_euler=(t*31+i,t*17,0); o.color=(1,.55+.3*(1-ph),.15,on*(1-ph)**1.5)
def nospark():
    for o in SPK: o.location=(0,0,-90); o.color=(1,.5,.1,0)
def fire(i,t0,t,p,col,size=2.4,dur=1.9,rot=0):
    o=FW[i]; u=(t-t0)/dur
    if u<0 or u>1: o.scale=(.001,)*3; o.color=(*col,0); o.location=(0,0,-80); return 0
    r=1-(1-u)**3.2; o.location=Vector(p)+Vector((0,0,-.55*u*u*size)); o.scale=(size*max(.02,r),)*3; o.rotation_euler=(rot,rot*.7,0); e=(1-u)**1.4; o.color=(*col,e*1.1+.0); return e
def hop(u):
    """0..n steps -> (step position, height of the hop, phase)"""
    i=math.floor(u); f=u-i; k=ss(.28,.80,f); return i+k, math.sin(PI*cl((f-.24)/.60))*.13, f
def climb(n,u):
    """robot placement when it has hopped u steps on the flight above floor n (u from 0)"""
    s,h,f=hop(max(0,u)); a=A0+(s-.5)*DA; z0=floorz(n)+math.floor(max(0,u))*H/NS; z=z0+H/NS*ss(.20,.55,f)+h*.55
    p=pol(RP,a); crouch=bump(f,.14,.09)+.7*bump(f,.90,.08); return dict(x=p.x,y=p.y,z=z,yaw=a+PI/2,pitch=.10-.20*bump(f,.35,.12)+.16*crouch,spin=s*3.0),crouch,f,a
def blink(t,*ts): return 1-max([bump(t,x,.055) for x in ts]+[0])
# -------------------------- ADEGAN 1 --------------------------
V=3.4
def drive(t,x0,v=V,**k):
    x=x0+v*t; q=dict(x=x,spin=x/(.2*RS),y=.10*math.sin(t*1.1),yaw=.03*math.cos(t*1.1),z=.012*abs(math.sin(t*13)),pitch=.16+.02*math.sin(t*7),roll=.03*math.sin(t*5.1),hp=-.12+.03*math.sin(t*9),hr=.03*math.sin(t*6),bt=.05*math.sin(t*8.3)-.03,br=.10*math.sin(t*6.2)+.05*math.sin(t*10.7),bz=.012*abs(math.sin(t*8.3)),scf=1.05+.18*math.sin(t*14),scw=.25*math.sin(t*11),aL=(-.5+.1*math.sin(t*9),.35,-.7),aR=(-.5-.1*math.sin(t*9),.35,-.7),worry=.35,ant=.5+.5*math.sin(t*14),lx=.01*math.sin(t*3))
    q.update(k); return q
def street(): show('street','apt','robot'); world((.012,.018,.055),1); nospark()
@shot('01a',0,6.0)
class _:
    def setup(): street()
    def pose(t,d):
        p=drive(t,4,cells=1,eye=blink(t,1.3,3.9)*1,smile=0); robot(**p); x=p['x']; k=ss(0,d,t)
        cam((x+lerp(2.1,1.35,k),lerp(-2.1,-1.7,k),lerp(.34,.46,k)),(x+lerp(.10,-.05,k),0,.40+.02*nz(t)),32,2.2,focus=(x,0,.4))
@shot('01b',6.0,11.0)
class _:
    def setup(): street()
    def pose(t,d):
        p=drive(t,30,br=.16*math.sin(t*5.2)+.05*math.sin(t*9.7),y=.18*math.sin(t*1.7)); robot(**p); x=p['x']; k=ss(0,d,t)
        cam((x-lerp(2.4,1.85,k),p['y']*.6+lerp(-.6,-.15,k),lerp(.98,.72,k)),(x+.1,p['y']*.8,lerp(.42,.40,k)),36,2.4,focus=(x-.35,0,.35))
@shot('01c',11.0,15.6)
class _:
    def setup(): street()
    def pose(t,d):
        u=t-1.75; j=max(0,math.sin(PI*cl(u/.42)))*.14; p=drive(t,56,z=j,pitch=.14-.25*math.sin(PI*cl(u/.42)),worry=.6*bump(t,1.9,.5)+.25,wide=1+.25*bump(t,1.9,.4),bz=.05*bump(t,2.25,.12),cells=cl(math.sin(t*9)*3)); robot(**p); x=p['x']
        for i,o in enumerate(SPL): e=cl((t-2.12-.03*i)/.62); o.location=(56+V*2.15+.4*e,(-1)**i*.25,-.35*e*e); o.scale=(.95*(1-(1-e)**2)+.001,)*3 if 0<e<1 else (.001,)*3
        cam((x+lerp(1.75,1.25,ss(0,d,t)),.42-.3*ss(0,d,t),.20),(x-.05,0,.40),30,2.2)
        COLL['splash'].hide_render=False
@shot('01d',15.6,20)
class _:
    def setup(): street()
    def pose(t,d):
        e=1-(1-cl(t/1.7))**2.4; x=98.5+4.0*e; lean=-.22*bump(t,1.25,.28)+.14*(1-ss(.8,1.3,t)); up=ss(1.9,2.8,t)
        robot(x=x,spin=x/(.2*RS),pitch=lean,hp=-.55*up,bt=.12*bump(t,1.3,.2),scf=.9*(1-ss(.8,1.7,t))+.2,wide=1+.15*up,worry=.5*up,aL=(-.3*(1-up),.2,-.4),aR=(-.3*(1-up),.2,-.4),cells=cl(math.sin(t*8)*3))
        k=ss(1.2,d,t); cam((lerp(100.9,100.3,k),lerp(-1.4,-1.1,k),lerp(.45,.22,k)),(lerp(103.4,107,k),lerp(0,.15,k),lerp(.6,6.0,k)),lerp(26,18,k),3.5,focus=(102.4,0,.5))
# -------------------------- ADEGAN 2 --------------------------
def lift(): show('lift','robot'); world((.03,.03,.05),1); nospark()
def sign(t,a=0): SGN.rotation_euler=(a+.03*math.sin(t*2.2),0,0)
@shot('02a',20,26.6)
class _:
    def setup(): lift()
    def pose(t,d):
        e=ss(0,2.6,t); x=200+lerp(-3.4,.10,e); up=ss(2.7,3.3,t); droop=ss(4.6,5.2,t); sign(t); IND.color=(1,.1,.03,.6+.5*(math.sin(t*17)>.2)); LBT.color=(1,.5,.15,.5); LFL.data.energy=4*(math.sin(t*17)>.2)
        robot(x=x,y=-.18,spin=x/(.2*RS),pitch=.12*math.sin(PI*cl(t/2.7)),hp=-.34*up+.42*droop,hr=.20*bump(t,3.8,.5),worry=.3+.7*droop,wide=1+.2*bump(t,3.5,.4),eye=blink(t,3.4,4.6),aL=(0,.12,-.3),aR=(0,.12,-.3),cells=cl(math.sin(t*8)*3),bt=.05*bump(t,2.6,.2))
        k=ss(0,d,t); cam((lerp(196.6,197.6,k),lerp(-1.9,-1.35,k),lerp(1.15,.72,k)),(200.75,lerp(.12,-.05,k),lerp(.95,.98,k)),30,4,focus=(200.6,0,.8))
@shot('02b',26.6,33)
class _:
    def setup(): lift(); COLL['spark'].hide_render=False
    def pose(t,d):
        pr=ss(.7,1.4,t)-ss(1.75,2.2,t); jolt=bump(t,1.7,.13); f=t-2.6; swing=0 if f<0 else (1.18-1.18*math.exp(-f*2.1)*math.cos(f*7.5)); sign(t*0,swing)
        SGN.location=(1.36,.38*(1-math.cos(swing))*1 if 0 else 0,1.62); IND.color=(1,.1,.03,.9*(math.sin(t*23)>.0) if t<2.6 else .04); LFL.data.energy=5*(math.sin(t*23)>0) if t<2.6 else 0; LBT.color=(1,.5,.15,.4+1.2*(pr>.9))
        for i in(0,1): sparkle(t,(201.43,-1.02+.03*i,.62),i,7,.30,1 if 1.42<t<2.1 else 0)
        if not 1.42<t<2.1: nospark()
        sad=ss(3.6,4.4,t); robot(x=200.88-.16*ss(1.45,1.8,t),y=-.80,yaw=-.05,hp=-.12+.5*sad-.2*bump(t,2.9,.4),hr=.12*sad,pitch=-.10*jolt,worry=.35+.65*sad,wide=1+.35*bump(t,1.9,.4),eye=blink(t,.4,3.5)*(1-.2*sad),aR=(1.55*pr,.28,-.10*pr-.2),point=pr,aL=(.9*jolt,.2+.5*jolt,-.4),cells=cl(math.sin(t*8)*3),bz=.03*jolt)
        k=ss(0,d,t); cam((lerp(198.95,198.75,k),lerp(-2.05,-1.9,k),lerp(.80,.92,k)),(201.0,lerp(-.62,-.40,k),lerp(.72,.95,k)),32,3.5,focus=(200.9,-.7,.6))
def st(*x,z=0,k=1,r=4.2): show('stairs','robot',*x); world((.02,.025,.06),1); near(z,k,r); nospark(); [setattr(o,'location',(0,0,-80)) for o in FW]; [setattr(l.data,'energy',0) for l in FWL]
@shot('02c',33,43.4)
class _:
    def setup(): st('stars',z=10,k=1.15,r=60)
    def pose(t,d):
        a=math.radians(-20); e=ss(0,2.0,t); p=pol(lerp(1.7,.25,e),a+.6); robot(x=p.x,y=p.y,z=0,yaw=a+PI+.6+.5*ss(1.6,2.6,t),spin=-e*8,hp=-.62*ss(1.8,3.0,t),worry=.9*ss(2.2,3,t),wide=1+.2*ss(2,3,t),cells=cl(math.sin(t*8)*3),aL=(0,.1+.1*ss(3,4,t),-.3),aR=(0,.1+.1*ss(3,4,t),-.3))
        k=ss(1.2,d,t); q=pol(lerp(1.02,.88,k),math.radians(lerp(165,190,k)),lerp(.16,.10,k)); cam(q,(lerp(.35,.18,k),lerp(-.05,.0,k),lerp(.9,2.35,k)),lerp(17,12,k),5,focus=(.3,0,1.2),roll=lerp(0,.35,k))
@shot('02d',43.4,55)
class _:
    def setup(): st(z=1.2,k=1)
    def pose(t,d):
        gulp=bump(t,2.6,.18); det=ss(4.6,5.2,t); go=ss(6.2,7.4,t); a=A0-.42+.20*go; up=max(0,t-7.6)*1.25
        base=dict(worry=1-1.75*det,hp=-.35*(1-det)-.02,hy=.35*bump(t,1.3,.5)-.3*bump(t,3.5,.5),eye=blink(t,.7,2.55,4.6)*(1-.18*det),wide=1.1,lx=.02*bump(t,1.3,.5)-.02*bump(t,3.5,.5),cells=cl(math.sin(t*7)*3),aL=(.5*det-.3*go,.15+.2*det,-.9*det-.3),aR=(.5*det-.3*go,.15+.2*det,-.9*det-.3),mouth=1-.4*gulp)
        if up<=0: p=pol(RP,a); robot(x=p.x,y=p.y,z=.02*gulp*-1,yaw=a+PI/2,pitch=-.12*bump(t,5.6,.4)+.14*go,spin=go*2,**base); c=0
        else: q,c,f,aa=climb(1,up); a=aa; base['hp']=-.05; robot(**q,**base,bz=.05*bump(f,.62,.1),bt=.12*math.sin(f*6.2),scf=.3+.4*c)
        k=ss(0,5,t); k2=ss(6,d,t); rp=pol(RP,a,floorz(1)+max(0,up)*H/NS+.42); c1=pol(lerp(1.25,1.45,k),a+lerp(.95,.72,k),lerp(.62,.50,k)); c2=pol(.15,a+.35,rp.z+.55); cam(c1.lerp(c2,k2),rp+Vector((0,0,lerp(.10,.0,k2))),lerp(36,25,k2),lerp(2,3,k2),focus=rp)
# -------------------------- ADEGAN 3 --------------------------
@shot('03a',55,63.5)
class _:
    def setup(): st(z=floorz(3)+.6,k=1)
    def pose(t,d):
        u=t*1.12+9.4; n=2
        if u<16: q,c,f,a=climb(2,u)
        else:
            e=ss(0,1.1,(u-16)/1.12); a=2*PI+lerp(-.5*DA,.55,e); p=pol(RP,a); q=dict(x=p.x,y=p.y,z=floorz(3)+.0,yaw=a+PI/2,pitch=.05,spin=46+e*7); c=0;f=0
        w=.16*math.sin(t*9)*ss(1,4,t); robot(**q,wob=w,wL=.12*math.sin(t*7)*ss(1,4,t),hp=.04,hy=.35*bump(t,3.6,.7)+.9*ss(7,7.7,t),hr=.05*math.sin(t*4),worry=.7,eye=blink(t,1.2,4.4,6.5),cells=cl(math.sin(t*7)*3),br=.12*math.sin(t*5),bt=.10*math.sin(t*6.3),bz=.04*bump(f,.6,.1),scf=.3+.4*c,aL=(.4*math.sin(t*5),.4,-.6),aR=(-.4*math.sin(t*5),.4,-.6))
        rp=Vector((q['x'],q['y'],q['z'])); cam(pol(.55,a+PI-.5,rp.z+.80),pol(RP+.1,a+.10,rp.z+.38),30,3.2,focus=rp+Vector((0,0,.4)))
@shot('03b',63.5,75)
class _:
    def setup(): st('bolt',z=floorz(3)+1.6,k=1)
    def pose(t,d):
        n=3; s=4; p0,a=step(n,s); zs=p0.z; pop=t-1.5; T=Vector((-math.sin(a),math.cos(a),0)); Rr=pol(1,a)
        # the left wheel (towards the well) rattles, pops off, rolls back down two steps, and is caught
        off=(0,0,0); sL=None; grab=ss(5.6,7.0,t)
        if pop<0: wb=.22*math.sin(t*26)*ss(0,1.4,t); bolt=(p0+Rr*-.27+Vector((0,0,.13+.004*math.sin(t*60)))); br_=(0,PI/2*0,0)
        else:
            wb=0; y=cl(pop/2.4); k=1-(1-y)**1.6; back_=-1.62*k; drop=-H/NS*(ss(.16,.30,y)+ss(.48,.66,y)); hopz=.12*abs(math.sin(y*9.5))*(1-y); off=Vector((back_/RS,.10*math.sin(y*3)/RS+.0,(drop+hopz)/RS)); off=off*(1-grab); sL=20+back_/(.2*RS)*(1-grab); wb=1.35*ss(.86,1,y)*(1-ss(5.4,5.9,t))
            yb=cl(pop/.9); bolt=p0+Rr*(-.30-.55*yb)+T*(-.25*yb)+Vector((0,0,.13+1.4*yb-2.2*yb*yb))
        BOLT.location=bolt; BOLT.rotation_euler=(t*11 if pop>0 else 0,t*9,a); BOLT.scale=(1.6,)*3
        tilt=.30*back(1.55,2.0,t)*(1-ss(6.7,7.3,t)) if pop>0 else .02*math.sin(t*26); look=ss(2.3,2.9,t)-ss(6.6,7.2,t); hap=ss(7.6,8.0,t)-ss(10.2,10.6,t); thumb=ss(8.0,8.5,t)
        h1=max(0,t-8.9)*1.2; q,c,f,aa=climb(n,s-0+h1) if h1>0 else (dict(x=p0.x,y=p0.y,z=zs,yaw=a+PI/2,pitch=.03,spin=20),0,0,a)
        q['spin']=20+q['spin']*(h1>0)*0; robot(**q,roll=-tilt*-1*1,offL=tuple(off) if pop>0 else (0,0,0),wob=wb,wL=0,spinL=sL,hy=1.25*look,hp=.25*look,hr=.1*tilt,wide=1+.4*bump(t,2.6,.5),worry=.6*(1-hap)+.4*look,eye=blink(t,1.0,4.6,7.4)*(1-.35*hap),smile=float(hap>.5),aL=(-.9*look-.3*grab*look,.75*look+.1,-.3),aR=(1.7*thumb*(1-ss(9.2,9.8,t)),.35,-1.0*thumb),cells=cl(math.sin(t*7)*3),br=-.5*tilt,bs=(0,.04*tilt),scf=.25)
        k=ss(1.2,2.6,t)-ss(6.2,7.4,t); rp=p0+(Vector((q['x'],q['y'],q['z']))-p0); w0=p0+Rr*-.22+Vector((0,0,.13))
        c1=pol(1.27,a-.72,zs+.16); c2=pol(.28,a+PI,zs+.62); k0=ss(0.9,2.2,t); cam(c1.lerp(c2,k0),(w0+Vector((0,0,.08))).lerp(rp-T*.35*k+Vector((0,0,.36)),k0),lerp(38,28,k0),lerp(2.2,3.6,k0),focus=w0.lerp(rp+Vector((0,0,.3)),k0))
CATU=7.0
def catpos(n,s): a=A0+(s-.5)*DA; ta=(n-1)*2*PI+a; return pol(RI+.05,a,railz(ta)+RH_+.035),a
@shot('03c',75,87)
class _:
    def setup(): st('cat',z=floorz(5)+1.2,k=1)
    def pose(t,d):
        n=5; cp,ca=catpos(n,4); u=1.3+t*.27; q,c,f,a=climb(n,u); g=ss(5.2,5.8,t)-ss(8.3,8.8,t)
        robot(**q,hp=-.18*g,hy=.75*g,worry=.5*(1-g)-.0,eye=blink(t,2.5,6.9)*(1-.12*g),smile=float(.5<g),cells=cl(math.sin(t*7)*3),br=.14*math.sin(t*4.4),bt=.10*math.sin(t*5.3),bz=.04*bump(f,.6,.1),scf=.3+.4*c,aL=(1.9*g+.3*math.sin(t*4),.5*g+.3,-.5-.5*g*math.sin(t*12)),aR=(.35*math.sin(t*4+2),.35,-.6),wob=.10*math.sin(t*7))
        rp=Vector((q['x'],q['y'],q['z']+.45)); v=rp-cp; head=math.atan2(v.y,v.x)-ca; head=(head+PI)%(2*PI)-PI
        tw=.45*(1-ss(1.6,2.6,t)); cat(t,cp.x,cp.y,cp.z,ca+tw,hy=lerp(.75,cl(head-tw,-1.25,1.25),ss(1.6,2.4,t)),hp=.12,lid=.52+.4*bump(t,4.2,.3)+.4*bump(t,9.6,.35))
        k=ss(0,d,t); cam(pol(lerp(2.25,2.05,k),ca+lerp(1.02,.92,k),cp.z+lerp(.72,.60,k)),pol(RP-.40,ca+lerp(-.06,.02,k),cp.z+lerp(-.10,.02,k)),lerp(26,28,k),4,focus=cp+Vector((0,0,.2)))
@shot('03d',87,95)
class _:
    def setup(): st('cat',z=floorz(5)+1.6,k=1)
    def pose(t,d):
        n=5; cp,ca=catpos(n,4); q,c,f,a=climb(n,4.6+t*.62); robot(**q,hp=-.05,worry=.6,cells=cl(math.sin(t*7)*3),br=.14*math.sin(t*4.4),bt=.08*math.sin(t*5.3),scf=.3+.4*c,aL=(.35*math.sin(t*4),.3,-.6),aR=(-.35*math.sin(t*4),.3,-.6))
        y=ss(3.6,4.3,t)-ss(5.4,6.0,t); cat(t,cp.x,cp.y,cp.z,ca+PI*.92,hy=.55*(1-ss(.8,1.8,t))-.0,hp=.05-.30*y,lid=.50+.45*y+.45*bump(t,2.4,.35)+.3*ss(6.6,7.4,t),mouth=y)
        k=ss(0,d,t); cam(pol(-.30,ca+.35,cp.z+lerp(.30,.27,k)),cp+Vector((0,0,.24)),lerp(40,50,k),2.2,focus=cp+Vector((0,0,.28)))
# -------------------------- ADEGAN 4 --------------------------
AW=(WA0+WA1)/2; FWP=lambda y,z,x=10.5: (Matrix.Rotation(AW,3,'Z')@Vector((x,y,floorz(6)+z)))
CO=[(1,.25,.12),(.15,.65,1),(1,.75,.15),(.85,.2,1),(.2,1,.5),(1,.35,.6)]
def works(t,evs):
    """evs: (slot, t0, y, z, size, colour)"""
    E=[0,0];Cc=[(1,1,1)]*2
    for s in range(6):
        cur=[e for e in evs if e[0]==s and e[1]<=t<=e[1]+1.9]
        if cur: _,t0,y,z,sz,c=cur[-1]; e=fire(s,t0,t,FWP(y,z),CO[c],sz,rot=s*1.3+t0)
        else: fire(s,1e9,t,(0,0,0),CO[0]); e=0
        if cur and e>E[s%2]: E[s%2]=e; Cc[s%2]=CO[cur[-1][5]]
    for i,l in enumerate(FWL): l.location=pol(RO+.75,AW,floorz(6)+1.55+.2*i); l.rotation_euler=(pol(RP-.7,AW,floorz(6)+.35)-l.location).to_track_quat('-Z','Y').to_euler(); l.data.energy=150*E[i]; l.data.color=tuple(.25+.75*c for c in Cc[i])
def st6(*x): st('fw','stars','city',*x,z=floorz(6)+1.2,k=.62); CITY.location=(0,0,floorz(6)-2.2)
Z6=floorz(6)
def on6(a,**k): p=pol(k.pop('r',RP),a,Z6+k.pop('dz',0)); return dict(x=p.x,y=p.y,z=p.z,yaw=k.pop('yaw',a+PI/2),**k)
EV1=[(0,3.3,.9,2.6,2.6,0),(1,4.1,-1.6,3.3,3.0,1),(2,5.0,1.9,3.6,2.6,2),(3,6.1,-.4,2.3,2.8,3),(4,7.4,1.1,3.2,3.0,4),(5,8.6,-1.5,2.7,2.6,5),(0,9.9,.7,3.4,3.0,1),(1,11.0,-.6,2.4,2.4,2)]
@shot('04a',95,105)
class _:
    def setup(): st6()
    def pose(t,d):
        works(t,EV1); e=ss(0,3.2,t); a=lerp(math.radians(-14),AW-.10,e); st_=bump(t,3.55,.16); sc=ss(3.35,3.6,t); wob=math.sin((t-3.4)*7.5)*math.exp(-max(0,t-3.4)*.42)*sc
        hopz=.14*math.sin(PI*cl((t-3.38)/.36)); fz=0 if a>0 else a/DA*H/NS
        robot(**on6(a,dz=hopz+0*fz,yaw=a+PI/2-.7*ss(3.7,4.3,t)+1.5*ss(5.6,6.6,t)),pitch=-.26*wob-.05,roll=.10*wob,spin=a*RP/(.2*RS)+wob*1.3,hp=-.18*sc,hy=-.75*bump(t,4.0,.5),worry=.35+.6*sc,wide=1+.45*sc*(1-.5*ss(6,8,t)),eye=blink(t,1.4,6.9),aL=(1.7*sc*math.sin(t*8+1)+.2,.35+.9*sc,-.4),aR=(1.7*sc*math.sin(t*8)+.2,.35+.9*sc,-.4),bt=-.24*wob,bs=(-.03*sc,0),bz=.05*st_,cells=cl(math.sin(t*7)*3),scf=.3+.3*abs(wob))
        k=ss(0,d,t); cam(pol(lerp(1.25,.95,k),AW+PI-lerp(.5,-.1,k),Z6+lerp(1.05,.82,k)),pol(RP+.1,AW-.06,Z6+lerp(.95,.80,k)),lerp(26,29,k),5,focus=pol(RP,AW,Z6+.4))
@shot('04b',105,116)
class _:
    def setup(): st6()
    def pose(t,d):
        works(t,[(0,.0,.8,2.8,2.6,2),(1,1.0,-1.4,3.2,2.8,0),(2,2.2,1.7,2.7,2.6,1),(3,3.5,-.3,3.4,3,4),(4,4.8,1.2,2.6,2.8,5),(5,6.1,-1.4,3,2.6,3),(0,7.4,.6,3.3,3,2),(1,8.8,-.8,2.6,2.8,1)])
        a=math.radians(lerp(66,72,ss(0,8,t))); g=1-ss(8.0,9.2,t); tilt=-.40*g*(.75+.25*math.sin(t*3.1))*ss(0,.9,t); sl=ss(1.0,5.4,t)*(1-ss(7.7,8.5,t)); w=math.sin(t*6.3)*g
        robot(**on6(a,yaw=a+PI/2+PI*.0),pitch=tilt,roll=.07*w,spin=6*math.sin(t*2.4)*.35,hp=-tilt*.7,hy=1.0*(ss(1.4,2,t)-ss(8.6,9.2,t))*1,worry=1*g,wide=1+.35*g,eye=blink(t,2.4,6.4,9.0)*(1-.25*(1-g)),aL=(-1.35*ss(1.5,3,t)*g+.7*w*(1-ss(1.5,3,t)),.55*g+.1,.15*g-.3),aR=(1.3*w+.3,1.1*g+.15,-.4),bs=(-.15*sl,.0),bt=-.16*sl+.05*w,br=.07*w,cells=cl(math.sin(t*7)*3),scf=.3+.2*abs(w))
        k=ss(0,d,t); rp=pol(RP,a,Z6+.42); cam(pol(lerp(.35,.55,k),a+PI-lerp(.2,.9,k),Z6+lerp(.62,.55,k)),pol(RP,a-lerp(.10,.13,k),Z6+.42),lerp(31,37,k),3,focus=rp)
@shot('04c',116,126)
class _:
    def setup(): st6()
    def pose(t,d):
        # box close-up: slides to the very edge, tips, is caught by one small hand
        works(t,[(2,.2,.4,2.9,2.6,3),(3,1.7,-1,3.2,2.8,2),(4,3.4,1.2,2.8,2.6,0),(5,5.0,-.5,3.2,3,1),(0,6.8,.8,2.8,2.8,5)])
        a=math.radians(4); tip=ss(2.2,4.3,t)*(1-ss(5.0,5.7,t)); sl=ss(.3,3.6,t)*(1-ss(5.1,6.1,t)); catch=ss(4.1,4.5,t); done=ss(6.3,7.0,t); w=math.sin(t*5)*(1-done)
        robot(**on6(a),pitch=-.30*(1-ss(5.2,6.4,t))+.02*w,roll=.03*w,hy=2.0*ss(1.2,1.9,t)*(1-ss(7.0,7.6,t)),hp=.12-.25*done,worry=1-1.0*done,wide=1.3-.3*done,eye=blink(t,2.0,5.8)*(1-.45*done*(1-ss(8.6,9.2,t))),smile=float(done>.6),aL=(-1.75*catch*(1-done)-.4*ss(1.5,2.4,t)*(1-done),.25,.35*catch*(1-done)-.3),aR=(-1.75*catch*(1-done)+w*.8*(1-catch),.25+.6*(1-catch)*(1-done),.35*catch*(1-done)-.3),bs=(-.20*sl,0),bt=-.42*tip,bz=.02*tip,cells=cl(math.sin(t*7)*3))
        k=ss(0,5,t); k2=ss(5.6,7.6,t); rp=pol(RP,a,Z6+.40); c1=pol(lerp(1.35,1.2,k),a-lerp(.95,.80,k),Z6+lerp(.62,.50,k)); c2=pol(.60,a+.95,Z6+.62); b=pol(RP,a-.17,Z6+.30); cam(c1.lerp(c2,k2),b.lerp(rp+Vector((0,0,.05)),k2),lerp(33,34,k2),2.6,focus=b.lerp(rp,k2))
@shot('04d',126,135)
class _:
    def setup(): st('stars',z=floorz(7)+1.2,k=1,r=5)
    def pose(t,d):
        q,c,f,a=climb(7,1.0+t*.95); tired=ss(0,d,t); robot(**q,hp=.10+.18*tired,hr=.08*math.sin(t*2.5),worry=.8,eye=blink(t,1.5,3.9,5.2,7.0)*(1-.3*tired),glow=1-.35*tired*(math.sin(t*11)>.3),cells=cl(math.sin(t*9)*3),br=.1*math.sin(t*4.4),bt=.10*math.sin(t*5.3),scf=.3+.4*c,aL=(.5*math.sin(t*3),.2,-.3),aR=(-.5*math.sin(t*3),.2,-.3),wob=.13*math.sin(t*6))
        rp=Vector((q['x'],q['y'],q['z'])); k=ss(0,d,t); cam(pol(lerp(.9,.4,k),a+PI+lerp(-.2,.5,k),rp.z+lerp(2.2,1.2,k)),rp+Vector((0,0,.30)),lerp(24,28,k),4)
# -------------------------- ADEGAN 5 --------------------------
@shot('05a',135,145.5)
class _:
    def setup(): st('spark',z=floorz(7)+3,k=.55)
    def pose(t,d):
        n=7; s=9; p0,a=step(n,s); push=ss(7.6,8.8,t); T=Vector((-math.sin(a),math.cos(a),0)); gr=.02*math.sin(t*3.2)*ss(.5,1.5,t)
        p=p0+T*(gr+.05*push)+Vector((0,0,.03*bump(t,8.2,.35))); robot(x=p.x,y=p.y,z=p.z,yaw=a+PI/2,pitch=.10+.05*math.sin(t*3.2),spin=20+t*1.5+.8*math.sin(t*2.6)+3*push,hp=.22,worry=1,eye=.75*blink(t,2.2,5.1),glow=.75-.5*(math.sin(t*13)>.35),cells=cl(.55+.5*math.sin(t*6)),br=.05*math.sin(t*4),aL=(.4,.2,-.5),aR=(.4,.2,-.5),key=.55)
        w=p+pol(1,a)*-.215+Vector((0,0,.0)); on=1 if (t*1.1)%1<.72 else .15
        for i in range(3): sparkle(t,w-T*.05+Vector((0,0,.022)),i,5.5+i,.15+.05*i,on)
        if t>5.6:
            kk=ss(5.6,d,t); hd=p+Vector((0,0,.60)); cam(p+T*lerp(1.02,.86,kk)+pol(1,a)*-.34+Vector((0,0,lerp(.66,.60,kk))),p+T*.05+Vector((0,0,lerp(.52,.55,kk))),44,1.8,focus=hd+T*.14); return
        k=ss(0,d,t); cam(pol(lerp(1.25,1.33,k),a-lerp(.66,.56,k),p0.z+lerp(.07,.12,k)),w+Vector((0,0,lerp(.12,.17,k))),lerp(40,34,k),1.8,focus=w+Vector((0,0,.13)))
@shot('05b',145.5,156)
class _:
    def setup(): st('door8',z=floorz(8)-.2,k=.85,r=3.4); WARML.data.energy=0; DOOR.rotation_euler=(0,0,0); BBT.color=(1,.36,.05,.5); BLT.data.energy=.6
    def pose(t,d):
        n=7; u=10.2+t*.52; q,c,f,a=climb(n,min(u,15.6)); robot(**q,hp=.15-.35*bump(t,2.6,.8),worry=1,eye=.72*blink(t,1.3,4.0,7.7),glow=.8-.45*(math.sin(t*12)>.4),cells=cl(.5+.5*math.sin(t*6)),br=.09*math.sin(t*3.4),bt=.08*math.sin(t*4.3),aL=(.9-1.3*c,.3,-.5),aR=(.9-1.3*c,.3,-.5),scf=.25,key=.75)
        k=ss(0,d,t); p0,a0=step(n,9.2); L0=pol(RP,A0+10.8*DA,floorz(7)+11*H/NS); cam(pol(1.72,a0+lerp(-.30,-.15,k),p0.z+lerp(.16,.24,k)),pol(RP-.12,A0+lerp(13.2,14.4,k)*DA,floorz(7)+lerp(14.2,15.8,k)*H/NS),lerp(20,24,k),4.5,focus=(q['x'],q['y'],q['z']+.4))
D8A=AD
def door(*x,k=1): st('door8',*x,z=floorz(8)+1.4,k=k,r=3.0); WARML.data.energy=0; DOOR.rotation_euler=(0,0,0); BBT.color=(1,.36,.05,.5); BLT.data.energy=.6
Z8=floorz(8)
@shot('05c',156,165)
class _:
    def setup(): door()
    def pose(t,d):
        e=ss(0,4.6,t); a=lerp(math.radians(-24),D8A+.20,e); turn=ss(4.4,5.6,t); p=pol(lerp(RP,RP+.10,turn),a,Z8); fl=(math.sin(t*12)>.5)
        robot(x=p.x,y=p.y,z=Z8,yaw=a+PI/2-(PI/2-.1)*turn,pitch=.10+.03*math.sin(t*4),spin=a*RP/(.2*RS),hp=.20*(1-turn)-.25*turn,hr=.06*math.sin(t*3),worry=.9-.3*turn,eye=blink(t,1.6,3.3,6.2)*(.62+.2*turn),glow=.75-.4*fl*(1-.5*turn),cells=cl(.5+.5*math.sin(t*6)),aL=(.1,.15,-.3),aR=(.1,.15,-.3),br=.05*math.sin(t*4),wob=.12*math.sin(t*5)*(1-turn),key=.85)
        k=ss(0,d,t); cam(pol(lerp(.75,.95,k),D8A+PI+lerp(.75,-.1,k),Z8+lerp(.75,.95,k)),pol(RP+.35,D8A+lerp(-.25,.10,k),Z8+lerp(.55,.85,k)),lerp(26,29,k),4,focus=p+Vector((0,0,.4)))
# -------------------------- ADEGAN 6 --------------------------
BP=pol(RO-.20,AD,Z8)+Matrix.Rotation(AD,3,'Z')@Vector((-.183,.94,.50))
OUT=pol(1,AD); LFT=Vector((-math.sin(AD),math.cos(AD),0))
def atbell(t,reach,trem,press,**k):
    # the right shoulder is at (0,-.29,.60)*RS; put the robot so that the straight arm meets the button
    dist=.326-.028*press; p=BP-OUT*dist+LFT*(.29*RS); lift_=1.33+.02*math.sin(t*31)*trem
    robot(x=p.x,y=p.y,z=Z8,yaw=AD,aR=(lerp(.2,1.92,reach)+.035*math.sin(t*33)*trem,.04+.03*math.sin(t*27)*trem,lerp(-.5,-.02,reach)),point=reach,aL=(.0,.15,-.3),**k)
@shot('06a',165,172.4)
class _:
    def setup(): door()
    def pose(t,d):
        r=.86*ss(1.2,5.5,t); fl=(math.sin(t*13)>.45); atbell(t,r,1,0,hp=-.12,hy=-.25*ss(.8,1.8,t),worry=.8,eye=blink(t,1.0,3.6)*.72,glow=.75-.4*fl,cells=cl(.35+.4*math.sin(t*7)),pitch=.05,key=.9)
        k=ss(0,d,t); c=BP-OUT*lerp(.50,.38,k)-LFT*lerp(1.55,1.10,k)+Vector((0,0,lerp(.22,.14,k))); cam(c,BP-OUT*lerp(.34,.24,k)+Vector((0,0,lerp(-.02,0,k))),32,2.8,focus=BP-OUT*.2)
@shot('06b',172.4,179.8)
class _:   # countdown: 5=174.4 4=175.4 3=176.4 2=177.4 1=178.4 -> press at 178.7
    def setup(): door(k=.7)
    def pose(t,d):
        r=lerp(.90,1.0,ss(1.0,6.0,t)); pr=ss(6.05,6.30,t); BBT.location=(-.020+.009*pr,0,0); BBT.color=(1,.36,.05,.42+.10*math.sin(t*4)+.5*pr); BLT.data.energy=.35+1.3*pr
        atbell(t,r,1-.8*pr,pr-1.1*(1-ss(2.0,6.05,t)),hp=-.05,worry=.9,eye=.5,glow=.6,cells=.4,pitch=.04,key=.8)
        k=ss(0,d,t); cam(BP-OUT*lerp(.42,.33,k)-LFT*lerp(.40,.30,k)+Vector((0,0,lerp(.10,.07,k))),BP-OUT*.035+Vector((0,0,-.008)),lerp(44,50,k),2.8,focus=BP-OUT*.02)
@shot('06c',179.8,190)
class _:   # door opens, light, eyes go out at "gelap"
    def setup(): door('nenek')
    def pose(t,d):
        op=ss(.6,2.6,t); DOOR.rotation_euler=(0,0,-1.45*op); WARML.data.energy=270*op; BBT.location=(-.02,0,0); BBT.color=(1,.36,.05,.5); BLT.data.energy=.6; off=ss(3.7,4.9,t); fl=1 if t>3.4 else (math.sin(t*14)>-.2)
        p=BP-OUT*.62-LFT*.72; p.z=Z8; dr=ss(4.2,5.4,t); smile=float(1.7<t<3.9); robot(x=p.x,y=p.y,z=Z8,yaw=AD-.05,hp=-.30*ss(1,1.8,t)*(1-dr)+.38*dr,pitch=.03+.05*dr,worry=.7*(1-ss(1.3,1.8,t))+.2*off,eye=(.75+.2*op)*(1-.95*off),glow=(1-off)*fl+.0,smile=smile,cells=cl(.5-off),ant=1-off,aL=(0,.12,-.25),aR=(.5*(1-dr),.12,-.35),key=.55-.25*off,rim=.6)
        q=pol(RO+lerp(1.3,.75,ss(1.6,3.6,t)),AD,Z8); nenek(t,q.x,q.y,Z8+.75,AD+PI+.1,bow=.16*ss(3.6,4.8,t),hp=.28*ss(2.8,4,t),aL=(.6+.5*ss(4.4,5.4,t),.15,.9),aR=(.6+.5*ss(4.4,5.4,t),.15,.9))
        k=ss(2.4,d,t); c1=BP-OUT*.25-LFT*1.75+Vector((0,0,.10)); c1=p+OUT*.28-LFT*1.45+Vector((0,0,.62)); c2=p+OUT*.72-LFT*.50+Vector((0,0,.52)); k0=ss(0,3.4,t)
        if t<3.4: cam(p-OUT*lerp(1.0,.85,k0)-LFT*lerp(1.0,.85,k0)+Vector((0,0,lerp(.95,.88,k0))),p+OUT*.75+LFT*.0+Vector((0,0,lerp(.72,.80,k0))),24,4,focus=p+OUT*.2+Vector((0,0,.6)))
        else: dk=1-.80*ss(5.2,9.2,t); WARML.data.energy=270*op*dk; near(floorz(8)+1.4,dk,3.0); cam(p+OUT*lerp(1.02,.92,k)-LFT*lerp(.76,.62,k)+Vector((0,0,lerp(.60,.54,k))),p+Vector((0,0,lerp(.45,.42,k))),lerp(32,34,k),2.6,focus=p+Vector((0,0,.45)))
# -------------------------- ADEGAN 7 --------------------------
RT=(300,-.32,.757)
def room(): show('room','robot','nenek','fw','stars'); world((.03,.03,.06),1); nospark(); STARS.location=(0,0,0); [setattr(o,'location',(0,0,-80)) for o in FW]; [setattr(l.data,'energy',0) for l in FWL]
def rfire(t,evs):
    for s in range(6):
        cur=[e for e in evs if e[0]==s and e[1]<=t<=e[1]+1.9]
        if cur: _,t0,y,z,sz,c=cur[-1]; fire(s,t0,t,(293.5,y,z),CO[c],sz,rot=s+t0)
        else: fire(s,1e9,t,(0,0,0),CO[0])
RF=[(i%6,i*.85,-3.4+((i*37)%10)*.30,2.0+((i*53)%10)*.13,1.0+((i*29)%5)*.10,(i*5)%6) for i in range(30)]
def boxy(open_=1,rise=1):
    for i,(e,rz) in enumerate(FLP): e.rotation_euler=(0,lerp(-0.0,-0.0,1)+(.55+.12*i if open_ else PI),rz)
    BAT.location=(-.02,-.09,.02+.13*rise)
def bot7(t,**k):
    d=dict(x=RT[0],y=RT[1],z=RT[2],yaw=.12,bz=-40,cc=(.15,1,.35),scf=.12,key=.55,rim=.5); d.update(k); robot(**d)
@shot('07a',190,196.6)
class _:   # she plugs the charger in, the eyes come back
    def setup(): room(); boxy()
    def pose(t,d):
        rfire(t,RF); on=ss(2.6,3.4,t); fl=on*(1 if t>3.6 else (math.sin(t*30)>-.3)); lean=.26*(1-ss(2.9,3.8,t)); nenek(t,299.48,.40,.80,-.70,bow=.12+lean*.5,hp=.20,hy=-.25,hr=.05*math.sin(t*1.5),aR=(1.25-.5*ss(3,4,t),.10-.0,.35+.4*ss(3,4,t)),aL=(.75,.12,1.0))
        bot7(t,hp=lerp(.36,-.05,ss(3.0,4.0,t)),hy=.55*ss(4.4,5.2,t),glow=fl,eye=lerp(.08,1,ss(3.2,3.9,t))*blink(t,4.4),cells=.0+3.0*ss(3.2,6.2,t),ant=on,wide=1,worry=0)
        k=ss(0,d,t); cam((lerp(301.9,301.75,k),lerp(-.95,-.60,k),lerp(1.30,1.32,k)),(299.85,lerp(.02,.05,k),lerp(1.15,1.16,k)),lerp(31,34,k),4,focus=(300.1,-.3,1.1))
@shot('07b',196.6,202.6)
class _:   # what was in the box: a spare battery and warm cookies, for the courier
    def setup(): room()
    def pose(t,d):
        boxy(1,ss(.2,1.8,t)); rfire(t+7,RF); nenek(t,299.45,.42,.80,-.45,bow=.14,hp=.16,hy=-.15,aL=(.9,.12,.7),aR=(.9,.1,.8)); bot7(t,hp=.22,hy=.75,glow=1,eye=blink(t,1.6,4.2),wide=1+.25*bump(t,2.4,.6),cells=4,smile=float(t>2.6),aL=(.3+.5*ss(2.6,3.4,t),.3,-.5-.4*ss(2.6,3.4,t)))
        k=ss(0,d,t); cam((lerp(301.42,301.40,k),lerp(.75,.40,k),lerp(1.62,1.46,k)),(lerp(300.12,300.0,k),lerp(.36,.12,k),lerp(.92,1.13,k)),lerp(32,25,k),4,focus=(300.3,.25,.9))
@shot('07c',202.6,216.0)
class _:   # heart eyes, fireworks; room for the closing words on the right
    def setup(): room(); boxy()
    def pose(t,d):
        rfire(t+13.3,RF); h=back(.9,1.5,t); hh=max(0,h)*(1+.07*max(0,math.sin(t*6.6))); wv=ss(5.0,5.5,t); nenek(t,299.50,.30,.80,-.35,bow=.05,hp=.05,hy=-.2+.25*ss(4.5,5.5,t),hr=.07*math.sin(t*1.6),aR=(.9,-.02,.75),aL=(.7+1.3*wv,.2+.35*wv,1.0+.3*wv*math.sin(t*7)))
        bot7(t,hp=-.06,hy=.55*(1-ss(.4,1.2,t))+.05*math.sin(t*2),hr=.09*math.sin(t*3.3)*ss(1.5,2,t),heart=hh if t>.9 else 0,smile=1,glow=1,cells=5,ant=.6+.4*math.sin(t*6),aL=(.35+.15*math.sin(t*3.3),.3,-.6),aR=(.3+1.9*wv,.35,-.5-.35*wv*math.sin(t*9)),scf=.12,z=RT[2]+.018*abs(math.sin(t*3.3))*ss(1.5,2,t))
        k=ss(0,d*.8,t); cam((lerp(301.55,301.95,k),lerp(-.55,-.38,k),lerp(1.18,1.32,k)),(299.85,lerp(-.12,.28,k),lerp(1.10,1.16,k)),lerp(38,33,k),3.6,focus=(300.1,-.3,1.1))
TOTAL=SH[-1][2]
