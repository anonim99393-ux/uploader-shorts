"""subs.ass: only what a character really says, plus small clock cards (1920x1080)"""
import json
from story import *
D=json.load(open('vo/dur.json')); ts=lambda t: f'{int(t//3600)}:{int(t//60)%60:02d}:{t%60:05.2f}'
H='''[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: S,Baloo 2,88,&H00FFFFFF,&H00FFFFFF,&H00201008,&H90000000,1,0,0,0,100,100,0.5,0,1,5,2,2,120,120,58,1
Style: B,Bungee,150,&H00FFFFFF,&H00FFFFFF,&H00201008,&H90000000,0,0,0,0,100,100,2,0,1,4,3,7,84,0,64,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
'''
E=[]; LINES=SARI+RAKA
for i,(k,t,s) in enumerate(LINES):
    n=LINES[i+1][1]-.04 if i+1<len(LINES) else 999; E.append(f'Dialogue: 0,{ts(t)},{ts(min(t+D[k]+.5,n))},S,,0,0,0,,{{\\fad(80,120)}}'+s)
E.append(f'Dialogue: 0,{ts(91.95)},{ts(93.2)},S,,0,0,0,,{{\\fad(80,120)\\i1}}Meong.')
for a,b,s in BADGE: E.append(f'Dialogue: 1,{ts(a)},{ts(b)},B,,0,0,0,,{{\\fad(350,450)}}'+s)
open('subs.ass','w').write(H+'\n'.join(E)+'\n'); print(len(E),'baris')
