# Spine for the Remotion film: concat Gemini lines -> public/vo.wav, words.json (char-share timing), edl.json, vo_env.json, lines.json
import json, wave, numpy as np, re
SR=48000; GAP=0.42; LEAD=0.12; HOLD=2.2; FPS=30
L=[l.strip() for l in open('vo/lines.txt') if l.strip()]
D=[l.strip() for l in open('vo/display.txt') if l.strip()]
SP={'20':8,'ke-13':12,'1926':36,'2,5':11,'12':9,'V':4,'110':14,'2024':22,'70':11}
out=np.zeros(int(SR*LEAD),np.float32); words=[]; lines=[]; t=LEAD
for i,txt in enumerate(L):
    w=wave.open(f'vo/{i+1:02d}.wav'); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
    d=len(x)/SR; lines.append({'i':i,'s':round(t,3),'e':round(t+d,3),'text':txt})
    toks=D[i].split(); W=[SP.get(re.sub(r'[^\w,-]','',k).rstrip(','),len(re.sub(r'[^\w]','',k)))+1.2 for k in toks]; tot=sum(W); acc=0
    for k,ww in zip(toks,W):
        s=t+d*acc/tot; acc+=ww; words.append({'w':k,'s':round(s,3),'e':round(t+d*acc/tot,3),'src':0,'line':i})
    g=GAP+{0:0.3,8:1.2}.get(i,0); out=np.concatenate([out,x,np.zeros(int(SR*g),np.float32)]); t+=d+g
total=t-GAP+HOLD; out=np.concatenate([out,np.zeros(max(0,int(total*SR)-len(out)),np.float32)])[:int(total*SR)]
w=wave.open('film/public/vo.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out,-1,1)*32767).astype(np.int16).tobytes()); w.close()
frames=int(round(total*FPS)); hop=SR//FPS
env=[float(np.sqrt(np.mean(out[f*hop:(f+1)*hop]**2))) for f in range(frames)]; m=max(env); env=[round(min(1,e/m*1.6),3) for e in env]
json.dump(words,open('film/src/words.json','w'),ensure_ascii=False)
json.dump(lines,open('film/src/lines.json','w'),ensure_ascii=False,indent=1)
json.dump(env,open('film/src/vo_env.json','w'))
json.dump({'segments':[{'out':0,'src':0,'len':total}],'intro':None,'outro':{'t':lines[-1]['e'],'dur':HOLD,'text':''},'total':total,'frames':frames,'items':[]},open('film/src/edl.json','w'))
print('total',round(total,2),'frames',frames); [print(l['i']+1,l['s'],l['e']) for l in lines]
