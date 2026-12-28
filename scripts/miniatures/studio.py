"""LimeGo miniature studio. Blender 5, background mode.
blender -b --factory-startup --python scripts/miniatures/studio.py -- all
Replace all with one or more object IDs for selective re-rendering.
"""
import bpy as b
import bmesh
from math import *
from mathutils import Matrix, Euler, Vector
from contextlib import contextmanager
from pathlib import Path
import random, sys, os

root=Path(__file__).resolve().parent
dest=root.parent.parent/'public/art/toys'
dest.mkdir(exist_ok=True,parents=True)
args=sys.argv[sys.argv.index('--')+1:]
S=b.context.scene
D=b.data
S.render.engine='CYCLES'
prefs=b.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type='OPTIX'
    prefs.get_devices()
    for device in prefs.devices: device.use=device.type=='OPTIX'
    if any(d.use for d in prefs.devices): S.cycles.device='GPU'
except Exception: pass
S.cycles.samples=32
S.cycles.max_bounces=6
S.cycles.diffuse_bounces=3
S.cycles.use_denoising=True
S.cycles.denoiser='OPENIMAGEDENOISE'
S.cycles.use_adaptive_sampling=True
S.cycles.adaptive_threshold=.04
S.render.film_transparent=True
S.render.resolution_x=650
S.render.resolution_y=500
S.render.resolution_percentage=100
S.render.image_settings.file_format='WEBP'
S.render.image_settings.color_mode='RGBA'
S.render.image_settings.quality=90
S.view_settings.view_transform='Khronos PBR Neutral'
S.view_settings.exposure=-.15
S.world.use_nodes=True
S.world.node_tree.nodes['Background'].inputs[0].default_value=(1.,.94,.90,1.)
S.world.node_tree.nodes['Background'].inputs[1].default_value=.56
sun='ffbb26'; lemon='ffe165'; gold='ffaa1b'; mango='ff7139'; flame='ff5833'; pop='f64460'
leaf='38c87a'; lime='bcf742'; mint='a5ebcb'; forest='153c2e'; navy='28365b'; ink='222337'; coal='34304f'
aqua='22ced1'; teal='00a69f'; blue='497efa'; sky='83dcf5'; pool='42b8fb'; orchid='ac8afa'
snow='fffdf3'; ivory='fff1c8'; tan='ed9f52'; toast='c26933'; wood='bd653d'; bark='763e32'; pink='ff91b5'; peach='ff8065'
chrome='b2d4de'
def srgb(c):
    return [((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)]+[1.]
mats={}
def finish(c,r=.32,m=0,coat=.2,glass=0):
    # Matte clay even on formerly metallic trim. Give light a broad, soft falloff.
    r=.47+min(r,.55)*.28
    m=0;coat=.015;glass=0
    key=(c,r,m,coat,glass)
    if key in mats:return mats[key]
    a=D.materials.new(c);a.use_nodes=True
    i=a.node_tree.nodes['Principled BSDF'].inputs
    i['Specular IOR Level'].default_value=.34
    i['Base Color'].default_value=srgb(c);i['Metallic'].default_value=m
    i['Roughness'].default_value=r;i['Coat Weight'].default_value=coat
    i['Coat Roughness'].default_value=.19;i['Transmission Weight'].default_value=glass
    mats[key]=a
    return a
def gloss(c):return finish(c,.19,.1,.4)
def satin(c):return finish(c,.49,0,.06)
brass=finish('ffa91b',.27,.6)
steel=finish(chrome,.2,.72)
water=finish('03cbf9',.18,.08,.5,.22)
ident=Matrix.Identity(4)
M=ident
O=(0,0,0);X=(90,0,0);Y=(0,90,0)
def local(p,r=O,k=1):
    return Matrix.LocRotScale(Vector(p),Euler([radians(q) for q in r]),Vector((k,k,k) if isinstance(k,(float,int)) else k))
@contextmanager
def pose(p=O,r=O,k=1):
    global M
    old=M;M=M@local(p,r,k)
    try:yield
    finally:M=old
def add(name,mesh,p=O,r=O,k=1):
    obj=D.objects.new(name,mesh);S.collection.objects.link(obj)
    obj.matrix_world=M@local(p,r,k)
    return obj
def shape(mesh,c,p=O,r=O,k=1,d=0,smooth=True):
    obj=add('Miniature',mesh,p,r,k)
    if c:
        a=finish(c) if isinstance(c,str) else c
        mesh.materials.append(a)
    for poly in getattr(mesh,'polygons',[]):poly.use_smooth=smooth
    if d>0:
        mod=obj.modifiers.new('Soft edge','BEVEL');mod.width=d;mod.segments=8;mod.harden_normals=True;mod.limit_method='ANGLE'
        w=obj.modifiers.new('Studio normals','WEIGHTED_NORMAL');w.keep_sharp=True
    return obj
def primitive(fn,**opts):
    bm=bmesh.new();fn(bm,**opts)
    mesh=D.meshes.new('Toy');bm.to_mesh(mesh);bm.free()
    return mesh
def ball(p,k,c,r=O):
    return shape(primitive(bmesh.ops.create_uvsphere,u_segments=40,v_segments=26,radius=1),c,p,r,k)
def box(p,size,c,d=.065,r=O):
    mesh=primitive(bmesh.ops.create_cube,size=1)
    mesh.transform(Matrix.Diagonal(Vector((*size,1))))
    return shape(mesh,c,p,r,1,min(d,min(size)*.495),d>0)
def cyl(p,rad,h,c,d=.025,r=O,top=None,n=52):
    mesh=primitive(bmesh.ops.create_cone,segments=n,radius1=rad,radius2=rad if top==None else top,depth=h,cap_ends=True,cap_tris=False)
    return shape(mesh,c,p,r,1,min(d,h*.48),d>0)
def custom(v,f,c,d=0,smooth=True):
    mesh=D.meshes.new('Shaped');mesh.from_pydata(v,[],f);mesh.update()
    return shape(mesh,c,d=d,smooth=smooth)
def poly(pts,z,h,c,d=.02):
    n=len(pts)
    if sum(pts[i][0]*pts[(i+1)%n][1]-pts[(i+1)%n][0]*pts[i][1] for i in range(n))<0:pts=pts[::-1]
    return custom([(x,y,z+dz*h/2) for dz in (-1,1) for x,y in pts],[list(reversed(range(n))),list(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,n+i) for i in range(n)],c,d)
def line(pts,rad,c,closed=False,curve=False):
    mesh=D.curves.new('Piping','CURVE');mesh.dimensions='3D';mesh.resolution_u=10
    mesh.bevel_depth=rad;mesh.bevel_resolution=4;mesh.use_fill_caps=True
    s=mesh.splines.new('BEZIER' if curve else 'POLY');s.use_cyclic_u=closed
    if curve:
        s.bezier_points.add(len(pts)-1)
        for pt,p in zip(s.bezier_points,pts):
            pt.co=p;pt.handle_left_type=pt.handle_right_type='AUTO'
    else:
        s.points.add(len(pts)-1)
        for pt,p in zip(s.points,pts):pt.co=(*p,1)
    return shape(mesh,c)
def bend(pts,rad,c):return line(pts,rad,c,curve=True)
def arc(p,a,rad,c,r=O,start=0,end=360):
    with pose(p,r):
        x,y=(a,a) if isinstance(a,(float,int)) else a
        N=max(8,ceil(abs(end-start)/5))
        loop=end-start==360
        return line([(x*cos(t),y*sin(t),0) for t in (radians(start+(end-start)*i/N) for i in range(N+int(not loop)))],rad,c,loop)
def spin(profile,c,n=56):
    v=[(rad*cos(t),rad*sin(t),z) for z,rad in profile for t in (i*tau/n for i in range(n))]
    return custom(v,[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(profile)-1) for j in range(n)],c)
def sparkle(p,size,c=lemon):
    with pose(p,X,size):
        poly([(cos(i*pi/4)*(.32 if i%2 else 1),sin(i*pi/4)*(.32 if i%2 else 1)) for i in range(8)],0,.33,c,.12)
def stem(p,d,l,w,c):
    with pose(p,(0,0,d)):
        ball((l*.54,0,l*.14),(l*.6,w,.035),c,(0,-18,0))
def disk(p,r,c,rot=X,depth=.04):return cyl(p,r,depth,c,.012,rot)
toys={}
def toy(key,az=21,el=25,ground=True):
    def dec(f):
        toys[key]=(f,az,el,ground);return f
    return dec
def render(key):
    S.camera=None
    b.ops.object.select_all(action='SELECT')
    b.ops.object.delete(use_global=False)
    random.seed(53)
    f,az,el,_=toys[key]
    f()
    b.context.view_layer.update()
    direction=Vector((sin(radians(az))*cos(radians(el)),-cos(radians(az))*cos(radians(el)),sin(radians(el))))
    rot=direction.to_track_quat('Z','Y');inv=rot.inverted()
    dep=b.context.evaluated_depsgraph_get()
    points=[]
    for obj in list(S.objects):
        eo=obj.evaluated_get(dep)
        mesh=eo.to_mesh()
        points.extend([eo.matrix_world@v.co for v in mesh.vertices])
        eo.to_mesh_clear()
    px,py,pz=zip(*[inv@p for p in points])
    scale=max(max(px)-min(px),(max(py)-min(py))*1.3)*1.32
    center=rot@Vector(((min(px)+max(px))/2,(min(py)+max(py))/2,(min(pz)+max(pz))/2))
    camera=add('Studio',D.cameras.new('Product'));camera.data.type='ORTHO';camera.data.ortho_scale=scale
    camera.location=center+direction*25;camera.rotation_euler=rot.to_euler();S.camera=camera
    for vec,size,power,color in [((-.72,-.88,1.15),1.75,51,(1,.94,.87)),((.83,-.5,.37),1.6,21,(.83,.92,1)),((.5,.81,1.05),1.25,48,(1,.94,.8))]:
        light=add('Softbox',D.lights.new('Softbox','AREA'))
        light.location=center+Vector(vec)*scale;light.rotation_euler=(-Vector(vec)).to_track_quat('-Z','Y').to_euler()
        light.data.energy=power*.265*scale**2;light.data.shape='DISK';light.data.size=scale*size;light.data.color=color
    # Absolutely no floor or infinite shadow catcher in a transparent sticker.
    # The shared view casts a short, alpha-shaped shadow on its actual surface.
    S.render.filepath=str(dest/(key+'.webp'))
    print('Making',key,flush=True)
    b.ops.render.render(write_still=True)
    for block in [D.meshes,D.curves,D.cameras,D.lights]:
        for item in list(block):
            if not item.users:block.remove(item)
for file in sorted(root.glob('clay_*.py')):
    exec(compile(file.read_text(encoding='utf-8-sig'),str(file),'exec'))
for key in (toys if 'all' in args else args):
    if key!='missing':render(key)
    else:
        for item in toys:
            if not (dest/(item+'.webp')).exists():render(item)
