# uso: vaso.py <dir> <LxA> <campioni> <nomi,> — vasetto di miele su fondo bianco (si usa in moltiplicazione). cm
import bpy,bmesh,sys,math,os,time
from mathutils import Vector
B=os.path.dirname(os.path.abspath(__file__)); OUT,RES,SPP,NN=sys.argv[1:5]; W,H=map(int,RES.split('x'))
MIELI={'trifoglio':((.975,.86,.42),.30),'lavanda':((.97,.74,.20),.34),'millefiori':((.92,.60,.075),.42),'bosco':((.64,.36,.09),.52)}
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def ob(n,me,m=None):
    o=bpy.data.objects.new(n,me); sc.collection.objects.link(o)
    if m: me.materials.append(m)
    return o
def mat(n,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']
    for a,v in k.items(): p.inputs[a.replace('_',' ')].default_value=v
    return m,p
def arco(cx,cz,r,a0,a1,n=10): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cz+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def tornio(n,prof,m,seg=160,a0=0,a1=360,uv=None,zig=0):
    bm=bmesh.new(); L=bm.loops.layers.uv.new('u'); an=[]; ch=a1-a0==360; S=seg+(0 if ch else 1)
    for r,z in prof: an.append([bm.verts.new(((r+(zig*math.cos(60*2*math.pi*i/seg) if zig else 0))*math.sin(math.radians(a0+(a1-a0)*i/seg)),-(r+(zig*math.cos(60*2*math.pi*i/seg) if zig else 0))*math.cos(math.radians(a0+(a1-a0)*i/seg)),z)) for i in range(S)])
    for a,b in zip(an,an[1:]):
        for i in range(seg):
            j=(i+1)%S; f=bm.faces.new((a[i],a[j],b[j],b[i]))
            if uv:
                for l,(q,z) in zip(f.loops,((i,a[i]),(i+1,a[i]),(i+1,b[i]),(i,b[i]))): l[L].uv=(q/seg,(z.co.z-uv[0])/(uv[1]-uv[0]))
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]) if ch else None
    me=bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(40)); return ob(n,me,m)
R=3.45; HB=7.2; sp=.28
est=[(0,.12),(1.8,.16),(2.4,.06),(2.6,.0)]+arco(R-.75,.75,.75,-85,0)+[(R,2),(R,4),(R,HB-1.6)]+arco(R-1.0,HB-1.6,1.0,0,62)+[(2.78,HB-.45),(2.72,HB-.2),(2.72,HB+.6),(2.66,HB+.66)]
inn=[(2.5,HB+.64),(2.46,HB+.5),(2.48,HB-.2),(2.55,HB-.55)]+arco(R-1.0,HB-1.6,1.0-sp,62,0)+[(R-sp,2)]+arco(R-.75,.95,.75-sp,0,-85)+[(1.5,.46),(0,.5)]
vetro,p=mat('vetro',Base_Color=(1,1,1,1),Roughness=0.,IOR=1.47); p.inputs['Transmission Weight'].default_value=1
tornio('vetro',est+inn,vetro)
mie=bpy.data.materials.new('miele'); mie.use_nodes=True; t=mie.node_tree; p=t.nodes['Principled BSDF']; p.inputs['Transmission Weight'].default_value=1; p.inputs['IOR'].default_value=1.49; p.inputs['Roughness'].default_value=0
va=t.nodes.new('ShaderNodeVolumeAbsorption'); t.links.new(va.outputs[0],t.nodes['Material Output'].inputs['Volume'])
LV=HB-.75; o=.02
pm=[(0,.5-o),(1.5,.46-o)]+arco(R-.75,.95,.75-sp+o,-85,0)+[(R-sp+o,2)]+arco(R-1.0,HB-1.6,1.0-sp+o,0,34)
zt=pm[-1]; pm+=[(zt[0]-.05,zt[1]+.01),(zt[0]-.18,zt[1]-.045),(1.5,zt[1]-.05),(0,zt[1]-.05)]; miele=tornio('miele',pm,mie)
# bolle
import random; random.seed(4)
for i in range(26):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=random.choice([.02,.03,.045])); me=bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); me.shade_smooth(); a=random.uniform(-1.4,1.4); q=ob('b',me,mie); r=R-sp-.12; q.location=(r*math.sin(a),-r*math.cos(a),random.uniform(1.,5.8)); q.name=f'bolla{i}'
# etichetta di carta
et,p=mat('et',Roughness=.62); ti=et.node_tree.nodes.new('ShaderNodeTexImage'); et.node_tree.links.new(ti.outputs[0],p.inputs['Base Color'])
E0,E1=1.15,4.95; lab=tornio('et',[(R+.012,E0),(R+.02,E0+.02),(R+.02,E1-.02),(R+.012,E1)],et,96,-94,94,(E0,E1))
# coperchio a vite
ta,p=mat('tappo',Base_Color=(.026,.010,.05,1),Roughness=.32,Metallic=.0); p.inputs['Coat Weight'].default_value=.6; p.inputs['Coat Roughness'].default_value=.1
Z=HB-.32; tap=[tornio('tapA',[(2.86,Z)]+arco(2.92,Z+.08,.08,-90,0,5)+[(3.0,Z+.2)],ta), tornio('tapB',[(2.98,Z+.2),(2.98,Z+.85)],ta,720,zig=.018), tornio('tapC',[(3.0,Z+.85)]+arco(2.84,Z+1.0,.16,0,90,8)+[(2.7,Z+1.13),(2.6,Z+1.1),(0,Z+1.1)],ta)]
# luce da vetrina: fondo bianco, cartoncini neri ai lati che disegnano il bordo del vetro
def emi(n,loc,verso,sx,sy,e,cam=False,col=(1,1,1,1)):
    me=bpy.data.meshes.new(n); me.from_pydata([(-sx/2,-sy/2,0),(sx/2,-sy/2,0),(sx/2,sy/2,0),(-sx/2,sy/2,0)],[],[(0,1,2,3)]); m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; em=t.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value=col; em.inputs[1].default_value=e; t.links.new(em.outputs[0],t.nodes['Material Output'].inputs['Surface']); o=ob(n,me,m); o.location=loc; o.rotation_euler=(Vector(verso)-Vector(loc)).to_track_quat('Z','Y').to_euler(); o.visible_camera=cam; return o
emi('fondale',(0,30,8),(0,0,4),46,46,1.7,True)
for s in(-1,1): emi('nero',(s*13,6,5),(0,0,4),8,26,.02,False,(.3,.2,.4,1))
emi('softbox',(-11,-14,12),(0,0,4),6,14,9.5); emi('striscia',(12,-11,6),(0,0,4),1.8,15,10); emi('alto',(0,-2,19),(0,0,4),14,10,5)
me=bpy.data.meshes.new('p'); me.from_pydata([(-60,-60,0),(60,-60,0),(60,60,0),(-60,60,0)],[],[(0,1,2,3)]); pm_=bpy.data.materials.new('piano'); pm_.use_nodes=True; t=pm_.node_tree; em=t.nodes.new('ShaderNodeEmission'); em.inputs[1].default_value=.9; df=t.nodes.new('ShaderNodeBsdfDiffuse'); df.inputs[0].default_value=(.13,.12,.16,1); ad=t.nodes.new('ShaderNodeAddShader'); t.links.new(em.outputs[0],ad.inputs[0]); t.links.new(df.outputs[0],ad.inputs[1]); t.links.new(ad.outputs[0],t.nodes['Material Output'].inputs['Surface']); ob('piano',me,pm_)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=1.
cam=bpy.data.cameras.new('c'); co=ob('c',cam); sc.camera=co; cam.lens=95; cam.sensor_width=36; cam.sensor_fit='VERTICAL'; cam.sensor_height=36; co.location=(0,-28,6.6); co.rotation_euler=(Vector((0,0,4.05))-co.location).to_track_quat('-Z','Y').to_euler()
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=int(SPP); cy.use_denoising=True; cy.max_bounces=14; cy.transmission_bounces=14; cy.glossy_bounces=6; cy.transparent_max_bounces=12; cy.caustics_reflective=False; cy.caustics_refractive=True; cy.sample_clamp_indirect=3
sc.view_settings.view_transform='Standard'; sc.render.film_transparent=False; sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.image_settings.file_format='PNG'; sc.render.threads_mode='FIXED'; sc.render.threads=4
os.makedirs(OUT,exist_ok=True)
for n in NN.split(','):
    vuoto=n.startswith('vuoto'); nudo=n.startswith('nudo'); k=n.split('-')[-1]
    miele.hide_render=vuoto
    for q in sc.objects:
        if q.name.startswith('bolla'): q.hide_render=vuoto
    lab.hide_render=vuoto or nudo
    for q in tap: q.hide_render=vuoto or nudo
    if k in MIELI:
        c,d=MIELI[k]; va.inputs[0].default_value=(*c,1); va.inputs[1].default_value=d; ti.image=bpy.data.images.load(f'{B}/img/et_{k}.png')
    if n=='maschera':
        bi=bpy.data.materials.new('bi'); bi.use_nodes=True; t=bi.node_tree; em=t.nodes.new('ShaderNodeEmission'); t.links.new(em.outputs[0],t.nodes['Material Output'].inputs['Surface']); sc.render.film_transparent=True; sc.render.image_settings.color_mode='RGBA'
        for q in list(sc.objects):
            if q.type=='MESH':
                if q in tap or q==lab: q.data.materials.clear(); q.data.materials.append(bi)
                else: q.hide_render=True
    sc.render.filepath=f'{OUT}/{n}.png'; t=time.time(); bpy.ops.render.render(write_still=True); print(n,round(time.time()-t,1),flush=True)
