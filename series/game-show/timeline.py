import json,subprocess
T=["Musim hujan, lemari bau apek, helm berembun, kabel charger putus? Tiga trik ini beresin semuanya!",
"Ronde 1: lemari bau apek.",
"Bau apek itu dari jamur yang suka lembap. Taruh wadah terbuka isi arang atau baking soda di pojok lemari, ganti tiap sebulan.",
"Dan jangan pernah masukin baju yang belum kering total!",
"Ronde 2: kaca helm berembun.",
"Embun muncul karena napas hangat ketemu kaca dingin. Oles sabun cair tipis di bagian dalam kaca, lalu lap sampai bening.",
"Lapisan sabun bikin uapnya rata, nggak jadi butiran. Kalau kacanya punya lapisan anti-embun bawaan, cukup buka kaca sedikit biar ada aliran udara.",
"Ronde 3: kabel charger awet.",
"Cabut dari kepalanya, jangan tarik kabelnya. Gulung longgar, jangan dilipat tajam di ujung.",
"Dan kalau port HP basah kena hujan, keringkan dulu, baru dicas!",
"Mau trik musim hujan lainnya? Follow Gabut Produktif, biar nggak ketinggalan ronde berikutnya!",
"Jangan lupa like, komen, share, dan subscribe!"]
def dur(i): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'vo/L{i+1:02d}.mp3']))
import math
def chunks(text):
    import re
    out=[]
    for s in re.split(r'(?<=[.!?])\s+',text):
        w=s.split(); n=max(1,math.ceil(len(s)/40)); k=math.ceil(len(w)/n)
        # balance
        per=len(w)/n; idx=[round(per*j) for j in range(n+1)]
        out+= [' '.join(w[idx[j]:idx[j+1]]) for j in range(n) if idx[j]<idx[j+1]]
    return out
t=0.15; L=[]; caps=[]
for i,x in enumerate(T):
    if i in (1,4,7,10): t+=1.1   # round card / CTA card before
    d=dur(i); L.append({"s":round(t,3),"d":round(d,3)})
    cs=chunks(x); tot=sum(len(c) for c in cs); u=t
    for c in cs:
        cd=d*len(c)/tot; caps.append({"s":round(u,3),"e":round(u+cd,3),"t":c}); u+=cd
    t+=d+0.55
DUR=round(t+0.9,2)
json.dump({"L":L,"caps":caps,"DUR":DUR},open('timeline.json','w'),indent=0)
print(DUR,[l["s"] for l in L]); print([c["t"] for c in caps])
