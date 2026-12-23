"""Part 2: Pak Raka, the lantern box, the windy hallway and the rooftop."""
from rig import *
from rig import _rr
def G(name): return [o for o in bpy.data.objects if o.name.startswith(name)]
# ================= PAK RAKA =================
use('raka')
JKT=noisy('jkt',(.78,.24,.03),(.86,.30,.05),40,(.85,.95),.25); JK2=noisy('jk2',(.50,.13,.02),(.58,.17,.03),40,(.85,.95),.25); TRS=noisy('trs',(.05,.07,.12),(.07,.09,.15),30,(.85,.95),.1); SHO=mat('sho',(.10,.05,.03),.6); SKR=mat('skr',(.55,.29,.17),.55,sub=.15); HRR=noisy('hrr',(.05,.045,.05),(.20,.19,.20),14,(.5,.7),.3,stretch=(1,3,1)); BNE=noisy('bne',(.04,.13,.22),(.05,.17,.28),55,(.85,.95),.5,stretch=(1,1,.2)); SHR=mat('shr',(.75,.70,.60),.8); BAG=mat('bag',(.42,.20,.13),.6)
K=empty('K'); KB=empty('KB',K)
lathe('kbody',[(.25,-.04),(.262,.05),(.262,.17),(.275,.29),(.262,.39),(.20,.46),(.10,.50),(0,.505)],JKT,KB,scale=(.80,1.12,1)); torus('kcol',.105,.048,JK2,KB,(.012,0,.495)); rbox('kzip',(.012,.022,.40),.004,JK2,KB,(.214,0,.22)); torus('khem',.232,.026,JK2,KB,(0,0,-.03)).scale=(.86,1.2,1)
for s in(-1,1): rbox('kpoc',(.03,.13,.10),.012,JK2,KB,(.195,s*.15,.10),(0,0,s*.45))
cyl('kneck',.060,.12,SKR,KB,(.01,0,.53)); KH=empty('KH',KB,(.015,0,.57)); ball('khead',.168,SKR,KH,(0,0,.14),(.94,.96,1.10)); ball('kjaw',.118,SKR,KH,(.040,0,.055),(.95,1.05,.85)); ball('khr',.174,HRR,KH,(-.026,0,.150),(.95,1.02,1.0))
lathe('kbn',[(.186,0),(.194,.02),(.194,.055),(.180,.06),(.176,.11),(.14,.165),(.07,.195),(0,.20)],BNE,KH,(-.016,0,.198)).rotation_euler=(0,-.20,0)
ball('knose',.034,SKR,KH,(.165,0,.112),(1,.95,1.15))
KEY=[];KAR=[];KBR=[]
for s in(-1,1):
    ball('kear',.036,SKR,KH,(-.005,s*.165,.125),(.6,.5,1.1)); e=empty('kev',KH,(.144,s*.062,.152),(0,0,s*.22)); ball('kev1',.0215,M['nbr0'],e,(0,0,0),(.55,.85,1.05),n=20); ball('kev2',.0068,M['glint'],e,(.0125,-.007,.009),n=10); KEY.append(e)
    KAR.append(torus('karc',.027,.0062,DRK,KH,(.152,s*.063,.142),(PI/2,0,PI/2+s*.25),arc=PI*.8,start=PI*.1,n=14,k=6)); torus('kbag',.024,.0042,BAG,KH,(.150,s*.062,.132),(PI/2,0,PI/2+s*.25),arc=PI*.7,start=PI*1.15,n=12,k=6); b=rbox('kbrw',(.016,.062,.015),.007,HRR,KH,(.156,s*.064,.196),(0,0,s*.25)); KBR.append(b)
KMS=tube('kms',[(.150,-.062,.066),(.172,-.030,.078),(.178,0,.076),(.172,.030,.078),(.150,.062,.066)],.0155,HRR,KH,res=4,taper=[.35,1,.85,1,.35]); ball('kbd',.045,HRR,KH,(.128,0,.000),(.55,.95,.5))
KSM=torus('ksm',.044,.0060,DRK,KH,(.166,0,.068),(PI/2-.1,0,PI/2),arc=PI*.66,start=PI*1.17,n=16,k=6); KMO=ball('kmo',.029,M['mo'],KH,(.163,0,.036),(.45,1,.6),n=20)
KA=[]
for s in(-1,1):
    a=empty('ka',KB,(-.005,s*.262,.385)); ball('ksh',.088,JKT,a); caps('kup',.074,.23,JKT,a,r2=.062); e=empty('kae',a,(0,0,-.24)); ball('kel',.062,JKT,e); caps('kfo',.060,.18,JKT,e,r2=.052); torus('kcf',.048,.016,JK2,e,(0,0,-.205)); h=empty('kh',e,(0,0,-.235)); ball('kha',.048,SKR,h,(0,0,-.02),(.75,1,1.2)); caps('kth',.0165,.04,SKR,h,(.022,0,0),(0,-.8,0))
    for q in range(3): caps('kfi',.015,.045,SKR,h,(0,-.027+.027*q,-.05),(0,-.25,0))
    KA.append((a,e,h))
for s in(-1,1): caps('kth1',.098,.36,TRS,K,(.03,s*.115,.055),(0,-PI/2+.05,s*.10),r2=.078); caps('kshn',.076,.33,TRS,K,(.42,s*(.115+.040),.045),(0,.06,0),r2=.060); rbox('kshoe',(.235,.10,.085),.035,SHO,K,(.45,s*(.115+.040),-.378),seg=4)
KSEG=[(kids(a,'kup')[0],kids(e,'kfo')[0]) for a,e,h in KA]
def raka(T,x,y,z,yaw,bow=0,twist=0,hy=0,hp=0,hr=0,eyes=1,smile=0,brow=0,sad=0,R_=((.75,.12,1.0),None),L_=((.75,.12,1.0),None)):
    """z = seat height. The hands take (fk, (point, weight)); the mouth follows his voice"""
    K.location=(x,y,z);K.rotation_euler=(0,0,yaw); br=vn(T,130,.33); KB.rotation_euler=(vn(T,131,.4)*.012,bow+.012*br,twist); KB.scale=(1+.006*br,1+.006*br,1+.008*br); v=env('raka',T)
    KH.rotation_euler=(hr+vn(T,133,.6)*.025,hp-.04*v+vn(T,134,.7)*.02,hy+vn(T,135,.45)*.035); op=eyes*(1-max(bump(T,b,.055) for b in(102.8,104.7,107.1,109.0,111.2,113.2,116.9,119.3,121.4,123.9,126.8,129.4,133.8,136.7,140.2,143.5)))
    for o in KEY: o.scale=(1,1,max(.06,op)) if eyes>.4 else (.001,)*3
    for o in KAR: o.scale=(1,1,1) if eyes<=.4 else (.001,)*3
    for s,o in zip((-1,1),KBR): o.location=(.156,s*.064,.196+.012*brow+.004*v); o.rotation_euler=(-s*(.30*sad-.10*(1-sad)),0,s*.25)
    m=v>.10; KMO.scale=(.45,.70+.25*vn(T,136,5),max(.06,1.1*v*(.8+.2*vn(T,137,7)))) if m else (.001,)*3; q=.55+.45*smile; KSM.scale=(1,1,q) if not m else (.001,)*3
    for i,(fk,ik) in enumerate((R_,L_)):
        s=(-1,1)[i]; a,e,h=KA[i]; qf=Euler((s*fk[1],-fk[0],0)).to_quaternion(); el=-fk[2]; st=1
        if ik and ik[1]>.001:
            w=ss(0,1,ik[1]); f=lambda o: Matrix.LocRotScale(o.location,o.rotation_euler,o.scale); L=(f(K)@f(KB)).inverted()@Vector(ik[0])-Vector((-.005,s*.262,.385)); q2,e2,s2=solve(L,.24,.275,s,(-.35,.9,-.6),1.2); qf=qf.slerp(q2,w); el=lerp(el,-e2,w); st=lerp(1,s2,w)
        a.rotation_euler=qf.to_euler(); e.rotation_euler=(0,el,0); e.location=(0,0,-.24*st); h.location=(0,0,-.235*st); KSEG[i][0].scale=KSEG[i][1].scale=(1,1,st)
# ================= THE LANTERN BOX =================
use('lb'); LBW=noisy('lbw',(.07,.16,.30),(.09,.20,.36),6,(.45,.65),.06,stretch=(1,6,6)); LBG=mat('lbg',(.88,.60,.22),.28,1); GLO=led('glo',3.2); PAP=led('pap',1.25)
LB=empty('LB'); rbox('lbx',(.23,.23,.17),.016,LBW,LB,(0,0,.085),seg=3); [rbox('lbe',(.236,.236,.014),.005,LBG,LB,(0,0,z),seg=2) for z in(.012,.158)]
def star(r,m,parent,loc,rot,k=.45,d=.004):
    n=10; P=[(0,(r if i%2==0 else r*k)*math.sin(2*PI*i/n),(r if i%2==0 else r*k)*math.cos(2*PI*i/n)) for i in range(n)]; V=P+[(d,y,z) for _,y,z in P]; return mesh('star',V,[tuple(range(n,2*n)),tuple(range(n-1,-1,-1))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],m,parent,loc,rot)
LBS=[star(.042,GLO,LB,(.1155*math.cos(a),.1155*math.sin(a),.085),(0,0,a)) for a in(0,PI/2,PI,-PI/2)]
rbox('lbtag',(.10,.003,.052),.001,STK,LB,(-.055,-.1175,.052),seg=1); text('lbt','PAK RAKA',.0165,REDP,LB,(-.055,-.1195,.060),(PI/2,0,0),.0006); text('lbt','ATAP',.0165,INK,LB,(-.055,-.1195,.040),(PI/2,0,0),.0006)
LID=empty('LID',LB,(0,0,.170)); rbox('lbl',(.246,.246,.030),.012,LBW,LID,(0,0,.015),seg=3); rbox('lblb',(.05,.252,.034),.006,REDP,LID,(0,0,.015),seg=2); rbox('lblb',(.252,.05,.034),.006,REDP,LID,(0,0,.015),seg=2); [torus('bow',.026,.009,REDP,LID,(0,s*.026,.042),(PI/2,0,PI/2),n=18,k=8) for s in(-1,1)]; ball('bowk',.013,REDP,LID,(0,0,.038))
def box2(loc,rot=(0,0,0),lift=0,tilt=0,glow=.25):
    """lid: lift in metres, tilt about its front edge"""
    LB.location=loc; LB.rotation_euler=rot; LID.location=(.12*(1-math.cos(tilt)),0,.170+lift+.12*math.sin(abs(tilt))); LID.rotation_euler=(0,tilt,0)
    for o in LBS: o.color=(1,.50,.12,glow)
LN=empty('LN'); lathe('lnp',[(.030,0),(.052,.018),(.062,.055),(.062,.085),(.052,.122),(.030,.140)],PAP,LN); [torus('lnr',r,.003,LBG,LN,(0,0,z),n=28,k=6) for r,z in((.0535,.018),(.0635,.055),(.0635,.085),(.0535,.122))]; cyl('lnc',.034,.014,LBG,LN,(0,0,-.004),bev=.003); cyl('lnc',.034,.014,LBG,LN,(0,0,.144),bev=.003); torus('lnh',.036,.003,LBG,LN,(0,0,.150),(PI/2,0,0),arc=PI,n=16,k=6); LNL=light('lnl','POINT',(0,0,.07),0,(1,.58,.22),.05,LN)
def lantern(loc,on,rot=(0,0,0)):
    LN.location=loc if loc else (0,0,-90); LN.rotation_euler=rot; LNL.data.energy=9*on
    for o in LN.children:
        if o.name.startswith('lnp'): o.color=(1,.42+.06*on,.08+.05*on,.05+on)
# mug and steam
use('mug'); MUG=empty('MUG'); MGC=mat('mgc',(.80,.76,.68),.35,coat=.4); CHO=mat('cho',(.09,.030,.012),.25)
lathe('mg',[(0,0),(.036,0),(.040,.006),(.041,.085),(.037,.085),(.036,.012)],MGC,MUG); torus('mgh',.024,.0065,MGC,MUG,(0,.050,.045),(0,PI/2,0),n=20,k=8); cyl('mgr',.0415,.012,BLU,MUG,(0,0,.058),n=32); cyl('mgl',.037,.004,CHO,MUG,(0,0,.074),n=28)
def steam_mat():
    m=bpy.data.materials.new('steam'); m.use_nodes=True; n=m.node_tree; n.nodes.clear(); o=n.nodes.new('ShaderNodeOutputMaterial'); mx=n.nodes.new('ShaderNodeMixShader'); t=n.nodes.new('ShaderNodeBsdfTransparent'); e=n.nodes.new('ShaderNodeEmission'); oi=n.nodes.new('ShaderNodeObjectInfo'); lw=n.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.35; mu=n.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; iv=n.nodes.new('ShaderNodeMath'); iv.operation='SUBTRACT'; iv.inputs[0].default_value=1
    n.links.new(lw.outputs['Facing'],iv.inputs[1]); n.links.new(iv.outputs[0],mu.inputs[0]); n.links.new(oi.outputs['Alpha'],mu.inputs[1]); e.inputs['Color'].default_value=(.95,.88,.80,1); e.inputs['Strength'].default_value=.9; n.links.new(mu.outputs[0],mx.inputs[0]); n.links.new(t.outputs[0],mx.inputs[1]); n.links.new(e.outputs[0],mx.inputs[2]); n.links.new(mx.outputs[0],o.inputs[0]); return m
use('steam'); STM=steam_mat(); PUF=[ball(f'puf{i}',.030,STM,None,(0,0,-90),n=16) for i in range(9)]
def steam(T,src,on=1,n=9,h=.26):
    for i,o in enumerate(PUF):
        u=(T*.42*(1+.12*vn(i*9.1,140,1))+i/n+.13*vn(i*3.3,141,1))%1; q=math.floor(T*.42+i/n)*7+i
        if not on: o.location=(0,0,-90); continue
        o.location=Vector(src)+Vector((.030*vn(T*.6+q,142,1.1)*(.3+u)+.05*u*vn(T,143,.3),.030*vn(T*.6+q,144,1.1)*(.3+u),.01+h*u)); s=.45+1.5*u; o.scale=(s*.8,s*.8,s*1.5); o.color=(1,1,1,.062*on*math.sin(PI*u)**1.1)
def huff(T,t0):   # two small puffs out of the ears
    M=mrob()
    for i,o in enumerate(PUF[:6]):
        s=(-1,1)[i%2]; u=(T-t0-.10*(i//2))/.75
        if not 0<u<1: o.location=(0,0,-90); continue
        o.location=M@(RH.location+Vector((0,s*(.40+.34*(1-(1-u)**2)),.23+.10*u))); q=.5+1.7*u; o.scale=(q,)*3; o.color=(1,1,1,.34*(1-u)**1.3)
# ================= CAT EXTRAS: two reaching paws =================
use('cat'); CPW=[]
for i,s in enumerate((-1,1)): a=empty(f'cpr{i}',None,(0,0,-90)); c=caps('cpl',.043,.12,FURP,a,r2=.040); b=empty('cpb',a,(0,0,-.12)); ball('cpp',.047,CRM,b,(0,0,0),(1.2,1,.8)); [ball('cpt',.014,CRM,b,(.040,q*.022,-.014),n=10) for q in(-1,0,1)]; CPW.append((a,c,b))
CLEG=[o for o in COLL['cat'].objects if o.name.startswith(('cpaw','cleg'))]
def paws(tg):
    """tg: None or two world points; the sitting front legs give way to reaching ones"""
    for o in CLEG: o.scale=((1.4,1,.7) if o.name.startswith('cpaw') else (1,1,1)) if tg is None else (.001,)*3
    M=Matrix.LocRotScale(C.location,C.rotation_euler,C.scale)@Matrix.LocRotScale(CB.location,CB.rotation_euler,CB.scale)
    for (a,c,b),s,q in zip(CPW,(-1,1),tg or (None,None)):
        if q is None: a.location=(0,0,-90); continue
        p=M@Vector((.13,s*.075,.165)); d=Vector(q)-p; a.location=p; a.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); L=d.length; c.scale=(1,1,max(.4,(L-.02)/.12)); b.location=(0,0,-L); b.rotation_euler=(a.rotation_euler.to_matrix().inverted()).to_euler()
# ================= HALLWAY =================
use('hall'); HL=empty('HL',None,(400,0,0)); HLL=10.0
mesh('hf',[(-1.5,-1.1,0),(HLL,-1.1,0),(HLL,1.1,0),(-1.5,1.1,0)],[(0,1,2,3)],FLR,HL); rbox('hcar',(HLL+1.2,1.05,.012),.004,CARP,HL,((HLL-1.5)/2,0,.006),seg=1); rbox('hce',(HLL+1.6,2.4,.1),0,CREAM,HL,((HLL-1.5)/2,0,2.75))
for s in(-1,1):
    rbox('hw',(HLL+1.6,.1,.95),0,TEAL,HL,((HLL-1.5)/2,s*1.15,.475)); rbox('hw',(HLL+1.6,.1,1.8),0,CREAM,HL,((HLL-1.5)/2,s*1.15,1.85)); rbox('hr',(HLL+1.6,.05,.05),.014,WOODD,HL,((HLL-1.5)/2,s*1.09,.96),seg=2)
    for i,x in enumerate((1.2,4.0,6.8)):
        x+=.7*(s>0); rbox('hdf',(1.02,.07,2.08),.02,WOODD,HL,(x,s*1.09,1.04),seg=2); rbox('hdd',(.84,.08,1.96),.012,[M['dgreen'],mat('dred',(.25,.04,.05),.45),mat('dblu',(.05,.10,.26),.45)][(i+(s>0))%3],HL,(x,s*1.075,.98),seg=2); ball('hdk',.032,BRASS,HL,(x+.34,s*1.02,.95),n=16); rbox('hdm',(.62,.34,.016),.006,CARP,HL,(x,s*.86,.012),seg=1)
rbox('hb',(.1,2.4,2.8),0,CREAM,HL,(-1.5,0,1.4))
for y0,y1,z0,z1 in((-1.15,-.55,0,2.8),(.55,1.15,0,2.8),(-.55,.55,2.1,2.8)): rbox('he',(.12,y1-y0,z1-z0),0,TEAL,HL,(HLL,(y0+y1)/2,(z0+z1)/2))
for y,z,a,b in((-.58,1.05,.07,2.1),(.58,1.05,.07,2.1),(0,2.12,1.23,.07)): rbox('hef',(.18,a,b),.015,STL,HL,(HLL,y,z),seg=2)
HDR=empty('HDR',HL,(HLL-.02,-.54,0)); rbox('hrd',(.06,1.08,2.08),.015,mat('hrdm',(.28,.30,.33),.5,.6),HDR,(0,.54,1.05),seg=2); rbox('hrg',(.07,.42,.50),.02,mat('hrgw',(.03,.06,.16),.08,emit=.25,ecol=(.10,.18,.45)),HDR,(0,.54,1.55),seg=2); cyl('hrb',.018,.80,LGR,HDR,(-.07,.54,1.0),(PI/2,0,0),n=14)
rbox('hsg',(.06,.62,.22),.02,SBK,HL,(HLL-.10,0,2.36),seg=2); text('hst','ATAP',.15,mat('exitg',(.1,1,.4),.4,emit=2.0,ecol=(.08,1,.35)),HL,(HLL-.135,0,2.36),(PI/2,0,-PI/2),.004)
HLP=[]
for x in(.9,3.7,6.5,8.9): e=empty('hlp',HL,(x,0,2.70)); cyl('hlc',.006,.42,INK,e,(0,0,-.21),n=8); lathe('hls',[(.02,0),(.06,-.02),(.13,-.10),(.14,-.12)],mat('hlsm',(.05,.19,.18),.4,.2),e,(0,0,-.40)); ball('hlb',.045,BULB,e,(0,0,-.50),n=16); l=light('hll','POINT',(0,0,-.56),26,(1,.62,.30),.09,e); HLP.append((e,x))
_hr=random.Random(4); LEV=[]
for i in range(16): o=mesh('lev',[(-.035,0,0),(0,.020,.008),(.040,0,0),(0,-.020,.008)],[(0,1,2,3)],mat(f'lev{i%3}',[(.45,.18,.03),(.30,.30,.06),(.70,.66,.58)][i%3],.8),HL); o.scale=(1.2,)*3 if i%3<2 else (2.2,2.6,1); LEV.append((o,_hr.random(),_hr.uniform(-.85,.85),_hr.uniform(.1,1.9),_hr.uniform(.7,1.4)))
def hall(T,wind):
    """wind 0..1 blows from the roof door towards the camera side (-x)"""
    for i,(e,x) in enumerate(HLP): e.rotation_euler=(.16*wind*vn(T,150+i,.8),.42*wind*(.55+.5*vn(T,154+i,1.1)),0)
    for i,(o,u,y,z,v) in enumerate(LEV): x=(u*11-T*v*3.0*(.35+wind))%11-1; o.location=(x,y+.25*vn(T+i*7,158,.8),max(.03,z*(.25+.9*wind)*(.6+.4*vn(T+i*5,159,.9)))); o.rotation_euler=(T*v*5+i,T*v*7.3+i*2,i); o.location.z=-3 if (Vector((400+x,o.location.y,o.location.z))-CAM.location).length<1.25 else o.location.z
# ================= ROOFTOP =================
use('roof'); RF=empty('RF',None,(500,0,0)); CNC=noisy('cnc',(.13,.13,.15),(.09,.095,.11),2.2,(.55,.8),.05)
def wetroof():
    m=mat('wetr',(.040,.042,.052),.3); n=m.node_tree; b=n.nodes['Principled BSDF']; t=n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=.75; t.inputs['Detail'].default_value=2; tc=n.nodes.new('ShaderNodeTexCoord'); n.links.new(tc.outputs['Object'],t.inputs['Vector']); r=n.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.44; r.inputs['From Max'].default_value=.60; r.inputs['To Min'].default_value=.04; r.inputs['To Max'].default_value=.46; n.links.new(t.outputs['Fac'],r.inputs[0]); n.links.new(r.outputs[0],b.inputs['Roughness']); return m
mesh('rfl',[(-3,-7,0),(16,-7,0),(16,7,0),(-3,7,0)],[(0,1,2,3)],wetroof(),RF)
for x in range(-2,16,2): rbox('rsm',(.018,14,.003),0,CNC,RF,(x,0,.0012))
for a,b,l in((6.5,7,19.2),(6.5,-7,19.2)): rbox('rpa',(l,.22,.52),.03,CNC,RF,(a,b,.26),seg=2); rbox('rpc',(l,.30,.05),.015,CREAM,RF,(a,b,.54),seg=2)
rbox('rpa',(.22,14,.52),.03,CNC,RF,(16,0,.26),seg=2); rbox('rpc',(.30,14.3,.05),.015,CREAM,RF,(16,0,.54),seg=2)
for y0,y1,z0,z1 in((-1.5,-.55,0,2.7),(.55,1.5,0,2.7),(-.55,.55,2.1,2.7)): rbox('rh',(.16,y1-y0,z1-z0),0,BC[2],RF,(-.4,(y0+y1)/2,(z0+z1)/2))
for s in(-1,1): rbox('rhs',(2.4,.16,2.7),0,BC[2],RF,(-1.6,s*1.5,1.35))
rbox('rhr',(2.8,3.4,.12),.03,CNC,RF,(-1.5,0,2.76),seg=2); RHD=empty('RHD',RF,(-.33,-.54,0)); rbox('rhd',(.05,1.06,2.06),.012,M['hrdm'],RHD,(0,.53,1.04),seg=2); rbox('rhg',(.06,.42,.5),.02,WARMW,RHD,(0,.53,1.55),seg=2); ball('rhl',.07,BULB,RF,(-.22,0,2.36),n=16); light('rhll','POINT',(500.05,0,2.25),34,(1,.62,.30),.10); light('rhin','POINT',(498.9,0,2.0),30,(1,.62,.30),.12)
for x,y,r in((2.4,4.6,.8),(4.4,4.9,.7)):   # orange water tanks
    [cyl('tkl',.05,.9,SBK,RF,(x+dx*r*.6,y+dy*r*.6,.45),n=10) for dx in(-1,1) for dy in(-1,1)]; cyl('tkb',r*1.05,.08,SBK,RF,(x,y,.92),n=28); cyl('tk',r,1.35,mat('tank',(.80,.26,.04),.5),RF,(x,y,1.64),bev=.12); [torus('tkr',r+.004,.02,M['tank'],RF,(x,y,z),n=40,k=6) for z in(1.3,1.65,2.0)]; cyl('tkc',.24,.10,SBK,RF,(x,y,2.36),bev=.02)
ACM=mat('acm',(.55,.57,.58),.5,.3)
def acu(x,y,yaw=0,h=.36):
    e=empty('acu',RF,(x,y,0),(0,0,yaw)); rbox('acb',(.42,.86,h-.04),.03,ACM,e,(0,0,h/2+.02),seg=3); [rbox('acf',(.44,.06,.05),.01,SBK,e,(0,s*.32,.025),seg=1) for s in(-1,1)]; torus('acr',.135,.012,SBK,e,(-.215,.14,h/2+.02),(0,PI/2,0),n=26,k=6); [rbox('acl',(.012,.24,.012),.004,SBK,e,(-.214,.14,h/2+.02+q*.045),seg=1) for q in(-2,-1,0,1,2)]; return e
AX2=(10.30,.10); acu(*AX2); acu(6.0,-4.6,.3,.7); acu(7.3,-4.9,-.1,.7); acu(1.6,-4.4,1.4,.7)
for x,y,h in((3.4,-5.6,3.2),(9.5,5.6,2.6)): cyl('ant',.02,h,LGR,RF,(x,y,h/2),n=8); [rbox('antb',(.015,.9-.12*i,.015),0,LGR,RF,(x,y,h-.12-.16*i)) for i in range(5)]
CLO=[]   # a forgotten clothes line
for x in(5.2,8.4): cyl('cpo',.03,1.9,WOODD,RF,(x,2.9,.95),n=10)
tube('cln',[(5.2,2.9,1.84),(6.8,2.9,1.72),(8.4,2.9,1.84)],.006,INK,RF,res=2)
for i,(x,w_,c) in enumerate(((5.8,.46,(.72,.70,.62)),(6.6,.56,(.10,.26,.36)),(7.5,.44,(.55,.12,.10)))):
    p=empty('clo',RF,(x,2.9,1.76)); ch=[p]
    for j in range(5): rbox('clg',(w_,.010,.165),.004,mat(f'clm{i}',c,.9),ch[-1],(0,0,-.08),seg=1); e=empty('clo',ch[-1],(0,0,-.160)); ch.append(e)
    CLO.append(ch)
# the corner of Pak Raka: tarp, bulbs, stool, crates, telescope
CX,CY=13.3,.55
for dx in(-1.25,1.25):
    for dy in(-1.15,1.35):
        if dy>0: cyl('cpl',.028,2.1,WOODD,RF,(CX+dx,CY+dy,1.05),n=10)
TRP=mesh('trp',[(CX+dx,CY+dy,2.1-.12*abs(dx)-.10*(dy>1)-.02*math.sin(dx*4)) for dx in(-1.45,-.7,0,.7,1.45) for dy in(-1.35,0,1.55)],[(i*3+j,(i+1)*3+j,(i+1)*3+j+1,i*3+j+1) for i in range(4) for j in range(2)],mat('trpm',(.05,.20,.34),.6),RF,smooth=True)
BLB=[]
for k,y in enumerate((CY-1.2,CY+1.4)):
    tube('blw',[(CX-1.25,y,1.98),(CX,y,1.80),(CX+1.25,y,1.98)],.005,INK,RF,res=2)
    for i in range(7): u=i/6; ball('blb',.030,mat('blbm',(1,.7,.35),.5,emit=4.5,ecol=(1,.55,.20)),RF,(CX-1.2+2.4*u,y,1.95-.60*u*(1-u)),n=12)
light('cl1','AREA',(500+CX-.2,CY-.9,1.80),26,(1,.60,.28),.9,target=(500+CX,CY,.6)); CL3=light('cl3','AREA',(515.5,-.7,1.75),0,(1,.62,.32),.8,target=(513.6,.2,.75)); light('cl2','AREA',(500+CX+.2,CY+1.2,1.80),18,(1,.60,.28),.9,target=(500+CX,CY,.6))
SEAT=.42; cyl('stl',.19,.05,WOOD,RF,(CX+.25,CY+.10,SEAT-.085),bev=.012); [cyl('stg',.018,SEAT-.10,WOODD,RF,(CX+.25+.13*math.cos(a),CY+.10+.13*math.sin(a),(SEAT-.10)/2),n=8) for a in(.8,2.4,3.9,5.5)]
def crate(x,y,w,d,h,yaw=0):
    e=empty('crt',RF,(x,y,0),(0,0,yaw)); [rbox('crs',(w,.02,h/3-.015),.005,WOOD,e,(0,s*d/2,h/6+i*h/3),seg=1) for s in(-1,1) for i in range(3)]; [rbox('crs',(.02,d,h/3-.015),.005,WOOD,e,(s*w/2,0,h/6+i*h/3),seg=1) for s in(-1,1) for i in range(3)]; rbox('crt_',(w+.02,d+.02,.02),.006,WOOD,e,(0,0,h),seg=2); return e
CR1=(CX+.55,CY+.74,.40); crate(CR1[0],CR1[1],.40,.40,.40,.12); CR2=(CX+.22,CY-1.10,.30); crate(CR2[0],CR2[1],.46,.44,.30,-.1); cyl('thr',.045,.20,mat('thrm',(.10,.30,.22),.35,.4),RF,(CR1[0]+.10,CR1[1]+.09,.51),bev=.01); cyl('thc',.036,.05,LGR,RF,(CR1[0]+.10,CR1[1]+.09,.635),bev=.008)
rbox('blk',(.44,.42,.035),.015,noisy('blkm',(.50,.09,.08),(.60,.14,.10),30,(.9,1),.4),RF,(CR2[0],CR2[1],.325),(0,0,-.1),seg=3)
TX,TY=CX+1.05,CY-.55; TEL=empty('TEL',RF,(TX,TY,.98)); [tube('tlg',[(0,0,-.04),(.30*math.cos(a),.30*math.sin(a),-.98)],.016,WOODD,TEL,res=3) for a in(.4,2.5,4.6)]; TLB=empty('TLB',TEL,(0,0,.04),(0,-.52,.10)); cyl('tlt',.055,.62,mat('tlw',(.80,.78,.72),.3,coat=.4),TLB,(.10,0,0),(0,PI/2,0),bev=.006); cyl('tlo',.066,.10,LBG,TLB,(.43,0,0),(0,PI/2,0),bev=.006); cyl('tle',.030,.14,SBK,TLB,(-.27,0,0),(0,PI/2,0),bev=.005); cyl('tlg2',.058,.03,LBG,TLB,(-.10,0,0),(0,PI/2,0),bev=.004)
ACL=light('acl','AREA',(508.7,-1.7,1.5),13,(.80,.82,1),.8,target=(510.2,.05,.55)); light('mn','AREA',(507,-9,8),360,(.42,.56,1),3.5,target=(508,0,0)); light('mn2','AREA',(520,3,7),230,(.42,.56,1),3,target=(511,0,.5))
# skyline all round, one mesh of dark blocks and one of lit windows
_cr=random.Random(12); V=[];F=[];VW=[];FW_=[];IW=[]
for i in range(74):
    a=2*PI*i/74+_cr.uniform(-.03,.03); r=_cr.uniform(30,52); w=_cr.uniform(1.8,3.6); h=_cr.uniform(1,9)*(1.35 if _cr.random()<.2 else 1); c=Vector((6+r*math.cos(a),r*math.sin(a),0)); u=Vector((-math.sin(a),math.cos(a),0)); n=Vector((-math.cos(a),-math.sin(a),0)); k=len(V); V+=[c-u*w,c+u*w,c+u*w+Vector((0,0,h)),c-u*w+Vector((0,0,h)),c-u*w-Vector((0,0,12)),c+u*w-Vector((0,0,12))]; F+=[(k,k+1,k+2,k+3),(k+4,k+5,k+1,k)]
    for _ in range(int(h*w*1.5)): x=_cr.uniform(-.9,.9)*w; z=_cr.uniform(-1,h-.5); p=c+n*.06+u*(round(x/.42)*.42)+Vector((0,0,round(z/.55)*.55)); k=len(VW); VW+=[p-u*.12,p+u*.12,p+u*.12+Vector((0,0,.26)),p-u*.12+Vector((0,0,.26))]; FW_.append((k,k+1,k+2,k+3)); IW.append(_cr.choice([0,0,0,1]))
mesh('skb',V,F,mat('skm',(.012,.016,.04),1),RF); mesh('skw',VW,FW_,WC[:2],RF,mids=IW)
def roof(T,wind):
    for i,ch in enumerate(CLO):
        for j,e in enumerate(ch[:5]): e.rotation_euler=((.30+.75*wind)*(1 if j==0 else .16)+.30*wind*vn(T-.09*j,160+i,2.1),0,.05*wind*vn(T,163+i,1.3))
    TRP.location=(0,0,.015*wind*vn(T,166,2.4))
# slanted drizzle
def drizzle(T,x0,y0,side=(0,1,0),amt=.6,sx=0,sy=0,dry=None):
    n=int(420*amt); q=_rr; f=lambda a,c,w: c-w/2+((a*w-(c-w/2))%w); Z=(q[:,2]*4.6-T*(5.2+1.2*q[:,3]))%4.6; X=f(q[:,0]+sx*Z/8,x0,8); Y=f(q[:,1]+sy*Z/6,y0,6); L=.055+.05*q[:,3]; s=np.array(side)*.0015; V=np.zeros((420,4,3))
    for j,(a,b) in enumerate(((-1,0),(1,0),(1,1),(-1,1))): V[:,j,0]=X+a*s[0]+b*L*sx*.5; V[:,j,1]=Y+a*s[1]+b*L*sy*.5; V[:,j,2]=Z+b*L
    c=np.array(CAM.location); hide=np.hypot(X-c[0],Y-c[1])<1.0
    if dry: hide|=(X>dry[0])&(X<dry[1])&(Y>dry[2])&(Y<dry[3])
    V[hide]=-90; V[n:]=-90; RAIN.data.vertices.foreach_set('co',V.ravel()); RAIN.data.update()
SETS+=['raka','lb','mug','steam','hall','roof']
CNP=(500+CX-1.45,500+CX+1.45,CY-1.35,CY+1.55)
