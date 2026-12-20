import json,sys,subprocess,re
def dur(f): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]))
def sil(f):
    o=subprocess.run(['ffmpeg','-i',f,'-af','silencedetect=n=-38dB:d=0.15','-f','null','-'],capture_output=True,text=True).stderr
    s=[float(x) for x in re.findall(r'silence_start: ([\d.]+)',o)]; e=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',o)]
    return list(zip(s,e))
def segs(f,lines):
    D=dur(f); S=sil(f)
    sp0=S[0][1] if S and S[0][0]<0.05 else 0; sp1=S[-1][0] if S and S[-1][1]>D-0.05 else D
    inner=[(a,b) for a,b in S if a>sp0+0.1 and b<sp1-0.1]
    w=[len(re.sub(r'[^\w]','',l))+3 for l in lines]; tot=sum(w)
    bounds=[];acc=0;used=set()
    for i in range(len(lines)-1):
        acc+=w[i]; est=sp0+(sp1-sp0)*acc/tot
        # score: closeness and silence length
        best=min([k for k in range(len(inner)) if k not in used and (not bounds or inner[k][0]>bounds[-1][1])],key=lambda k:abs((inner[k][0]+inner[k][1])/2-est)-1.5*(inner[k][1]-inner[k][0]))
        used.add(best); bounds.append(inner[best])
    out=[];st=sp0
    for i,l in enumerate(lines):
        en=bounds[i][0] if i<len(bounds) else sp1
        out.append((st,en)); 
        if i<len(bounds): st=bounds[i][1]
    return out
if __name__=='__main__':
    proj=sys.argv[1]; spec=json.load(open(sys.argv[2]))  # [{"file":..,"lines":[...]}]
    res=[];n=0
    for blk in spec:
        for (a,b),l in zip(segs(blk['file'],blk['lines']),blk['lines']):
            o=f'{proj}/vo/l{n:02d}.wav'
            subprocess.run(['ffmpeg','-loglevel','error','-y','-i',blk['file'],'-ss',str(max(0,a-0.04)),'-to',str(b+0.08),'-ac','1','-ar','48000',o])
            res.append({'i':n,'text':l,'file':o,'dur':round(b-a+0.12,3)}); n+=1
    json.dump(res,open(f'{proj}/vo/lines.json','w'),ensure_ascii=False,indent=1)
    for r in res: print(r['i'],r['dur'],r['text'][:50])
