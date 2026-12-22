from core import *
# ================= ROBOT (real size ~0.62 m) =================
use('robot')
YEL=mat('yel',(1,.52,.03),.32,coat=.5); YEL2=mat('yel2',(.93,.36,.02),.4,coat=.3); GRY=mat('gry',(.09,.10,.13),.45); LGR=mat('lgr',(.55,.58,.62),.35,.6)
RUB=mat('rub',(.02,.02,.025),.75); BLK=mat('blk',(.006,.008,.014),.08,coat=1); RED=noisy('red',(.62,.03,.03),(.75,.06,.05),60,(.7,.9),.3)
CARD=noisy('card',(.50,.30,.15),(.58,.36,.19),14,(.75,.9),.12,stretch=(1,1,5)); TAPE=mat('tape',(.72,.55,.33),.3); INK=mat('ink',(.03,.02,.02),.7); STK=mat('stk',(.95,.93,.88),.6); REDP=mat('redp',(.75,.03,.03),.5)
LED=led('led',2.3); LEDB=led('ledb',2.0)
RS=.65
R=empty('R'); R.scale=(RS,)*3
RB=empty('RB',R,(0,0,.2))            # lean pivot = axle
rbox('body',(.46,.52,.46),.12,YEL,RB,(0,0,.27),seg=6)
rbox('belt',(.475,.535,.07),.03,GRY,RB,(0,0,.10))
rbox('chest',(.03,.34,.17),.014,BLK,RB,(.228,0,.30))
CELL=[rbox(f'cell{i}',(.02,.044,.10),.008,LEDB,RB,(.243,-.112+.056*i,.30)) for i in range(5)]
rbox('cellnub',(.02,.018,.05),.006,GRY,RB,(.24,.156,.30))
cyl('neck',.10,.10,GRY,RB,(0,0,.53))
# scarf
torus('scarf',.155,.055,RED,RB,(0,0,.535)); SCF=empty('SCF',RB,(-.12,.12,.52)); rbox('sct1',(.035,.10,.22),.015,RED,SCF,(-.03,0,-.10)); SC2=empty('SC2',SCF,(-.03,0,-.20)); rbox('sct2',(.032,.11,.16),.014,RED,SC2,(0,0,-.07))
RH=empty('RH',RB,(0,0,.57))
rbox('head',(.42,.62,.42),.14,YEL,RH,(0,0,.21),seg=6); rbox('screen',(.05,.50,.29),.022,BLK,RH,(.195,0,.21),seg=5)
for s in(-1,1): cyl('ear',.095,.07,GRY,RH,(0,s*.325,.21),(PI/2,0,0),bev=.02); cyl('earc',.055,.02,YEL2,RH,(0,s*.365,.21),(PI/2,0,0),bev=.006)
ANT=empty('ANT',RH,(-.03,.12,.41)); cyl('antr',.010,.17,GRY,ANT,(0,0,.08)); ANTB=ball('antb',.034,LEDB,ANT,(0,0,.18))
# courier cap (blue, tilted back)
BLU=noisy('blu',(.02,.10,.42),(.03,.13,.5),50,(.6,.8),.2); CAP=empty('CAP',RH,(-.02,-.03,.395),(0,-.10,.06))
lathe('capd',[(.225,0),(.232,.035),(.225,.08),(.19,.125),(.12,.155),(0,.165)],BLU,CAP); rbox('capb',(.20,.32,.022),.010,BLU,CAP,(.255,0,.012),(0,.12,0)); rbox('capp',(.02,.10,.05),.008,STK,CAP,(.226,0,.065),(0,-.12,0))
EYES=empty('EYES',RH,(.224,0,.225)); EYE=[];HRT=[];BRW=[]
def heart(name,m,parent):
    P=[]
    for i in range(48):
        a=2*PI*i/48; P.append((0,16*math.sin(a)**3/17,(13*math.cos(a)-5*math.cos(2*a)-2*math.cos(3*a)-math.cos(4*a))/17))
    V=P+[(.12,y*.96,z*.96) for _,y,z in P]; n=48
    return mesh(name,V,[tuple(range(n,2*n)),tuple(range(n-1,-1,-1))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],m,parent)
for k,s in enumerate((-1,1)):
    EYE.append(rbox(f'eye{k}',(.016,.095,.14),.0075,LED,EYES,(0,s*.115,0),seg=3)); bm=EYE[-1]
    h=heart(f'hrt{k}',LED,EYES); h.location=(0,s*.115,0); HRT.append(h); BRW.append(rbox(f'brw{k}',(.016,.10,.020),.007,LED,EYES,(0,s*.115,.105)))
MOU=rbox('mou',(.014,.075,.016),.006,LED,EYES,(0,0,-.095)); SMI=torus('smi',.05,.009,LED,EYES,(0,0,-.065),(PI/2,0,PI/2),arc=PI*.8,start=PI*1.1,n=16,k=8)
# arms
ARM=[]
for k,s in enumerate((-1,1)):
    a=empty(f'sh{k}',RB,(0,s*.29,.40)); ball('shb',.062,GRY,a); caps('up',.036,.17,LGR,a); e=empty(f'el{k}',a,(0,0,-.18)); ball('elb',.044,GRY,e); caps('fo',.036,.13,YEL,e,r2=.045)
    h=empty(f'ha{k}',e,(0,0,-.165)); ball('palm',.050,GRY,h)
    for q in(-1,1): caps('fin',.018,.055,GRY,h,(.012,q*.026,-.02),(q*.25,0,0))
    caps('thumb',.017,.045,GRY,h,(.035,0,-.01),(0,-.6,0)); ARM.append((a,e,h))
FING=caps('point',.017,.10,GRY,ARM[0][2],(0,0,-.02)); BTIP=ball('btip',.022,mat('tip',(.7,.72,.75),.25,.8),ARM[0][2],(0,0,-.125))
# wheels
WH=[]
for k,s in enumerate((-1,1)):
    w=empty(f'wb{k}',R,(0,s*.33,.2)); sp=empty(f'ws{k}',w); torus('tyre',.155,.048,RUB,sp,rot=(PI/2,0,0)); cyl('rim',.125,.055,LGR,sp,rot=(PI/2,0,0),bev=.01); cyl('hub',.05,.09,YEL,sp,rot=(PI/2,0,0),bev=.012)
    for i in range(12): a=2*PI*i/12; rbox('trd',(.03,.085,.02),.006,RUB,sp,(.2*math.cos(a),0,.2*math.sin(a)),(0,-a+PI/2,0),seg=2)
    for i in range(5): a=2*PI*i/5; rbox('spk',(.035,.07,.075),.008,YEL2,sp,(.082*math.cos(a),0,.082*math.sin(a)),(0,-a+PI/2,0),seg=2)
    WH.append((w,sp))
CST=empty('CST',RB,(-.20,0,-.13)); torus('cst',.045,.022,RUB,CST,rot=(PI/2,0,0),n=20)
# rack + parcel
rbox('rack',(.32,.40,.03),.012,GRY,RB,(-.37,0,.10)); [rbox('rk',(.025,.025,.30),.008,GRY,RB,(-.235,s*.17,.24)) for s in(-1,1)]
BX=empty('BX',RB,(-.38,0,.117))
def parcel(P,open_=False):
    o=rbox('box',(.36,.46,.34),.010,CARD,P,(0,0,.17),seg=2)
    rbox('tp',(.364,.07,.344),.008,TAPE,P,(0,0,.17),seg=2)
    lab=rbox('lab',(.004,.43,.27),.0015,STK,P,(-.181,0,.165),seg=1)
    text('l1','JANGAN DIBUKA',.051,INK,P,(-.184,0,.232),(PI/2,0,-PI/2),.001); text('l2','SEBELUM',.047,INK,P,(-.184,0,.182),(PI/2,0,-PI/2),.001); text('l3','00.00',.108,REDP,P,(-.184,0,.102),(PI/2,0,-PI/2),.001)
    for s in(-1,1):
        rbox('labs',(.26,.004,.13),.0015,STK,P,(0,s*.2315,.19),seg=1); r=(PI/2,0,0 if s<0 else PI)
        text('ls','JANGAN DIBUKA\nSEBELUM 00.00',.031,REDP,P,(0,s*.2345,.19),r,.001,1.05)
    return o
parcel(BX)
RKEY=light('rkey','AREA',(1.5,-.9,1.7),16,(1,.86,.7),.9,R,(0,0,.5)); RRIM=light('rrim','AREA',(-1.5,1.0,1.5),22,(.45,.6,1),.6,R,(0,0,.6))
CY=(.03,.62,1);WARN=(1,.045,.01)
P0=dict(x=0,y=0,z=0,yaw=0,pitch=0,roll=0,spin=0,spinL=None,wob=0,offL=(0,0,0),wL=0,hy=0,hp=0,hr=0,eye=1,wide=1,worry=0,glow=1,col=CY,heart=0,smile=0,mouth=1,lx=0,ly=0,aL=(0,.12,-.35),aR=(0,.12,-.35),bt=0,br=0,by=0,bs=(0,0),bz=0,cells=1,cc=WARN,ant=1,scf=.2,scw=0,key=1,rim=1,point=0,scale=1,capz=0)
def robot(**k):
    p=dict(P0); p.update(k); R.location=(p['x'],p['y'],p['z']); R.rotation_euler=(0,0,p['yaw']); R.scale=(RS*p['scale'],)*3
    RB.rotation_euler=(p['roll'],p['pitch'],0); RH.rotation_euler=(p['hr'],p['hp'],p['hy'])
    for i,(w,s) in enumerate(WH): s.rotation_euler=(0,p['spin'] if (i==0 or p['spinL'] is None) else p['spinL'],0)
    w=WH[1][0]; w.location=(p['offL'][0],.33+p['offL'][1],.2+p['offL'][2]); w.rotation_euler=(p['wob'],0,p['wL'])
    g=p['glow']; col=(*p['col'],g); EYES.location=(.224,p['lx'],.225+p['ly'])
    for i,s in enumerate((-1,1)):
        o=p['eye']*(1-p['heart']); EYE[i].scale=(1,p['wide']*(1 if p['heart']<.99 else .001),max(.06,o) if p['heart']<.5 else .001); EYE[i].rotation_euler=(s*.22*p['worry'],0,0); EYE[i].color=col
        HRT[i].scale=(.12,.098*max(p['heart'],.001),.098*max(p['heart'],.001)); HRT[i].color=(1,.02,.09,g*.85)
        BRW[i].location=(0,s*.115,.085+.022*o+.012*abs(p['worry'])); BRW[i].rotation_euler=(-s*.42*p['worry'],0,0); BRW[i].color=(*p['col'],g*min(1,abs(p['worry'])*1.5)); BRW[i].scale=(1,1,1) if abs(p['worry'])>.05 else (1,1,.001)
    MOU.scale=(1,p['mouth'],1) if p['smile']<.5 else (.001,)*3; MOU.color=col; SMI.scale=(1,1,1) if p['smile']>=.5 else (.001,)*3; SMI.color=col
    for i,a in enumerate((p['aR'],p['aL'])):
        s=(-1,1)[i]; ARM[i][0].rotation_euler=(s*a[1],-a[0],0); ARM[i][1].rotation_euler=(0,a[2],0)
    FING.scale=BTIP.scale=(max(p['point'],.001),)*3
    BX.location=(-.38+p['bs'][0],p['bs'][1],.117+p['bz']); BX.rotation_euler=(p['br'],p['bt'],p['by'])
    for i,c in enumerate(CELL): f=cl(p['cells']-i); c.color=(*p['cc'],.035+f)
    ANTB.color=(*p['cc'],.05+p['ant']); SCF.rotation_euler=(p['scw']*.3,p['scf'],p['scw']); SC2.rotation_euler=(p['scw']*.5,p['scf']*.6,0)
    RKEY.data.energy=16*p['key']; RRIM.data.energy=22*p['rim']
# a loose bolt
use('bolt'); BOLT=empty('BOLT'); cyl('bh',.022,.014,LGR,BOLT,n=6); cyl('bs',.010,.05,LGR,BOLT,(0,0,-.03),n=12)
# sparks
use('spark'); SPK=[burst(f'spk{i}',26,led('sparkm',30),i,length=.25,w=.010) for i in range(3)]
use('splash'); WAT=mat('wat',(.5,.7,.9),.05,trans=.6); SPL=[burst(f'spl{i}',70,WAT,20+i,length=.10,w=.022,up=.9) for i in range(2)]
# ================= CAT =================
use('cat')
FUR=noisy('fur',(.95,.36,.05),(.62,.17,.015),2.6,(.75,.9),.25,wave=2.2,stretch=(1.1,.35,.35)); CRM=mat('crm',(1,.80,.55),.8); PNK=mat('pnk',(.95,.35,.35),.5); EYG=mat('eyg',(.72,.85,.10),.12,coat=1); FURP=mat('furp',(.93,.33,.045),.85)
C=empty('C'); CB=empty('CB',C); ball('cbody',.20,FUR,CB,(0,0,.17),(1.12,1.0,.92)); ball('cbel',.15,CRM,CB,(.095,0,.14),(.95,.85,.9)); ball('chip1',.11,FUR,CB,(-.06,.12,.08),(1.2,.8,.8)); ball('chip2',.11,FUR,CB,(-.06,-.12,.08),(1.2,.8,.8))
for s in(-1,1): ball('cpaw',.045,CRM,CB,(.19,s*.06,.025),(1.4,1,.7)); caps('cleg',.045,.12,FURP,CB,(.16,s*.065,.16),(0,-.1,0))
CH=empty('CH',CB,(.09,0,.33)); ball('chead',.135,FUR,CH,(0,0,.06),(.95,1.14,.92))
for s in(-1,1):
    cyl('cear',.055,.10,FURP,CH,(-.01,s*.085,.18),(-s*.28,0,0),n=24,r2=.004); cyl('ceari',.034,.07,PNK,CH,(.022,s*.083,.172),(-s*.28,.05,0),n=20,r2=.003); ball('chk',.050,CRM,CH,(.105,s*.036,.025),(.8,1,.8))
    e=empty('ce',CH,(.098,s*.058,.082),(0,0,s*.35)); ball('ceb',.036,EYG,e); ball('cpu',.017,INK,e,(.028,0,0),(.5,.55,1.25))
    for q in(-1,0,1): tube('wsk',[(.12,s*.05,.02+q*.008),(.13,s*.12,.022+q*.022),(.12,s*.19,.012+q*.035)],.0016,STK,CH,res=2)
CLID=[]
for s in(-1,1): e=empty('cl',CH,(.098,s*.058,.082)); o=ball('cld',.0395,FURP,e); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<-.001],context='VERTS'); bm.to_mesh(o.data); bm.free(); CLID.append(e)
ball('cnose',.015,PNK,CH,(.147,0,.048),(.7,1.2,.8)); CJ=ball('cjaw',.030,CRM,CH,(.10,0,-.005),(1,1,.7)); CMO=ball('cmo',.026,mat('mo',(.35,.04,.05),.5),CH,(.128,0,-.002),(.5,1,.05))
TL=[];p_=CB;l_=(-.19,0,.08)
for i in range(9): e=empty(f'tl{i}',p_,l_); ball('tls',.042-.0015*i,FURP if i%2 else FUR,e,(-.022,0,0),(1.25,1,1),n=20); TL.append(e);p_=e;l_=(-.045,0,0)
def cat(t,x,y,z,yaw,hy=0,hp=0,lid=.5,mouth=0,br=1):
    C.location=(x,y,z);C.rotation_euler=(0,0,yaw); k=1+.018*math.sin(t*2.4)*br; CB.scale=(k,k,1+.012*math.sin(t*2.4)); CH.rotation_euler=(0,hp,hy)
    for e in CLID: e.rotation_euler=(0,lerp(-1.1,.95,lid),0)
    CMO.scale=(.5,1+.3*mouth,.05+1.3*mouth); CJ.location=(.10,0,-.005-.03*mouth)
    for i,e in enumerate(TL): e.rotation_euler=(0,.10 if i<2 else .10-.05*i,.30*math.sin(t*1.8-i*.45)+(.1))
# ================= NENEK SARI =================
use('nenek')
SKN=mat('skn',(.62,.34,.20),.55,sub=.15); HAR=noisy('har',(.72,.72,.75),(.55,.55,.60),7,(.5,.7),.4,wave=1.5,stretch=(1,3,1)); DRS=noisy('drs',(.42,.06,.22),(.52,.10,.28),20,(.8,.9),.1); CRD=noisy('crd',(.08,.36,.33),(.10,.42,.38),45,(.85,.95),.5); GLD=mat('gld',(.9,.6,.2),.25,1); BLS=mat('bls',(.85,.32,.25),.6); DRK=mat('drk',(.05,.02,.02),.5)
N=empty('N'); NB=empty('NB',N)
lathe('ndress',[(.30,-.75),(.30,-.3),(.27,0),(.25,.18),(.215,.30),(.14,.375),(.07,.40),(0,.40)],DRS,NB,scale=(.86,1.08,1)); lathe('ncard',[(.315,-.75),(.315,-.3),(.285,0),(.265,.18),(.23,.31),(.16,.385)],CRD,NB,(-.022,0,.002),scale=(.86,1.10,1))
cyl('nneck',.062,.12,SKN,NB,(0,0,.42)); NH=empty('NH',NB,(.01,0,.47)); ball('nhead',.175,SKN,NH,(0,0,.14),(.95,.98,1.05)); ball('nhair',.190,HAR,NH,(-.030,0,.172),(.97,1.03,1.0)); ball('nbun',.085,HAR,NH,(-.13,0,.345)); torus('nbunr',.055,.014,REDP,NH,(-.115,0,.30),(0,-.35,0))
ball('nnose',.030,SKN,NH,(.170,0,.115),(1,1.1,.95))
for s in(-1,1):
    ball('near',.036,SKN,NH,(0,s*.172,.12),(.6,.5,1)); ball('nch',.040,BLS,NH,(.128,s*.092,.085),(.35,1,.8)); torus('ngl',.050,.0055,GLD,NH,(.172,s*.063,.152),(0,PI/2,s*.22),n=28,k=8); torus('neye',.028,.0065,DRK,NH,(.158,s*.063,.140),(PI/2,0,PI/2+s*.25),arc=PI*.8,start=PI*.1,n=14,k=6); torus('nbr',.040,.007,HAR,NH,(.150,s*.066,.192),(PI/2,0,PI/2+s*.3),arc=PI*.55,start=PI*.22,n=12,k=6); tube('ntp',[(.165,s*.112,.155),(.09,s*.165,.16),(.0,s*.18,.15)],.004,GLD,NH,res=2)
tube('nbrg',[(.178,-.016,.155),(.186,0,.162),(.178,.016,.155)],.0045,GLD,NH,res=2); torus('nsm',.052,.007,DRK,NH,(.153,0,.085),(PI/2-.15,0,PI/2),arc=PI*.72,start=PI*1.14,n=18,k=6)
NA=[]
for s in(-1,1):
    a=empty('na',NB,(-.01,s*.235,.29)); ball('nsh',.078,CRD,a); caps('nup',.070,.22,CRD,a,r2=.058); e=empty('ne',a,(0,0,-.23)); caps('nfo',.058,.17,CRD,e,r2=.05); torus('ncf',.046,.014,CRD,e,(0,0,-.195)); h=empty('nh',e,(0,0,-.225)); ball('nha',.046,SKN,h,(0,0,-.02),(.75,1,1.2)); caps('nth',.016,.04,SKN,h,(.022,0,0),(0,-.8,0))
    for q in range(3): caps('nfi',.0145,.045,SKN,h,(.0,-.026+.026*q,-.05),(0,-.25,0))
    NA.append((a,e,h))
def nenek(t,x,y,z,yaw,bow=0,hy=0,hp=0,hr=0,aL=(.6,.1,.8),aR=(.6,.1,.8)):
    N.location=(x,y,z);N.rotation_euler=(0,0,yaw);NB.rotation_euler=(0,bow,0);NB.scale=(1,1,1+.006*math.sin(t*2));NH.rotation_euler=(hr,hp,hy)
    for i,a in enumerate((aR,aL)): s=(-1,1)[i]; NA[i][0].rotation_euler=(s*a[1],-a[0],0); NA[i][1].rotation_euler=(0,-a[2],0)
