# uso: arnia.py <dir> <LxA> <campioni> <fotogrammi,> [tinta] — arnia che si apre telaio per telaio (unità = dm)
import bpy,bmesh,sys,math,random,os,time
from mathutils import Vector
B=os.path.dirname(os.path.abspath(__file__)); OUT,RES,SPP,FR=sys.argv[1:5]; W,H=map(int,RES.split('x')); VERT=H>W
random.seed(3); N=40
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
cl=lambda v:min(1,max(0,v)); sp=lambda v,a,b:cl((v-a)/(b-a)); es=lambda t:t*t*(3-2*t)
def srgb(h): return tuple(((c/12.92) if c<=.04045 else ((c+.055)/1.055)**2.4) for c in (int(h[i:i+2],16)/255 for i in (0,2,4)))+(1,)
def ob(n,me,m=None):
    o=bpy.data.objects.new(n,me); sc.collection.objects.link(o)
    if m: me.materials.append(m)
    return o
def legno(n,vern=None,usura=.0,scala=1.,asse=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; p=t.nodes['Principled BSDF']; nn=t.nodes.new; L=t.links.new
    c=nn('ShaderNodeTexCoord'); oi=nn('ShaderNodeObjectInfo'); mp=nn('ShaderNodeMapping'); mp.inputs['Scale'].default_value=[(.35,3.2,3.2),(3.2,.35,3.2),(3.2,3.2,.35)][asse]
    ad=nn('ShaderNodeVectorMath'); L(c.outputs['Object'],ad.inputs[0]); mu=nn('ShaderNodeVectorMath'); mu.operation='SCALE'; mu.inputs[0].default_value=(7,13,5); L(oi.outputs['Random'],mu.inputs['Scale']); L(mu.outputs[0],ad.inputs[1]); L(ad.outputs[0],mp.inputs[0])
    n1=nn('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=1.6*scala; n1.inputs['Detail'].default_value=5; n1.inputs['Distortion'].default_value=1.4; L(mp.outputs[0],n1.inputs['Vector'])
    w=nn('ShaderNodeMath'); w.operation='MULTIPLY'; w.inputs[1].default_value=16; L(n1.outputs[0],w.inputs[0]); f=nn('ShaderNodeMath'); f.operation='FRACT'; L(w.outputs[0],f.inputs[0])
    n2=nn('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=22*scala; n2.inputs['Detail'].default_value=3; L(mp.outputs[0],n2.inputs['Vector'])
    r=nn('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=srgb('e2b981'); r.color_ramp.elements[1].color=srgb('b98247'); r.color_ramp.elements[0].position=.25; L(f.outputs[0],r.inputs[0])
    x=nn('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=.35; L(r.outputs[0],x.inputs[6]); L(n2.outputs[1],x.inputs[7]); col=x.outputs[2]
    bu=nn('ShaderNodeBump'); bu.inputs['Strength'].default_value=.22; bu.inputs['Distance'].default_value=.02; L(f.outputs[0],bu.inputs['Height'])
    if vern:
        ge=nn('ShaderNodeNewGeometry'); n3=nn('ShaderNodeTexNoise'); n3.inputs['Scale'].default_value=3.; n3.inputs['Detail'].default_value=8; n3.inputs['Roughness'].default_value=.7; L(ad.outputs[0],n3.inputs['Vector'])
        be=nn('ShaderNodeBevel'); be.samples=3; be.inputs[0].default_value=.07; dt=nn('ShaderNodeVectorMath'); dt.operation='DOT_PRODUCT'; L(be.outputs[0],dt.inputs[0]); L(ge.outputs['Normal'],dt.inputs[1])
        ed=nn('ShaderNodeMath'); ed.operation='SUBTRACT'; ed.inputs[0].default_value=1; L(dt.outputs['Value'],ed.inputs[1]); e2=nn('ShaderNodeMath'); e2.operation='MULTIPLY_ADD'; e2.inputs[1].default_value=3.2; L(ed.outputs[0],e2.inputs[0]); L(n3.outputs[0],e2.inputs[2])
        rr=nn('ShaderNodeValToRGB'); rr.color_ramp.elements[0].position=.76-usura; rr.color_ramp.elements[1].position=.79-usura; L(e2.outputs[0],rr.inputs[0])
        ti=nn('ShaderNodeMix'); ti.data_type='RGBA'; ti.inputs[6].default_value=srgb(vern); ti.inputs[7].default_value=tuple(v*.86 for v in srgb(vern)[:3])+(1,); L(n3.outputs[0],ti.inputs[0])
        mx=nn('ShaderNodeMix'); mx.data_type='RGBA'; L(rr.outputs[0],mx.inputs[0]); L(ti.outputs[2],mx.inputs[6]); L(col,mx.inputs[7]); col=mx.outputs[2]; bu.inputs['Strength'].default_value=.3; p.inputs['Roughness'].default_value=.5
    else: p.inputs['Roughness'].default_value=.62
    L(col,p.inputs['Base Color']); L(bu.outputs[0],p.inputs['Normal']); return m
def box(n,sx,sy,sz,loc,m,b=.03,par=None):
    me=bpy.data.meshes.new(n); bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: v.co=Vector((v.co.x*sx,v.co.y*sy,v.co.z*sz))
    bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(b,min(sx,sy,sz)*.4),segments=3,profile=.6,affect='EDGES'); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(35)); o=ob(n,me,m); o.location=loc
    if par: o.parent=par
    return o
TIN=sys.argv[5].split('-') if len(sys.argv)>5 else ['e9e6de','7fa765']
vA=legno('vA',TIN[0],.075); vB=legno('vB',TIN[1],.075); gr=legno('grezzo'); grY=legno('grezzoY',asse=1); grZ=legno('grezzoZ',asse=2)
zin=bpy.data.materials.new('zinco'); zin.use_nodes=True; p=zin.node_tree.nodes['Principled BSDF']; p.inputs['Metallic'].default_value=1; p.inputs['Base Color'].default_value=(.62,.65,.68,1); p.inputs['Roughness'].default_value=.34
t=zin.node_tree; v=t.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=5; c=t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Object'],v.inputs['Vector']); r=t.nodes.new('ShaderNodeMapRange'); r.inputs[3].default_value=.27; r.inputs[4].default_value=.46; t.links.new(v.outputs['Color'],r.inputs[0]); t.links.new(r.outputs[0],p.inputs['Roughness'])
# --- misure: interno 4.7 x 3.9, pareti .24
LX,LY,SP=5.4,4.3,.25; Z0=1.0; HN=2.95; HM=1.75
def cassa(z,h,m,par=None,batt=True):
    g=bpy.data.objects.new('g',None); sc.collection.objects.link(g); g.location.z=z
    box('fr',LX,SP,h-.012,(0,-LY/2+SP/2,h/2),m,.035,g); box('re',LX,SP,h-.012,(0,LY/2-SP/2,h/2),m,.035,g)
    for s in(-1,1): box('la',SP,LY-2*SP-.01,h-.012,(s*(LX/2-SP/2),0,h/2),m,.02,g)
    if batt: box('ma',1.7,.17,.3,(0,-LY/2-.08,h*.66),m,.05,g)
    for x in(-1,1):
        for k in range(3 if h>2 else 2):
            me=bpy.data.meshes.new('vite'); bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=16,v_segments=8,radius=.045); bm.to_mesh(me); bm.free(); me.shade_smooth(); o=ob('vite',me,zin); o.scale.y=.35; o.location=(x*(LX/2-.13),-LY/2-.003,h*(k+.5)/(3 if h>2 else 2)); o.parent=g
    return g
# piedi, fondo, predellino
for x in(-1,1):
    for y in(-1,1): box('pie',.42,.42,Z0-.2,(x*(LX/2-.5),y*(LY/2-.5),(Z0-.2)/2),grZ,.04)
box('tr1',LX-.3,.3,.28,(0,-LY/2+.5,Z0-.34),gr,.03); box('tr2',LX-.3,.3,.28,(0,LY/2-.5,Z0-.34),gr,.03)
box('fondo',LX+.1,LY+.1,.2,(0,0,Z0-.1),gr,.03)
pr=box('predel',LX-.9,1.0,.13,(0,-LY/2-.42,Z0-.16),gr,.03); pr.rotation_euler.x=math.radians(9)
nido=cassa(Z0+.02,HN,vA); 
nero=bpy.data.materials.new('nero'); nero.use_nodes=True; nero.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.012,.008,.006,1); nero.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=1
box('porta',3.0,.05,.17,(0,-LY/2-.004,Z0+.13),nero,.07)
box('porta2',3.3,.09,.12,(0,-LY/2-.03,Z0+.3),zin,.02)
ZM=Z0+.02+HN; mel=cassa(ZM,HM,vB); ZT=ZM+HM
# coperchio di lamiera
tet=bpy.data.objects.new('tetto',None); sc.collection.objects.link(tet)
box('t0',LX+.36,LY+.36,.5,(0,0,.25-.18),zin,.05,tet); box('t1',LX+.42,LY+.42,.05,(0,0,.335),zin,.02,tet); box('cop',LX,LY,.12,(0,0,-.13),gr,.02,tet)
# --- telaini: la foto vera proiettata su listelli con spessore
def tex(n,fn,trasl):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; p=t.nodes['Principled BSDF']; i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(f'{B}/img/{fn}'); L=t.links.new; L(i.outputs[0],p.inputs['Base Color']); p.inputs['Roughness'].default_value=.5
    bw=t.nodes.new('ShaderNodeRGBToBW'); L(i.outputs[0],bw.inputs[0]); b=t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.25; b.inputs['Distance'].default_value=.02; L(bw.outputs[0],b.inputs['Height']); L(b.outputs[0],p.inputs['Normal'])
    o=[n for n in t.nodes if n.type=='OUTPUT_MATERIAL'][0]; tr=t.nodes.new('ShaderNodeBsdfTranslucent'); L(i.outputs[0],tr.inputs[0]); mx=t.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value=trasl; L(p.outputs[0],mx.inputs[1]); L(tr.outputs[0],mx.inputs[2])
    em=t.nodes.new('ShaderNodeEmission'); em.inputs[1].default_value=.16; L(i.outputs[0],em.inputs[0]); ad=t.nodes.new('ShaderNodeAddShader'); L(mx.outputs[0],ad.inputs[0]); L(em.outputs[0],ad.inputs[1])
    tp=t.nodes.new('ShaderNodeBsdfTransparent'); m2=t.nodes.new('ShaderNodeMixShader'); L(i.outputs[1],m2.inputs[0]); L(tp.outputs[0],m2.inputs[1]); L(ad.outputs[0],m2.inputs[2]); L(m2.outputs[0],o.inputs['Surface']); return m
pie=tex('pieno','telaio_pieno.png',.3); vuo=tex('vuoto','telaio_vuoto.png',.35)
FW=5.0; FH=FW*bpy.data.images[0].size[1]/bpy.data.images[0].size[0]
def lastra(x0,z0,x1,z1,sp,m,par,b=.02,dy=0):
    o=box('l',(x1-x0)*FW,sp,(z1-z0)*FH,(((x0+x1)/2-.5)*FW,dy,((z0+z1)/2-.5)*FH),m,b,par); me=o.data; uv=me.uv_layers.new(name='u'); lo=o.location
    for l in me.loops:
        c=me.vertices[l.vertex_index].co+lo; uv.data[l.index].uv=(c.x/FW+.5,c.z/FH+.5)
def telaio(m):
    g=bpy.data.objects.new('tel',None); sc.collection.objects.link(g)
    lastra(.0305,.075,.965,.93,.2,m,g,.004)             # favo
    lastra(.004,.912,.996,.982,.27,m,g,.012)             # barra portante con le orecchie
    lastra(.033,.01,.054,.982,.29,m,g,.012); lastra(.945,.01,.963,.982,.29,m,g,.012)
    lastra(.034,.006,.962,.062,.25,m,g,.012); return g
TE=[telaio(x) for x in (vuo,vuo,pie,pie,pie)]; PY=[-1.35,-.72,-.09,.54,1.17]
# fila di telaini fermi dietro
for k in range(1): pass
# --- luce da studio
def area(loc,rot,sx,sy,e,col=(1,1,1)):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=e; l.color=col; o=ob('a',l); o.location=loc; o.rotation_euler=(Vector(rot)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-9,-11,13),(0,0,4),6,6,1750,(1,.96,.9)); area((11,-7,7),(0,0,4),5,9,520,(.9,.93,1)); area((3,11,11),(0,0,5),9,5,1700,(1,.93,.82))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.9,.88,1,1); bg.inputs[1].default_value=.55
me=bpy.data.meshes.new('t'); me.from_pydata([(-60,-60,0),(60,-60,0),(60,60,0),(-60,60,0)],[],[(0,1,2,3)]); g=ob('terra',me); g.is_shadow_catcher=True
cam=bpy.data.cameras.new('c'); co=ob('c',cam); sc.camera=co; cam.sensor_width=36; cam.lens=62
def posa(f):
    k=f/(N-1)
    a=es(sp(k,.03,.30)); tet.location=(a*1.2,0,ZT+.02+a*(17 if VERT else 9.5)); tet.rotation_euler=(math.radians(-10*sp(k,.03,.2)),math.radians(16*a),0)
    # salita a cascata: dietro sale per primo e più in alto
    al=[.0,1.35,2.55,3.75,4.95]
    for i,g in enumerate(TE):
        s=.17+(4-i)*.085; q=es(sp(k,s,s+.27)); g.location=(0,PY[i],ZM+HM/2+.02+q*al[i]); 
    # l'ultimo esce e viene avanti, gli altri continuano a salire
    q=es(sp(k,.62,1.)); g=TE[0]; al5=es(sp(k,.55,.95))*(7.6 if VERT else 4.4); ZB=ZM+HM/2+.02; g.location=(0,PY[0]-q*5.2,ZB+al5)
    for i in range(1,5): TE[i].location.z+=es(sp(k,.62,.98))*(8 if i==1 else 6)*(1.5 if VERT else 1)
    c=es(sp(k,.02,.5)); d=es(sp(k,.58,1.)); L=lambda a,b,t:a+(b-a)*t
    az=math.radians(L(31,20,c))*(1-d); D=L(23.5 if not VERT else 27,26.5 if not VERT else 30,c); zo=L(7.2,10.2,c); tz=L(2.95 if not VERT else 3.3,5.0,c); zz=ZB+(7.6 if VERT else 4.4)
    P=Vector((math.sin(az)*D,-math.cos(az)*D,zo)); T=Vector((0,0,tz)); P2=Vector((0,PY[0]-5.2-(9.6 if not VERT else 14.),zz)); T2=Vector((0,0,zz))
    cam.shift_x=-.16*(1-d)*(0 if VERT else 1); cam.shift_y=(.10*(1-d) if VERT else 0)
    co.location=P.lerp(P2,d); v=T.lerp(T2,d)-co.location; co.rotation_euler=v.to_track_quat('-Z','Y').to_euler()
ADOZ='adoz' in OUT
if ADOZ:
    tg=box('targa',2.3,.06,.62,(-.0,-LY/2-.03,Z0+1.0),gr,.03)
    for x in(-1,1): 
        me=bpy.data.meshes.new('v'); bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=16,v_segments=8,radius=.04); bm.to_mesh(me); bm.free(); me.shade_smooth(); o=ob('v',me,zin); o.scale.y=.4; o.location=(x*1.05,-LY/2-.062,Z0+1.0)
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=int(SPP); cy.use_denoising=True; cy.max_bounces=6; cy.transparent_max_bounces=12; cy.caustics_reflective=False; cy.sample_clamp_indirect=4
sc.view_settings.view_transform='Standard'; sc.render.film_transparent=True; sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.use_persistent_data=True; sc.render.threads_mode='FIXED'; sc.render.threads=4
os.makedirs(OUT,exist_ok=True)
for f in [int(x) for x in FR.split(',') if x]:
    fn=f'{OUT}/{f:03d}.png'
    if os.path.exists(fn) and 'prove' not in OUT: continue
    posa(f)
    if ADOZ:
        from bpy_extras.object_utils import world_to_camera_view as wv
        cam.shift_x=0; cam.shift_y=0; cam.lens=62; bpy.context.view_layer.update(); print('ANG',[(round(q.x,4),round(1-q.y,4)) for q in (wv(sc,co,Vector((x,-LY/2-.062,Z0+1.0+z))) for x,z in ((-.95,.26),(.95,.26),(.95,-.26),(-.95,-.26)))])
    sc.render.filepath=fn; t=time.time(); bpy.ops.render.render(write_still=True); print(f,round(time.time()-t,1),flush=True)
