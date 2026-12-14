import json,subprocess,re,math
T=[("N","Hujan paling deras tahun ini… dan Raka lupa bawa payung."),("R","Aduh, basah semua nih!"),
("N","Di pojok halte, ada payung tua. Nggak ada pemiliknya."),("R","Pinjem bentar, ya…"),
("N","Begitu dibuka… hujan di atas Raka berhenti total!"),("R","Wih, payung ajaib!"),
("N","Tapi hujannya nggak hilang. Hujannya pindah… ke nenek di sebelahnya."),("R","Eh, Nek… sini, kita pakai berdua aja."),
("B","Makasih ya, Nak."),("N","Hujan pun reda… dan langit berubah jadi pelangi. Kadang keajaiban itu… ya kita sendiri."),
("N","Mau cerita Raka berikutnya? Follow Gabut Produktif!"),("R","Jangan lupa like, komen, share, dan subscribe!")]
EXTRA={4:1.3,5:.3,9:.6,10:1.6}
def dur(i): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'vo/L{i+1:02d}.mp3']))
t=.2;L=[];caps=[]
for i,(sp,x) in enumerate(T):
    t+=EXTRA.get(i,0);d=dur(i);L.append({"s":round(t,3),"d":round(d,3),"sp":sp})
    cs=[]
    for s in re.split(r'(?<=[.!?…])\s+',x):
        w=s.split();n=max(1,math.ceil(len(s)/34));idx=[round(len(w)/n*j) for j in range(n+1)]
        cs+=[' '.join(w[idx[j]:idx[j+1]]) for j in range(n)]
    tot=sum(len(c) for c in cs);u=t
    for c in cs:
        cd=d*len(c)/tot;caps.append({"s":round(u,3),"e":round(u+cd,3),"t":c,"sp":sp});u+=cd
    t+=d+.8
DUR=round(t+1.4,2);json.dump({"L":L,"caps":caps,"DUR":DUR},open('timeline.json','w'))
print(DUR,[l["s"] for l in L])
