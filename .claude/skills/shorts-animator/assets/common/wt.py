import json
def loader(d):
    T=json.load(open(f'{d}/timeline.json'));S,D,L=T['S'],T['D'],T['L']
    def wt(i,w,off=0,occ=0):
        k=-1
        for _ in range(occ+1):k=L[i].lower().find(w.lower(),k+1)
        assert k>=0,(i,w);return round(S[i]+D[i]*k/len(L[i])+off,3)
    return S,wt
