"""still name@t,... dir w spp | anim names w spp [k/n] | sheet k n every(s) w | range from to w spp [every]"""
import sys,os,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shots2 import *
HERE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def conf(w_,n_):
    r=S.render; r.engine='CYCLES'; c=S.cycles; c.device='CPU'; c.samples=n_; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.denoising_prefilter='FAST'; c.denoising_quality='BALANCED'
    c.max_bounces=3;c.diffuse_bounces=1;c.glossy_bounces=2;c.transmission_bounces=2;c.transparent_max_bounces=2;c.caustics_reflective=False;c.caustics_refractive=False;c.use_adaptive_sampling=False;c.sample_clamp_indirect=2.5;c.sample_clamp_direct=12;c.blur_glossy=.6;c.use_light_tree=False
    r.use_persistent_data=True;r.resolution_x=w_;r.resolution_y=w_*9//16;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.25;r.image_settings.file_format='JPEG';r.image_settings.quality=95
def shoot(path): S.render.filepath=path; bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    m=sys.argv[1]
    if m=='still':
        od=os.path.abspath(sys.argv[3]); os.makedirs(od,exist_ok=True); conf(int(sys.argv[4]),int(sys.argv[5]))
        for q in sys.argv[2].split(','): nm_,tm_=q.split('@'); P,se,dr,a_,b_=play(nm_); se(); dr(min(len(P)-1,round((float(tm_)-a_)*FPS))); shoot(f'{od}/{float(tm_):06.2f}_{nm_}.jpg')
    if m=='sheet':
        k_,n_=int(sys.argv[2]),int(sys.argv[3]); ev=float(sys.argv[4]); conf(int(sys.argv[5]),2); S.render.threads_mode='FIXED'; S.render.threads=2; od=HERE+'/film/ani'; os.makedirs(od,exist_ok=True)
        for j,(nm_,a_,b_) in enumerate(SHOTS):
            if j%n_!=k_: continue
            P,se,dr,a_,b_=play(nm_); se(); i=0
            while i<len(P): dr(round(i)); shoot(f'{od}/{a_+i/FPS:06.2f}_{nm_}.jpg'); i+=ev*FPS
    if m in('anim','range'):
        if m=='anim': want=None; names=sys.argv[2].split(','); conf(int(sys.argv[3]),int(sys.argv[4]))
        else: want=set(range(int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[6]) if len(sys.argv)>6 else 1)); names=[n for n,a,b in SHOTS if any(round(a*FPS)<=f<round(b*FPS) for f in want)]; conf(int(sys.argv[4]),int(sys.argv[5]))
        od=HERE+'/frames'; os.makedirs(od,exist_ok=True)
        for nm_ in names:
            P,se,dr,a_,b_=play(nm_); se(); f0=round(a_*FPS); mb=nm_[:2]=='01'; S.render.use_motion_blur=mb; S.render.motion_blur_shutter=1.0; [o.animation_data_clear() for o in bpy.data.objects if o.animation_data]
            BO=[CAM]+[o for o in COLL['robot'].objects if o.type=='EMPTY']
            for i in range(len(P)):
                o_=f'{od}/{f0+i:05d}.jpg'
                if (want is not None and f0+i not in want) or os.path.exists(o_): continue
                T_=time.time()
                if mb:   # real motion blur: keys on this frame and the next, rendered in between; none across a cut
                    j2=min(i+1,len(P)-1); dr(j2); c1_=CAM.location.copy(); dr(i); j2=i if (CAM.location-c1_).length>.5 else j2
                    for fr,j in((1,i),(3,j2)):
                        dr(j)
                        for o in BO: [o.keyframe_insert(c_,frame=fr) for c_ in('location','rotation_euler','scale')]
                    S.frame_set(2)
                else: dr(i)
                S.cycles.seed=f0+i; shoot(o_[:-4]+'.part.jpg'); os.replace(o_[:-4]+'.part.jpg',o_); print('F',nm_,f0+i,round(time.time()-T_,2),flush=True)
