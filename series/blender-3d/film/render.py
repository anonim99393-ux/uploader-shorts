"""python3 film/render.py bake|still ...   still: name@t[,name@t...] outdir width spp ;  anim: name step width spp [part/parts]"""
import sys,os,time; sys.path.insert(0,os.path.dirname(os.path.abspath(sys.argv[0] if sys.argv[0].endswith(".py") else "film/render.py")))
from shots import *
mode=sys.argv[1]; STEP=int(os.environ.get('STEP','2'))
def setup(w,spp):
    S.render.engine='CYCLES'; c=S.cycles; c.device='CPU'; c.samples=spp; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.denoising_prefilter='FAST'; c.denoising_quality='BALANCED'
    c.max_bounces=3;c.diffuse_bounces=1;c.glossy_bounces=2;c.transmission_bounces=2;c.transparent_max_bounces=2;c.caustics_reflective=False;c.caustics_refractive=False;c.use_adaptive_sampling=False;c.sample_clamp_indirect=2.5;c.sample_clamp_direct=12;c.blur_glossy=.6;c.use_light_tree=False
    S.render.use_persistent_data=True;S.render.resolution_x=w;S.render.resolution_y=w*9//16;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.25
    S.render.image_settings.file_format='JPEG';S.render.image_settings.quality=95
if mode=='still':
    setup(int(sys.argv[4]),int(sys.argv[5])); od=os.path.abspath(sys.argv[3]); os.makedirs(od,exist_ok=True)
    for q in sys.argv[2].split(','):
        n,t=q.split('@'); s=[x for x in SH if x[0]==n][0]; t=float(t); s[3].setup(); s[3].pose(t,s[2]-s[1]); T=time.time(); S.render.filepath=f'{od}/{n}_{t:05.2f}.jpg'; bpy.ops.render.render(write_still=True); print('T',n,t,round(time.time()-T,2),flush=True)

BL=[]
def blurkeys(fn,t,dt):
    """motion blur: keys half a frame before and after, rendered in between"""
    global BL
    if not BL: BL=[CAM]+[o for n in('robot','splash') for o in COLL[n].objects if o.type=='EMPTY' or n=='splash']
    for f,q in((1,t-dt/2),(3,t+dt/2)):
        fn(q)
        for o in BL:
            for c in('location','rotation_euler','scale'): o.keyframe_insert(c,frame=f)
    S.frame_set(2)
def linear():
    for o in BL:
        for l in o.animation_data.action.layers:
            for st_ in l.strips:
                for cb in st_.channelbags:
                    for fc in cb.fcurves:
                        for k in fc.keyframe_points: k.interpolation='LINEAR'
EXTRA={int(x) for x in open(os.environ['EXTRA']).read().split()} if os.environ.get('EXTRA') else set()
if mode=='anim':   # anim name[,name] width spp k/n
    setup(int(sys.argv[3]),int(sys.argv[4])); k,n=map(int,(sys.argv[5] if len(sys.argv)>5 else '0/1').split('/')); lim=float(sys.argv[6]) if len(sys.argv)>6 else 1e9; T0=time.time()
    for name in sys.argv[2].split(','):
        s=[x for x in SH if x[0]==name][0]; a,b=round(s[1]*FPS),round(s[2]*FPS); od=f'{os.path.dirname(os.path.dirname(os.path.abspath(__file__)))}/frames'; os.makedirs(od,exist_ok=True); s[3].setup(); d=s[2]-s[1]
        S.cycles.use_animated_seed=False; blur=name in('01a','01b','01c'); [o.animation_data_clear() for o in bpy.data.objects if o.animation_data and not blur]; S.render.use_motion_blur=blur; S.render.motion_blur_shutter=.9
        for f in range(a,b):
            if (f-a)*n//(b-a)!=k: continue
            if (f-a)%STEP and f!=b-1 and not blur and f not in EXTRA: continue
            out=f'{od}/{f:05d}.jpg'
            if os.path.exists(out): continue
            if time.time()-T0>lim: sys.exit('LIMIT')
            t=(f-a)/FPS; T=time.time(); fn=lambda q: s[3].pose(q,d)
            if blur: blurkeys(fn,t,1/FPS); linear()
            else: fn(t)
            S.cycles.seed=f; S.render.filepath=out[:-4]+'.part.jpg'; bpy.ops.render.render(write_still=True); os.replace(out[:-4]+'.part.jpg',out); print('F',name,f,round(time.time()-T,2),flush=True)
