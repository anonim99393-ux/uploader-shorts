import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shots3 import *
D={}
for n,a,b in SHOTS:
    P,_,_,_,_=play(n); D[n]=dict(a=a,vel=[round(float(p['vel']),3) for p in P],spin=[round(float(p['spinL']),3) for p in P])
json.dump(dict(shots=D,F9=F9,FAR=FAR,rw=[round(rw(i/24),3) for i in range(int(END*24)+30)],hg=[round(hgust(i/24),3) for i in range(int(END*24)+30)]),open('vc/pose.json','w')); print('dump ok')
