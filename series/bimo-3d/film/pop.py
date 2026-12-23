import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shots2 import *
LIM=dict(x=.22,y=.14,z=.075,yaw=.16,rx=.06,pitch=.14,roll=.12,hp=.22,hy=.42,hr=.18)
tot=0
for n,a,b in SHOTS:
    P,se,dr,_,_=play(n); se(); L=None; H=None
    for k,m in LIM.items():
        v=np.array([p[k] for p in P]); d=np.abs(np.diff(np.unwrap(v) if k in('yaw','hy') else v)); w=np.where(d>m)[0]
        if len(w): print(n,k,[(round(a+i/24,2),round(float(d[i]),2)) for i in w[:4]],len(w)); tot+=1
    for i in range(len(P)):   # camera and hands
        dr(i); c=CAM.location.copy(); q=CAM.rotation_euler.to_quaternion(); bpy.context.view_layer.update() if i%1==0 else 0; h=[ARM[j][2].matrix_world.translation.copy() for j in(0,1)]
        if L:
            dc=(c-L[0]).length; da=q.rotation_difference(L[1]).angle; da=min(da,2*PI-da)
            if dc>.20 or da>.12: print(n,'kamera',round(a+i/24,2),round(dc,2),round(da,2))
            for j in(0,1):
                if (h[j]-H[j]).length>.17 and n[:2]!='01': print(n,'tangan',j,round(a+i/24,2),round((h[j]-H[j]).length,2))
        L=(c,q);H=h
    if 'A' in P[0]:   # wheels against the steps: distance between tyre and stair (0 = touching)
        g=[]
        for p in P: g+=[p['z']+RW-(wz(p['A'],RP-TR)+wz(p['A'],RP+TR))/2]
        print(n,'celah roda-tangga maks %.3f m'%max(abs(x) for x in g))
