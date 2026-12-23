from world2 import *
import shots2 as _s2
from shots2 import *
SH.clear(); BLUR=('01e','02b','02c','02e')
# ---------- helpers ----------
def quiet():
    base(); steam(0,(0,0,0),0); box2((0,0,-90)); lantern(None,0); paws(None); C.location=(0,0,-90); MUG.location=(0,0,-90); LNL.data.energy=0; CL3.data.energy=0; ACL.data.energy=13; LGL.color=(1,1,1,0)
_g=random.Random(31); F9=[]; _t=.6
while _t<60: F9.append((_t,_g.uniform(-4.1,-1.3),_g.uniform(1.0,2.7),_g.uniform(.6,1.0),_g.randrange(6))); _t+=_g.uniform(1.6,4.2)
FAR=[]; _t=51.0
while _t<149: FAR.append((_t,_g.uniform(-20,20),_g.uniform(9,17),_g.uniform(2.2,4.0),_g.randrange(6))); _t+=_g.uniform(.7,2.4)
def farfire(T,cx=560,flip=0):
    e,c=fire(T,FAR,(lambda y,z:(cx,y,z)) if not flip else (lambda y,z:(445,y,z)))
    for o in FW: o.color=(*tuple(o.color)[:3],o.color[3]*.50)
def carry(p,T,w=(1,1),dx=0,dz=0,ry=0,lift=0,tilt=0,glow=.25,box=1):
    """the box in his arms: the hands follow its sides, whatever the body does"""
    M=mrob(); o=Vector((.45+dx,0,.10+dz)); m3=(M.to_3x3().normalized()@Matrix.Rotation(ry,3,'Y'))
    if box: box2(M@o,m3.to_euler(),lift,tilt,glow)
    for i,s in enumerate((-1,1)):
        if w[i]>0: arm(i,(p['aR'],p['aL'])[i],(M@(o+Vector((.02,s*.205,.13))),w[i]))
def capgrip(p,w):   # right hand on the cap
    if w>0: M=mrob()@Matrix.LocRotScale(RH.location,RH.rotation_euler,None); arm(0,p['aR'],(M@Vector((.10,-.20,.50)),w))
GUST=lambda T,c,w,a: a*math.exp(-((T-c)/w)**2) if T<c else a*math.exp(-((T-c)/(w*2.2))**2)
# ================= 1. the living room =================
PIN=Vector((.185,-.262,.945))
def cable(q):
    pts=[_s2._cab0[0],_s2._cab0[1],_s2._cab0[2],(-.02,.40,.772),(.33,.24,.79),(q.x+.13,q.y+.06,max(.775,q.z-.055)),(q.x+.04,q.y,q.z-.012)]
    for a,b in zip(CAB.data.splines[0].points,pts): a.co=(*b,1)
    PLG.location=q
def rm(T):
    e,c=fire(T,F9,ROOMW); l=FWL[0]; l.location=(298.3,-1.1,1.9); l.rotation_euler=(Vector((300,-.2,1.0))-l.location).to_track_quat('-Z','Y').to_euler(); l.data.energy=18*e; l.data.color=tuple(.3+.7*x for x in c)
    for i,(o,rz) in enumerate(FLP): o.rotation_euler=(0,.42+.10*i,rz)
    BAT.location=(-.02,-.09,.12); PLT.scale=NOTE.scale=(1,1,1)
def room2(): room('raka') if 0 else room(); COLL['raka'].hide_render=True; COLL['lb'].hide_render=False; COLL['steam'].hide_render=False; quiet()
def plughand(T): return PIN.lerp(Vector((.40,-.36,.93)),1-ss(1.1,2.2,T))
@shot('01a')
class _:   # click. bliss.
    def setup(): room2()
    def bimo(t,T):
        on=T>2.25; bl=ss(3.0,3.8,t); q=plughand(T); return b7(yaw=.10,cells=1.2 if not on else 1.2+.9*ss(2.3,8,T),hp=.34*(1-ss(2.3,3.1,t))-.16*bl+.07*ss(6,7.5,t),hy=-.22*(1-ss(2.3,3.0,t))+.10*vn(T,4,.3)*bl,hr=.13*bl*ss(4.4,6,t),pitch=.07*(1-ss(2.4,3.2,t))-.05*bl,eye=.75+.25*bump(t,2.4,.3)-.0*bl,wide=1+.25*bump(t,2.42,.22),mode='happy' if t>3.15 else 'open',worry=.35*(1-ss(2.3,2.6,t)),ant=.3+.6*on,point=0,ikR=(Vector((300,0,0))+q+Vector((.045,-.02,.0)),1-ss(2.9,3.7,t)),aR=(.05,.15,-.35),aL=(.12*(1-bl),.14,-.45+.25*bl))
    def cam(t,T,p,d):
        rm(T); cable(plughand(T)); k=ss(0,2.4,t); k2=ss(2.5,4.4,t); sari(T,299.44,.62,.80,-.55,bow=.04,hy=-.30,hp=.10,hr=.06*vn(T,38,.5),eyes=0 if 3.6<T<7 else 1)
        cam(Vector((lerp(301.02,300.96,k),lerp(-.84,-.78,k),lerp(1.14,1.10,k))).lerp(Vector((301.42,-.66,1.32)),k2)+hh(T,71,.005),Vector((300.12,-.30,.98)).lerp(Vector((300.0,-.18,1.24)),k2),lerp(38,36,k2),lerp(2.4,3,k2),focus=Vector((300.18,-.28,.97)).lerp(Vector((300.12,-.32,1.25)),k2))
@shot('01b')
class _:   # the bell
    def setup(): room2()
    def bimo(t,T):
        b=T-8.75; hit=ss(0,.10,b); lk=ss(.95,1.35,b)-ss(2.7,3.2,b); cb=ss(2.75,3.3,b); return b7(yaw=.10,cells=2.1+.2*t/6,ant=.9,hp=-.09*(1-hit)-.12*bump(b,.14,.12)+.02+.34*cb,hr=.13*(1-hit)+.12*bump(b,3.9,.5),hy=1.05*lk-.10*cb,mode='happy' if b<.02 else 'open',wide=1+.45*hit*(1-ss(.8,1.5,b)),worry=.85*ss(1.6,2.4,b),eye=1-.25*ss(3.2,4,b),blink=1-bump(b,.62,.05)-bump(b,2.55,.06)-bump(b,4.6,.12),pitch=-.05+.07*bump(b,.12,.1)*-1+.08*cb,aL=(0,.14,-.20),aR=(.05,.15,-.35))
    def cam(t,T,p,d):
        rm(T); cable(PIN); b=T-8.75; go=ss(1.9,4.3,b); x=299.44; y=lerp(.62,3.4,go**1.3); st=go*(1-go)*4; sari(T,x,y,.80+.014*st*vn(T,74,3.4),lerp(-.55,PI/2,ss(1.5,2.3,b)),bow=.04+.06*st,hy=1.15*ss(.3,.75,b)*(1-ss(1.5,2.3,b)),hp=.03,hr=.035*st*vn(T,75,3.2),eyes=1,brow=.9*bump(b,.7,.5))
        k=ss(0,d,t); cam(Vector((301.62,lerp(-.60,-.54,k),1.32))+hh(T,71,.006),(lerp(299.95,299.9,k),lerp(-.08,.02,k),1.20),lerp(35,33,k),3.4,focus=(300.12,-.32,1.25))
LBH=Vector((299.93,.36,1.12))
def sari_box(T):
    """she comes back with the box; an awkward grin; then points at the roof"""
    inn=1-(1-cl((T-14.5)/1.9))**2; y=lerp(3.0,.52,inn); st=4*inn*(1-inn); push=ss(18.9,19.7,T); up=ss(21.0,21.5,T)-ss(22.7,23.3,T); gone=ss(37.7,38.6,T); sh=.10*bump(T,19.9,.35)
    bx=Vector((299.78+.13*push,y-.10-.05*push,.985+.012*st*vn(T,74,3.4)+.02*sh)); sari(T,299.40+.05*push,y,.80+.014*st*vn(T,74,3.4),lerp(-PI/2-.1,-.42,ss(15.5,16.5,T)),bow=.06+.10*push,hy=-.30*ss(16.2,17,T)+.12*vn(T,76,.4),hp=.12-.20*up,hr=.16*ss(17.6,18.6,T)-.10*bump(T,20.3,.4)+.03*st,eyes=0 if 19.4<T<20.9 or 23.6<T<25.6 else 1,brow=1.0*ss(16.8,17.4,T)*(1-ss(25,26,T)),
        R_=((.6,.1,.9),(bx+Vector((-.02,-.135,.07)),1-gone)),L_=((.6+1.9*up,.1+.15*up,.9-.55*up),(bx+Vector((-.02,.135,.07)),(1-up)*(1-gone))))
    return bx
@shot('01c')
class _:   # "one more..."
    def setup(): room2()
    def bimo(t,T): see=ss(16.6,17.2,T); fall=ss(19.6,21.0,T); dn=ss(23.2,24.2,T); return b7(yaw=.10,cells=2.4,ant=.9,hy=lerp(.95,.72,see),hp=.02-.10*bump(T,17.4,.4)-.16*(ss(21.3,21.8,T)-ss(22.8,23.3,T))+.20*dn,hr=.10*bump(T,18.6,.6),worry=.4+.55*fall,wide=1+.35*bump(T,17.3,.4)+.25*bump(T,21.6,.4),eye=1-.2*dn,txt='?' if 16.5<T<16.95 else None,aL=(.05,.14,-.3),aR=(.05,.15,-.35),pitch=.05*dn)
    def cam(t,T,p,d):
        rm(T); cable(PIN); bx=sari_box(T); box2(bx,(0,0,-.42),glow=.30); k=ss(1.2,7,t); cam(Vector((lerp(301.88,301.66,k),lerp(-.46,-.30,k),lerp(1.34,1.33,k)))+hh(T,72,.006),(299.88,lerp(.06,.10,k),lerp(1.20,1.24,k)),lerp(32,34,k),4.2,focus=(300.0,.1,1.25))
@shot('01d')
class _:   # box, cable, box. A huff. Unplugs. Fine.
    def setup(): room2()
    def bimo(t,T):
        lb=ss(26.3,26.8,T)-ss(28.3,28.7,T)+ss(29.6,29.95,T)-ss(31.8,32.2,T)+ss(34.6,35.1,T); lc=ss(28.4,28.8,T)-ss(29.55,29.9,T)+ss(32.0,32.4,T)-ss(34.4,34.9,T); hf=bump(T,30.95,.16); up=ss(30.4,30.75,T)-ss(30.8,30.95,T); ang=ss(30.2,30.5,T)*(1-ss(34.8,35.8,T)); pl=ss(32.7,33.3,T)-ss(34.4,35.0,T); sg=ss(35.9,36.6,T); tk=ss(37.0,37.9,T); nod=bump(T,38.35,.16)
        return b7(yaw=.10+.18*tk,cells=2.6,ant=.9*(T<33.75)+.35,hy=.62*lb-.30*lc,ly=-.018*lc,lx=.030*lb-.012*lc,hp=.10*lb+.34*lc-.20*up+.26*hf+.10*sg*(1-tk)+.22*nod,hr=.08*vn(T,77,.6)*ang,pitch=-.09*up+.15*hf+.05*lc+.06*tk,worry=lerp(.55,-1,ang)*(1-ss(36.4,37.2,T))+.12,eye=1-.38*ang-.12*sg,blink=1-bump(T,29.2,.06)-bump(T,31.45,.09)-bump(T,36.3,.17),wide=1,aL=(.08+.35*hf,.16+.2*hf,-.35),aR=(.05+.35*hf,.16+.2*hf,-.35),ikR=(Vector((300,0,0))+cq(T)+Vector((.045,-.02,0)),pl))
    def cam(t,T,p,d):
        rm(T); cable(cq(T)); huff(T,30.9); bx=sari_box(T); tk=ss(37.0,37.8,T)
        if tk<.02: box2(bx,(0,0,-.42),glow=.30)
        else:
            M=mrob(); q=M@Vector((.45,0,.10)); box2(bx.lerp(q,ss(37.7,38.7,T)),(0,0,lerp(-.42,p['yaw'],ss(37.7,38.7,T))),glow=.30)
            for i,s in enumerate((-1,1)): arm(i,(p['aR'],p['aL'])[i],(LB.location+Matrix.Rotation(LB.rotation_euler.z,3,'Z')@Vector((.01,s*.133,.085)),tk))
        k=ss(26,30,T); k2=ss(36.2,38.2,T); cam(Vector((lerp(301.32,301.22,k),lerp(-.52,-.46,k),1.32)).lerp(Vector((301.66,-.34,1.33)),k2)+hh(T,73,.005),Vector((300.04,-.20,1.21)).lerp(Vector((299.92,.02,1.20)),k2),lerp(39,34,k2),2.8,focus=(300.13,-.30,1.25))
def cq(T):   # the plug lets go with a little pop
    k=ss(33.7,33.95,T); a=PIN.lerp(Vector((.31,-.33,.93)),k); return a.lerp(Vector((.36,-.42,.785)),ss(34.2,34.75,T))
# ================= the hallway =================
def halls(): show('hall','robot','lb','rain'); world((.012,.018,.055),1); quiet(); HDR.rotation_euler=(0,0,0)
def hx(T): return 400.6+(.85*(T-39)+.22*vn(T,78,.5)-.30*GUST(T,42.9,.45,1)*1.0 if T<46 else 5.55+.62*(T-46))
def hgust(T): return cl(.30+.10*(T-39)+.55*GUST(T,42.6,.5,1)+.12*vn(T,79,1.1),0,1.35)
@shot('01e')
class _:   # the wind comes to meet him
    def setup(): halls()
    def bimo(t,T): w=hgust(T); g=GUST(T,42.6,.45,1); return dict(x=hx(T),y=.10*vn(T,9,.4),yaw=.06*vn(T,10,.5),pitch=.08+.16*w,hp=-.04+.12*w,hr=.06*vn(T,80,1.2)*w,hy=.12*vn(T,81,.7),worry=lerp(-.55,.8,ss(41.8,42.6,T)),eye=.80-.30*g,mode='squint' if 42.55<T<43.5 else 'open',wind=2.6*w,cells=2.6,box=0,aL=(.6,.1,-.8),aR=(.6,.1,-.8),cc=(.15,1,.35),key=.8)
    def cam(t,T,p,d):
        w=hgust(T); hall(T,w); carry(p,T,(1-ss(41.9,42.3,T),1),lift=.004*max(0,vn(T,82,6))*w,tilt=.05*max(0,vn(T,83,5))*w); capgrip(p,ss(42.05,42.5,T)); CAP.rotation_euler.y-=.16*ss(41.2,42.2,T)*(1-ss(42.4,42.7,T)); x=p['x']; k=ss(0,d,t); cam(Vector((x+lerp(1.75,1.40,k),lerp(.42,.30,k),lerp(.50,.58,k)))+hh(T,84,.014),(x-.05,p['y'],lerp(.44,.48,k)),lerp(29,31,k),2.8,focus=(x+.1,p['y'],.52))
@shot('01f')
class _:   # leans on the roof door
    def setup(): halls()
    def bimo(t,T): op=dop(T); bk=bump(T,50.1,.35); x=min(hx(T),408.86+.95*ss(50.9,52.1,T)); return dict(x=x-.16*bk,y=-.02+.05*vn(T,9,.4),yaw=.03,pitch=.12+.18*ss(47.4,48.4,T)*(1-ss(49.2,49.6,T))-.10*bk,hp=.06-.20*ss(49.3,49.8,T),worry=.6,wind=1.2+2.0*op,box=0,cells=2.6,cc=(.15,1,.35),aL=(.6,.1,-.8),aR=(.6,.1,-.8),key=.7)
    def cam(t,T,p,d):
        op=dop(T); w=cl(.55+.75*op+.10*vn(T,79,1.1),0,1.4); hall(T,w); HDR.rotation_euler=(0,0,-1.35*op+.02*vn(T,85,5)*op); carry(p,T,(1,1),lift=.004*max(0,vn(T,82,6))*w); a=ss(47.3,47.9,T)*(1-ss(50.3,50.8,T)); hw=Vector((409.90+.0,-.10,.62)); hw=Vector((409.98,-.54,0))+Matrix.Rotation(HDR.rotation_euler.z,3,'Z')@Vector((-.10,.42,.60)); arm(0,p['aR'],(hw,a)) if a>.3 else None
        drizzle(T,412.6,0,(0,1,0),.9,sx=-2.4); k=ss(0,d,t); cam(Vector((p['x']-lerp(1.85,1.65,k),lerp(-.46,-.36,k),lerp(1.02,.96,k)))+hh(T,86,.012),(p['x']+.9,.06,lerp(.86,.92,k)),lerp(24,27,k),3.6,focus=(p['x'],0,.55))
def dop(T): return .30*ss(48.4,49.2,T)-.12*bump(T,49.35,.12)+.70*ss(49.5,50.6,T)
# ================= 2. the roof =================
def roofs(*x): show('roof','robot','lb','rain','fw','stars',*x); STARS.location=(500,0,14); world((.014,.020,.055),1); quiet(); RHD.rotation_euler=(0,0,-1.2)
CAPW=1
def rw(T): return cl(.45+.18*vn(T,87,.6)+.12*vn(T,88,1.7)+.55*GUST(T,61.7,.55,1)+.65*GUST(T,68.15,.40,1)+.35*GUST(T,75.4,.5,1)-.22*ss(86,90,T)-.15*ss(103,112,T),.05,1.5)
P2=dict(box=0,cells=2.6,cc=(.15,1,.35),aL=(.6,.1,-.8),aR=(.6,.1,-.8),key=1.0,rim=1.1)
@shot('02a')
class _:   # the city, far fireworks, and one small light at the other end
    def setup(): roofs('raka','mug','cat'); C.location=(0,0,-90)
    def bimo(t,T): e=ss(-.8,6.2,t); return dict(P2,x=499.6+2.9*e,y=-.05,yaw=.02,pitch=.05,hp=-.02-.20*ss(2.6,3.4,t)*(1-ss(4.8,5.4,t)),hy=.35*ss(2.8,3.6,t)-.6*ss(4.0,4.8,t),worry=.25,wide=1+.2*ss(2.6,3.4,t),wind=1.6*rw(T))
    def cam(t,T,p,d): w=rw(T); roof(T,w); carry(p,T); farfire(T); raka_scope(T); k=ss(0,d,t); cam(Vector((lerp(499.86,500.05,k),lerp(-1.10,-1.30,k),lerp(1.45,1.72,k)))+hh(T,89,.014),(506.5,lerp(.35,.25,k),lerp(.95,.55,k)),lerp(19,21,k),7,focus=(504,0,.8)); drizzle(T,503.6,-.2,(.4,.9,0),.9,sx=-.9*w,dry=CNP)
def raka_scope(T,**k):   # bent to the eyepiece, back to the door
    yw=.32; raka(T,513.55,.65,SEAT,yw-.55,bow=.30,hp=.10,hy=-.15,eyes=1,R_=((.9,.1,1.1),(Vector((514.05,-.10,1.02)),1)),L_=((.5,.15,1.2),None))
@shot('02b')
class _:   # one wheel in the air
    def setup(): roofs()
    def bimo(t,T):
        u=T-61.75; a=0 if u<0 else (.52*math.exp(-u*.62)*math.cos(u*2.7-.55)+.02 if u<3.6 else 0); a*=ss(0,.35,u)*(1-ss(3.0,3.6,u)); x=502.3+.62*t-.10*ss(3.4,5.5,t); dz=TR*math.sin(abs(a)); return dict(P2,x=x,y=-.35*ss(3.2,4.4,t)+.12*ss(6.8,8.4,t),yaw=-.16*bump(u,.7,.6)+.05*vn(T,10,.5),rx=a,z=0,dz=dz,pitch=.12+.05*vn(T,80,.8),roll=-a*.55,hr=-a*.7,hp=.05-.12*bump(u,.3,.3),hy=.55*bump(u,-.35,.25),worry=lerp(.3,1,ss(-.3,.2,u))*(1-.7*ss(3.4,4,u)),wide=1+.5*ss(0,.25,u)*(1-ss(3,3.8,u)),eye=1-.35*bump(u,4.4,.4),blink=1-bump(u,4.5,.14),wind=1.5*rw(T),aR=(.7+.9*a,1.25,-.2),aL=(.6,.1,-.8))
    def cam(t,T,p,d):
        w=rw(T); roof(T,w); farfire(T); u=T-61.75; wd=ss(.05,.35,u)*(1-ss(3.1,3.7,u)); carry(p,T,(1-wd,1),lift=.006*max(0,vn(T,82,6))*w,tilt=.10*bump(u,.5,.4)); f=Vector((p['x'],p['y'],0)); k=ss(0,d,t); cam(f+Vector((lerp(.75,.95,k),lerp(-2.25,-1.95,k),lerp(.62,.55,k)))+hh(T,90,.018),f+Vector((lerp(.30,.12,k),0,.44)),lerp(30,32,k),3,focus=f+Vector((0,0,.45))); drizzle(T,p['x'],0,(1,0,0),.9,sy=-1.6*w,sx=-.4)
# box flight along the roof
B0=506.25; BE=AX2[0]+500-.215-.125
def bflight(T):
    """-> x, z, yaw, lid lift, lid tilt of the loose box"""
    u=T-68.25
    if T<74.5: x=B0+.95*cl(u/.55)+(BE-.62-B0-.95)*(1-(1-cl((u-.55)/6.6))**1.7) if u>0 else B0
    else: x=lerp(BE-.62*(1-(0)),BE,1-(1-cl((T-74.5)/1.5))**1.6)
    z=max(0,.30*(1-cl(u/.55))+1.25*u*(1-cl(u/.55))) if u<.55 else .035*abs(math.sin((u-.55)*9))*math.exp(-(u-.55)*3.2); ch=1 if u>.5 else 0; op=ss(74.9,76.0,T)*(T<76.12)
    return x,z,.10+1.15*(1-math.exp(-max(0,u)*.55))-.0,(.010*max(0,vn(T,92,5.5))*ch if T<74.5 else .008*max(0,vn(T,92,7)))*(T<76.12)+.050*op,(.14*max(0,vn(T,93,3.7))*ch+.42*op)*(T<76.12)
@shot('02c')
class _:   # the wind takes the box
    def setup(): roofs()
    def bimo(t,T):
        u=T-68.25; x=lerp(505.75+.55*min(T-67,1.35),bflight(T)[0]-.98,ss(.75,2.3,u)); ru=ss(.8,1.4,u); return dict(P2,x=x,y=.02+.05*vn(T,9,.7)*ru,yaw=.05*vn(T,10,.9)*ru,pitch=.10-.24*bump(u,.12,.16)+.24*ru+.05*vn(T,80,2.2)*ru,hp=-.02-.16*ru,hr=.08*vn(T,81,2.3)*ru,worry=1*ss(-.05,.15,u)+.2,wide=1+.55*ss(0,.15,u),txt='!' if .12<u<.5 else None,wind=-.4+1.0*rw(T)*(u<0),aL=(1.45+.35*vn(T,94,3.1),.16+.10*vn(T,95,2.7),-.10) if u>0 else (.6,.1,-.8),aR=(1.45+.35*vn(T,96,2.9),.16+.10*vn(T,97,3.3),-.10) if u>0 else (.6,.1,-.8))
    def cam(t,T,p,d):
        w=rw(T); roof(T,w); farfire(T,flip=1); u=T-68.25; x,z,yw,li,tl=bflight(T)
        if u<0: carry(p,T,lift=.012*ss(-.6,0,u)*(1+vn(T,82,6)),tilt=.18*ss(-.4,0,u))
        else:
            M=mrob(); s=M@Vector((.45,0,.10)); q=Vector((500+(x-500),.02,z)); k=ss(0,.25,u); box2(s.lerp(q,k) if u<.25 else q,(0,.25*math.sin(cl(u/.55)*PI),lerp(p['yaw'],yw,ss(0,1,u))),li,tl)
        k=ss(.9,2.0,t); f=(p['x'] if u<.3 else lerp(p['x'],x,.62)); lead=lerp(p['x']+1.75,max(x,p['x']+.6)+1.05,ss(.1,1.3,u)); cam(Vector((lead,lerp(.62,1.22,ss(.4,4.2,u)),lerp(.52,.26,ss(.1,1.4,u))))+hh(T,98,.018),(lerp(p['x'],x-.55,ss(.1,1.2,u)),.03,lerp(.44,.36,ss(.1,1.2,u))),lerp(31,27,ss(.1,1.5,u)),3.6,focus=(lerp(p['x'],x-.4,ss(.2,1.2,u)),0,.3)); drizzle(T,p['x']+.6,0,(0,1,0),.9,sx=1.6*w)
CPP=Vector((AX2[0]+500-.02,AX2[1],.36+.005)); CYW=PI-.0
def lidp(s,x=None): x=BE if x is None else x; return Vector((x+.045,AX2[1]-.08+s*.055+.0,.212))
def guard(T,pw=1,**k):
    """the cat on the air conditioner, both front paws on the lid"""
    q=dict(hy=0,hp=.10,lid=.40,mouth=0); q.update(k); CB.location=(0,0,0); cat(T*.6,CPP.x,CPP.y,CPP.z,CYW,**q); CB.rotation_euler=(0,.20*pw,0); sl=ss(75.86,76.06,T); al=1-ss(93.0,93.6,T); ar=1-ss(93.7,94.3,T)
    if T<75.6 or T>94.4 or pw<=0: paws(None); return
    up=Vector((-.10,0,.20)); r=lidp(-1).lerp(CPP+Vector((-.19,.06,.05)),1-ar) if T>93 else lidp(-1)+up*(1-sl); l=lidp(1).lerp(CPP+Vector((-.19,-.06,.05)),1-al) if T>93 else lidp(1)+up*(1-sl); paws((l,r))
BY=AX2[1]-.08
@shot('02d')
class _:   # two paws. Whose? His.
    def setup(): roofs('cat')
    def bimo(t,T): return dict(P2,x=505.0,y=3.0,z=0)
    def cam(t,T,p,d):
        w=rw(T); roof(T,w); farfire(T); x,z,yw,li,tl=bflight(T); box2((x,BY,0),(0,0,lerp(1.15,0,ss(74.6,75.9,T))*0+.10*(1-ss(75.4,75.95,T))),li,-tl); up=ss(77.0,78.4,T); guard(T,hy=.12*vn(T,99,.4)*up,hp=.16-.02*up,lid=.10+.50*ss(78.3,79.2,T)*.5+.9*bump(T,80.3,.09)); R.location=(505,3,0)
        sh_=.012*math.exp(-max(0,T-76.06)*7)*(T>76.06); c1=Vector((509.05,-.95,.34)); c2=Vector((508.98,-.62,.66)); cam(c1.lerp(c2,up)+Vector((vn(T,100,14)*sh_,0,vn(T,101,15)*sh_))+hh(T,102,.007),Vector((BE+.02,BY+.02,.17)).lerp(Vector((CPP.x-.10,CPP.y,.67)),up),lerp(38,41,up),2.6,focus=Vector((BE,BY,.2)).lerp(Vector((CPP.x-.10,CPP.y,.70)),up)); drizzle(T,BE-.2,BY,(.6,.8,0),.9,sx=1.4*w)
STOP=BE-.115-.31
def bx(T):   # hard braking: he slides the last metre and a half
    u=cl((T-81.35)/1.75); return STOP-3.3*(1-u)**2.3 if T>=81.35 else STOP-3.3-2.7*(81.35-T)*1.1
@shot('02e')
class _:   # brakes!
    def setup(): roofs('splash','cat')
    def bimo(t,T): b=ss(81.3,81.5,T)*(1-ss(82.9,83.2,T)); sq=T>81.35 and T<83.1; return dict(P2,x=bx(T),y=BY+.05*math.sin((T-81.3)*3.2)*b,yaw=.22*math.sin((T-81.3)*4.0)*b*math.exp(-max(0,T-81.3)*.5),slip=-6*ss(81.35,83.0,T),pitch=.22*(1-ss(81.2,81.5,T))-.30*b+.10*bump(T,83.2,.12),hp=-.04+.10*bump(T,83.3,.14)-.10*ss(83.6,84.2,T),hy=.0,worry=1,wide=1.55-.3*ss(83.6,84.6,T),mode='squint' if 82.45<T<83.35 else 'open',blink=1-bump(T,84.0,.05),wind=-.2,aL=(1.75-1.2*ss(83.5,84.3,T),.55,-.35),aR=(1.75-1.2*ss(83.5,84.3,T),.55,-.35))
    def cam(t,T,p,d):
        w=rw(T); roof(T,w); farfire(T,flip=1); box2((BE,BY,0),(0,0,0)); guard(T,hp=.10,lid=.42)
        for i,o in enumerate(SPL): e=cl((T-81.45-.35*i)/.7); o.location=(p['x']+.12,BY+(-1)**i*.22,-.34*e*e); o.scale=(.62*(1-(1-e)**2)+.001,)*3 if 0<e<1 else (.001,)*3
        k=ss(81,83.2,T); cam(Vector((BE+1.30,BY+1.22,lerp(.94,.90,k)))+hh(T,103,.010),(lerp(508.0,STOP+.12,k),BY+.04,lerp(.46,.50,k)),lerp(31,37,k),3.6,focus=(p['x']+.1,BY,.5)); drizzle(T,p['x'],BY,(0,1,0),.9,sx=1.2*w)
@shot('02f')
class _:   # nose to nose; sorry; "Meong."; the paws lift, one after the other
    def setup(): roofs('cat')
    def bimo(t,T):
        gr=bump(T,87.0,.5); so=ss(90.3,90.9,T)*(1-ss(92.6,93.2,T)); tk=ss(94.4,95.0,T); up=ss(95.0,95.8,T); return dict(P2,x=STOP-.10*ss(86.9,87.3,T)+.09*ss(94.0,94.6,T)-.03*up,y=BY,yaw=0,pitch=-.08*gr+.13*so+.17*(tk-up),hp=-.06-.05*gr+.22*so+.20*(tk-up),hy=.10*bump(T,89,.4),hr=.13*so,worry=.95-.75*ss(94.0,95.4,T),wide=1+.35*gr+.12*so,eye=1-.10*so,mode='happy' if 95.6<T<96.6 else 'open',blink=1-bump(T,88.0,.05)-bump(T,91.8,.10)-bump(T,93.4,.06),wind=.7*rw(T),aL=(.55+.55*so,.10,-.9-.5*so),aR=(.55+.55*so,.10,-.9-.5*so))
    def cam(t,T,p,d):
        w=rw(T); roof(T,w); farfire(T); me=env('cat',T)*(T>91.5); guard(T,hp=.10-.09*me+.10*bump(T,88.9,.5)+.14*(ss(92.9,93.3,T)-ss(94.4,95,T)),hy=-.10*ss(89.6,90.3,T)*(1-ss(91,91.6,T))-.62*ss(95.2,96.1,T),lid=.46+.12*vn(T,104,.5)+.5*bump(T,89.9,.30)-.10*ss(93,94,T),mouth=.8*me)
        tk=ss(94.45,94.95,T); up=ss(95.0,95.8,T); M=mrob(); a=Vector((BE,BY,0)); b=M@Vector((.45,0,.10)); box2(a.lerp(b,up),(0,p['pitch']*up,0),glow=.25+.35*up)
        if tk>0:
            for i,s in enumerate((-1,1)): arm(i,(p['aR'],p['aL'])[i],(LB.matrix_basis@Vector((-.02,s*.134,.085)),tk))
        k=ss(0,d,t)
        if T>89.85: k=ss(89.85,96.5,T); cam(Vector((lerp(510.42,510.36,k),lerp(-1.30,-1.16,k),lerp(.70,.68,k)))+hh(T,108,.007),(lerp(509.66,509.62,k),BY+.02,lerp(.46,.49,k)),lerp(32,35,k),3.2,focus=(509.45,BY,.5)); drizzle(T,509.4,.6,(.6,.8,0),.7,sx=.9*w); return
        cam(Vector((lerp(509.62,509.70,k),lerp(-1.62,-1.36,k),lerp(.60,.62,k)))+hh(T,105,.007),(lerp(509.72,509.78,k),BY,lerp(.44,.47,k)),lerp(33,35,k),3.4,focus=(509.7,BY-.1,.5)); drizzle(T,509.7,0,(1,0,0),.8,sx=.9*w)
def crack(T): return 510.55+.62*(T-96.5)
@shot('02g')
class _:   # a passenger
    def setup(): roofs('cat','raka')
    def bimo(t,T): return dict(P2,x=crack(T)+.03*vn(T,8,.7),y=-.62+.55*ss(1,5.4,t),yaw=.16+.05*vn(T,10,.5),pitch=.03,hp=-.05,hy=1.25*(ss(97.4,97.9,T)-ss(99.3,99.8,T)),hr=.09*bump(T,98.6,.6),worry=.25*(1-ss(98,98.8,T)),mode='happy' if T>99.6 else 'open',wind=.7*rw(T))
    def cam(t,T,p,d):
        w=rw(T); roof(T,w); farfire(T); carry(p,T,glow=.45); M=mrob(); q=M@Vector((-.40,0,.125)); CB.location=(0,0,0); cat(T*.5,q.x,q.y,q.z,p['yaw'],hy=.10*vn(T,106,.5)-.5*bump(T,98.5,.6),hp=.04,lid=.55+.4*ss(100,101,T)); C.rotation_euler=(R.rotation_euler.x+p['roll'],p['pitch'],p['yaw']); paws(None); raka_scope(T); k=ss(0,d,t); f=Vector((p['x'],p['y'],0)); cam(f+Vector((lerp(-1.55,-1.75,k),lerp(-1.25,-1.45,k),lerp(.78,.95,k)))+hh(T,107,.012),f+Vector((lerp(.30,1.1,k),lerp(.05,.25,k),lerp(.50,.72,k))),lerp(32,28,k),4,focus=f+Vector((0,0,.5))); drizzle(T,p['x']-.6,p['y'],(.6,.8,0),.7,sx=.6*w,dry=CNP)
# ================= 3. Pak Raka =================
KX,KY=513.55,.65; BPX,BPY=512.62,.42
def corner(T,puf=1): roof(T,rw(T)); TEL.location=(TX,TY,.98); LN.scale=(1.25,)*3; C2=Vector((500+CR2[0],CR2[1],.345)); return C2
def catsit(T,lid=.6,hy=0,hp=.05): c=Vector((500+CR2[0],CR2[1],.345)); CB.location=(0,0,-.02); cat(T*.5,c.x,c.y,c.z,k_cy,hy=hy,hp=hp,lid=lid); CB.scale=(CB.scale[0]*1.05,CB.scale[1]*1.05,.88); paws(None)
k_cy=PI*.80
MGT=Vector((500+CR1[0]-.08,CR1[1]-.07,.41))
def corners(): roofs('cat','raka','mug','steam')
@shot('03a')
class _:   # someone small says hello
    def setup(): corners()
    def bimo(t,T): e=1-(1-cl(t/1.5))**2; return dict(P2,x=lerp(511.55,BPX-.18,e),y=lerp(-.35,.10,e),yaw=.62*ss(.5,1.6,t),pitch=.02,hp=-.20*ss(1.0,1.6,t),hy=.15,hr=.12*bump(T,103.4,.5),worry=.35*(1-ss(105.6,106.4,T)),wide=1+.15*bump(T,105.6,.6),mode='happy' if T>107.4 else 'open',wind=.4*rw(T))
    def cam(t,T,p,d):
        corner(T); farfire(T); carry(p,T,glow=.5); catsit(T,.55,hy=-.4); MUG.location=MGT; steam(T,MGT+Vector((0,0,.08))); tn=ss(103.9,105.3,T); wk=ss(105.6,106.6,T); st=1-tn; raka(T,KX,KY,SEAT,lerp(-.23,-PI+.62,tn),bow=lerp(.30,.10,tn)+.05*wk,hy=lerp(-.15,0,tn)+.30*bump(T,103.95,.25)+.10*wk,hp=lerp(.10,.24,tn),hr=.05*wk,eyes=1,smile=.9*ss(106.6,107.8,T),brow=1.1*bump(T,105.6,.6)+.35*wk,sad=.45*(1-ss(105,106,T)),R_=((.75,.12,1.05),(Vector((514.05,-.10,1.02)),1-ss(103.7,104.2,T))),L_=((.7,.14,1.1),None))
        k=ss(0,d,t); cam(Vector((lerp(511.30,511.55,k),lerp(-1.25,-1.18,k),lerp(.86,.98,k)))+hh(T,110,.009),(513.15,lerp(.30,.40,k),lerp(.80,.90,k)),lerp(29,33,k),4,focus=(513.3,.45,1.0)); drizzle(T,511.6,-1.2,(.7,.7,0),.6,sx=.4,dry=CNP)
def give(T): return ss(111.7,112.7,T),ss(112.9,113.7,T)
def bimo3(T,**k): return dict(P2,x=BPX,y=BPY,yaw=.10,wind=.3*rw(T),**k)
RKY=PI+.34
LAP=Vector((KX-.24,KY-.02,.555))
def boxpath(T):   # Bimo's arms -> between them -> on Pak Raka's knees
    M=mrob(); a=M@Vector((.45,0,.10)); o,t_=give(T); b=Vector((BPX+.44,BPY+.10,.60)); return a.lerp(b,o).lerp(LAP,t_),o,t_
@shot('03b')
class _:   # "Kirain... udah pada lupa."
    def setup(): corners()
    def bimo(t,T): o,tk=give(T); return bimo3(T,pitch=.10*(o-tk),hp=-.28-.06*o,hy=.10,hr=.13*bump(T,112,.7)+.10*ss(117.4,118.2,T),worry=.2*(1-tk),wide=1+.15*ss(113.8,114.6,T)*(1-ss(117,118,T)),mode='happy' if T>117.7 else 'open',ly=.004)
    def cam(t,T,p,d):
        corner(T); farfire(T); bxp,o,tk=boxpath(T); box2(bxp,(0,0,lerp(p['yaw'],.05,tk)),glow=.5)
        for i,s in enumerate((-1,1)): arm(i,(p['aR'],p['aL'])[i],(LB.matrix_basis@Vector((-.03,s*.134,.07)),1-ss(113.0,113.6,T)))
        catsit(T,.6,hy=-.5+.3*ss(114,115,T)); MUG.location=MGT; steam(T,MGT+Vector((0,0,.08))); lk=ss(114.0,114.5,T)-ss(116.2,116.9,T); sf=ss(116.6,117.6,T); raka(T,KX,KY,SEAT,RKY,bow=.12+.10*(o-tk)+.05*lk,hy=-.10*(1-lk),hp=.16+.10*lk-.08*sf,hr=.08*sf-.05*lk,eyes=1 if T<118.2 else 0,smile=lerp(.45,1,sf),brow=.5+.5*bump(T,113.6,.5),sad=.75*ss(113.8,114.6,T)*(1-.6*sf),R_=((.75,.12,1.1),(LB.matrix_basis@Vector((.03,.136,.075)),ss(112.3,113.0,T))),L_=((.75,.12,1.1),(LB.matrix_basis@Vector((.03,-.136,.075)),ss(112.3,113.0,T))))
        k=ss(113.2,115.2,T); k2=ss(110,113,T); cam(Vector((lerp(512.62,512.72,k2),lerp(-1.30,-1.22,k2),1.02)).lerp(Vector((512.52,-.50,1.10)),k)+hh(T,111,.007),Vector((513.02,.52,.84)).lerp(Vector((513.42,.62,1.00)),k),lerp(30,38,k),3,focus=Vector((513.2,.55,.95)).lerp(Vector((513.38,.62,1.1)),k)); drizzle(T,511.2,-2.2,(.7,.7,0),.5,dry=CNP)
CRL=Vector((500+CR1[0]-.09,CR1[1]-.08,.415))
def lampos(T): u=ss(121.4,122.6,T); return Vector((KX-.24,KY-.02,.60)).lerp(Vector((KX-.42,KY-.05,.86)),u)
@shot('03c')
class _:   # the lantern
    def setup(): corners()
    def bimo(t,T): on=ss(122.2,123.3,T); return bimo3(T,hp=-.18-.10*on,hy=.08,hr=.10*ss(125.4,126.2,T),wide=1+.35*on*(1-ss(125,125.6,T)),mode='happy' if T>125.4 else 'open',pitch=.05*on)
    def cam(t,T,p,d):
        corner(T); farfire(T); op=ss(120.5,121.3,T); out=ss(121.3,122.6,T); on=ss(122.2,123.3,T)*(1+.05*vn(T,112,3)); down=ss(121.2,122,T); lb=LAP.lerp(Vector((KX-.10,KY+.62,.0)),0); box2(lb,(0,0,.05),glow=.5); LID.location=LID.location+Vector((0,.10*op,.10*bump(T,120.9,.4)-.12*op)) ; LID.location=(0,.20*op,.170+.09*math.sin(PI*op)-.13*op); LID.rotation_euler=(1.15*op,0,0); lp=lampos(T); lantern(lp-Vector((0,0,.05)),.06+on,(0,.05*vn(T,113,.8),.05*vn(T,114,.7))); catsit(T,.5-.2*bump(T,123,.8),hy=-.45); MUG.location=MGT; steam(T,MGT+Vector((0,0,.08)))
        hnd=lp+Vector((.0,0,.135)); raka(T,KX,KY,SEAT,RKY+.22,bow=.14,hy=-.05,hp=.30-.12*out,hr=.07*on,eyes=0 if 124.6<T<126.4 else 1,smile=1,brow=.4+.6*bump(T,123,.8),sad=.35,R_=((.7,.12,1.1),(hnd,ss(121.0,121.5,T))),L_=((.7,.12,1.1),(LB.matrix_basis@(Vector((.02,-.14,.09)).lerp(Vector((.0,-.02,.20)),bump(T,120.5,.3))),1)))
        k=ss(0,d,t); cam(Vector((lerp(513.02,513.0,k),lerp(-1.18,-1.02,k),lerp(1.00,1.03,k)))+hh(T,115,.007),(lerp(513.05,513.04,k),.55,lerp(.86,.92,k)),lerp(31,35,k),2.8,focus=(513.05,.45,.95)); drizzle(T,511.0,-2.4,(1,0,0),.5,dry=CNP)
SX,SY=513.62,.02
def seated(T,**k): return dict(P2,x=SX,y=SY,yaw=.04,wind=.3*rw(T),**k)
def bench(T,sip=0,clk=0,look=0,smile=1,eyes=1,pat=0,smo=1):
    """facing the city together: Pak Raka with his cocoa, the lantern in front, the cat curled up"""
    corner(T); CL3.data.energy=17; ACL.data.energy=1.5; farfire(T,flip=1); lantern(Vector((514.22,.42,.012)),1.0+.05*vn(T,112,3),(0,0,.3)); box2((514.02,.78,0),(0,0,.5),glow=.35); hold=Vector((KX+.36,KY-.06,.80)); face_=Vector((KX+.262,KY+.0,.985)); rest_=Vector((500+CR1[0]-.02,CR1[1]-.09,.455)); m=hold.lerp(face_,sip).lerp(rest_,clk); MUG.location=m-Vector((0,0,.04)); MUG.rotation_euler=(0,-.50*ss(.75,1,sip),PI-.5); TEL.location=(TX-.30,-1.75,.98); steam(T,m+Vector((.01,0,.05)),smo*(1-.7*sip)); M=mrob()@Matrix.LocRotScale(RH.location,RH.rotation_euler,None); capt=M@Vector((-.02,.10,.56))
    raka(T,KX,KY,SEAT,.02,bow=.05+.05*sip+.26*clk,hy=-.55*look,hp=.04-.14*sip+.05*clk,hr=-.10*look,eyes=eyes,smile=smile,brow=.3,sad=.25,R_=((.62,.10,.75),(m+Vector((-.03,-.052,.0)),1-ss(0,.18,clk)) if pat<=0 else (capt,pat)),L_=((.62,.10,.75),(m+Vector((-.03,.05,.0)),1-ss(.92,1,clk))))
    CB.location=(0,0,-.03); cat(T*.45,500+CR2[0]+.02,CR2[1],.345,.30,hy=.25,hp=.30,lid=1.0,br=1.6); CB.scale=(CB.scale[0]*1.12,CB.scale[1]*1.12,.74); paws(None)
@shot('03d')
class _:   # cocoa, rain on the tarp, a purr
    def setup(): corners()
    def bimo(t,T): lk=ss(130.2,131,T)-ss(133.6,134.2,T); return seated(T,hy=.62*lk,hp=-.10+.02*lk,hr=.12*ss(134.8,135.6,T)*(1-ss(137,137.8,T)),mode='happy' if 131.1<T<132.8 or T>135.2 else 'open',pitch=.02,eye=.85)
    def cam(t,T,p,d):
        sip=ss(128.6,129.6,T)-ss(131.0,131.8,T); clk=ss(132.0,133.0,T); pat=ss(134.4,135.2,T); bench(T,sip,clk,look=ss(133.4,134.2,T),eyes=0 if 129.3<T<131.1 or T>135.4 else 1,pat=pat); k=ss(0,d,t); cam(Vector((lerp(516.55,516.05,k),lerp(-.55,-.30,k),lerp(1.16,1.02,k)))+hh(T,116,.008),(513.6,lerp(.18,.20,k),lerp(.66,.68,k)),lerp(30,31,k),4.5,focus=(513.7,.2,.75)); drizzle(T,515.6,-.4,(0,1,0),.6,dry=CNP)
@shot('03e')
class _:   # he notices us. A small wave. Hearts. Dark.
    def setup(): corners()
    def bimo(t,T): see=ss(139.0,139.8,T); wv=ss(140.2,140.8,T)*(1-ss(146.6,147.4,T)); h=back(144.5,144.95,T) if T>144.5 else 0; return seated(T,hy=-.06*see,hp=-.10+.05*see-.07*bump(T,140,.3),hr=.13*ss(141.6,142.4,T)*(1-ss(143.4,144.2,T))-.12*ss(144.6,145.4,T),wide=1+.22*bump(T,139.7,.4),mode='heart' if T>144.5 else ('happy' if 140.5<T<144.2 else 'open'),heart=max(0,h)*(1+.05*max(0,math.sin((T-145)*6))*math.exp(-max(0,T-145)*.5)),blink=1-bump(T,139.4,.06)-bump(T,144.4,.10),aR=(.35+2.15*wv,.28+.42*wv,-.55-wv*(.30+.42*math.sin((T-140.4)*7.4*(1-.012*(T-140.4)))*(.8+.2*vn(T,117,1.5)))),aL=(.12,.14,-.35))
    def cam(t,T,p,d): bench(T,0,1,look=.75-.3*ss(141,142,T),eyes=0 if T>143 else 1,pat=1-ss(138.4,139.7,T)); k=ss(0,4.5,t); cam(Vector((lerp(515.62,515.02,k),lerp(-.34,-.20,k),lerp(.86,.70,k)))+hh(T,118,.006),(513.65,lerp(.24,.10,k),lerp(.70,.57,k)),lerp(28,35,k),lerp(4,3,k),focus=(513.78,.02,.60)); drizzle(T,515.4,-.4,(0,1,0),.4,dry=CNP)
_s2.F9=F9
