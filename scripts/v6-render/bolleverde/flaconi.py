# tre flaconi con pompetta, sapone liquido colorato. uso: flaconi.py out.png larghezza campioni
import bpy, bmesh, sys, math
from mathutils import Vector
out,L,N=sys.argv[-3],int(sys.argv[-2]),int(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def mat(n,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def giro(n,pr,m,seg=72,z0=0):
    bm=bmesh.new(); vs=[bm.verts.new((r,0,z)) for r,z in pr]; es=[bm.edges.new((a,b)) for a,b in zip(vs,vs[1:])]
    bmesh.ops.spin(bm,geom=vs+es,cent=(0,0,0),axis=(0,0,1),angle=2*math.pi,steps=seg,use_merge=True); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new(n); bm.to_mesh(me); [setattr(p,'use_smooth',True) for p in me.polygons]; o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); me.materials.append(m); return o
def curva(P,k=6): # Catmull-Rom sui punti
    o=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
        for j in range(k):
            t=j/k; o.append(tuple(.5*((2*b[q])+(-a[q]+c[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(-a[q]+3*b[q]-3*c[q]+d[q])*t**3) for q in(0,1)))
    return o+[P[-1]]
vetro=mat('vetro',Base_Color=(1,1,1,1),Roughness=0,IOR=1.45,Transmission_Weight=1)
bianco=mat('pompa',Base_Color=(.93,.94,.92,1),Roughness=.28)
def tubo(p,r,m):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=8; s=c.splines.new('BEZIER'); s.bezier_points.add(len(p)-1)
    for q,v in zip(s.bezier_points,p): q.co=v; q.handle_left_type=q.handle_right_type='AUTO'
    c.use_fill_caps=True; o=bpy.data.objects.new('t',c); sc.collection.objects.link(o); c.materials.append(m); return o
def flacone(x,y,H,R,col,liv,ang):
    e=bpy.data.objects.new('f',None); sc.collection.objects.link(e); s=.022
    est=[(0,.0),(R*.72,0),(R*.9,.02),(R,.1),(R,H*.5),(R,H*.72),(R*.93,H*.84),(R*.62,H*.94),(R*.36,H*.985),(R*.34,H*1.06),(R*.34,H*1.08)]
    E=curva(est); I=[(max(r-s,0),z+(s*2.2 if z<H*.3 else -.0)) for r,z in E]; I=[(r,max(z,.05)) for r,z in I]
    v=giro('v',E+I[::-1],vetro); v.parent=e
    sap=mat('sap',Base_Color=col,Roughness=.12,IOR=1.36,Subsurface_Weight=.55,Subsurface_Radius=(.5,.5,.5),Subsurface_Scale=.35,Transmission_Weight=.12)
    li=[(r+.004,z) for r,z in I if z<H*liv]; z1=H*liv; rl=li[-1][0]; Lq=giro('l',li+[(rl,z1),(rl-.01,z1-.006),(rl*.9,z1-.012),(0,z1-.012)],sap); Lq.parent=e
    r=R*.4; z=H*1.0
    c=giro('c',[(0,z+.01),(r*.98,z+.01),(r,z+.02),(r,z+.19),(r*.97,z+.215),(r*.9,z+.225),(r*.45,z+.235),(r*.42,z+.25),(r*.42,z+.36),(r*.38,z+.37),(0,z+.37)],bianco,96); c.parent=e
    bm=bmesh.new(); bm.from_mesh(c.data)
    for q in bm.verts:
        if z+.05<q.co.z<z+.18 and q.co.xy.length>r*.9:
            a=math.atan2(q.co.y,q.co.x); k=1+.018*math.cos(a*32); q.co.x*=k; q.co.y*=k
    bm.to_mesh(c.data); bm.free()
    tubo([(0,0,z+.3),(0,0,z+.56)],r*.17,bianco).parent=e
    h=giro('h',[(0,z+.53),(r*.5,z+.53),(r*.56,z+.55),(r*.56,z+.62),(r*.5,z+.66),(r*.3,z+.675),(0,z+.68)],bianco); h.parent=e
    tubo([(0,0,z+.6),(R*.45,0,z+.605),(R*.86,0,z+.59),(R*1.0,0,z+.53)],r*.16,bianco).parent=e
    tubo([(0,0,z),(0.02,0,H*.5),(R*.3,0,.09)],.022,mat('can',Base_Color=(.95,.97,.95,1),Roughness=.25,Transmission_Weight=.6,IOR=1.3)).parent=e
    e.location=(x,y,0); e.rotation_euler=(0,0,ang)
flacone(-1.28,.12,2.1,.62,(.04,.5,.12,1),.80,math.radians(200))
flacone(.12,-.25,1.62,.55,(1,.7,.0,1),.86,math.radians(-25))
flacone(1.3,.2,2.45,.5,(.95,.06,.2,1),.62,math.radians(-40))
# fondo: solo ombra
bpy.ops.mesh.primitive_plane_add(size=40); pi=bpy.context.object; pi.is_shadow_catcher=True
def area(p,q,s,e,c=(1,1,1)):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=s; l.energy=e; l.color=c; o=bpy.data.objects.new('a',l); o.location=p; o.rotation_euler=(Vector(q)-Vector(p)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); return o
area((-4.5,-2.2,4.6),(0,0,1.2),(2.2,3.4),250); area((4.6,.4,3.2),(0,0,1.2),(1.0,4),150); area((0,4.5,2.6),(0,0,1.3),(6,3.4),170)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,.80,.68,1); w.node_tree.nodes['Background'].inputs[1].default_value=.6
cam=bpy.data.cameras.new('c'); cam.lens=74; co=bpy.data.objects.new('c',cam); co.location=(-.4,-9.6,3.1); co.rotation_euler=(Vector((.02,0,1.5))-co.location).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(co); sc.camera=co
sc.render.engine='CYCLES'; c=sc.cycles; c.samples=N; c.use_denoising=True; c.max_bounces=16; c.transmission_bounces=14; c.transparent_max_bounces=16; c.caustics_refractive=True; c.sample_clamp_indirect=6; c.film_transparent_glass=True; c.film_transparent_roughness=.1
sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'; sc.render.resolution_x=L; sc.render.resolution_y=int(L*.9); sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=out; bpy.ops.render.render(write_still=True)
