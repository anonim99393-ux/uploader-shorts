import sys,subprocess,json
src,outd=sys.argv[1],sys.argv[2];cuts=[float(x) for x in sys.argv[3].split(',')]
for i in range(len(cuts)-1):
    f=f'{outd}/{i+1:02d}.wav'
    subprocess.run(['ffmpeg','-y','-v','error','-i',src,'-ss',str(cuts[i]),'-to',str(cuts[i+1]),'-af','silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse','-ar','48000','-ac','1',f])
    print(f,subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]).decode().strip())
