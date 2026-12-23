from rig import *
SH={}
def shot(name):
    def deco(cls): SH[name]=cls; return cls
    return deco
def near(z,k=1,r=4.2):
    for l in LAMPS: l.hide_render=abs(l['z']-z)>r; l.data.energy=30*k
def spk(T,p,on,size=.16,rate=7):
    for i,o in enumerate(SPK):
        ph=(T*rate*(1+.13*i)+i*.37)%1; a=on*(vn(T,20+i,9)>-.45)
        if a<=0: o.scale=(.001,)*3; o.location=(0,0,-90); continue
        o.location=p; o.scale=(size*(.7+.3*i)*(.25+.75*ph),)*3; o.rotation_euler=(math.floor(T*rate+i*.37)*2.1+i,math.floor(T*rate)*1.3,0); o.color=(1,.55+.3*(1-ph),.15,a*(1-ph)**1.5)
def reset():
    for o in SPK+FW+SPL: o.scale=(.001,)*3; o.location=(0,0,-90)
    for l in FWL: l.data.energy=0
    BOLT.location=(0,0,-90)
CO=[(1,.25,.12),(.15,.65,1),(1,.75,.15),(.85,.2,1),(.2,1,.5),(1,.35,.6)]
AW=(WA0+WA1)/2; Z6=floorz(6); Z8=floorz(8); FA=5*2*PI
def fire(T,evs,pos):
    """evs: (time, across, height, size, colour); returns the light on the scene"""
    for o in FW: o.scale=(.001,)*3
    best=0;col=(1,1,1); j=0
    for t0,y,z,sz,c in evs:
        u=(T-t0)/2.0
        if not 0<=u<=1 or j>=len(FW): continue
        o=FW[j]; j+=1; r=1-(1-u)**3.2; o.location=Vector(pos(y,z))+Vector((0,0,-.5*u*u*sz)); o.scale=(sz*max(.02,r),)*3; o.rotation_euler=(t0*3.1%6,t0*1.7%6,0); e=(1-u)**1.4; o.color=(*CO[c],e*1.1)
        if e>best: best=e; col=CO[c]
    return best,col
WIN6=lambda y,z: Matrix.Rotation(AW,3,'Z')@Vector((10.5,y,Z6+z))
_f=random.Random(21); F6=[(93.45,.7,2.7,2.7,0)]; _t=94.6
while _t<124: F6.append((_t,_f.uniform(-1.9,2.0),_f.uniform(2.3,3.7),_f.uniform(2.2,3.1),_f.randrange(6))); _t+=_f.uniform(.45,2.3)
ROOMW=lambda y,z:(293.5,y,z); F7=[]; _t=187.9
while _t<217: F7.append((_t,_f.uniform(-4.1,-1.3),_f.uniform(1.0,2.8),_f.uniform(.75,1.25)*(1.35 if _t>206.5 else 1),_f.randrange(6))); _t+=_f.uniform(.25,1.5)
def win6(T):
    e,c=fire(T,F6,WIN6)
    for i,l in enumerate(FWL): l.location=pol(RO+.75,AW,Z6+1.55+.2*i); l.rotation_euler=(pol(RP-.7,AW,Z6+.35)-l.location).to_track_quat('-Z','Y').to_euler(); l.data.energy=95*e; l.data.color=tuple(.25+.75*x for x in c)
def hh(T,s,a=.012): return Vector((vn(T,s,.55),vn(T,s+1,.5),vn(T,s+2,.6)*.7))*a     # hand-held breath
FL=lambda T,s=0,hz_=9: 1-.55*max(0,vn(T,40+s,hz_))**.5 if vn(T,40+s,hz_)>.25 else 1  # failing LED
def base(): reset()
# ================= 1. street =================
def street(): show('street','apt','robot','rain'); world((.012,.018,.055),1); base()
def road(x): return -.030*math.exp(-((x-HOLE)/.10)**4)
HOLE=26.0; V=3.3
def drv(T): return 6+V*T+.30*vn(T,8,.4)
HOLE=drv(7.15)
def zroad(x): return max(road(x+d)+math.sqrt(max(0,RW*RW-d*d)) for d in [RW*q/8 for q in range(-8,9)])-RW
@shot('01a')
class _:
    def setup(): street()
    def bimo(t,T):
        x=drv(T); al=ss(.95,1.2,t)-ss(2.0,2.25,t); push=ss(3.6,4.4,t); return dict(x=x,y=.14*vn(T,9,.45),yaw=.05*vn(T,10,.6),z=zroad(x),pitch=.10+.10*push-.05*al,hp=-.10+.42*bump(t,2.45,.35)-.05*push,hy=-.25*bump(t,3.2,.3),worry=.25+.65*ss(2.0,2.4,t)-.5*push,wide=1+.25*bump(t,2.3,.3),txt='5%' if 1.05<t<2.05 else None,cells=1 if t<1 or vn(T,3,3)>-.3 else 0,aL=(-.45-.2*push,.35,-.6),aR=(-.45-.2*push,.35,-.6),ant=.4+.6*al)
    def cam(t,T,p,d):
        k=ss(0,d,t); x=p['x']-.10*vn(T,11,.7); cam(Vector((x+lerp(1.95,1.30,k),lerp(-2.0,-1.62,k),lerp(.30,.44,k)))+hh(T,12,.03),(x+lerp(.06,-.02,k),0,.42),32,2.2,focus=(p['x'],p['y'],.4)); rain(T,x,-.4,(.7,.7,0))
@shot('01b')
class _:
    def setup(): street()
    def bimo(t,T):
        x=drv(T); h=T-7.15; look=ss(.25,.55,h)-ss(1.5,1.9,h); return dict(x=x,y=.16*vn(T,9,.45),yaw=.05*vn(T,10,.6),z=zroad(x),pitch=.16-.10*look,hy=1.9*look,hp=.18*look,worry=.4+.5*look,wide=1+.3*bump(h,.5,.25),aR=(-.4,.35,-.6),aL=(-.4,.35,-.6),ikR=((x-.36*RS*1,p_y(T)-.235*RS,.37),look),cells=1)
    def cam(t,T,p,d):
        k=ss(0,d,t); j=.035*math.exp(-max(0,T-7.2)*5)*math.sin((T-7.2)*40)*(T>7.2); cam(Vector((p['x']-lerp(2.15,1.70,k),-.42+.25*k,lerp(.86,.70,k)+j))+hh(T,14,.03),(p['x']-.05,p['y']*.8,.42+j),36,2.4,focus=(p['x']-.35,p['y'],.36)); rain(T,p['x']-.8,0,(0,1,0))
def p_y(T): return .16*vn(T,9,.45)
@shot('01c')
class _:   # the puddle
    def setup(): street(); COLL['splash'].hide_render=False
    def bimo(t,T):
        x=drv(T); h=T-11.55; dip=-.012*bump(h,.03,.07); return dict(x=x,y=.10*vn(T,9,.45),z=dip,pitch=.12-.22*bump(h,-.22,.16)+.10*bump(h,.12,.14),hp=-.05+.16*bump(h,.2,.2),hy=.5*bump(h,.75,.09)-.5*bump(h,.93,.09)+.4*bump(h,1.10,.08)-.25*bump(h,1.26,.08),worry=.9*ss(-.9,-.5,h)*(1-ss(.3,.6,h))+.25,wide=1+.4*bump(h,-.35,.3),mode='squint' if -.02<h<.62 else 'open',aL=(-.4-.9*bump(h,-.05,.25),.35+.5*bump(h,-.05,.25),-.6),aR=(-.4-.9*bump(h,-.05,.25),.35+.5*bump(h,-.05,.25),-.6),cells=1 if vn(T,3,3)>-.3 else 0)
    def cam(t,T,p,d):
        x=p['x']; h=T-11.55; x0=drv(11.55)
        for i,o in enumerate(SPL): e=cl((h-.02*i)/.6); o.location=(x0+.55*e*V*.6,(-1)**i*.22,-.38*e*e); o.scale=(.90*(1-(1-e)**2)+.001,)*3 if 0<e<1 else (.001,)*3
        k=ss(0,d,t); cam(Vector((x+lerp(1.70,1.28,k),.42-.30*k,.21+.04*k))+hh(T,16,.03),(x-.05,p['y'],.42),30,2.2,focus=(x,0,.45)); rain(T,x+.2,0,(0,1,0))
@shot('01d')
class _:   # skids to a stop, finds the building, reads the floor, gulps
    def setup(): street()
    def bimo(t,T):
        e=1-(1-cl(t/1.55))**2.2; x=98.9+3.7*e; up=ss(2.0,2.6,t)-ss(3.05,3.5,t); return dict(x=x,z=0,slip=-2.2*ss(.2,1.2,t),pitch=.12*(1-ss(.3,.9,t)),yaw=.10*bump(t,1.0,.35),hp=-.62*up+.05*bump(t,3.7,.15),txt='LT 8' if 2.95<t<3.2 or 3.32<t<4.3 else None,worry=.2+.75*ss(3.2,3.6,t),wide=1+.25*up,aL=(-.4*(1-ss(.6,1.4,t)),.15,-.4),aR=(-.4*(1-ss(.6,1.4,t)),.15,-.4),cells=1)
    def cam(t,T,p,d):
        k=ss(1.7,3.0,t)-ss(3.0,3.6,t)*.0; b=ss(2.85,2.9,t)
        if t<2.9: cam(Vector((lerp(100.95,100.7,k),lerp(-1.35,-1.05,k),lerp(.46,.24,k)))+hh(T,18,.012),(lerp(102.9,107,k),lerp(0,.1,k),lerp(.52,6.2,k)),lerp(28,18,k),4,focus=(102.4,0,.5)); rain(T,102,0,(.6,.8,0))
        else: k=ss(2.9,d,t); cam(Vector((lerp(103.95,103.8,k),lerp(-.52,-.40,k),lerp(.62,.58,k)))+hh(T,19,.010),(102.6,0,.50),44,2.2,focus=(102.75,-.05,.55)); rain(T,103,0,(.3,.95,0))
# ================= 2. lobby, lift, stairs =================
def lift(): show('lift','robot'); world((.03,.03,.05),1); base()
BTN=Vector((201.452,-1.02,.60))
def liftfx(T):
    b=T-26.0; sh=math.exp(-max(0,b)*1.5)*(b>0); o=ss(.5,1.1,b)-ss(1.45,1.62,b); j=.004*sh*vn(T,50,16)
    for i,D in enumerate(DL): D.location.y=D['y']+(1 if D['y']>0 else -1)*(.045*o)+j
    LGL.color=(1,.72,.35,o*(.8+.4*vn(T,51,14))); dead=b>1.75; IND.color=(1,.1,.03,.05 if dead else (.9 if (vn(T,52,6)>-.2) else .15)); LFL.data.energy=0 if dead else 3*(vn(T,52,6)>-.2); LBT.color=(1,.5,.15,1.3 if 0<b<1.7 else .3)
    SGN.rotation_euler=(.010*sh*vn(T,53,5),.012*sh*vn(T,54,4),0)
@shot('02a')
class _:
    def setup(): lift()
    def bimo(t,T):
        e=1-(1-cl(t/2.7))**2; see=ss(2.5,2.95,t); d2=ss(4.0,4.7,t); return dict(x=200+lerp(-3.4,.32,e),y=-.18,yaw=.04*vn(T,10,.5),pitch=.06*(1-e),hp=-.16+-.20*see+.40*d2,hr=.30*bump(t,3.35,.4),hy=.05,worry=.15+.6*d2,mode='happy' if t<1.9 else 'open',txt='?' if 3.05<t<3.75 else None,wide=1+.25*bump(t,2.8,.3),aL=(.1-.5*(1-e),.15,-.35),aR=(.1-.5*(1-e),.15,-.35),cells=1)
    def cam(t,T,p,d):
        liftfx(T); k=ss(.4,d,t)
        if t>2.75: k=ss(2.75,d,t); cam(Vector((lerp(201.24,201.16,k),lerp(.34,.24,k),lerp(.66,.62,k)))+hh(T,21,.006),(200.2,-.14,.53),lerp(27,30,k),2.6,focus=(200.45,-.15,.55)); return
        cam(Vector((lerp(196.9,197.75,k),lerp(-1.75,-1.30,k),lerp(1.05,.74,k)))+hh(T,20,.010),(lerp(200.3,200.9,k),lerp(.05,-.06,k),lerp(.80,.96,k)),30,4,focus=(200.4,0,.8))
@shot('02b')
class _:   # presses the button, the lift coughs once and dies; he tells it off
    def setup(): lift()
    def bimo(t,T):
        T_=T-24; pr=ss(1.2,1.85,T_)-ss(2.15,2.6,T_); go=ss(0,1.0,T_); jump=bump(T_,4.55,.10); rant=ss(5.4,5.7,T_)-ss(8.0,8.4,T_); turn=ss(2.6,3.2,T_); back_=ss(4.45,4.8,T_); fin=ss(8.1,8.7,T_); y=lerp(-.18,-.80,go)
        y=lerp(y,-.42,ss(2.6,3.4,T_)); return dict(x=200.62+.42*go-.30*ss(2.5,3.3,T_)-.12*back_+.05*bump(T_,7.35,.12),y=y,yaw=lerp(-.05,.42,turn),z=.03*jump,hy=-.45*pr+.0*turn+.15*math.copysign(1,vn(T,60,2.2))*rant*.7,hp=-.08+.22*pr-.42*turn*(1-fin)+.45*fin-.2*back_*(1-rant)*(1-fin),pitch=.10*pr-.10*back_*(1-rant)+.10*bump(T_,7.35,.2),worry=lerp(.2,-.95,rant)+.85*fin,wide=1+.35*bump(T_,4.7,.3),eye=1-.35*rant,mode='open',txt='!' if 4.55<T_<4.95 else None,
            ikR=(BTN+Vector((-.092,.0,.0)),pr),aim=BTN,aR=(.15+rant*(1.1+.7*vn(T,61,2.6)),.2+.35*rant*(1+vn(T,62,2.1)),-.5-.7*rant*(1+vn(T,63,3))*.5),aL=(.15+rant*(.9+.8*vn(T,64,2.4)),.2+.35*rant*(1+vn(T,65,2.3)),-.5-.7*rant*(1+vn(T,66,2.8))*.5),point=pr,cells=1)
    def cam(t,T,p,d):
        liftfx(T); k=ss(2.4,3.6,t); q=ss(4.0,d,t)
        if t>4.42: q=ss(4.42,d,t); cam(Vector((lerp(201.22,201.10,q),lerp(.52,.40,q),lerp(.60,.64,q)))+hh(T,23,.010),(200.0,lerp(-.52,-.48,q),lerp(.54,.53,q)),lerp(26,29,q),2.6,focus=(p['x'],p['y'],.52)); return
        cam(Vector((lerp(199.35,199.55,k),lerp(-2.05,-1.75,k)+.25*q,lerp(.78,.72,k)))+hh(T,22,.010),(lerp(201.15,201.0,k),lerp(-.72,-.30,k),lerp(.66,.84,k)),lerp(32,28,k),3.5,focus=(p['x'],p['y'],.55))
def st(*x,z=0,k=1,r=4.2): show('stairs','robot',*x); world((.02,.025,.06),1); base(); near(z,k,r)
@shot('02c')
class _:
    def setup(): st('stars',z=10,k=1.15,r=60)
    def bimo(t,T):
        a=math.radians(-20); e=1-(1-cl(t/1.9))**2; q=pol(lerp(1.7,.30,e),a+.6); up=ss(1.9,4.2,t); return dict(x=q.x,y=q.y,z=0,yaw=a+PI+.6+.35*ss(1.5,2.4,t),pitch=-.05*up,hp=-.72*up,hr=.10*bump(t,4.6,.7),worry=.2+.75*ss(2.4,3.2,t),wide=1+.3*ss(2.2,3,t),aL=(.05,.1+.05*up,-.3+.25*up),aR=(.05,.1+.05*up,-.3+.25*up),cells=1)
    def cam(t,T,p,d): k=ss(1.4,5.6,t); cam(pol(lerp(1.02,.90,k),math.radians(lerp(166,182,k)),lerp(.17,.11,k))+hh(T,24,.008),(lerp(.35,.20,k),lerp(-.05,0,k),lerp(.75,2.05,k)),lerp(18,12.5,k),5,focus=(.3,0,1.2),roll=.12*k)
@shot('02d')
class _:   # doubt, a breath, resolve; the first step throws him back, the second try holds
    def setup(): st(z=1.2,k=1)
    def bimo(t,T):
        r0=A0-.95; n=A0-NOSE; con=n-(RW+.004)/RP
        A=seg(t,(5.0,r0),(5.9,r0-.10),(6.9,con-.0),(7.10,con-.09),(7.45,con-.12),(8.05,con-.12)) if t<8.1 else climb(t,1,0,[(8.1,1.5,0)],.62)[0] if False else None
        if t>=8.1:
            u=t-8.1; top=n+.012; A=seg(u,(0,con-.12),(.35,con)) if u<.35 else (lerp(con,top,cl((u-.35)/.75)**1.4) if u<1.1 else seg(u,(1.1,top),(1.5,rest(1,1)),(1.9,rest(1,1))))
        hit=bump(t,6.95,.12); pu=ss(8.3,8.5,t)*(1-ss(9.1,9.3,t)); det=ss(4.6,5.0,t); edge=pol(RP,n+.10,.2); lt=Vector((-math.cos(n),-math.sin(n),0))
        return dict(onstairs(A),pitch=-.05*bump(t,3.5,.5)+.16*ss(6.1,6.6,t)*(1-hit)-.20*hit+.20*pu,hp=-.42*(ss(.2,.6,t)-ss(2.6,3.0,t))+.30*bump(t,2.5,.45)+.12*bump(t,5.2,.12)-.05,hy=.40*bump(t,1.5,.45)+.2*bump(t,7.7,.3),worry=lerp(.95,-.75,det)+.9*bump(t,7.25,.35),eye=1-.15*det,wide=1+.2*(1-det),mode='squint' if 6.92<t<7.35 else 'open',blink=min(1-bump(t,1.0,.05),1-bump(t,3.25,.16),1-bump(t,4.5,.05),1-bump(t,7.9,.05)),
            aL=(.15+.55*bump(t,5.2,.3),.15,-.5-.5*bump(t,5.2,.3)),aR=(.15+.55*bump(t,5.2,.3),.15,-.5-.5*bump(t,5.2,.3)),ikL=(edge+lt*.13,pu),ikR=(edge-lt*.13,pu),cells=1)
    def cam(t,T,p,d):
        k=ss(0,4.6,t); k2=ss(5.4,6.9,t); a=A0-.50; f=Vector((p['x'],p['y'],p['z']+.44)); fc=pol(RP,A0-.95,.46); c1=pol(lerp(1.22,1.38,k),A0-.95+lerp(.92,.74,k),lerp(.62,.54,k)); c2=pol(.20,A0-.55,.92); cam(c1.lerp(c2,k2)+hh(T,26,.008),fc.lerp(f*.6+pol(RP,A0-.1,.42)*.4,k2),lerp(38,27,k2),lerp(2,3.4,k2),focus=f)
# ================= 3. floors 3 to 5 =================
def climber(floor,i0,beats,T,t,worry=.4,tired=.4,f0=None,**k):
    A,pu,now=climb(t,floor,i0,beats,f0=f0); n=(floor-1)*2*PI+A0-NOSE+(now-1)*DA; e=pol(RP,n+.10,(floor-1)*H+now*H/NS); lt=Vector((-math.cos(n),-math.sin(n),0)); s=ss(0,1,pu)
    q=dict(onstairs(A),pitch=.05+.20*pu,hp=.10*tired-.10*pu,hr=.05*vn(T,70,1.3),worry=worry,eye=1-.25*tired+.15*pu,mode='open',aL=(.10,.18,-.45),aR=(.10,.18,-.45),ikL=(e+lt*.13,s),ikR=(e-lt*.13,s),cells=1 if vn(T,3,2.2)>-.3 else 0); q.update(k); return q
B03=[(.10,1.35,0),(1.6,1.45,0),(3.3,1.75,1)]
@shot('03a')
class _:   # three hard steps, then the landing of the third floor
    def setup(): st(z=floorz(3)+.6,k=1)
    def bimo(t,T):
        q=climber(2,13,B03,T,t,.55,.5)
        if t>5.6: e=ss(5.6,7.6,t); q=dict(onstairs(lerp(rest(2,16),2*2*PI+.62,e)),pitch=.05*(1-e)+.16*ss(7.7,8.3,t),hp=.28*ss(7.6,8.2,t)-.25*bump(t,6.8,.4),hy=.75*bump(t,6.9,.5),worry=.35,eye=.9-.3*ss(7.7,8.2,t),mode='happy' if 6.7<t<7.5 else 'open',aL=(.35*ss(7.6,8.3,t),.15,-.4-.4*ss(7.6,8.3,t)),aR=(.35*ss(7.6,8.3,t),.15,-.4-.4*ss(7.6,8.3,t)),wob=.10*vn(T,71,3.2),cells=1)
        return q
    def cam(t,T,p,d):
        a=p['A']; k=ss(5.2,7.4,t); f=Vector((p['x'],p['y'],p['z'])); S3=s3a(t); cam(pol(.42,S3+PI-.62+.25*k,p['zs']+.92-.10*k)+hh(T,28,.010),pol(RP-.05,S3+.05,p['zs']+.40+.10*k),30,3.4,focus=f+Vector((0,0,.4)))
def s3a(t): return seg(t,(0,rest(2,13)+.05),(5.4,rest(2,16)-.05),(7.8,2*2*PI+.60))
SW=rest(3,4,.80); PW=pol(RP,SW); TA=Vector((-math.sin(SW),math.cos(SW),0)); RD=pol(1,SW); ZW=prof(SW); LW=pol(RP-TR,SW,ZW+RW)
def loosewheel(T):
    """world place and turn of the left wheel after it comes off: rolls back along the tread, circles like a coin, lies down"""
    u=T-60.9; roll=1-(1-cl(u/1.15))**2; b=-.30*roll; w=cl((u-1.0)/1.5); lean=1.42*w**1.6; r_=RW*math.cos(lean)+.030*math.sin(lean); ang=6.5*w*w*w; c=LW+TA*b+RD*(-.02*roll); c.z=ZW+r_; return c,lean,ang,b/RW
@shot('03b')
class _:   # the left wheel comes off; he drops on the hub, fetches it, snaps it back on
    def setup(): st('bolt',z=floorz(3)+1.6,k=1)
    def bimo(t,T):
        off=T>60.9 and T<68.55; dr=back(60.9,61.35,T,2.6) if T>60.9 else 0; up=ss(68.2,68.9,T); k=dr*(1-up); q=dict(onstairs(SW)); gr=ss(65.0,66.0,T); lift=ss(66.6,68.4,T); look=ss(61.9,62.4,T)-ss(68.2,68.7,T); spin=ss(69.0,69.2,T)-ss(70.0,70.3,T)
        q.update(rx=q['rx']-.27*k,dz=-.050*k,wob=(.20*vn(T,72,7)*ss(59,60.6,T)) if T<60.9 else 0,offw=off,pitch=-.05*look-.18*(gr-lift)+.05*bump(T,69.4,.3),roll=-.10*(gr-lift)*1,hy=1.55*look+1.05*(ss(68.7,69.0,T)-ss(70.1,70.5,T)),hp=.30*look+.15*bump(T,61.0,.12),hr=-.05*k,worry=.35+.6*look-1.0*ss(68.6,68.9,T)*0-.35*ss(68.6,68.9,T),wide=1+.45*bump(T,62.2,.5),mode='happy' if 68.75<T<70.1 else 'open',txt='?' if 60.0<T<60.55 else None,cells=1 if vn(T,3,2.2)>-.3 else 0,aR=(.1+1.75*(ss(68.8,69.1,T)-ss(69.9,70.3,T))+.5*k*(1-up),.25+.55*k,-.45-.5*(ss(68.8,69.1,T)-ss(69.9,70.3,T))),aL=(.05,.2+.35*k,-.4))
        c,le,an,ro=loosewheel(min(T,66.0)); w0=c+Vector((0,0,.05)); hub=LW+RD*-.06
        if T>62.6: q['ikL']=((c+Vector((0,0,.045))+RD*-.02) if T<66.2 else (c+Vector((0,0,.045))).lerp(hub,lift),ss(64.6,65.7,T)*(1-ss(68.7,69.1,T)))
        if off:
            if T<66.2: pos=c; rot=(le*1.0,ro,an)
            else: pos=c.lerp(LW,lift)+Vector((0,0,.10*math.sin(PI*lift)))+TA*(-.08*math.sin(PI*lift)); rot=(le*(1-lift),ro,an*(1-lift))
            q['offL']=(pos,rot)
        if T>70.6: q2=climber(3,4,[(70.75-59,1.5,0)],T,T-59,.1,.3,f0=.80); q2['A']=q2['A']; q=dict(q2)
        return q
    def cam(t,T,p,d):
        u=T-60.55
        if u<0: b=pol(RP-TR-.03,SW,ZW+RW)
        else: b=pol(RP-TR-.03,SW,ZW+RW)+RD*(-.52*u)+TA*(-.10*u)+Vector((0,0,1.0*u-4.2*u*u))
        BOLT.location=b if b.z>-60 and u<3 else (0,0,-90); BOLT.rotation_euler=(u*9 if u>0 else .6*vn(T,73,9)*ss(59.2,60.5,T),PI/2+u*7*(u>0),SW); BOLT.scale=(1.5,)*3
        c1=pol(1.24,SW-.72,ZW+.17); c2=pol(.30,SW-2.3,ZW+1.16); f=Vector((p['x'],p['y'],p['z'])); k=ss(0,2.2,t)
        if T<61.55: cam(c1.lerp(pol(1.20,SW-.80,ZW+.25),k)+hh(T,30,.006),LW+Vector((0,0,.10+.05*k)),lerp(38,33,k),2.4,focus=LW)
        else: k=ss(61.55,68,T); q=ss(70.3,72,T); cam(c2.lerp(pol(.34,SW-2.5,ZW+1.06),k)+hh(T,31,.009),pol(RP-.12,SW-.06+.10*q,ZW+.27+.14*q+.10*ss(67.5,68.8,T)),lerp(32,36,k)-6*q,3.4,focus=f+Vector((0,0,.35)))
def catpos(n,s): a=A0+(s-.5)*DA; return pol(RI+.05,a,railz((n-1)*2*PI+a)+RH_+.035),a
CP,CA=catpos(5,4)
def cat5(T,p,yaw):
    v=Vector((p['x'],p['y'],p['z']+.45))-CP; h=(math.atan2(v.y,v.x)-yaw+PI)%(2*PI)-PI; return cl(h,-1.3,1.3)
CATH={}
B5=[(.2,1.35,0),(1.8,1.4,0)]
@shot('03c')
class _:   # he greets the cat, asks for a hand; the cat has seen better
    def setup(): st('cat',z=floorz(5)+1.2,k=1)
    def bimo(t,T):
        q=climber(5,2,B5,T,t,.4,.5); wv=ss(2.95,3.3,t)-ss(4.2,4.6,t); ask=ss(5.0,5.4,t)-ss(7.3,7.8,t); sag=ss(8.4,8.9,t); m=1-max(wv,ask,sag,0)
        q['hy']=.80*(ss(2.6,3.0,t)-ss(8.6,9.2,t)); q['hp']=q['hp']*m-.16*wv-.10*ask+.42*sag; q['hr']=.22*ask*(1 if t<6.4 else -.6); q['mode']='happy' if 2.95<t<4.3 else 'open'; q['worry']=lerp(q['worry'],.95,max(ask,sag)); q['wide']=1+.25*ask
        q['aL']=lerp3(q['aL'],(2.35,.45,-.35-.45*vn(T,74,3.4)),wv); q['aL']=lerp3(q['aL'],(1.05,.10,-.95),ask); q['aR']=lerp3(q['aR'],(1.05,.10,-.95),ask); q['aR']=lerp3(q['aR'],(-.55,.35,-.5),bump(t,6.4,.45)); return q
    def cam(t,T,p,d):
        h=cat5(T,p,CA+.72); look=ss(1.9,3.1,t)*(1-ss(8.0,9.4,t)); hy=lerp(.30,h,look); cat(T*.55,CP.x,CP.y,CP.z,CA+.72,hy=hy+.03*vn(T,75,.4),hp=.10-.10*bump(T,76.95,.12)+.03*vn(T,76,.5),lid=.50+.42*max(bump(T,74.4,.10),bump(T,79.4,.45),bump(T,82.3,.3)),mouth=.28*env('cat',T),br=1)
        k=ss(.5,9,t); cam(pol(lerp(2.12,2.04,k),CA+lerp(1.06,.98,k),CP.z+lerp(.66,.52,k))+hh(T,33,.010),pol(1.50,CA+lerp(-.06,-.02,k),CP.z+lerp(.04,.10,k)),lerp(27,30,k),4,focus=CP+Vector((0,0,.2)))
def lerp3(a,b,k): return tuple(lerp(x,y,k) for x,y in zip(a,b))
@shot('03d')
class _:   # "Meong."
    def setup(): st('cat',z=floorz(5)+1.6,k=1)
    def bimo(t,T): q=climber(5,4,[(4.4,1.9,0)],T,t,.9,.8); s=1-ss(3.3,3.7,t); q['hy']=.55*s; q['hp']+=.12*s+.30*bump(t,3.05,.3); return q
    def cam(t,T,p,d):
        cat(T*.55,CP.x,CP.y,CP.z,CA+.72,hy=-.55*(1-ss(.7,1.7,t))+.75*ss(3.9,4.9,t)+.02*vn(T,75,.4),hp=.06-.10*env('cat',T)+.02*vn(T,76,.5),lid=.46+.5*max(bump(t,1.55,.28),bump(t,4.9,.4))+.10*ss(3.7,4.2,t),mouth=.85*env('cat',T))
        k=ss(0,d,t); cam(pol(1.98,CA+.72,CP.z+lerp(.36,.33,k))+hh(T,35,.006),CP+Vector((0,0,.225)),lerp(37,44,k),2.2,focus=CP+Vector((0,0,.28)))
# ================= 4. floor 6: fireworks =================
def st6(*x): st('fw','stars','city',*x,z=Z6+1.2,k=.62); CITY.location=(0,0,Z6-2.2)
A41=FA+AW-.02
@shot('04a')
class _:   # catches his breath under the window. BOOM.
    def setup(): st6()
    def bimo(t,T):
        e=1-(1-cl(t/1.6))**2; b=T-93.52; A=lerp(FA-.02+.10,A41,e); J=0
        if b>0: A=A41-.26*(1-(1-cl((b-.10)/.55))**2)-.05*ss(.8,1.6,b)+.05*ss(2.2,3.2,b); J=max(0,1-((b-.30)/.19)**2)*.11 if b<.6 else 0
        fz=(0<b<.10); rest_=ss(1.6,2.2,t)*(1-(b>0)); sc=1 if b>0 else 0; w=math.exp(-max(0,b-.5)*1.1)*sc
        q=onstairs(A); q.update(z=q['z']+J,yaw=q['yaw']-.35*ss(1.0,1.6,t)*(1-ss(.12,.7,b))+.55*ss(.75,1.15,b)*sc-.55*ss(3.9,4.6,b),pitch=.20*rest_-.30*bump(b,.32,.18)*sc+.13*w*vn(T,80,2.2),roll=.10*w*vn(T,81,2.0),hp=.32*rest_-.35*sc*ss(.8,1.2,b)*(1-ss(2.6,3.2,b)),hy=-.95*sc*ss(.50,.66,b)*(1-ss(.85,1.1,b))+.55*sc*ss(.95,1.25,b)*(1-ss(3.6,4.2,b)),worry=.5*rest_+.95*sc,eye=1-.62*rest_,wide=1+.6*sc*(1-.6*ss(2.0,3.5,b)),txt='!' if .10<b<.62 else None,blink=(1-bump(b,-.9,.20)) if b<0 else (1-bump(b,1.9,.05)),
            aL=(.30*rest_+sc*(1.5*bump(b,.35,.25)+.8*w*vn(T,82,2.6)),.2+sc*(1.0*bump(b,.35,.3)+.45*w),-.5),aR=(.30*rest_+sc*(1.5*bump(b,.35,.25)+.8*w*vn(T,83,2.4)),.2+sc*(1.0*bump(b,.35,.3)+.45*w),-.5),cells=1 if vn(T,3,2.2)>-.3 else 0); return q
    def cam(t,T,p,d):
        win6(T); b=T-93.5; k=ss(0,4.2,t); sh_=.030*math.exp(-max(0,b)*3.2)*(b>0); c=pol(lerp(.95,.70,k),AW+PI-lerp(.35,.05,k),Z6+lerp(1.02,.84,k))+Vector((vn(T,85,11),vn(T,86,12),vn(T,87,13)))*sh_; cam(c+hh(T,37,.010),pol(RP+.12,AW-.10-.16*ss(.3,1.4,b),Z6+lerp(.84,.74,k)-.14*ss(.7,1.8,b)),lerp(27,30,k)+9*ss(.7,1.8,b),4.5,focus=Vector((p['x'],p['y'],Z6+.4)))
def teet(T):   # rocking on the edge of the stairs behind him; every swing smaller, then back to safety
    u=T-99; w=math.exp(-u*.22); a=FA+.012+.034*w*math.cos(u*2.55+.6)*ss(0,.4,u)-.010*bump(u,4.1,.5); return a
@shot('04b')
class _:
    def setup(): st6()
    def bimo(t,T):
        A=lerp(FA+.32,teet(T),ss(0,.55,t)); u=t; w=math.exp(-u*.15); tip=(FA+.03-A)/.05; q=onstairs(A); f=ss(.4,.8,t)
        q.update(pitch=-.24*cl(tip,-.6,1.5)*f,roll=.05*w*vn(T,81,1.6),hp=.20*cl(tip,-.6,1.5)*f,hy=1.25*(ss(3.2,3.6,t)-ss(5.2,5.7,t)),worry=1,wide=1.4,eye=1,blink=1-bump(t,3.0,.05)-bump(t,6.4,.05),aL=(.9*tip*f+.9*vn(T,82,2.4)*w,.85*f,-.35-.4*vn(T,83,2.8)),aR=(.9*tip*f+.9*vn(T,84,2.2)*w,.85*f,-.35-.4*vn(T,85,2.6)),boxs=.10*ss(2.4,6.5,t),cells=1 if vn(T,3,2.2)>-.3 else 0); return q
    def cam(t,T,p,d): win6(T); k=ss(0,d,t); r=pol(RP,FA+.02,Z6+.36); cam(pol(lerp(.45,.62,k),FA+PI+lerp(.35,-.05,k),Z6+lerp(.78,.60,k))+hh(T,39,.012),r+Vector((0,0,.03)),lerp(32,38,k),3,focus=r)
@shot('04c')
class _:   # the parcel slides to the lip of the rack and tips. One small hand.
    def setup(): st6()
    def bimo(t,T):
        A=lerp(teet(107)-.004,FA+.30,ss(6.0,7.4,t)); sl=lerp(.10,.215,ss(.2,2.6,t)**1.2)*(1-ss(5.25,6.0,t)); th=.62*(ss(2.5,4.6,t)**2)*(1-ss(4.95,5.5,t)); ct=ss(4.35,4.72,t); hold=ct*(1-ss(6.9,7.6,t)); done=ss(6.3,7.0,t); q=onstairs(A); pit=-.27*(1-ss(5.3,6.3,t))+.03*vn(T,80,1.6)*(1-done)
        q.update(pitch=pit,roll=.025*vn(T,81,1.4)*(1-done),hy=2.05*ss(1.0,1.6,t)*(1-ss(6.3,6.9,t))+.95*ss(7.7,8.3,t),hp=.20*ss(1.0,1.6,t)*(1-done)+.24*bump(t,7.4,.5),worry=lerp(1,.25,done),wide=1+.45*bump(t,4.1,.5)*(1-done)+.15*(1-done),eye=1-.3*done,mode='happy' if t>8.3 else 'open',blink=1-bump(t,1.3,.05)-bump(t,7.5,.35),boxs=sl,boxt=-th,cells=1 if vn(T,3,2.2)>-.3 else 0,aL=(.2+.5*vn(T,82,1.7)*(1-ct),.65*(1-done)+.15,-.4),aR=(.2+.5*vn(T,84,1.6)*(1-ct),.65*(1-done)+.15,-.4))
        # hand on the parcel's upper back edge, in the parcel's own frame
        y=q['yaw']; cx,cz=-.53+(.15-sl)*math.cos(-th),.117-(.15-sl)*math.sin(-th); lx=cx+(-.12)*math.cos(-th)+.36*math.sin(-th); lz=cz-(-.12)*math.sin(-th)+.36*math.cos(-th)
        lx,lz=lx*math.cos(pit)+lz*math.sin(pit),-lx*math.sin(pit)+lz*math.cos(pit); sd=.10; wp=Vector((q['x'],q['y'],q['z']+.13))+Vector((math.cos(y),math.sin(y),0))*lx*RS+Vector((-math.sin(y),math.cos(y),0))*sd*RS+Vector((0,0,lz*RS)); q['ikL']=(wp,hold); return q
    def cam(t,T,p,d):
        win6(T); k=ss(0,4.6,t); k2=ss(5.7,7.4,t); r=pol(RP,FA+.02); c1=pol(lerp(1.34,1.24,k),FA-lerp(.98,.86,k),Z6+lerp(.60,.50,k)); c2=pol(.58,FA+1.28,Z6+.66); b=pol(RP,FA-.13,Z6+.30); f=Vector((p['x'],p['y'],Z6+.46)); cam(c1.lerp(c2,k2)+hh(T,41,.008),b.lerp(f,k2),lerp(32,36,k2),2.8,focus=b.lerp(f,k2))
@shot('04d')
class _:   # a second of wonder at the window, then the battery reminds him
    def setup(): st6()
    def bimo(t,T): q=onstairs(FA+.30+.24*ss(0,1.3,t)); go=ss(3.9,4.5,t); q['yaw']-=1.15*ss(.4,1.3,t)*(1-go); q.update(hp=-.42*ss(.6,1.3,t)*(1-ss(3.0,3.3,t))+.35*bump(t,3.45,.25),hr=.14*ss(1.2,2.0,t)*(1-go),worry=.35*(1-ss(.5,1,t))+.7*ss(3.1,3.4,t)*(1-go)-.5*go,wide=1+.3*(ss(.8,1.4,t)-ss(2.9,3.1,t)),aL=(.1,.12,-.35-.4*bump(t,1.8,.6)),aR=(.1,.12,-.35-.4*bump(t,1.8,.6)),cells=.5 if t<3 or vn(T,3,5)>0 else 0,ant=.3+.8*(ss(2.9,3.0,t)-ss(3.4,3.5,t)),pitch=.12*go); q['A']=q['A']; return q
    def cam(t,T,p,d): win6(T); k=ss(0,d,t); f=Vector((p['x'],p['y'],Z6+.45)); cam(pol(2.44,FA+1.05-.05*k,Z6+.60-.03*k)+hh(T,43,.008),pol(RP-.10,FA+.50,Z6+.47),lerp(27,30,k),2.8,focus=f)
# ================= 5. one percent =================
S5=rest(7,8); N5=6*2*PI+A0-NOSE+8*DA
@shot('05a')
class _:   # the wheel spins on the nose of the step and will not bite
    def setup(): st('spark',z=floorz(7)+2,k=.55)
    def bimo(t,T):
        con=N5-(RW+.004)/RP; top=N5+.012; A=seg(t,(0,con-.03),(.5,con),(1.5,lerp(con,top,.38)),(2.0,lerp(con,top,.30)),(2.9,lerp(con,top,.46)),(3.3,lerp(con,top,.10)),(3.9,con),(4.4,con-.02),(6,con-.02)); on=ss(.4,.7,t)*(1-ss(3.2,3.5,t)); q=onstairs(A); q.update(slip=9*t*0+7.5*(cl(t,.5,3.3)-.5),pitch=.22*on+.03*vn(T,80,3)*on+.10*ss(3.6,4.4,t),hp=.15,worry=1,eye=.7,glow=FL(T),cells=.6*FL(T,1,7),aL=(.5,.2,-.5),aR=(.5,.2,-.5),key=.6); return q
    def cam(t,T,p,d):
        a=p['A']; w=pol(RP-TR,a+.035,wz(a,RP-TR)-RW*.75); spk(T,w,ss(.6,.9,t)*(1-ss(3.1,3.4,t)),.17); k=ss(0,d,t); cam(pol(lerp(1.27,1.33,k),S5-lerp(.60,.50,k),prof(S5)+lerp(.08,.13,k))+hh(T,45,.006),pol(RP-TR,S5+.10,prof(S5)+lerp(.15,.20,k)),lerp(39,34,k),2,focus=pol(RP-TR,a,prof(S5)+.13))
@shot('05b')
class _:   # one percent. The eyes go heavy; he shakes himself awake
    def setup(): st(z=floorz(7)+2.2,k=.55)
    def bimo(t,T):
        dz=ss(1.6,3.9,t)*(1-ss(4.25,4.4,t)); wake=ss(4.25,4.45,t); q=onstairs(S5); f=FL(T); q.update(pitch=.16*dz+.05,hp=.06+.42*dz-.10*wake+.05*bump(t,2.6,.3),hr=.14*dz+.30*bump(t,4.5,.07)-.30*bump(t,4.66,.07)+.18*bump(t,4.82,.07),worry=1-.35*wake-.9*ss(5.2,5.6,t),eye=lerp(.72,.08,dz) if t<4.25 else lerp(.95,.70,ss(4.6,6,t)),glow=f*(1-.45*dz),txt='1%' if .75<t<1.55 and vn(T,44,7)>-.55 else None,blink=1-bump(t,2.2,.16)-bump(t,5.1,.06),cells=.45*f,key=.7,aL=(.25-.2*dz,.12,-.4),aR=(.25-.2*dz,.12,-.4),ant=.6*f); return q
    def cam(t,T,p,d): a=S5; k=ss(0,d,t); T_=Vector((-math.sin(a),math.cos(a),0)); f=Vector((p['x'],p['y'],p['z'])); cam(f+T_*lerp(1.06,.90,k)-pol(1,a)*.34+Vector((0,0,lerp(.64,.58,k)))+hh(T,47,.006),f+T_*.05+Vector((0,0,lerp(.53,.49,k))),44,1.8,focus=f+T_*.14+Vector((0,0,.58)))
B5C=[(.3,2.0,0),(2.9,2.6,1),(6.2,2.2,0)]
@shot('05c')
class _:   # the last three steps
    def setup(): st('door8',z=Z8-.2,k=.85,r=3.4); shut()
    def bimo(t,T): q=climber(7,13,B5C,T,t,.95,.9); f=FL(T); q.update(glow=f,cells=.45*f,key=.75); q['hp']+=.10; q['hr']=.14*vn(T,70,.8); q['pitch']+=.06*vn(T,79,1.1); q['eye']=.66+.25*bump(t,8.6,.3); q['worry']=.95-.5*ss(8.3,8.7,t); return q
    def cam(t,T,p,d): k=ss(0,d,t); a0=A0+9.6*DA; z0=floorz(7)+9.2*H/NS; cam(pol(lerp(1.72,1.66,k),F8+lerp(.74,.80,k),Z8+lerp(.30,.40,k))+hh(T,49,.010),pol(RP,F8+lerp(-.34,-.12,k),Z8+lerp(.02,.32,k)),lerp(33,29,k),3.4,focus=(p['x'],p['y'],p['z']+.4))
def shut(): WARML.data.energy=0; DOOR.rotation_euler=(0,0,0); BBT.color=(1,.36,.05,.45); BBT.location=(-.020,0,0); BLT.data.energy=.5
F8=7*2*PI; OUT=pol(1,AD); LFT=Vector((-math.sin(AD),math.cos(AD),0)); BP=pol(RO-.20,AD,Z8)+Matrix.Rotation(AD,3,'Z')@Vector((-.183,.94,.50))
def door(*x,k=1): st('door8',*x,z=Z8+1.4,k=k,r=3.0); shut()
@shot('05d')
class _:   # not straight, but there
    def setup(): door()
    def bimo(t,T):
        e=seg(t,(0,0),(1.7,.42),(2.3,.44),(4.6,1.0)); A=lerp(F8+.05,F8+AD+.20,e); R_=RP+.16*bump(t,1.7,.7)-.05*bump(t,3.3,.6)+.04*ss(4,5,t); tn=ss(4.4,5.5,t); q=onstairs(A,R_); q['yaw']+=.30*bump(t,1.3,.5)-.32*bump(t,2.6,.6)-(PI/2-.1)*tn; f=FL(T); wall=bump(t,2.0,.55); q.update(pitch=.10+.08*wall,roll=.10*bump(t,1.6,.4)-.08*bump(t,3.2,.5),hp=.26*(1-tn)-.32*tn,hr=.10*vn(T,70,.7),worry=.95-.35*tn,eye=.62+.25*tn,glow=f,cells=.4*f,wob=.10*vn(T,71,3),key=.85,aL=(.1,.12,-.3),aR=(.15,.12,-.3),ikR=(pol(RO-.06,A+.10,Z8+.40),wall)); return q
    def cam(t,T,p,d): k=ss(0,d,t); f=Vector((p['x'],p['y'],Z8+.4)); cam(pol(lerp(.72,.92,k),AD+PI+lerp(.72,-.05,k),Z8+lerp(.80,.92,k))+hh(T,51,.010),pol(RP+.32,AD+lerp(-.28,.12,k),Z8+lerp(.52,.78,k)),lerp(26,29,k),4,focus=f)
def atbell(T,reach,**k):
    q=BP-OUT*.335+LFT*(.29*RS); f=FL(T); tr=.010*(1-.6*reach); w=BP-OUT*(.112-.020*k.pop('press',0))+Vector((vn(T,90,6)*tr,vn(T,91,6)*tr,vn(T,92,7)*tr-.17*(1-reach)))-OUT*.10*(1-reach)
    d=dict(x=q.x,y=q.y,z=Z8,yaw=AD,worry=.8,eye=.74,glow=f,cells=.35*f,aL=(0,.15,-.3),aR=(.2,.12,-.5),ikR=(w,ss(.0,.6,reach)),aim=BP+Vector((0,0,0)),point=1,key=.9,pitch=.05); d.update(k); return d
# ================= 6. the door =================
@shot('06a')
class _:
    def setup(): door()
    def bimo(t,T): r=seg(t,(.7,0),(2.2,.55),(2.9,.42),(4.6,.80)); return atbell(T,r,hp=-.16-.05*bump(t,2.0,.5),hy=-.18*ss(.5,1.2,t),pitch=.04+.06*ss(3,4.6,t),hr=.06*vn(T,70,.7))
    def cam(t,T,p,d): k=ss(0,d,t); cam(BP-OUT*lerp(.50,.38,k)-LFT*lerp(1.55,1.18,k)+Vector((0,0,lerp(.22,.14,k)))+hh(T,53,.007),BP-OUT*lerp(.34,.26,k)+Vector((0,0,lerp(-.02,0,k))),32,2.8,focus=BP-OUT*.2)
PRS=160.15
@shot('06b')
class _:
    def setup(): door(k=.75)
    def bimo(t,T): pr=ss(PRS-.14,PRS+.02,T)-ss(PRS+.35,PRS+.7,T); r=seg(T,(157,.86),(158.4,.95),(158.9,.90),(PRS-.15,1.0),(PRS+.5,1),(PRS+1.5,.75)); return atbell(T,r,press=pr,eye=.6,key=.85)
    def cam(t,T,p,d): pr=ss(PRS-.03,PRS+.05,T)-ss(PRS+.35,PRS+.5,T); BBT.location=(-.020+.010*pr,0,0); BBT.color=(1,.36,.05,.45+.6*pr); BLT.data.energy=.45+1.4*pr; k=ss(0,d,t); cam(BP-OUT*lerp(.42,.34,k)-LFT*lerp(.40,.31,k)+Vector((0,0,lerp(.10,.075,k)))+hh(T,55,.004),BP-OUT*.035+Vector((0,0,-.008)),lerp(44,49,k),2.8,focus=BP-OUT*.02)
Q6=BP-OUT*.60-LFT*.62
def dooropen(T): return ss(164.7,166.6,T)
def sari6(T):
    q0=pol(RO+.95,AD+.03,Z8); o=ss(171.8,176.9,T); q=q0-OUT*(.30*ss(165.4,166.6,T)+.58*ss(176.0,177.3,T)); hd=ss(176.6,177.5,T); f=Vector((Q6.x,Q6.y,Z8+.50)); lat=LFT*.0
    sari(T,q.x,q.y,Z8+.75-.30*hd,AD+PI+.12-.30*hd,bow=.10*ss(166.4,167.2,T)+.42*hd,hy=-.30*hd+.10*bump(T,168.5,.6),hp=.26*ss(165.8,166.4,T)+.06*bump(T,168.2,.3),hr=.12*bump(T,168.6,.6)+.10*bump(T,177.0,.6),eyes=0 if 166.0<T<167.2 else 1,brow=1.0*bump(T,167.9,.8)-.9*ss(175.6,176.2,T),
        R_=((.5+.9*bump(T,167.9,.7),.12+.25*bump(T,167.9,.7),1.1),(f+LFT*.22+OUT*.05,hd)),L_=((.45+.8*bump(T,168.1,.7),.12+.25*bump(T,168.1,.7),1.1),(f-LFT*.22+OUT*.05,hd)))
@shot('06c')
class _:   # the door opens; he turns round to show the parcel, proud and nearly empty
    def setup(): door('nenek')
    def bimo(t,T):
        f=FL(T); tidy=ss(163.0,163.3,T)-ss(164.2,164.6,T); see=ss(165.0,165.7,T); turn=ss(168.6,170.4,T); br=ss(169.9,170.3,T)-ss(171.2,171.6,T); h0=BP-OUT*.40+LFT*0; q=h0.lerp(Q6,ss(162.6,163.8,T)); cp=Vector((Q6.x,Q6.y,Z8))
        return dict(x=q.x,y=q.y,z=Z8,yaw=AD-.05+(PI-.55)*turn,pitch=.05-.08*tidy-.06*br+.07*ss(171.2,172,T),hp=-.10-.42*see*(1-turn)-.10*br+.12*ss(171.3,172,T),hy=.95*turn*(1-ss(170.9,171.6,T)),hr=.05*vn(T,70,.7)+.12*br,worry=.8-.55*see,eye=.74+.15*see,mode='happy' if 169.8<T<171.2 else 'open',glow=f,cells=.35*f,aR=(.2+1.5*tidy,.12+.15*tidy,-.5-1.1*tidy),aL=(.1-1.1*br,.15+.55*br,-.35),ikR=None,key=.75,rim=.7)
    def cam(t,T,p,d):
        op=dooropen(T); DOOR.rotation_euler=(0,0,-1.45*op); WARML.data.energy=230*op; sari6(T); k=ss(163.5,167,T); k2=ss(168.5,171.5,T); c=Vector((Q6.x,Q6.y,Z8)); cam((c-OUT*lerp(1.25,1.45,k)-LFT*lerp(.70,.55,k)+Vector((0,0,lerp(.86,.84,k)))).lerp(c-OUT*1.42-LFT*.10+Vector((0,0,.74)),k2)+hh(T,57,.008),(c+OUT*lerp(.20,.45,k)+LFT*lerp(.12,.05,k)+Vector((0,0,lerp(.50,.72,k)))).lerp(c+OUT*.30+Vector((0,0,.70)),k2),lerp(27,24,k),3.8,focus=c+Vector((0,0,.55)))
@shot('06d')
class _:   # zero percent
    def setup(): door('nenek')
    def bimo(t,T):
        off=ss(174.1,175.5,T); f=FL(T,2,8); sm=172.5<T<173.6; hd=ss(177.0,177.6,T); return dict(x=Q6.x,y=Q6.y,z=Z8,yaw=AD+PI-.60,pitch=.06+.10*off-.05*hd,hp=.02+.46*off-.24*hd,hr=.05*vn(T,70,.7)*(1-off)+.13*off-.08*hd,hy=.0,worry=.55,eye=lerp(.85,.05,off),mode='happy' if sm else 'open',glow=(1-off)*f if T<175.5 else 0,cells=.35*f*(1-off),ant=1-off,aL=(.1*(1-off),.12,-.3+.22*off),aR=(.1*(1-off),.12,-.3+.22*off),key=.62,rim=.7,blink=1-bump(T,173.9,.10))
    def cam(t,T,p,d): DOOR.rotation_euler=(0,0,-1.45); dk=1-.55*ss(178.2,180,T); WARML.data.energy=230*dk; near(Z8+1.4,dk,3); sari6(T); k=ss(0,5.0,t); c=Vector((Q6.x,Q6.y,Z8)); cam(c-OUT*lerp(1.36,1.12,k)+LFT*lerp(-.02,.10,k)+Vector((0,0,lerp(.68,.60,k)))+hh(T,59,.006),c+OUT*.12+Vector((0,0,lerp(.60,.62,k))),lerp(28,32,k),2.8,focus=c+Vector((0,0,.5)))
# ================= 7. home =================
RT=Vector((300,-.32,.757)); PLS=RT+Vector((.185,.058,.188))
RML=[o for o in COLL['room'].objects if o.type=='LIGHT']
for o in RML: o['e']=o.data.energy
def room(*x): show('room','robot','nenek','fw','stars',*x); world((.03,.03,.06),1); base(); [setattr(o.data,'energy',o['e']) for o in RML]
_cab0=[tuple(p_.co)[:3] for p_ in CAB.data.splines[0].points]
def plug(T):
    k=ss(181.0,182.1,T); far=Vector((.33,-.05,1.02)); tip=Vector((.185,-.262,.945)); q=far.lerp(tip,k); pts=[_cab0[0],_cab0[1],_cab0[2],(-.02,.40,.772),(.33,.24,.79),(q.x+.13,q.y+.06,q.z-.055),(q.x+.04,q.y,q.z-.012)]
    for a,b in zip(CAB.data.splines[0].points,pts): a.co=(*b,1)
    PLG.location=q; return Vector((300,0,0))+q,k
def box7(T):
    o=ss(195.3,196.6,T)
    for i,(e,rz) in enumerate(FLP): oi=ss(195.3+.12*i,196.5+.12*i,T); e.rotation_euler=(0,lerp(-3.05+.02*i,.42+.10*i,oi),rz); 
    BAT.location=(-.02,-.09,.02+.10*ss(196.2,197.6,T)); PLT.scale=NOTE.scale=(1,1,1) if T>197.2 else (.001,)*3
def b7(**k):
    q=dict(x=RT.x,y=RT.y,z=RT.z,yaw=.10,box=0,key=.55,rim=.5,cc=(.15,1,.35),worry=0); q.update(k); return q
def room7(T,k=1):
    e,c=fire(T,F7,ROOMW); l=FWL[0]; l.location=(298.3,-1.1,1.9); l.rotation_euler=(Vector((300,-.2,1.0))-l.location).to_track_quat('-Z','Y').to_euler(); l.data.energy=26*e*k; l.data.color=tuple(.3+.7*x for x in c); box7(T)
@shot('07a')
class _:   # the charger; the eyes boot
    def setup(): room()
    def bimo(t,T):
        on=T>182.25; bt=ss(185.9,186.5,T); fl=0 if T<184.95 else (cl(.25+.8*vn(T,95,9)) if T<186 else 1); return b7(hp=lerp(.44,-.04,ss(185.6,186.9,T)),hy=.55*ss(186.9,187.4,T),hr=.12*(1-bt)+.05*bump(T,187.4,.4),pitch=.10*(1-bt),glow=fl,eye=lerp(.07,1,bt),blink=1-bump(T,186.75,.07)-bump(T,187.1,.06),cells=0 if not on else .2+2.2*ss(182.4,188,T)+.25*vn(T,96,2),ant=on*.8,aL=(0,.12,-.10-.25*bt),aR=(0,.12,-.10-.25*bt),worry=.5*(1-ss(187,187.6,T)),txt='?' if 187.45<T<187.95 else None)
    def cam(t,T,p,d):
        room7(T); w,k=plug(T); rel=ss(182.4,183.2,T); sari(T,299.42,.36,.80,-.62,bow=.24-.10*rel,hp=.24-.04*rel,hy=-.18-.05*rel,hr=.06*vn(T,38,.5),eyes=1 if T<186.6 else 0,brow=-.4*(1-rel),L_=((.7,.12,1.0),(w+Vector((.045,.035,.02)),1-rel)),R_=((.75,.05,.9),(RT+Vector((-.05,.13,.62)),ss(183.2,184.2,T))))
        k1=ss(180,182.6,T); k2=ss(182.5,184.6,T); cam(Vector((lerp(301.10,301.05,k1),lerp(-.78,-.70,k1),lerp(1.12,1.08,k1))).lerp(Vector((301.80,-.72,1.30)),k2)+hh(T,61,.006),Vector((300.10,-.22,.96)).lerp(Vector((299.85,.02,1.13)),k2),lerp(38,33,k2),lerp(2.6,4,k2),focus=Vector((300.15,-.25,.97)).lerp(Vector((300.1,-.3,1.1)),k2))
@shot('07b')
class _:   # midnight; "now you may open it"
    def setup(): room()
    def bimo(t,T):
        st_=bump(T,188.25,.12); lk=ss(188.6,189.0,T)-ss(189.5,190,T); hap=191.9<T<193.2; bx=ss(194.6,195.3,T); pk=ss(196.6,197.3,T); return b7(hy=lerp(.55-1.9*lk,.80,bx),hp=-.10*lk+.05*bump(T,190.6,.4)+.28*bx+.10*pk,hr=.12*bump(T,192.5,.4)-.10*bump(T,196.2,.4),pitch=.06*bx+.08*pk-.06*st_,wide=1+.45*st_+.30*pk,mode='happy' if hap else 'open',cells=2.6+1.2*ss(188,198,T),aL=(.15+.75*bump(T,192.4,.4)+.4*pk,.2+.4*bump(T,192.4,.4),-.4-.3*pk),aR=(.15+.75*bump(T,192.4,.4),.2+.4*bump(T,192.4,.4),-.4))
    def cam(t,T,p,d):
        room7(T); plug(T); o=ss(194.4,195.3,T); q=ss(196.9,197.6,T); B=Vector((300.18,.56,1.02)); sari(T,299.45,lerp(.38,.50,o),.80,lerp(-.45,-.18,o),bow=.05+.13*o,hy=lerp(-.30,.10,o)-.45*q,hp=.10+.18*o,hr=.08*vn(T,38,.5)+.06*bump(T,190.5,.5),eyes=0 if 189.6<T<193.0 else 1,brow=.8*bump(T,189.6,.5)+.7*bump(T,193.9,.5),R_=((.8,.05,.9),(B+Vector((-.03,-.20+.0,.02+.10*bump(T,195.9,.5))),o*(1-q))),L_=((.8+.5*bump(T,190.2,.6),.15+.2*bump(T,190.2,.6),1.0),(B+Vector((-.03,.22,.02+.10*bump(T,195.9,.5))),o*(1-q))))
        k1=ss(188,193.5,T); k2=ss(194.0,196.0,T); cam(Vector((lerp(301.86,301.74,k1),lerp(-.60,-.42,k1),lerp(1.32,1.30,k1))).lerp(Vector((301.48,.46,1.60)),k2)+hh(T,63,.007),Vector((299.85,lerp(-.05,.03,k1),1.15)).lerp(Vector((300.02,.22,1.03)),k2),lerp(33,29,k2),4,focus=(300.1,.0,1.05))
@shot('07c')
class _:   # it was for him
    def setup(): room()
    def bimo(t,T):
        me=ss(198.8,199.3,T)-ss(200.6,201.1,T); up=ss(199.4,199.9,T); hrt=T>205.15; hb=back(205.15,205.55,T) if hrt else 0; sg=ss(205.8,207,T); return b7(hy=lerp(.80,.62,up),hp=.30*(1-up)-.22*up*(1-sg)+.10*sg,hr=.16*bump(T,199.3,.4)+.13*sg,pitch=.10*(1-up)-.03*bump(T,205.4,.2)+.05*sg,worry=.55*ss(202.3,203.2,T)*(1-hrt),wide=1+.30*bump(T,200.6,.6)+.25*bump(T,204.2,.6),blink=1-bump(T,201.7,.05)-bump(T,202.0,.05)-bump(T,205.02,.09),mode='heart' if hrt else 'open',heart=max(0,hb)*(1+.06*max(0,math.sin((T-205.6)*6))*math.exp(-max(0,T-205.6)*.5)),txt='?' if 199.35<T<199.75 else None,cells=4.0+.6*ss(198,207,T),ikL=None,ikR=(RT+Vector((.19,-.02,.36)),me),point=me,aL=(.35*(1-sg),.18,-.55+.3*sg),aR=(.15,.18,-.4+.2*sg))
    def cam(t,T,p,d):
        room7(T); plug(T); k=ss(198,206,T); sari(T,299.46,.42,.80,-.62,bow=.10,hy=-.28,hp=.10+.06*bump(T,200.2,.3)+.05*bump(T,203.6,.3),hr=.09*bump(T,203.2,.7)+.06*vn(T,38,.5),eyes=0 if T>204.6 or 199.2<T<200.6 else 1,brow=.9*bump(T,203.0,.6),R_=((.75,.05,.9),(RT+Vector((-.06,.16,.66)),ss(204.2,205.4,T))),L_=((.7+.45*bump(T,200.8,.6),.12+.1*bump(T,200.8,.6),.95),None)); cam(Vector((lerp(301.60,301.28,k),lerp(-.34,-.52,k),lerp(1.32,1.26,k)))+hh(T,65,.006),(lerp(299.9,299.95,k),lerp(.05,-.12,k),lerp(1.13,1.21,k)),lerp(32,34,k),3,focus=(300.12,-.3,1.18))
@shot('07d')
class _:   # the two of them at the window
    def setup(): room()
    def bimo(t,T): ln=ss(211.4,212.8,T); return dict(b7(),x=299.80,y=-.72,yaw=PI-.05,hy=-.75*(ss(209.2,209.9,T)-ss(211.6,212.4,T)),hp=-.18+.05*ln,hr=.30*ln,roll=.07*ln,mode='heart' if T<210.2 else 'happy',heart=1,cells=5,aL=(.05,.12,-.3),aR=(.05,.12,-.3),ikL=None,key=.5,rim=.9)
    def cam(t,T,p,d):
        room7(T,2.6); [setattr(o.data,'energy',o['e']*.42) for o in RML]; box7(T); PLG.location=(-.10,-.60,-3)
        for a in CAB.data.splines[0].points: a.co=(0,0,-20,1)
        ln=ss(211.2,212.6,T); sari(T,299.22,-.22,.80,PI+.06,bow=.0,hy=.75*(ss(208.5,209.2,T)-ss(211.4,212.4,T)),hp=-.12+.20*bump(T,210,.7),hr=-.10*ln,eyes=0 if T>211.4 else 1,L_=((.35,.55,.6),(Vector((299.74,-.60,1.12)),ss(209.8,211.0,T))),R_=((.2,.1,.4),None)); k=ss(0,d,t); cam(Vector((lerp(301.45,301.85,k),lerp(.05,.22,k),lerp(1.46,1.52,k)))+hh(T,67,.006),(lerp(298.4,298.3,k),lerp(-.78,-.76,k),lerp(1.40,1.44,k)),lerp(31,28,k),4.5,focus=(299.6,-.6,1.2))
def play(name):
    """-> (list of poses, draw(i))"""
    s=SH[name]; a,b=[(x,y) for n,x,y in SHOTS if n==name][0]; P=bake(lambda t: s.bimo(max(t,-.5),a+t),b-a,a,seed=list(SH).index(name))
    for q in P: q['zs']=q['z'] 
    if 'A' in P[0]: zz=np.convolve(np.pad([q['z'] for q in P],12,'edge'),np.hanning(25)/np.hanning(25).sum(),'valid'); [q.__setitem__('zs',float(z)) for q,z in zip(P,zz)]
    def draw(i): T=a+i/FPS; apply(P[i],T); s.cam(i/FPS,T,P[i],b-a)
    return P,s.setup,draw,a,b
