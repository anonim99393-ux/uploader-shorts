import json,sys,base64,wave,time,urllib.request,urllib.error,os
S=json.load(open('script.json'))
C={'dok':('Charon','hushed, grave, dramatic wildlife documentary narrator'),
'kom':('Fenrir','shouting, hyped, fast boxing match commentator'),
'ana':('Kore','confident, witty female sports analyst, brisk'),
'lidah':('Leda','panicked, dramatic, fast young woman'),
'otak':('Iapetus','serious, slightly bossy control-room operator, brisk'),
'hidung':('Zubenelgenubi','whiny, confused, casual'),
'lambung':('Algenib','tired, gravelly, fed up'),
'susu':('Sulafat','warm, calm, heroic'),
'tangan':('Sadachbia','cheeky, mischievous')}
MODELS=['gemini-2.5-flash-preview-tts','gemini-3.1-flash-tts-preview','gemini-2.5-pro-preview-tts']
used=json.load(open('used.json')) if os.path.exists('used.json') else {}
jobs=[]
for v in S:
  sp=list(dict.fromkeys(s for s,_ in S[v]))
  jobs+= [(v,s) for s in sp]
if len(sys.argv)>1: jobs=[j for j in jobs if '_'.join(j) in sys.argv[1:]]
for v,spk in jobs:
    L=[t for s,t in S[v] if s==spk]; out=f'tts/{v}_{spk}.wav'
    if os.path.exists(out): continue
    voice,style=C[spk]
    txt=f"Say in a {style} tone, in Indonesian, at a lively quick pace, reading EVERY paragraph of the script below to the very end, with a clear one-second pause between paragraphs:\n\n"+"\n\n".join(L+['Selesai.'])
    body={"contents":[{"parts":[{"text":txt}]}],"generationConfig":{"responseModalities":["AUDIO"],"speechConfig":{"voiceConfig":{"prebuiltVoiceConfig":{"voiceName":voice}}}}}
    ok=False
    for m in list(MODELS):
      for k in range(3):
        try:
          d=json.load(urllib.request.urlopen(urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent",data=json.dumps(body).encode(),headers={"Content-Type":"application/json","x-goog-api-key":"dummy"}),timeout=300))
          a=base64.b64decode(d["candidates"][0]["content"]["parts"][0]["inlineData"]["data"]); ok=True; break
        except urllib.error.HTTPError as e:
          msg=e.read().decode(); print(v,spk,m,e.code,msg[:200].replace('\n',' '),flush=True)
          if e.code==429 and ('PerDay' in msg or 'per day' in msg): MODELS.remove(m); break
          if e.code in(400,404): MODELS.remove(m); break
          time.sleep(35)
        except Exception as e: print('ulang',type(e).__name__,flush=True); time.sleep(5)
      if ok: break
    if not ok: print('GAGAL',v,spk); continue
    w=wave.open(out,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(a); w.close()
    used[f'{v}_{spk}']=m; json.dump(used,open('used.json','w'))
    print('OK',v,spk,m,round(len(a)/48000,1),'s',flush=True)
