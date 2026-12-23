from core import *
from cast import *
WOOD=noisy('wood',(.30,.13,.05),(.235,.095,.036),2.2,(.38,.55),.05,stretch=(1.5,9,9)); WOODD=mat('woodd',(.13,.05,.02),.4); BRASS=mat('brass',(.85,.55,.18),.28,1); CREAM=noisy('cream',(.80,.62,.38),(.72,.54,.32),5,(.8,.95),.08); TEAL=noisy('teal',(.05,.19,.18),(.04,.155,.15),5,(.6,.8),.06)
NIGHT=mat('night',(.01,.015,.05),1,emit=.6,ecol=(.02,.035,.13)); BULB=mat('bulb',(1,.7,.35),.5,emit=9,ecol=(1,.62,.28)); WARMW=mat('warmw',(1,.6,.25),.5,emit=1.5,ecol=(1,.45,.12)); DARKW=mat('darkw',(.02,.03,.06),.1); WHT=mat('wht',(.9,.88,.82),.5); GLS=mat('gls',(.5,.6,.8),.05,trans=.9)
# ================= STREET =================
use('street'); L=130
def wet():
    m=mat('wet',(.018,.02,.028),.3); n=m.node_tree; b=n.nodes['Principled BSDF']; t=n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=.9; t.inputs['Detail'].default_value=2; tc=n.nodes.new('ShaderNodeTexCoord'); n.links.new(tc.outputs['Object'],t.inputs['Vector'])
    r=n.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.42; r.inputs['From Max'].default_value=.60; r.inputs['To Min'].default_value=.03; r.inputs['To Max'].default_value=.38; n.links.new(t.outputs['Fac'],r.inputs[0]); n.links.new(r.outputs[0],b.inputs['Roughness'])
    t2=n.nodes.new('ShaderNodeTexNoise'); t2.inputs['Scale'].default_value=40; n.links.new(tc.outputs['Object'],t2.inputs['Vector']); bp=n.nodes.new('ShaderNodeBump'); bp.inputs['Distance'].default_value=.004; bp.inputs['Strength'].default_value=.35; n.links.new(t2.outputs['Fac'],bp.inputs['Height']); n.links.new(bp.outputs[0],b.inputs['Normal']); return m
WET=wet(); PAVE=noisy('pave',(.10,.10,.12),(.06,.065,.08),3,(.25,.6)); LINE=mat('line',(.75,.72,.6),.4)
mesh('road',[(-20,-3.2,0),(L+20,-3.2,0),(L+20,3.2,0),(-20,3.2,0)],[(0,1,2,3)],WET)
for s in(-1,1): rbox('side',(L+40,2.2,.14),.03,PAVE,None,(L/2,s*4.3,.07),seg=2)
for i in range(-6,54): rbox('dash',(1.1,.12,.006),0,LINE,None,(i*2.6,-1.35,.003))
rnd=random.Random(7); BC=[noisy(f'bw{i}',c,tuple(v*.75 for v in c),2,(.6,.9)) for i,c in enumerate([(.17,.10,.13),(.09,.12,.20),(.20,.13,.08),(.10,.16,.15),(.16,.09,.18)])]
WC=[mat('ww0',(1,.6,.25),.5,emit=.95,ecol=(1,.42,.10)),mat('ww1',(.4,.7,1),.5,emit=.45,ecol=(.20,.45,1)),DARKW,DARKW]
NC=[(1,.05,.30),(.05,.75,1),(1,.45,.03),(.25,1,.35),(.75,.15,1),(1,.85,.1)]; NM=[mat(f'neon{i}',c,.4,emit=2.6,ecol=c) for i,c in enumerate(NC)]; SBK=mat('sbk',(.02,.02,.03),.4)
WORDS=['KOPI 24 JAM','MIE AYAM','WARNET','MARTABAK','LAUNDRY','BAKSO','SATE','PULSA','APOTEK','BENGKEL','ROTI BAKAR','JAMU']
wi=0
for s in(-1,1):
    x=-14
    while x<L+6:
        w=rnd.uniform(5,8); h=rnd.uniform(5.5,11); y=s*(5.4+3); rbox('bld',(w-.15,6,h),.06,rnd.choice(BC),None,(x+w/2,y,h/2),seg=2); yf=s*5.38
        V=[];F=[];I=[]; nx=int(w//1.35)
        for iz in range(1,int(h//1.7)):
            for ix in range(nx):
                cx=x+.7+(w-1.4)*(ix+.5)/nx; cz=1.6+iz*1.55
                if cz+.6>h: continue
                k=len(V); V+=[(cx-.38,yf,cz-.5),(cx+.38,yf,cz-.5),(cx+.38,yf,cz+.5),(cx-.38,yf,cz+.5)]; F.append((k,k+1,k+2,k+3) if s>0 else (k+3,k+2,k+1,k)); I.append(rnd.choice([0,0,1,2,3,3]))
        if V: mesh('win',V,F,WC,mids=I)
        c=wi%6; word=WORDS[wi%12]; rbox('shop',(w-1.4,.05,1.55),.02,WC[0] if wi%3 else WC[1],None,(x+w/2,yf-s*.02,1.0),seg=1); rbox('awn',(w-1,.9,.07),.02,mat(f'awn{c}',tuple(v*.5+.02 for v in NC[c]),.7),None,(x+w/2,yf-s*.42,2.0),(s*-.25,0,0),seg=1)
        for q in range(3): rbox('mul',(.07,.08,1.6),.01,SBK,None,(x+w*(.28+.22*q),yf-s*.05,1.0),seg=1)
        rbox('sg',(min(w-1,.34*len(word)+.6),.10,.66),.04,SBK,None,(x+w/2,yf-s*.12,2.55),seg=2); text('sgt',word,.44,NM[c],None,(x+w/2,yf-s*.19,2.55),(PI/2,0,0 if s>0 else PI),.015)
        c2=(wi+3)%6; xb=x+.35; rbox('bl',(.12,.85,1.9),.04,SBK,None,(xb,yf-s*.6,3.9),seg=2); wv='\n'.join(WORDS[(wi+5)%12].split()[0][:5])
        for d in(-1,1): text('blt',wv,.36,NM[c2],None,(xb+d*.075,yf-s*.6,3.9),(PI/2,0,d*PI/2),.01,.78)
        x+=w; wi+=1
for i in range(-1,14):
    for s in(-1,1):
        lx=i*9.5+(4 if s>0 else 0); cyl('lp',.05,3.6,SBK,None,(lx,s*3.45,1.9),n=12); rbox('lpa',(.07,.9,.06),.02,SBK,None,(lx,s*3.05,3.68),seg=2); ball('lpb',.12,BULB,None,(lx,s*2.68,3.60),n=16)
        light('lpl','POINT',(lx,s*2.6,3.4),75,(1,.66,.34),.15)
    lx=i*9.5+7; cyl('pot',.22,.4,mat('pot',(.35,.12,.06),.8),None,(lx,3.9,.33),r2=.28,n=20)
    for q in range(7): caps('leaf',.05,.45,mat('leaf',(.03,.22,.07),.6),None,(lx,3.9,.95),(rnd.uniform(-.7,.7),rnd.uniform(-.7,.7)+PI*0,0),r2=.02)
for i in range(16):
    c=NC[i%6]; light('nl','AREA',(i*8.3,(-1)**i*4.6,2.6),60,c,1.6,target=(i*8.3,0,0))
# apartment at the end
AX=108; use('apt')
rbox('ap',(8,13,27),.1,noisy('brk',(.30,.11,.07),(.22,.075,.05),6,(.7,.9),.1),None,(AX+4,0,13.5),seg=2)
for f in range(8):
    rbox('ledge',(.3,13.2,.18),.04,CREAM,None,(AX-.05,0,3.3+f*3),seg=2)
    for c in range(-2,3):
        if f==0 and c==0: continue
        on=(f==7 and c==0) or ((f*7+c*5)%4==0 and f<7); rbox('af',(.10,1.35,1.75),.03,CREAM,None,(AX-.02,c*2.3,1.9+f*3),seg=2); rbox('aw',(.10,1.1,1.5),.01,WARMW if on else DARKW,None,(AX-.05,c*2.3,1.9+f*3),seg=1); rbox('am',(.12,.06,1.5),.01,CREAM,None,(AX-.07,c*2.3,1.9+f*3),seg=1)
rbox('dfr',(.35,2.2,2.7),.06,CREAM,None,(AX-.05,0,1.35),seg=3); rbox('dor',(.35,1.7,2.4),.03,WARMW,None,(AX-.10,0,1.2),seg=2); rbox('dmu',(.36,.08,2.4),.01,WOODD,None,(AX-.12,0,1.2)); rbox('dmu',(.36,1.7,.08),.01,WOODD,None,(AX-.12,0,1.5)); rbox('cnp',(1.5,2.9,.14),.05,WOODD,None,(AX-.7,0,2.85),seg=2)
rbox('asg',(.10,3.9,.62),.05,SBK,None,(AX-.35,0,3.35),seg=2); text('ast','APARTEMEN MELATI',.36,NM[2],None,(AX-.42,0,3.35),(PI/2,0,-PI/2),.012); light('dl','AREA',(AX-1.2,0,2.4),90,(1,.62,.3),1.2,target=(AX-3,0,0))
# ================= STAIRWELL =================
use('stairs'); H=3.2; NS=16; A0=math.radians(80); DA=(2*PI-A0)/NS; RI=1.08; RO=2.62; RP=1.86; NF=9
def pol(r,a,z=0): return Vector((r*math.cos(a),r*math.sin(a),z))
def floorz(n): return (n-1)*H                     # floor number 1..8
def step(n,i): return pol(RP,A0+(i-.5)*DA,floorz(n)+i*H/NS), A0+(i-.5)*DA     # i=1..16; 16 = level of next landing
CARP=noisy('carp',(.42,.03,.04),(.33,.02,.03),70,(.9,1),.4); FLR=noisy('flr',(.27,.115,.045),(.20,.08,.03),2.0,(.3,.5),.04,stretch=(1.5,9,1))
def wedge(V,F,a0,a1,r0,r1,z0,z1,n=3):
    k=len(V)
    for i in range(n+1):
        a=lerp(a0,a1,i/n)
        for r,z in((r0,z0),(r1,z0),(r1,z1),(r0,z1)): V.append(pol(r,a,z))
    for i in range(n):
        for q in range(4): F.append((k+i*4+q,k+i*4+(q+1)%4,k+(i+1)*4+(q+1)%4,k+(i+1)*4+q)[::-1])
    F.append((k,k+1,k+2,k+3)); e=k+n*4; F.append((e+3,e+2,e+1,e))
Vw=[];Fw=[];Vc=[];Fc=[];Vf=[];Ff=[];Vb=[];Fb=[]; rail=[]
for f in range(1,NF+1):
    z=floorz(f)
    if f>1: wedge(Vf,Ff,-DA*0,A0,RI,RO,z-.10,z,10)
    if f==NF: break
    for i in range(1,NS+1):
        zt=z+i*H/NS; a=A0+(i-1)*DA; wedge(Vw,Fw,a-.03,a+DA,RI,RO,zt-.05,zt); wedge(Vf,Ff,a,a+.012,RI+.02,RO,zt-H/NS,zt-.05,1); wedge(Vc,Fc,a-.034,a+DA,RP-.42,RP+.42,zt,zt+.006); wedge(Vc,Fc,a-.036,a-.029,RP-.42,RP+.42,zt-.055,zt+.006,1)
mesh('steps',Vw,Fw,WOOD); mesh('land',Vf,Ff,FLR); mesh('carpet',Vc,Fc,CARP)
def railz(a):   # height of the walking surface along the inner edge, a = total angle
    n=math.floor(a/(2*PI)); r=a-n*2*PI; return n*H+(0 if r<A0 else (r-A0)/(2*PI-A0)*H)
RH_=.40
def helix(rr,dz,rad,m,a0,a1,n):
    V=[];F=[];k=8
    for i in range(n+1):
        a=lerp(a0,a1,i/n); c=pol(rr,a,railz(a)+dz)
        for j in range(k): b=2*PI*j/k; V.append(c+pol(rad*math.cos(b),a)+Vector((0,0,rad*.8*math.sin(b))))
    for i in range(n):
        for j in range(k): F.append((i*k+j,(i+1)*k+j,(i+1)*k+(j+1)%k,i*k+(j+1)%k))
    return mesh('helix',V,F,m,smooth=True)
helix(RI+.05,RH_,.050,WOODD,0,(NF-1)*2*PI+A0,1000); helix(RI+.03,-.05,.06,WOODD,0,(NF-1)*2*PI+A0,1000)
bal=cyl('bal',.014,1,BRASS,None,(0,0,-50),n=8); ang=[]
for f in range(NF-1): ang+=[f*2*PI+A0*(q+.5)/4 for q in range(4)]+[f*2*PI+A0+(i+.5)*DA for i in range(NS)]
for a in ang: o=link(bpy.data.objects.new('bal',bal.data),None,pol(RI+.05,a,railz(a)+RH_/2)); o.scale=(1,1,RH_)
# outer wall panels with a window on each landing (door on 8)
WA0,WA1=math.radians(16),math.radians(56); VT=[];FT=[];VC=[];FC=[]; na=72
def panel(V,F,a0,a1,z0,z1): k=len(V); V+=[pol(RO,a0,z0),pol(RO,a1,z0),pol(RO,a1,z1),pol(RO,a0,z1)]; F.append((k+3,k+2,k+1,k))
for f in range(1,NF+1):
    z=floorz(f)
    for j in range(na):
        a0=2*PI*j/na;a1=2*PI*(j+1)/na; am=(a0+a1)/2; hole=WA0<am<WA1 and f<=8; zz=railz(am+(f-1)*2*PI)-z
        if hole and f==8: panel(VC,FC,a0,a1,z+2.15,z+H); continue
        lo=zz-H if zz>.01 else 0
        if f==1 and zz>.01: panel(VT,FT,a0,a1,0,z+zz)
        panel(VT,FT,a0,a1,z+zz-.06,z+min(zz+.75,H+zz)); 
        if hole: panel(VC,FC,a0,a1,z+2.05,z+H)
        else: panel(VC,FC,a0,a1,z+zz+.75,z+zz+H)
mesh('wt',VT,FT,TEAL); mesh('wc',VC,FC,CREAM); helix(RO-.02,.77,.030,WOODD,0,7*2*PI+math.radians(6),900); helix(RO-.02,.77,.030,WOODD,7*2*PI+math.radians(66),(NF-1)*2*PI+A0,150)
for f in range(1,8):
    z=floorz(f)
    for a in(WA0,(WA0+WA1)/2,WA1): p=pol(RO-.02,a,z+1.4); rbox('wf',(.07,.06,1.34),.012,WHT,None,p,(0,0,a),seg=2)
    for zz in(.75,1.42,2.06):
        V=[];F=[]; wedge(V,F,WA0,WA1,RO-.05,RO+.03,z+zz-.03,z+zz+.03,10); mesh('wh',V,F,WHT)
    a=math.radians(70); p=pol(RO-.045,a,z+1.42); rbox('fsg',(.03,.66,.30),.012,WOODD,None,p,(0,0,a),seg=2); text('fst',f'LANTAI {f}',.135,BRASS,None,pol(RO-.066,a,z+1.42),(PI/2,0,a-PI/2),.006)
LAMPS=[]
for f in range(1,NF):
    for a,dz in((math.radians(68),2.15),(math.radians(200),0),(math.radians(300),0)):
        zz=floorz(f)+(dz or railz(a)+1.75); p=pol(RO-.09,a,zz); cyl('sc',.075,.16,mat('shade',(1,.75,.45),.6,emit=1.7,ecol=(1,.48,.16)),None,p,n=20,r2=.05); rbox('scb',(.10,.03,.03),.008,BRASS,None,pol(RO-.05,a,zz-.10),(0,0,a),seg=2)
        l=light('scl','POINT',pol(RO-.42,a,zz),30,(1,.60,.29),.12); l['z']=zz; LAMPS.append(l)
cyl('gnd',RO,.1,FLR,None,(0,0,-.05),n=64); torus('gring',.75,.03,BRASS,None,(0,0,.0),n=48); cyl('sky',RO,.05,NIGHT,None,(0,0,floorz(NF)+3.4),n=48)
use('stars'); rs=random.Random(3); V=[];F=[]
for i in range(240):
    p=Vector((rs.uniform(12,40),rs.uniform(-30,30),rs.uniform(-6,40))); k=len(V); s=.05*rs.uniform(.5,1.4); V+=[p+Vector((0,-s,-s)),p+Vector((0,s,-s)),p+Vector((0,0,s))]; F.append((k,k+1,k+2))
STARS=mesh('stars',V,F,mat('star',(1,1,1),1,emit=3)); STARS.location=(0,0,0)
use('city'); rs=random.Random(9)   # skyline outside the landing window (direction = 36 deg)
cr=empty('cr',None,(0,0,0),(0,0,math.radians(36)))
CITY=cr
for i in range(26):
    y=-26+i*2.1; h=rs.uniform(3,9); x=rs.uniform(16,24); rbox('ct',(2,1.9,20+h),0,mat('ctm',(.02,.025,.06),1),cr,(x,y,-10+h-10))
    V=[];F=[];I=[]
    for q in range(int(h*2)): 
        yy=y-.7+rs.randrange(4)*.42; zz=-10+h-.6-rs.randrange(int(h*1.6)+1)*.55; k=len(V); V+=[(x-1.02,yy,zz),(x-1.02,yy+.22,zz),(x-1.02,yy+.22,zz+.3),(x-1.02,yy,zz+.3)]; F.append((k+3,k+2,k+1,k)); I.append(rs.choice([0,0,1]))
    if V: mesh('cw',V,F,WC[:2],cr,mids=I)
# door on 8: local frame at the wall, x = outward
use('door8'); AD=(WA0+WA1)/2; D8=empty('D8',None,pol(RO-.20,AD,floorz(8)),(0,0,AD)); DW=.62
rbox('dl',(.14,.12,2.16),.02,WOODD,D8,(-.10,-.76,1.08),seg=2); rbox('dl',(.14,.12,2.16),.02,WOODD,D8,(-.10,.76,1.08),seg=2); rbox('dl',(.14,1.66,.12),.02,WOODD,D8,(-.10,0,2.14),seg=2)
for s in(-1,1): rbox('dfl',(.24,.42,2.24),.015,WOODD,D8,(-.02,s*.97,1.12),seg=2)
DOOR=empty('DOOR',D8,(-.10,-.70,0)); rbox('dp',(.06,1.40,2.06),.015,mat('dgreen',(.04,.23,.20),.45,coat=.2),DOOR,(0,.70,1.04),seg=2)
for zz in(.55,1.5): 
    for yy in(.38,1.02): rbox('dpp',(.075,.46,.66 if zz<1 else .74),.02,mat('dgreen2',(.055,.29,.25),.45),DOOR,(0,yy,zz),seg=2)
ball('knob',.045,BRASS,DOOR,(-.075,1.26,1.0)); text('d8','8',.24,BRASS,DOOR,(-.05,.70,1.86),(PI/2,0,-PI/2),.012); 
torus('wre',.15,.035,mat('leaf',(.03,.22,.07),.6),DOOR,(-.07,.70,1.45),(0,PI/2,0)); [ball('wb',.022,REDP,DOOR,(-.11,.70+.15*math.cos(q*1.05),1.45+.15*math.sin(q*1.05)),n=14) for q in range(6)]
rbox('mat8',(.42,.95,.02),.008,CARP,D8,(-.42,.0,.01),seg=2)
BELL=empty('BELL',D8,(-.150,.94,.50)); cyl('bplate',.075,.02,BRASS,BELL,rot=(0,PI/2,0),bev=.006); torus('bring',.050,.008,WOODD,BELL,(-.012,0,0),(0,PI/2,0),n=28,k=8); BBT=cyl('bbtn',.034,.026,LEDB,BELL,(-.020,0,0),(0,PI/2,0),bev=.008)
BLT=light('blt','POINT',(-.16,0,.0),1.0,(1,.6,.25),.03,BELL)
rbox('room',(.05,3,3),0,WARMW,D8,(1.9,0,1.3)); [rbox('rooms',(2.0,.05,3.2),0,mat('rwarm',(.9,.55,.28),.8,emit=.35,ecol=(1,.45,.14)),D8,(1.02,s*1.0,1.3)) for s in(-1,1)]; rbox('roomt',(2.0,2.1,.05),0,M['rwarm'],D8,(1.02,0,2.6)); rbox('roomf',(2.2,3,.05),0,FLR,D8,(.98,0,-.03)); WARML=light('wl','AREA',tuple(pol(RO+1.5,AD,floorz(8)+1.4)),0,(1,.68,.34),1.5,target=tuple(pol(RP-.4,AD,floorz(8)+.4)))
# ================= LOBBY / LIFT =================
use('lift'); LF=empty('LF',None,(200,0,0))
mesh('lf',[(-4,-4,0),(1.6,-4,0),(1.6,4,0),(-4,4,0)],[(0,1,2,3)],noisy('tile',(.55,.47,.36),(.42,.35,.27),1.2,(.12,.3)),LF)
rbox('lwb',(.2,8,.95),.01,TEAL,LF,(1.6,0,.475),seg=1); rbox('lwt',(.2,8,2.6),.01,CREAM,LF,(1.6,0,2.25),seg=1); rbox('lws',(.26,8,.05),.015,WOODD,LF,(1.6,0,.96),seg=2)
rbox('lwl',(5.6,.2,.95),.01,TEAL,LF,(-1.2,3.4,.475),seg=1); rbox('lwl',(5.6,.2,2.6),.01,CREAM,LF,(-1.2,3.4,2.25),seg=1); rbox('lws',(5.6,.26,.05),.015,WOODD,LF,(-1.2,3.4,.96),seg=2)
STL=noisy('stl',(.50,.52,.55),(.40,.42,.46),1.5,(.22,.4),metal=.9,stretch=(1,14,.6)); rbox('lfr',(.16,1.62,2.02),.03,BRASS,LF,(1.50,0,1.01),seg=3); rbox('lbk',(.17,1.38,1.86),.005,SBK,LF,(1.499,0,.93),seg=1)
DL=[rbox('ld',(.06,.685,1.85),.012,STL,LF,(1.415,s*.345,.925),seg=2) for s in(-1,1)]
rbox('ind',(.08,.52,.20),.02,SBK,LF,(1.46,0,2.20),seg=2); IND=text('indt','X_X',.15,LEDB,LF,(1.415,0,2.20),(PI/2,0,-PI/2),.004)
rbox('lbp',(.03,.13,.24),.02,BRASS,LF,(1.485,-1.02,.60),seg=3); LBT=cyl('lbt',.036,.02,LEDB,LF,(1.465,-1.02,.60),(0,PI/2,0),bev=.006); ARR=text('lar','8',.05,INK,LF,(1.453,-1.02,.60),(PI/2,0,-PI/2),.001)
SGN=empty('SGN',LF,(1.36,0,1.62)); tube('stp',[(0,-.38,0),(-.01,0,.20),(0,.38,0)],.006,INK,SGN,res=2); rbox('sgn',(.025,.98,.52),.015,STK,SGN,(0,0,-.24),seg=2); text('sg1','LIFT RUSAK',.145,REDP,SGN,(-.016,0,-.15),(PI/2,0,-PI/2),.002); text('sg2','sudah pensiun, maaf ya',.066,INK,SGN,(-.016,0,-.35),(PI/2,0,-PI/2),.001)
cyl('pt',.16,.34,mat('pot',(.35,.12,.06),.8),LF,(1.1,1.75,.17),r2=.21,n=24); [caps('lfp',.045,.62,mat('leaf',(.03,.22,.07),.6),LF,(1.1,1.75,.36),(PI+rs.uniform(-.6,.6),rs.uniform(-.6,.6),0),r2=.015) for q in range(11)]
light('ll','AREA',(199.6,-.2,3.1),95,(1,.70,.42),1.2,target=(199.8,0,0)); light('ll2','AREA',(198,-3,2.2),35,(.45,.6,1),1.2,target=(200.4,0,.6)); LFL=light('lfl','POINT',(201.1,0,2.05),6,(1,.2,.1),.05)
# ================= NENEK'S ROOM =================
use('room'); RM=empty('RM',None,(300,0,0)); WP=noisy('wp',(.62,.36,.20),(.56,.31,.17),3,(.85,.95))
mesh('rf',[(-3,-4,0),(3,-4,0),(3,4,0),(-3,4,0)],[(0,1,2,3)],FLR,RM)
def wallbox(y0,y1,z0,z1,m): rbox('rw',(.12,y1-y0,z1-z0),0,m,RM,(-2.0,(y0+y1)/2,(z0+z1)/2))
wallbox(-4,-1.75,0,3,WP);wallbox(-.45,4,0,3,WP);wallbox(-1.75,-.45,0,.95,WP);wallbox(-1.75,-.45,2.25,3,WP)
for y in(-1.75,-1.1,-.45): rbox('rwf',(.16,.07,1.34),.015,WHT,RM,(-1.95,y,1.6),seg=2)
for z in(.95,1.6,2.25): rbox('rwf',(.16,1.37,.07),.015,WHT,RM,(-1.95,-1.1,z),seg=2)
for y in(-1.98,-.22):
    for q in range(5): cyl('cur',.055,1.75,REDP if 0 else mat('curt',(.55,.10,.06),.85),RM,(-1.86,y-.11+q*.055,1.55),n=14)
cyl('rod',.018,2.3,BRASS,RM,(-1.86,-1.1,2.44),(PI/2,0,0),n=12)
mesh('rsky',[(-9,-14,-3),(-9,12,-3),(-9,12,9),(-9,-14,9)],[(3,2,1,0)][::1],NIGHT,RM)
rbox('tb',(1.05,2.3,.06),.025,WOOD,RM,(0,.1,.72),seg=3); [rbox('tl',(.08,.08,.7),.015,WOODD,RM,(sx*.42,.1+sy*1.0,.35),seg=2) for sx in(-1,1) for sy in(-1,1)]
cyl('doi',.36,.006,mat('doily',(.9,.86,.78),.9),RM,(0,-.32,.753),n=36)
for y,z,w,h,c in((.55,1.75,.42,.52,(.9,.55,.3)),(1.15,1.95,.36,.36,(.3,.6,.65)),(1.12,1.50,.34,.28,(.8,.7,.35))): rbox('pf',(.04,w,h),.012,WOODD,RM,(-1.92,y,z),seg=2); rbox('pi',(.045,w-.08,h-.08),.004,mat(f'pic{y}',c,.6),RM,(-1.918,y,z),seg=1); ball('ph',.055,SKN,RM,(-1.89,y,z+.03),(.2,1,1),n=16); ball('pb',.09,mat(f'pics{y}',(c[2],c[0]*.5,c[1]),.7),RM,(-1.893,y,z-.10),(.1,1,.8),n=16)
cyl('lst',.02,1.35,BRASS,RM,(-1.45,2.0,.67),n=12); cyl('lsh',.24,.30,mat('shade2',(1,.72,.42),.7,emit=1.4,ecol=(1,.50,.18)),RM,(-1.45,2.0,1.48),n=32,r2=.15); light('lsl','POINT',(298.55,2.0,1.4),60,(1,.62,.30),.15)
light('rk','AREA',(301.7,-1.5,2.5),95,(1,.78,.55),1.1,target=(300,0,1.0)); light('rf','AREA',(301.6,1.9,1.5),26,(1,.60,.35),1.4,target=(300,.2,1.0)); light('rr','AREA',(298.6,-1.1,2.1),40,(.45,.6,1),1.0,target=(300,0,1.0))
rbox('sock',(.03,.17,.12),.02,WHT,RM,(-1.92,.12,1.08),seg=3)
# open parcel + gifts
OB=empty('OB',RM,(.18,.56,.752),(0,0,.25))
for a in(0,PI/2,PI,3*PI/2): rbox('obs',(.012,.42 if a in(0,PI) else .36,.24),.003,CARD,OB,(.18*math.cos(a)+(0),.21*math.sin(a),.12),(0,0,a),seg=1) if a in(0,PI) else rbox('obs',(.36,.012,.24),.003,CARD,OB,(0,.21*math.sin(a),.12),seg=1)
rbox('obb',(.36,.42,.01),0,CARD,OB,(0,0,.006))
FLP=[]
for sx,sy,rz in((1,0,0),(-1,0,PI),(0,1,PI/2),(0,-1,-PI/2)): e=empty('flp',OB,(sx*.18,sy*.21,.24),(0,0,rz)); rbox('fl',(.17,.41 if sx else .35,.010),.003,CARD,e,(.085,0,0),seg=1); FLP.append((e,rz))
BAT=empty('BAT',OB,(-.02,-.09,.10)); rbox('bt1',(.13,.15,.22),.025,mat('batg',(.08,.55,.18),.35,coat=.4),BAT,(0,0,.11)); rbox('bt2',(.135,.155,.05),.02,GRY,BAT,(0,0,.17)); cyl('btn',.024,.035,LGR,BAT,(0,0,.235),n=20); text('btt','+',.12,STK,BAT,(.068,0,.085),(PI/2,0,PI/2),.002)
PLT=empty('PLT',RM,(.20,.10,.755)); lathe('plt',[(0,.0),(.09,.0),(.155,.022),(.16,.028),(.09,.010),(0,.010)],WHT,PLT); COK=noisy('cok',(.62,.33,.11),(.50,.24,.07),18,(.7,.9),.3); CHC=mat('chc',(.07,.025,.01),.4)
rs=random.Random(5)
for i,(a,z) in enumerate([(0,.022),(1.26,.022),(2.5,.022),(3.77,.022),(5.0,.022),(.6,.050),(2.7,.050),(4.6,.050),(1.5,.078)]):
    r=0.082 if i<5 else(.045 if i<8 else 0); e=empty('ck',PLT,(r*math.cos(a),r*math.sin(a),z),(rs.uniform(-.08,.08),rs.uniform(-.08,.08),a)); cyl('ckk',.050,.024,COK,e,n=24,bev=.009); [ball('chp',.0085,CHC,e,(rs.uniform(-.03,.03),rs.uniform(-.03,.03),.012),n=10) for q in range(6)]
NOTE=empty('NOTE',RM,(.43,.10,.756),(0,0,PI/2-.1)); rbox('nt',(.30,.17,.004),.001,STK,NOTE,(0,0,0),seg=1); text('ntt','UNTUK KURIR\nTERAKHIR',.040,REDP,NOTE,(0,0,.004),(0,0,0),.0006)
CAB=tube('cab',[(-1.90,.12,1.08),(-1.6,.13,1.02),(-1.1,.0,.72),(-.55,.02,.77),(-.1,-.02,.77),(.22,-.05,.77),(.36,-.17,.775),(.33,-.25,.84),(.21,-.262,.93)],.013,mat('cabm',(.9,.35,.05),.5),RM,res=3); PLG=rbox('plg',(.07,.055,.05),.012,GRY,RM,(.185,-.262,.945),(0,.3,0),seg=3)
# fireworks (shared): emissive bursts
use('fw'); FWM=led('fwm',5); FW=[burst(f'fw{i}',95,FWM,40+i,length=.16,w=.011) for i in range(6)]
FWL=[light(f'fwl{i}','AREA',(0,0,-60),0,(1,1,1),1.6) for i in range(2)]
SETS=['street','apt','stairs','stars','city','door8','lift','room','fw','spark','splash','cat','nenek','robot','bolt']
def show(*names):
    for n in SETS: COLL[n].hide_render=n not in names
    zc=CAM.location.z
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; BG=W.node_tree.nodes['Background']
def world(c,s=1): BG.inputs[0].default_value=(*c,1); BG.inputs[1].default_value=s
