import subprocess,re,json
src='vo/chunk1.wav'
L=[l.strip() for l in open('lines.txt') if l.strip()]
out=subprocess.run(['ffmpeg','-i',src,'-af','silencedetect=n=-38dB:d=0.08','-f','null','-'],capture_output=True,text=True).stderr
sil=list(zip(map(float,re.findall(r'silence_start: ([\d.]+)',out)),map(float,re.findall(r'silence_end: ([\d.]+)',out))))
S=json.load(open('stt_lines.json'))['lines']
cuts=[0]
for k in range(1,len(L)):
  est=(S[k-1]['end']+S[k]['start'])/2
  c=[s for s in sil if abs((s[0]+s[1])/2-est)<0.8]
  best=max(c,key=lambda s:(s[1]-s[0])-0.3*abs((s[0]+s[1])/2-est))
  cuts.append((best[0]+best[1])/2)
cuts[1]=3.43; cuts[5]=22.0; cuts[6]=28.92
cuts.append(48.0)
print([round(c,2) for c in cuts])
D=[]
for i in range(len(L)):
  f=f'vo/{i+1:02d}.wav'
  subprocess.run(['ffmpeg','-y','-v','error','-i',src,'-ss',str(cuts[i]),'-to',str(cuts[i+1]),'-af','silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse','-ar','48000','-ac','1',f])
  d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f])); D.append(d)
  print(i+1,round(d,2),round(len(L[i])/d,1))
json.dump(D,open('vo/durations.json','w'))
