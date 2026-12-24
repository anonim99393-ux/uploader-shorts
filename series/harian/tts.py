import sys,json,base64,wave,os,time,urllib.request,urllib.error
from scripts import S
MODELS=['gemini-3.1-flash-tts-preview','gemini-2.5-flash-preview-tts','gemini-2.5-pro-preview-tts']
dead=set()
def call(text,voices,model):
    if len(voices)==1: sc={"voiceConfig":{"prebuiltVoiceConfig":{"voiceName":list(voices.values())[0]}}}
    else: sc={"multiSpeakerVoiceConfig":{"speakerVoiceConfigs":[{"speaker":k,"voiceConfig":{"prebuiltVoiceConfig":{"voiceName":v}}} for k,v in voices.items()]}}
    b={"contents":[{"parts":[{"text":text}]}],"generationConfig":{"responseModalities":["AUDIO"],"speechConfig":sc}}
    r=urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",data=json.dumps(b).encode(),headers={"Content-Type":"application/json","x-goog-api-key":"dummy"})
    d=json.load(urllib.request.urlopen(r,timeout=400)); return base64.b64decode(d["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
def gen(out,text,voices,nchar):
    if os.path.exists(out): return
    for m in MODELS:
        if m in dead: continue
        for i in range(2):
            try:
                p=call(text,voices,m); dur=len(p)/48000
                if dur<nchar/16*.6: print(out,m,'terlalu pendek',dur); continue
                w=wave.open(out,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(p); w.close(); print(out,m,round(dur,1),'dtk',nchar,'huruf',flush=True)
                open(out+'.model','w').write(m); return
            except urllib.error.HTTPError as e:
                msg=e.read().decode()
                if e.code==429 and ('PerDay' in msg or 'per day' in msg): dead.add(m); print(m,'kuota habis',flush=True); break
                print(out,m,e.code,msg[:160].replace('\n',' '),flush=True); time.sleep(35)
            except Exception as e: print(out,m,repr(e)[:150],flush=True); time.sleep(10)
    print('GAGAL',out)
for k in (sys.argv[1:] or S):
    s=S[k]; os.makedirs(f'{k}/vo',exist_ok=True)
    for gi,(sp,st) in enumerate(s.get('groups') or [(list(s['voices']),s['style'])]):
        L=[l for l in s['lines'] if l[0] in sp]; v={x:s['voices'][x] for x in sp}
        multi=len(v)>1
        head=f"Perform this script in Indonesian ({st}), at a lively natural pace, reading EVERY paragraph to the very end, with a clear one-second pause between paragraphs:\n\n" if multi else f"Say in a {st} tone, in Indonesian, at a lively natural pace, reading EVERY paragraph of the script below to the very end without stopping, with a clear one-second pause between paragraphs:\n\n"
        gen(f'{k}/vo/g{gi}.wav',head+"\n\n".join((f"{l[0]}: " if multi else '')+l[1] for l in L),v,sum(len(l[1]) for l in L))
