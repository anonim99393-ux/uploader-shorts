"""python3 interp.py shot[,shot]: 12 fps renders -> every 24 fps frame in seq/ (real frames kept, the missing ones interpolated)"""
import re,sys,os,subprocess,shutil,glob
src=open('film/shots.py').read(); SH=[(n,float(a),float(b)) for n,a,b in re.findall(r"@shot\('(\w+)',([\d.]+),([\d.]+)\)",src)]
CUT={'06c':{81:80},'05a':{135:136}}   # odd frames next to a hard cut inside a shot: copy a neighbour, no blend
os.makedirs('seq',exist_ok=True)
for n,a,b in SH:
    if n not in sys.argv[1].split(','): continue
    a,b=round(a*24),round(b*24); N=b-a; real=lambda o: f'frames/{a+o:05d}.jpg'
    miss=[o for o in range(N) if not os.path.exists(real(o))]
    if any(o%2==0 for o in miss): print(n,'belum lengkap'); continue
    if miss:
        w=f'tmp_i/{n}'; os.makedirs(w+'/in',exist_ok=True); os.makedirs(w+'/out',exist_ok=True); ev=list(range(0,N,2)); ev+=[ev[-1]]*3
        for i,o in enumerate(ev): shutil.copy(real(o),f'{w}/in/{i:04d}.jpg')
        subprocess.run(['ffmpeg','-loglevel','error','-y','-threads','2','-framerate','12','-i',w+'/in/%04d.jpg','-vf','minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none','-start_number','0','-q:v','1','-qmin','1',w+'/out/%04d.jpg'],check=True)
    for o in range(N):
        s=real(o) if o not in miss else (real(CUT[n][o]) if o in CUT.get(n,{}) else f'tmp_i/{n}/out/{o:04d}.jpg'); shutil.copy(s,f'seq/{a+o:05d}.jpg')
    print(n,N,'frame, interpolasi',len(miss))
