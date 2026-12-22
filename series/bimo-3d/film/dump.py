import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shots2 import *
D={}
for n,a,b in SHOTS:
    P,_,_,_,_=play(n); D[n]=dict(a=a,vel=[round(float(p['vel']),3) for p in P],z=[round(float(p['z']),4) for p in P],spin=[round(float(p['spinL']),3) for p in P],bz=[round(float(p['bz']),4) for p in P],pitch=[round(float(p['pitch']),3) for p in P],box=int(P[0]['box']),stairs=int('A' in P[0]))
json.dump(dict(shots=D,F6=F6,F7=F7),open('vc/pose.json','w')); print('dump ok')
