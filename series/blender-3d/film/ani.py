import sys; KPART=int(sys.argv[1]); sys.argv=['x','none']; exec(open('film/render.py').read().split("if mode=='still'")[0]); setup(384,2); S.render.threads_mode='FIXED'; S.render.threads=2
OD=os.path.abspath('film/ani')+'/'; os.makedirs(OD,exist_ok=True); prev=None
for i in range(216):
    if i*3//216!=KPART: continue
    g=i+.5; s=[x for x in SH if x[1]<=g<x[2]][0]
    if s[0]!=prev: s[3].setup(); prev=s[0]
    s[3].pose(g-s[1],s[2]-s[1]); S.render.filepath=f'{OD}{i:03d}_{s[0]}.jpg'; bpy.ops.render.render(write_still=True)
