import sys,json,base64,subprocess,urllib.request
for k in sys.argv[1:]:
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',f'{k}/final.wav','-ac','1','-b:a','64k',f'{k}/d.mp3'],check=True)
    q="Kamu mixing engineer. Dengar audio video pendek ini. Jawab singkat bahasa Indonesia: (1) apakah semua ucapan jelas di atas musik dan efek? sebut detik yang ketutup; (2) ada efek/musik yang terlalu keras, pecah, atau mengganggu? sebut detik dan bunyinya; (3) nilai keseluruhan 1-10."
    b={"contents":[{"parts":[{"text":q},{"inlineData":{"mimeType":"audio/mp3","data":base64.b64encode(open(f'{k}/d.mp3','rb').read()).decode()}}]}]}
    try:
        r=urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",data=json.dumps(b).encode(),headers={"Content-Type":"application/json","x-goog-api-key":"d"}); print('==',k,json.load(urllib.request.urlopen(r,timeout=60))["candidates"][0]["content"]["parts"][0]["text"][:700])
    except Exception as e: print(k,repr(e))
