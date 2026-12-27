import bpy,bmesh,math,random,sys,os
from mathutils import Vector
def srgb(h): return tuple(((c/12.92) if c<=.04045 else ((c+.055)/1.055)**2.4) for c in (int(h[i:i+2],16)/255 for i in (0,2,4)))+(1,)
def inizio(w,h,spp):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=spp; c.use_denoising=True
    try: c.denoiser='OPENIMAGEDENOISE'
    except Exception: pass
    c.max_bounces=10; c.transparent_max_bounces=40; c.transmission_bounces=10; c.film_transparent_glass=True; s.render.film_transparent=True
    s.render.threads_mode='FIXED'; s.render.threads=4; s.render.resolution_x=w; s.render.resolution_y=h; s.view_settings.view_transform='Standard'
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.image_settings.color_depth='8'
    W=bpy.data.worlds.new('w'); s.world=W; W.use_nodes=True; b=W.node_tree.nodes.get('Background') or W.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value=(.86,.93,.89,1); b.inputs[1].default_value=.42
    return s
def camera(s,scala,loc=(0,-20,0),guarda=(0,0,0)):
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=scala; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(guarda)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); s.camera=o
def area(loc,guarda,sx,sy,en,col=(1,1,1),camera=False):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=en; l.color=col; o=bpy.data.objects.new('a',l); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(guarda)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def mat(n,col,ruv=.2,sss=0,coat=0,trasm=0,ior=1.45,scala=.1):
    m=bpy.data.materials.new(n); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=srgb(col); p.inputs['Roughness'].default_value=ruv; p.inputs['IOR'].default_value=ior
    if sss: p.inputs['Subsurface Weight'].default_value=sss; p.inputs['Subsurface Radius'].default_value=(1,.75,.6); p.inputs['Subsurface Scale'].default_value=scala
    p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.04; p.inputs['Transmission Weight'].default_value=trasm; return m
def oggetto(n,verts,faces,m,liscio=True):
    me=bpy.data.meshes.new(n); me.from_pydata(verts,[],faces); me.update()
    if liscio: me.shade_smooth()
    if m: me.materials.append(m)
    o=bpy.data.objects.new(n,me); bpy.context.scene.collection.objects.link(o); return o
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
def dente(n,w,h,m,seme=0,punta=0.,quadro=1.,gonfia=0.,su=True):
    """corona: t=0 colletto, t=1 bordo che morde; larghezza w, altezza h, davanti = -y"""
    r=random.Random(seme); NT,NA=84,120; V=[]; F=[]
    asim=r.uniform(-.03,.03); f1,f2=r.uniform(-.02,.02),r.uniform(-.02,.02)
    for i in range(NT):
        q=i/(NT-1); t=.5-.5*math.cos(math.pi*q)
        larg=.5*w*(.70+.30*ss(0,.8,t)+.035*math.sin(math.pi*t))
        prof=.36*(1-.62*ss(.25,1,t)+.10*math.sin(math.pi*min(1,t*1.6)))+gonfia
        # chiusure morbide alle due estremita'
        a=min(1,t/.17); b=min(1,(1-t)/(.10/quadro)); k=math.sqrt(max(0,1-(1-a)**2)); kb=max(0,1-(1-b)**2.6)**(1/2.6); kd=math.sqrt(max(0,1-(1-min(1,(1-t)/.10))**2))
        L=larg*(max(.0,k))*kb; P=prof*k*kd
        for j in range(NA):
            u=2*math.pi*j/NA; c,s=math.cos(u),math.sin(u); e=2/2.7
            x=L*math.copysign(abs(c)**e,c); y=P*math.copysign(abs(s)**e,s)
            if s<0:
                X=x/(w*.5); y+=ss(.35,.95,t)*.016*(math.exp(-((X-.32-f1)/.14)**2)+math.exp(-((X+.32-f2)/.14)**2))*kd*-1*-1
                y-=.05*(1-X*X)*math.sin(math.pi*t)
            z=-(t-.5)*h
            z+=punta*abs(x)/(w*.5)*ss(.5,1,t)*h*.5 + asim*x*ss(.6,1,t)
            z-=.05*h*(1-(x/(w*.5))**2)*(ss(.75,1,t)*.35) - .0
            V.append((x,y,z if su else -z))
    for i in range(NT-1):
        for j in range(NA):
            q=(i*NA+j,i*NA+(j+1)%NA,(i+1)*NA+(j+1)%NA,(i+1)*NA+j); F.append(q if su else q[::-1])
    o=oggetto(n,V,F,m); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); o.data.shade_smooth(); return o
def smalto(scuro=False):
    m=mat('smalto','fffaf1',.15,.5,.7,scala=.12); t=m.node_tree; p=t.nodes['Principled BSDF']; L=t.links.new
    n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.2; n.inputs['Detail'].default_value=3; c=t.nodes.new('ShaderNodeTexCoord'); L(c.outputs['Object'],n.inputs['Vector']); b=t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.10; b.inputs['Distance'].default_value=.05; L(n.outputs[0],b.inputs['Height']); L(b.outputs[0],p.inputs['Normal']); L(b.outputs[0],p.inputs['Coat Normal']); return m
def luci():
    area((-6,-9,8),(0,0,0),4,4,820); area((8,-7,2),(0,0,0),1.8,8,300,(1,.96,.92)); area((0,-3,-9),(0,0,0),12,4,160,(.55,1,.8)); area((-9,-4,-1),(0,0,0),1.2,8,130)
def scatta(s,f): s.render.filepath=f; bpy.ops.render.render(write_still=True)
def loft(n,sez,m,NA=48,chiudi=True):
    """sez: lista di (centro, asseU, asseV, ru, rv, esp)"""
    V=[];F=[]
    for c,U,Q,ru,rv,ex in sez:
        for j in range(NA):
            a=2*math.pi*j/NA; e=2/ex; x=ru*math.copysign(abs(math.cos(a))**e,math.cos(a)); y=rv*math.copysign(abs(math.sin(a))**e,math.sin(a)); V.append(Vector(c)+Vector(U)*x+Vector(Q)*y)
    for i in range(len(sez)-1):
        for j in range(NA): F.append((i*NA+j,i*NA+(j+1)%NA,(i+1)*NA+(j+1)%NA,(i+1)*NA+j))
    if chiudi: F.append(tuple(range(NA))[::-1]); F.append(tuple((len(sez)-1)*NA+j for j in range(NA)))
    o=oggetto(n,V,F,m); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); o.data.shade_smooth(); return o
def interp(tab,x):
    for (a,va),(b,vb) in zip(tab,tab[1:]):
        if x<=b: return va+(vb-va)*ss(a,b,x)
    return tab[-1][1]
