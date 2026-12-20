import json,sys,base64,urllib.request,subprocess,os
def stt(files,prompt):
    parts=[{"text":prompt}]
    for i,f in enumerate(files):
        mp3=subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ac','1','-b:a','48k','-f','mp3','-'],capture_output=True).stdout
        parts+= [{"text":f"AUDIO {i}:"},{"inlineData":{"mimeType":"audio/mp3","data":base64.b64encode(mp3).decode()}}]
    req={"contents":[{"parts":parts}],"generationConfig":{"responseMimeType":"application/json","temperature":0}}
    m=os.environ.get("STTM","gemini-3.5-flash-lite")
    r=urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent",data=json.dumps(req).encode(),headers={"Content-Type":"application/json","x-goog-api-key":"dummy"})
    d=json.load(urllib.request.urlopen(r,timeout=600))
    return d["candidates"][0]["content"]["parts"][0]["text"]
if __name__=="__main__":
    files=sys.argv[2:]
    print(stt(files,sys.argv[1]))
