import numpy as np, subprocess, json, soundfile as sf
SR=48000
def load(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(r,np.float32)
C={1:load('vo/out/chunk1.wav'),2:load('vo/out/chunk2.wav')}
# line, chunk, start, end, text shown, gap after (s)
P=[
(1,1,.41,2.68,"Kalau lu taruh kotak kaca di dasar laut,",.1),
(1,1,2.93,7.22,"lu bisa punya kamar tidur yang jendelanya isinya ikan.",.3),
(2,1,7.28,9.05,"Tapi di dalamnya cuma udara.",.25),
(2,1,9.31,10.62,"Begitu talinya dilepas,",.3),
(2,1,10.72,13.48,"kamarnya ngacir ke atas kayak pelampung!",.45),
(3,1,14.31,18.48,"Kamar segini didorong air ke atas sekitar 60 ton.",.25),
(3,1,18.76,21.30,"Itu kira-kira 12 gajah.",.4),
(4,1,21.77,23.20,"Masa lu mau numpuk gajah?",.4),
(4,1,23.66,26.22,"Jadi lu tancepin tiang baja ke dasar laut,",.15),
(4,1,26.43,29.38,"terus lantai kamarnya lu isi puluhan ton pasir.",.22),
(4,1,29.68,31.22,"Ini namanya *balast.*",.45),
(5,1,32.01,32.86,"Kamarnya diem.",.3),
(5,1,33.24,34.92,"Tapi di kedalaman 5 meter,",.12),
(5,1,35.07,38.40,"tiap 1 meter persegi kaca ditekan air 5 ton.",.25),
(5,1,38.71,40.32,"Kaca datarnya melengkung,",.12),
(5,1,40.51,40.84,"terus...",.35),
(5,1,41.16,42.46,"krak! Kasur lu banjir.",.5),
(6,1,43.14,45.00,"Jadi dindingnya lu bikin lengkung,",.08),
(6,1,45.04,47.76,"biar tekanannya nyebar rata sampai ke lantai.",.22),
(6,1,48.06,51.00,"Kacanya lu ganti akrilik setebal 12 senti.",.25),
(6,1,51.28,51.92,"Ditekan lagi,",.3),
(6,1,52.20,52.78,"anteng.",.25),
(6,1,53.02,55.04,"Ini namanya *struktur lengkung.*",.45),
(7,1,55.72,56.68,"Sekarang lu mau masuk.",.25),
(7,1,57.02,57.92,"Pintunya lu buka,",.18),
(7,1,58.10,59.26,"lautnya ikut masuk!",.5),
(8,1,59.61,61.99,"Jadi pintunya lu pindahin ke atas permukaan,",.12),
(8,1,62.22,64.47,"terus lu turun lewat tangga di dalam tabung.",.2),
(8,1,64.64,66.67,"Ini namanya *menara akses.*",.45),
(9,1,67.25,68.68,"Malamnya lu tidur nyenyak.",.35),
(9,1,69.10,70.07,"Paginya lu bangun,",.15),
(9,1,70.25,70.78,"pengap,",.18),
(9,1,71.04,72.10,"kepala pusing.",.2),
(9,1,72.28,74.93,"Soalnya udaranya lu hirup itu-itu terus.",.4),
(10,2,.20,3.54,"Jadi lu pasang dua pipa sampai ke atas laut.",.15),
(10,2,3.71,7.48,"Satu nyedot udara segar,|satu lagi buang udara kotor.",.25),
(10,2,7.83,9.75,"Ini namanya *ventilasi.*",.4),
(11,2,10.20,12.72,"Kamar lu kering, udaranya seger,",.06),
(11,2,12.76,14.83,"lu rebahan ditemenin ikan pari.",.35),
(11,2,15.30,16.96,"Tapi tiap malam, ada bunyi...",.25),
(11,2,17.15,17.98,"kreeek.",.55),
(12,2,18.71,22.80,"Ternyata dari hari pertama,|air asin udah makan tiang baja lu.",.18),
(12,2,22.94,25.80,"Padahal seluruh kamar lu pegangan ke tiang itu.",.45),
(13,2,27.43,29.98,"Jadi lu tempelin balok seng di tiangnya.",.15),
(13,2,30.08,31.86,"Karatnya makan seng duluan,",.1),
(13,2,31.95,33.03,"bajanya selamat.",.22),
(13,2,33.33,34.14,"Sengnya habis,",.1),
(13,2,34.23,35.00,"tinggal ganti.",.25),
(13,2,35.43,37.67,"Ini namanya *anoda korban.*",.5),
(14,2,39.84,42.93,"Selamat, lu udah bikin kamar di dasar laut.",.22),
(14,2,43.21,46.08,"Dan yang kayak gini beneran ada, di Maladewa.",.4),
(15,2,46.36,47.70,"Nginepnya gratis,",.12),
(15,2,47.76,49.69,"tapi yang ngintip dari jendela itu hiu.",.3),
(15,2,49.97,51.40,"Lu berani tidur di sini?",.55),
(16,2,51.97,54.47,"Tulis di komen, habis ini kita bangun apa lagi.",.2),
(16,2,54.71,56.52,"Terus follow Gabut Produktif.",.25),
(17,2,56.87,59.70,"Jangan lupa like, komen, share, dan subscribe!",0),
]
T=1.16; t=.12; out=[]; ph=[]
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
