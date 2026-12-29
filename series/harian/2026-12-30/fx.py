import sys
def sub(k,L):
    p=f'{k}/film/film.js'; s=open(p).read()
    for a,b in L:
        n=s.count(a)
        if n!=1: print('!!',k,n,a[:70])
        s=s.replace(a,b)
    open(p,'w').write(s)
