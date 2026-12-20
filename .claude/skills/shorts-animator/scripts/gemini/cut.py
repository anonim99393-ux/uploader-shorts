# cut.py <vodir> "<b0 ... bn>" [tempo]: cut chunk1.wav at boundaries, trim + shorten long inner pauses, -> NN.wav (48k) + durations.json
import sys,subprocess,json,wave,numpy as np,os
d=sys.argv[1]; B=[float(x) for x in sys.argv[2].split()]; tempo=float(sys.argv[3]) if len(sys.argv)>3 else 1.0
w=wave.open(f'{d}/chunk1.wav'); SR=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)
fr=int(SR*.01); durs=[]
for i in range(len(B)-1):
    seg=x[int(B[i]*SR):int(min(B[i+1],len(x)/SR)*SR)]
    n=len(seg)//fr; rms=np.sqrt((seg[:n*fr].reshape(n,fr)**2).mean(1)); loud=rms>32768*10**(-40/20)
    idx=np.where(loud)[0]; a,b=max(0,idx[0]-3),min(n,idx[-1]+12)
    keep=[];run=0
    for k in range(a,b):
        run=0 if loud[k] else run+1
        if run<=28: keep.append(k)
    y=np.concatenate([seg[k*fr:(k+1)*fr] for k in keep])
    tmp=f'{d}/_t.wav'; ww=wave.open(tmp,'wb'); ww.setnchannels(1); ww.setsampwidth(2); ww.setframerate(SR); ww.writeframes(y.astype(np.int16).tobytes()); ww.close()
    o=f'{d}/{i+1:02d}.wav'
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',tmp,'-af',f'atempo={tempo},afade=t=in:d=0.015','-ar','48000','-c:a','pcm_s16le',o],check=True); os.remove(tmp)
    r=wave.open(o); durs.append(round(r.getnframes()/r.getframerate(),3))
json.dump(durs,open(f'{d}/durations.json','w')); print(durs, round(sum(durs),2))
