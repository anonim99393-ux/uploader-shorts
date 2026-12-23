import sys,json,base64,urllib.request,subprocess
f,q=sys.argv[1:3]; a=subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ac','1','-b:a','64k','-f','mp3','-'],capture_output=True).stdout
b={"contents":[{"parts":[{"inlineData":{"mimeType":"audio/mp3","data":base64.b64encode(a).decode()}},{"text":q}]}]}
r=urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",data=json.dumps(b).encode(),headers={"Content-Type":"application/json","x-goog-api-key":"dummy"})
print(json.load(urllib.request.urlopen(r,timeout=55))["candidates"][0]["content"]["parts"][0]["text"])
