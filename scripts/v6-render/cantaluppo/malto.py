# chicchi di malto d'orzo: solco, coste, punte. uso: malto.py <dir> <LxA> <campioni> <n,>
import bpy,sys,math,random,os,time
from mathutils import Vector,noise
OUT,RES,SPP,FR=sys.argv[1:5]; W,H=map(int,RES.split('x')); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def ob(n,d): o=bpy.data.objects.new(n,d); sc.collection.objects.link(o); return o
m=bpy.data.materials.new('m'); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; p.inputs['Roughness'].default_value=.42; p.inputs['Subsurface Weight'].default_value=.12; p.inputs['Subsurface Radius'].default_value=(.2,.1,.04)
at=N.new('ShaderNodeAttribute'); at.attribute_name='c'; L.new(at.outputs['Color'],p.inputs['Base Color'])
nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=9; tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(5,5,.5); L.new(tc.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],nz.inputs['Vector']); bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.35; bu.inputs['Distance'].default_value=.05; L.new(nz.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],p.inputs['Normal'])
def chicco(s):
    random.seed(s); A,Bn=220,260; V=[];C=[]; o=random.uniform(0,99); curva=random.uniform(-.12,.12)
    for j in range(Bn+1):
        t=j/Bn; z=(t-.5)*4.6; r=.86*(math.sin(math.pi*min(1,t*1.0))**.62)*(1-.28*t)*(1 if t<.93 else 1)
        for i in range(A):
            a=2*math.pi*i/A; co=math.cos(a); k=1; d=abs((a+math.pi)%(2*math.pi)-math.pi)
            solco=math.exp(-(d/.2)**2)*.24*math.sin(math.pi*t)**.5; coste=.028*math.cos(a*5)+.012*math.cos(a*11+1); n=noise.noise(Vector((math.sin(a)*1.6+o,co*1.6,z*1.2)))*.07
            rr=r*(1-solco+coste+n); x=rr*math.sin(a)*1.02; y=-rr*co*.82+curva*z*z*.3; V.append((x,y,z))
            f=.5+.5*math.cos(a*5); g=noise.noise(Vector((math.sin(a)*9+o,co*9,z*.9)))*.5+.5; q=.72+.28*f*.6+.22*g-.5*math.exp(-(d/.13)**2)-.32*max(0,abs(t-.5)-.38)/.12
            C.append((.86*q,.55*q,.2*q*q,1))
    F=[(j*A+i,j*A+(i+1)%A,(j+1)*A+(i+1)%A,(j+1)*A+i) for j in range(Bn) for i in range(A)]
    me=bpy.data.meshes.new('g'); me.from_pydata(V,[],F); c=me.color_attributes.new('c','FLOAT_COLOR','POINT'); c.data.foreach_set('color',[v for q in C for v in q]); me.materials.append(m); me.shade_smooth(); return ob('g',me)
def area(loc,s,e):
    l=bpy.data.lights.new('a','AREA'); l.size=s; l.energy=e; o=ob('a',l); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-7,-6,8),3,1300); area((8,-4,3),3,260); area((1,7,7),5,500); w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.9,.95,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.5
cam=bpy.data.cameras.new('c'); co=ob('c',cam); sc.camera=co; cam.type='ORTHO'; cam.ortho_scale=5.2; co.location=(0,-20,0); co.rotation_euler=(math.pi/2,0,0)
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=int(SPP); cy.use_denoising=True; cy.max_bounces=5; sc.render.film_transparent=True; sc.render.resolution_x=W; sc.render.resolution_y=H; sc.view_settings.view_transform='Standard'; sc.render.image_settings.color_mode='RGBA'
POSE=[(.15,.35,.2),(.5,-.6,2.4),(-.3,1.1,3.6),(.9,-1.2,.5),(-.7,.1,-.7),(.2,1.9,1.2)]
for n in map(int,FR.split(',')):
    g=chicco(n+3); g.rotation_mode='YXZ'; a,b,c=POSE[n]; g.rotation_euler=(a,b,c); sc.render.filepath=f'{OUT}/malto_{n}.png'; bpy.ops.render.render(write_still=True); print('RESO',n,flush=True); bpy.data.objects.remove(g)
