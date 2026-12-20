import json,sys,base64,subprocess,urllib.request,os
def tts(lines,out,voices,style):
    multi=len(voices)>1
    if multi:
        body="\n".join(f"{s}: {t}" for s,t in lines)
        sc={"multiSpeakerVoiceConfig":{"speakerVoiceConfigs":[{"speaker":s,"voiceConfig":{"prebuiltVoiceConfig":{"voiceName":v}}} for s,v in voices.items()]}}
    else:
        body="\n".join(t for s,t in lines)
        sc={"voiceConfig":{"prebuiltVoiceConfig":{"voiceName":list(voices.values())[0]}}}
    prompt=style+"\nBeri jeda hening sekitar satu detik di antara setiap baris. Baca persis teksnya, jangan menambah kata.\n\n"+body
    req={"contents":[{"parts":[{"text":prompt}]}],"generationConfig":{"responseModalities":["AUDIO"],"speechConfig":sc}}
    r=urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/models/"+os.environ.get("TTSM","gemini-3.8-flash-tts")+":generateContent",data=json.dumps(req).encode(),headers={"Content-Type":"application/json","x-goog-api-key":"dummy"})
    d=json.load(urllib.request.urlopen(r,timeout=600))
    p=d["candidates"][0]["content"]["parts"][0]["inlineData"]
    raw=base64.b64decode(p["data"]); print(p["mimeType"])
    open(out,"wb").write(raw)
if __name__=="__main__":
    cfg=json.load(open(sys.argv[1]))
    tts(cfg["lines"],sys.argv[2],cfg["voices"],cfg["style"])
