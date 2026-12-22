import json,sys,wave,subprocess,re,time,numpy as np
sys.path.insert(0,sys.argv[2]); from stt import stt
v=sys.argv[1]; S=json.load(open('script.json'))[v]; SR=24000
OV=json.load(open('ov.json')).get(v,{}) if __import__('os').path.exists('ov.json') else {}
res=[None]*len(S)
for spk in dict.fromkeys(s for s,_ in S):
    idx=[i for i,(s,t) in enumerate(S) if s==spk]
    if not idx: continue
    f=f'tts/{v}_{spk}.wav'; w=wave.open(f); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32); tot=len(x)/SR
    err=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','silencedetect=noise=-38dB:d=0.18','-f','null','-'],capture_output=True,text=True).stderr
    a=[float(q) for q in re.findall(r'silence_start: (-?[\d.]+)',err)]; b=[float(q) for q in re.findall(r'silence_end: ([\d.]+)',err)]
    sil=list(zip(a,b))
    n=[S[i][1] for i in idx]+['Selesai.']
    p='Audio berisi baris naskah bernomor berikut, dibaca berurutan. Beri waktu mulai dan selesai (detik desimal) tiap baris. JSON: {"lines":[{"n":1,"start":0.0,"end":1.0}]}\n'+'\n'.join(f'{k+1}. {t}' for k,t in enumerate(n))
    for k in range(4):
        try: R=json.loads(stt([f],p))['lines']; break
        except Exception as e: print(e); time.sleep(6)
    st=[r['start'] for r in R]; cuts=[0.0]
    print(v,spk,round(tot,1),[round(q,1) for q in st],'sil',[(round(q,2),round(r-q,2)) for q,r in sil if r-q>.4])
    for k in range(1,len(n)):
        tgt=st[k]; c=max(sil,key=lambda s:min(s[1]-s[0],1.2)*1.0-abs(s[1]-tgt)*.8); cuts.append((c[0]+c[1])/2)
    for k,i in enumerate(idx):
        A,B=cuts[k],cuts[k+1]
        if str(i) in OV: A,B=OV[str(i)]
        s=x[int(A*SR):int(B*SR)]; e=np.convolve(np.abs(s),np.ones(240)/240,'same'); q=np.where(e>130)[0]
        s=s[max(0,q[0]-1400):q[-1]+2200]
        # cap inner pauses at .3 s
        e=np.convolve(np.abs(s),np.ones(240)/240,'same')<130; out=[];run=0
        keep=np.ones(len(s),bool); j=0
        while j<len(s):
            if e[j]:
                h=j
                while h<len(s) and e[h]: h+=1
                if h-j>.3*SR and j>0 and h<len(s): m=(j+h)//2; z=int((h-j-.3*SR)/2); keep[m-z:m+z]=False
                j=h
            else: j+=1
        s=s[keep]; o=f'{v}/vo/l{i:02d}.wav'
        w=wave.open(o,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(s.astype(np.int16).tobytes());w.close()
        res[i]={'i':i,'spk':spk,'text':S[i][1],'file':o,'dur':round(len(s)/SR,3)}
        print(' ',i,round(A,2),round(B,2),res[i]['dur'],round(len(S[i][1])/res[i]['dur'],1),S[i][1][:40])
json.dump(res,open(f'{v}/vo/lines.json','w'),ensure_ascii=False,indent=1); print('TOTAL',v,sum(r['dur'] for r in res))
