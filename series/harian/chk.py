import json,wave,base64,urllib.request,time,sys,difflib,re,io
import numpy as np
from scripts import S
from concurrent.futures import ThreadPoolExecutor
def go(k):
    o=[]
    for i in range(len(S[k]['lines'])):
        w=wave.open(f'{k}/vo/{i:02d}.wav'); x=np.frombuffer(w.readframes(w.getnframes()),np.int16)[::2]; o+=[x,np.zeros(24000*2,np.int16)]
    b=io.BytesIO(); w=wave.open(b,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(np.concatenate(o).tobytes()); w.close()
    n=len(S[k]['lines'])
    q={"contents":[{"parts":[{"text":f"Audio ini berisi {n} klip suara bahasa Indonesia yang dipisah hening 2 detik. Tulis transkrip persis tiap klip, satu klip satu item. Balas JSON array berisi {n} string."},{"inlineData":{"mimeType":"audio/wav","data":base64.b64encode(b.getvalue()).decode()}}]}],"generationConfig":{"responseMimeType":"application/json"}}
    for i in range(5):
        try:
            r=urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",data=json.dumps(q).encode(),headers={"Content-Type":"application/json","x-goog-api-key":"dummy"})
            t=json.loads(json.load(urllib.request.urlopen(r,timeout=90))["candidates"][0]["content"]["parts"][0]["text"]); break
        except Exception as e: t=None; er=repr(e); time.sleep(15)
    if t is None: return f'== {k} GAGAL {er}'
    nm=lambda s: re.sub('[^a-z0-9 ]','',s.lower()); o=[f'== {k} {len(t)}/{n}']
    for i,l in enumerate(S[k]['lines']):
        h=str(t[i]) if i<len(t) else ''; c=max(difflib.SequenceMatcher(None,nm(x),nm(h)).ratio() for x in l[1:])
        if c<.94: o.append(f'{i:02d} {c:.2f}\n   mau {l[1]}\n   stt {h}')
    return '\n'.join(o)
with ThreadPoolExecutor(4) as ex:
    for r in ex.map(go,sys.argv[1:] or S): print(r,flush=True)
