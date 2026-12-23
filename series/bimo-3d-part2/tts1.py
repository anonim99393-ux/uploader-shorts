import sys,json,base64,wave,urllib.request
model,voice,style,txt,out=sys.argv[1:]
t=open(txt).read().strip().replace('\n','\n\n')
p=(f"Say as {style}, in Indonesian, with a clear two-second silence between paragraphs:\n\n" if style else '')+t
b={"contents":[{"parts":[{"text":p}]}],"generationConfig":{"responseModalities":["AUDIO"],"speechConfig":{"voiceConfig":{"prebuiltVoiceConfig":{"voiceName":voice}}}}}
r=urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",data=json.dumps(b).encode(),headers={"Content-Type":"application/json","x-goog-api-key":"dummy"})
try: d=json.load(urllib.request.urlopen(r,timeout=100))
except urllib.error.HTTPError as e: sys.exit(f'{model} {e.code} {e.read()[-900:]}')
x=base64.b64decode(d["candidates"][0]["content"]["parts"][0]["inlineData"]["data"]); w=wave.open(out,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(x[44:] if x[:4]==b'RIFF' else x); w.close(); print(out,len(x)/48000)
