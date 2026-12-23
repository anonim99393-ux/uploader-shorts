import numpy as np, subprocess, json, soundfile as sf
SR=48000
def load(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(r,np.float32)
DU=10.17
C={1:load('vo/out/chunk1.wav'),2:load('vo/out/chunk2.wav'),3:load('../kamar-laut/vo/out/chunk2.wav')}
# line, chunk, start, end, text shown, gap after (s)
P=[
(1,1,.22,1.95,"Kalau lu bangun rumah di Bulan,",.1),
(1,1,2.08,5.10,"jendela kamar lu pemandangannya planet Bumi.",.3),
(2,1,5.45,8.05,"Tapi di luar sana nggak ada udara.",.25),
(2,1,8.09,DU,"Begitu rumahnya lu isi udara,",.35),
(2,1,DU,10.68,"duar!",.25),
(2,1,10.71,12.02,"Meledak kayak balon.",.45),
(3,1,12.24,17.98,"Soalnya udara di dalam ngedorong|tiap 1 meter persegi dinding sekuat 10 ton.",.25),
(3,1,18.26,20.00,"Itu kira-kira 2 gajah.",.4),
(4,1,20.44,22.70,"Masa dindingnya ditahan gajah juga?",.35),
(4,1,23.18,25.22,"Jadi rumahnya lu bikin bulet,",.1),
(4,1,25.27,26.56,"dari kain super kuat,",.15),
(4,1,26.73,27.48,"terus lu tiup.",.35),
(4,1,27.90,28.88,"Makin ditekan,",.08),
(4,1,28.90,29.85,"makin kenceng.",.25),
(4,1,30.19,31.97,"Ini namanya *modul tiup.*",.45),
(5,1,32.58,34.43,"Rumahnya berdiri.",.25),
(5,1,34.76,35.84,"Tapi di Bulan,",.1),
(5,1,35.92,39.68,"batu sekecil pasir bisa jatuh|20 kali lebih kenceng dari peluru.",.3),
(5,1,40.00,40.44,"Cus!",.3),
(5,1,40.62,41.98,"Kasur lu bolong.",.45),
(6,1,42.40,45.73,"Jadi rumahnya lu kubur pakai tanah Bulan yang tebel.",.18),
(6,1,45.83,46.85,"Batunya nyangkut,",.12),
(6,1,46.97,48.19,"radiasinya ketahan.",.25),
(6,1,48.58,50.33,"Tanah ini namanya *regolit.*",.45),
(7,1,51.20,53.50,"Sekarang lu mau keluar jalan-jalan.",.22),
(7,1,53.73,54.74,"Pintunya lu buka,",.12),
(7,1,54.83,56.09,"udaranya keluar semua.",.3),
(7,1,56.28,57.18,"Lu juga.",.55),
(8,1,57.85,59.72,"Jadi lu bikin dua pintu.",.22),
(8,1,59.92,60.92,"Masuk ruang kecil,",.12),
(8,1,61.05,61.50,"tutup,",.18),
(8,1,61.66,62.64,"udaranya disedot,",.15),
(8,1,62.80,64.44,"baru pintu luarnya dibuka.",.25),
(8,1,64.81,66.31,"Ini namanya *airlock.*",.45),
(9,2,.22,1.72,"Terus malam datang.",.25),
(9,2,1.84,4.43,"Satu malam di Bulan itu 14 hari.",.25),
(9,2,4.75,6.13,"Panel surya lu mati,",.12),
(9,2,6.28,8.66,"dinginnya minus 170 derajat.",.45),
(10,2,9.54,12.77,"Jadi rumahnya lu pindahin|ke gunung di kutub selatan,",.12),
(10,2,12.91,14.62,"yang hampir selalu kena matahari.",.25),
(10,2,14.99,17.24,"Ini namanya *puncak cahaya abadi.*",.45),
(11,2,17.92,20.03,"Lampu nyala, kamar anget,",.15),
(11,2,20.25,22.60,"sekali lompat lu nyampe langit-langit.",.3),
(11,2,22.69,24.29,"Tapi tiap abis jalan-jalan,",.14),
(11,2,24.48,26.17,"pintu lu makin susah ditutup.",.5),
(12,2,26.92,28.76,"Ternyata dari hari pertama,",.1),
(12,2,28.86,30.74,"debu Bulan ikut masuk di baju lu.",.22),
(12,2,30.99,33.08,"Debunya tajem kayak pecahan kaca,",.12),
(12,2,33.23,35.30,"dan karet pintu lu digerus terus.",.45),
(13,2,35.96,38.02,"Jadi bajunya lu tinggal di luar,",.12),
(13,2,38.15,39.25,"nempel di dinding.",.18),
(13,2,39.38,40.85,"Lu masuk lewat punggungnya,",.1),
(13,2,40.93,41.92,"debunya nggak ikut.",.25),
(13,2,42.24,43.69,"Ini namanya *suitport.*",.5),
(14,2,44.38,46.96,"Selamat, lu udah bikin rumah di Bulan.",.22),
(14,2,47.12,50.31,"Dan NASA beneran lagi nyiapin markas di kutub selatannya.",.4),
(15,2,50.97,52.25,"Rumahnya gratis,",.12),
(15,2,52.45,53.85,"tapi kalau lu kangen bakso,",.15),
(15,2,53.96,56.40,"jaraknya hampir 400 ribu kilo.",.3),
(15,2,56.71,57.98,"Lu betah tinggal di sini?",.6),
(16,2,58.30,61.04,"Tulis di komen, habis ini kita bangun apa lagi.",.2),
(16,2,61.27,63.03,"Terus follow Gabut Produktif.",.25),
(17,3,56.87,59.70,"Jangan lupa like, komen, share, dan subscribe!",0),
]
T=1.14; t=.12; out=[]; ph=[]
for ln,c,a,b,txt,g in P:
    x=C[c][int(a*SR):int(b*SR)].copy(); f=int(.012*SR); x[:f]*=np.linspace(0,1,f); x[-f:]*=np.linspace(1,0,f)
    sf.write('vo/_i.wav',x,SR); subprocess.run(['ffmpeg','-v','error','-y','-i','vo/_i.wav','-af',f'atempo={T}','-ar',str(SR),'vo/_o.wav'],check=True)
    y=sf.read('vo/_o.wav')[0]; d=len(y)/SR
    out.append((t,y)); sub=txt.split('|'); tot=sum(map(len,sub)); u=t
    for s in sub:
        w=d*len(s)/tot; ph.append(dict(i=len(ph),l=ln,a=round(u,3),b=round(u+w,3),s=s)); u+=w
    t+=d+g*.92
DUR=round(t+1.3,2); v=np.zeros(int(DUR*SR)+1,np.float32)
for s,y in out: i=int(s*SR); v[i:i+len(y)]+=y
sf.write('vo/vo.wav',v,SR); json.dump(dict(dur=DUR,p=ph),open('timeline.json','w'),ensure_ascii=False)
open('film/data.js','w').write('export const DUR=%s;\nexport const P=%s;\n'%(DUR,json.dumps(ph,ensure_ascii=False,indent=0)))
print(DUR); print(' '.join(f"{p['i']}@{p['a']:.1f}" for p in ph))
