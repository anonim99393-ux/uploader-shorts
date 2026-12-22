"""subs.ass: time/place badges, subtitles (with VO timings) and the closing call to action, 1920x1080"""
import json
from mix import CUE
D=json.load(open('v/dur.json')); ts=lambda t: f'{int(t//3600)}:{int(t//60)%60:02d}:{t%60:05.2f}'
SUB=dict(a1='Jam 23.50 malam.',a2='Baterai tinggal 5%.',a3='Dan satu paket ini... nggak boleh telat sedetik pun.',b1='Masalahnya, penerima tinggal di lantai 8...',b2='dan lift-nya baru saja pensiun.',c1='Lantai 3, roda kiri mulai protes.',c2='Lantai 5, ada penonton gratis\\Nyang sama sekali nggak membantu.',d1='Di lantai 6, kembang api tetangga\\Nbikin dia sempat oleng.',d2='Satu kesalahan kecil, paket bisa meluncur ke bawah.',e1='Baterai tinggal 1%.',e2='Tangga terakhir terasa seperti gunung.',fd='dan...',fg='gelap.',g1='Ternyata, dari tadi yang dipesan Nenek Sari...',g2='bukan buat dirinya sendiri.',h1="Siapa 'Nenek Sari' di hidup lu?",h2='Ceritain di komen!',h3='Terus mampir lagi ke {\\c&H3FC8FF&}Gabut Produktif{\\c&HFFFFFF&} buat cerita berikutnya.',i1='Jangan lupa like, komen, share, dan subscribe!')
BAD=[(.3,9.6,'23:50 WIB'),(27.2,32.8,'LIFT RUSAK'),(55.4,63.2,'LANTAI 3 - 5'),(75.3,86.6,'LANTAI 3 - 5'),(95.6,104.6,'23:56 WIB'),(135.4,145.2,'BATERAI 1%'),(165.4,172.2,'23:59 WIB'),(190.3,202.4,'00:00 WIB')]
H='''[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: S,Baloo 2,64,&H00FFFFFF,&H00FFFFFF,&H00201008,&H90000000,1,0,0,0,100,100,0.5,0,1,5,2,2,120,120,62,1
Style: B,Bungee,50,&H00FFFFFF,&H00FFFFFF,&H001A2BE0,&H60000000,0,0,0,0,100,100,1,0,3,16,0,7,84,0,74,1
Style: C,Bungee,210,&H003FC8FF,&H00FFFFFF,&H00201008,&H90000000,0,0,0,0,100,100,0,0,1,9,4,9,150,150,90,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
'''
E=[]
def ev(a,b,s,t,l=0): E.append(f'Dialogue: {l},{ts(a)},{ts(b)},{s},,0,0,0,,{t}')
K=list(CUE)
for i,k in enumerate(K):
    if k in SUB:
        nx=CUE[K[i+1]]-.03 if i+1<len(K) else 216; ev(CUE[k],min(CUE[k]+D[k]+.45,nx),'S','{\\fad(80,90)}'+SUB[k])
for a,b,t in BAD: ev(a,b,'B','{\\fad(160,200)\\fscx86\\fscy86\\t(0,170,\\fscx104\\fscy104)\\t(170,260,\\fscx100\\fscy100)}'+t,1)
for i,n in enumerate('54321'): ev(CUE['f'+n],CUE['f'+n]+.92,'C','{\\fad(0,160)\\fscx135\\fscy135\\t(0,180,\\fscx100\\fscy100)}'+n,2)
open('subs.ass','w').write(H+'\n'.join(E)+'\n'); print(len(E))
