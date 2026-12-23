import bpy, math, random, os
import numpy as np
from mathutils import Vector, Matrix, Euler, Quaternion
FPS=24
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
PI=math.pi
FONT=None
def font():
    global FONT
    if FONT is None: FONT=bpy.data.fonts.load(next(f for f in (os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/fonts/InterDisplay-ExtraBold.otf','/usr/share/fonts/opentype/inter/InterDisplay-ExtraBold.otf') if os.path.exists(f)))
    return FONT
COLL={}
CUR=[S.collection]
def use(name):
    if name not in COLL:
        c=bpy.data.collections.new(name); S.collection.children.link(c); COLL[name]=c
    CUR[0]=COLL[name]
# ---------- materials ----------
M={}
def mat(name,col=(.8,.8,.8),rough=.5,metal=0,emit=0,ecol=None,coat=0,trans=0,sheen=0,sub=0):
    if name in M: return M[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; i=b.inputs
    i['Base Color'].default_value=(*col,1); i['Roughness'].default_value=rough; i['Metallic'].default_value=metal
    if emit: i['Emission Color'].default_value=(*(ecol or col),1); i['Emission Strength'].default_value=emit
    if coat: i['Coat Weight'].default_value=coat; i['Coat Roughness'].default_value=.08
    if trans: i['Transmission Weight'].default_value=trans
    if sheen: i['Sheen Weight'].default_value=sheen
    if sub: i['Subsurface Weight'].default_value=sub; i['Subsurface Radius'].default_value=(.08,.03,.02)
    M[name]=m; return m
def led(name,k=6):
    """emission = object colour * object alpha * k (animatable per object)"""
    if name in M: return M[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; n.nodes.clear()
    o=n.nodes.new('ShaderNodeOutputMaterial'); e=n.nodes.new('ShaderNodeEmission'); oi=n.nodes.new('ShaderNodeObjectInfo'); mu=n.nodes.new('ShaderNodeMath')
    mu.operation='MULTIPLY'; mu.inputs[1].default_value=k
    n.links.new(oi.outputs['Color'],e.inputs['Color']); n.links.new(oi.outputs['Alpha'],mu.inputs[0]); n.links.new(mu.outputs[0],e.inputs['Strength']); n.links.new(e.outputs[0],o.inputs[0])
    M[name]=m; return m
def noisy(name,c1,c2,scale=8,rough=(.4,.7),bump=0,wave=None,stretch=(1,1,1),metal=0):
    if name in M: return M[name]
    m=mat(name,c1,rough[0],metal); n=m.node_tree; b=n.nodes['Principled BSDF']
    tc=n.nodes.new('ShaderNodeTexCoord'); mp=n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch
    if wave:
        t=n.nodes.new('ShaderNodeTexWave'); t.inputs['Scale'].default_value=scale; t.inputs['Distortion'].default_value=wave; t.inputs['Detail'].default_value=0
    else:
        t=n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=1
    n.links.new(tc.outputs['Object'],mp.inputs[0]); n.links.new(mp.outputs[0],t.inputs['Vector'])
    fac=t.outputs['Fac'] if 'Fac' in t.outputs else t.outputs[0]
    r=n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.38; r.color_ramp.elements[1].position=.62
    r.color_ramp.elements[0].color=(*c1,1); r.color_ramp.elements[1].color=(*c2,1)
    n.links.new(fac,r.inputs[0]); n.links.new(r.outputs[0],b.inputs['Base Color'])
    mr=n.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.35; mr.inputs['From Max'].default_value=.65
    mr.inputs['To Min'].default_value=rough[0]; mr.inputs['To Max'].default_value=rough[1]
    n.links.new(fac,mr.inputs[0]); n.links.new(mr.outputs[0],b.inputs['Roughness'])
    if bump:
        bp=n.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.02
        n.links.new(fac,bp.inputs['Height']); n.links.new(bp.outputs[0],b.inputs['Normal'])
    return m
# ---------- objects ----------
def link(o,parent=None,loc=(0,0,0),rot=(0,0,0),scale=(1,1,1)):
    CUR[0].objects.link(o); o.parent=parent; o.location=loc; o.rotation_euler=rot; o.scale=scale; return o
def empty(name,parent=None,loc=(0,0,0),rot=(0,0,0)): return link(bpy.data.objects.new(name,None),parent,loc,rot)
def mesh(name,verts,faces,m,parent=None,loc=(0,0,0),rot=(0,0,0),smooth=False,mids=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts],[],faces)
    for x in (m if isinstance(m,(list,tuple)) else [m]): me.materials.append(x)
    if mids: me.polygons.foreach_set('material_index',mids)
    me.polygons.foreach_set('use_smooth',[smooth]*len(faces)); me.update()
    return link(bpy.data.objects.new(name,me),parent,loc,rot)
import bmesh
def fromBM(bm,name,m,parent,loc,rot,smooth=True,scale=(1,1,1)):
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    me.polygons.foreach_set('use_smooth',[smooth]*len(me.polygons))
    return link(bpy.data.objects.new(name,me),parent,loc,rot,scale)
def rbox(name,size,bev,m,parent=None,loc=(0,0,0),rot=(0,0,0),seg=4,off=(0,0,0)):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: v.co=Vector((v.co.x*size[0]+off[0],v.co.y*size[1]+off[1],v.co.z*size[2]+off[2]))
    if bev: bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(bev,min(size)*.499),segments=seg,profile=.5,affect='EDGES')
    return fromBM(bm,name,m,parent,loc,rot,smooth=bool(bev) and seg>1)
def cyl(name,r,h,m,parent=None,loc=(0,0,0),rot=(0,0,0),n=32,bev=0,r2=None,off=0):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=h)
    if off:
        for v in bm.verts: v.co.z+=off
    if bev: bmesh.ops.bevel(bm,geom=[e for e in bm.edges if len(e.link_faces)==2 and any(len(f.verts)>4 for f in e.link_faces)],offset=bev,segments=3,profile=.5,affect='EDGES')
    o=fromBM(bm,name,m,parent,loc,rot,smooth=True)
    if n>8: o.data.polygons.foreach_set('use_smooth',[len(p.vertices)<=4 for p in o.data.polygons])
    return o
def ball(name,r,m,parent=None,loc=(0,0,0),scale=(1,1,1),rot=(0,0,0),n=32):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=n//2,radius=r); return fromBM(bm,name,m,parent,loc,rot,True,scale)
def caps(name,r,l,m,parent=None,loc=(0,0,0),rot=(0,0,0),r2=None):
    """capsule from origin along -Z, length l"""
    r2=r2 or r; V=[];F=[];n=20;prof=[]
    for i in range(7): a=PI/2*i/6; prof.append((r*math.sin(a),r*math.cos(a)))
    for i in range(7): a=PI/2*i/6; prof.append((r2*math.cos(a),-l-r2*math.sin(a)))
    for p in prof:
        for j in range(n): V.append((p[0]*math.cos(2*PI*j/n),p[0]*math.sin(2*PI*j/n),p[1]))
    for i in range(len(prof)-1):
        for j in range(n): F.append((i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n))
    return mesh(name,V,F,m,parent,loc,rot,True)
def torus(name,R,r,m,parent=None,loc=(0,0,0),rot=(0,0,0),arc=2*PI,n=40,k=12,start=0):
    V=[];F=[];full=abs(arc-2*PI)<1e-6;N=n if full else n+1
    for i in range(N):
        a=start+arc*i/n
        for j in range(k):
            b=2*PI*j/k; V.append(((R+r*math.cos(b))*math.cos(a),(R+r*math.cos(b))*math.sin(a),r*math.sin(b)))
    for i in range(n):
        for j in range(k): F.append((i*k+j,((i+1)%N)*k+j,((i+1)%N)*k+(j+1)%k,i*k+(j+1)%k))
    return mesh(name,V,F,m,parent,loc,rot,True)
def tube(name,pts,r,m,parent=None,loc=(0,0,0),res=6,taper=None):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=res; cu.use_fill_caps=True
    sp=cu.splines.new('NURBS'); sp.points.add(len(pts)-1)
    for i,p in enumerate(pts): sp.points[i].co=(*p,1); sp.points[i].radius=1 if taper is None else taper[i]
    sp.use_endpoint_u=True; sp.order_u=min(4,len(pts)); cu.materials.append(m)
    return link(bpy.data.objects.new(name,cu),parent,loc)
def text(name,s,size,m,parent=None,loc=(0,0,0),rot=(0,0,0),ext=.004,space=.9):
    cu=bpy.data.curves.new(name,'FONT'); cu.body=s; cu.font=font(); cu.size=1; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=ext/size; cu.space_line=space; cu.space_character=1.06
    cu.resolution_u=4; cu.materials.append(m); return link(bpy.data.objects.new(name,cu),parent,loc,rot,(size,)*3)
def lathe(name,prof,m,parent=None,loc=(0,0,0),n=40,scale=(1,1,1)):
    V=[];F=[]
    for r,z in prof:
        for j in range(n): V.append((r*math.cos(2*PI*j/n),r*math.sin(2*PI*j/n),z))
    for i in range(len(prof)-1):
        for j in range(n): F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    o=mesh(name,V,F,m,parent,loc,smooth=True); o.scale=scale; return o
LIGHTS=[]
def light(name,kind,loc,energy,col=(1,1,1),size=.3,parent=None,target=None,spot=1.2):
    d=bpy.data.lights.new(name,kind); d.energy=energy; d.color=col
    if kind=='AREA': d.size=size
    else: d.shadow_soft_size=size
    if kind=='SPOT': d.spot_size=spot; d.spot_blend=.6
    o=link(bpy.data.objects.new(name,d),parent,loc)
    if target is not None: o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    o.visible_camera=False; LIGHTS.append(o); return o
def burst(name,n,m,seed=0,flat=0,length=.10,w=.012,parent=None,up=0):
    """radial streaks with outer radius 1: expands by object scale"""
    rnd=random.Random(seed);V=[];F=[]
    for i in range(n):
        d=Vector((rnd.gauss(0,1),rnd.gauss(0,1)*(1-flat),rnd.gauss(0,1))).normalized()
        if up: d.z=abs(d.z)*up+.15; d.normalize()
        rr=rnd.choice([1,1,.97,.72,.45])*rnd.uniform(.92,1); a=d*(rr-length*rnd.uniform(.5,1.2)); b=d*rr
        p=d.orthogonal().normalized()*w; q=d.cross(p).normalized()*w; k=len(V)
        V+=[a,b*.98+p,b*.98+q,b*.98-p,b*.98-q,b+d*w]; F+=[(k,k+1,k+2),(k,k+2,k+3),(k,k+3,k+4),(k,k+4,k+1),(k+5,k+2,k+1),(k+5,k+3,k+2),(k+5,k+4,k+3),(k+5,k+1,k+4)]
    o=mesh(name,V,F,m,parent); return o
# ---------- maths ----------
def cl(x,a=0,b=1): return max(a,min(b,x))
def ss(a,b,t):
    x=cl((t-a)/(b-a)) if b!=a else float(t>=a); return x*x*(3-2*x)
def lerp(a,b,k): return a+(b-a)*k
def seg(t,*kv):
    """smooth keyframes: seg(t,(t0,v0),(t1,v1)...)"""
    if t<=kv[0][0]: return kv[0][1]
    for (a,va),(b,vb) in zip(kv,kv[1:]):
        if t<=b:
            k=ss(a,b,t); return tuple(lerp(x,y,k) for x,y in zip(va,vb)) if isinstance(va,tuple) else lerp(va,vb,k)
    return kv[-1][1]
def nz(t,s=0): return (math.sin(t*2.1+s*1.7)+math.sin(t*3.7+s*2.9)*.6+math.sin(t*6.3+s*5.1)*.3)/1.9
def bump(t,c,w): x=(t-c)/w; return math.exp(-x*x)
def back(a,b,t,s=1.9):
    x=cl((t-a)/(b-a))-1; return x*x*((s+1)*x+s)+1
# ---------- camera ----------
use('cam')
_cd=bpy.data.cameras.new('cam'); CAM=link(bpy.data.objects.new('cam',_cd)); S.camera=CAM; _cd.sensor_width=36; _cd.dof.use_dof=True
_last=[None]
def cam(loc,at,lens=35,f=2.8,focus=None,roll=0):
    loc=Vector(loc);at=Vector(at); q=(at-loc).to_track_quat('-Z','Y')
    if roll: q=q@Quaternion((0,0,1),roll)
    e=q.to_euler('XYZ',_last[0]) if _last[0] else q.to_euler(); _last[0]=e.copy()
    CAM.location=loc; CAM.rotation_euler=e; _cd.lens=lens; _cd.dof.focus_distance=(Vector(focus)-loc).length if focus is not None else (at-loc).length; _cd.dof.aperture_fstop=f
