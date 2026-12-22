import json,sys,base64,wave,time,urllib.request,urllib.error,os
S=json.load(open('script.json'))
ST={'raka':'cheerful, casual, energetic young Jakarta storyteller','raka27':'calm, relaxed, slightly deadpan, casual Jakarta'}
V={'raka':'Puck','raka27':'Orus'}
MODELS=['gemini-2.5-flash-preview-tts','gemini-3.1-flash-tts-preview','gemini-2.5-pro-preview-tts']
for v in S:
  for spk in ('raka','raka27'):
    L=[t for s,t in S[v] if s==spk]
    out=f'tts/{v}_{spk}.wav'
    if not L or os.path.exists(out): continue
    txt=f"Say in a {ST[spk]} tone, in Indonesian, at a lively quick pace, reading EVERY paragraph of the script below to the very end, with a clear one-second pause between paragraphs:\n\n"+"\n\n".join(L+['Selesai.'])
    body={"contents":[{"parts":[{"text":txt}]}],"generationConfig":{"responseModalities":["AUDIO"],"speechConfig":{"voiceConfig":{"prebuiltVoiceConfig":{"voiceName":V[spk]}}}}}
    ok=False
    for m in list(MODELS):
      for k in range(3):
        try:
          d=json.load(urllib.request.urlopen(urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent",data=json.dumps(body).encode(),headers={"Content-Type":"application/json","x-goog-api-key":"dummy"}),timeout=400))
          a=base64.b64decode(d["candidates"][0]["content"]["parts"][0]["inlineData"]["data"]); ok=True; break
        except urllib.error.HTTPError as e:
          msg=e.read().decode(); print(v,spk,m,e.code,msg[:160].replace('\n',' '),flush=True)
          if e.code==429 and ('PerDay' in msg or 'per day' in msg): MODELS.remove(m); break
          if e.code in(400,404): MODELS.remove(m); break
          time.sleep(35)
        except KeyError: print('no audio',flush=True); time.sleep(5)
      if ok: break
    if not ok: print('GAGAL',v,spk); continue
    w=wave.open(out,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(a); w.close()
    print('OK',v,spk,m,round(len(a)/48000,1),'s',flush=True)
