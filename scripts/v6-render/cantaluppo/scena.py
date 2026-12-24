# uso: scena.py lattina <id> <dir> <LxA> <campioni> <angoli,>   |  scena.py rubinetto <corpo|leva> <dir> <LxA> <campioni> 0
import bpy,bmesh,sys,math,random,os,time
from mathutils import Vector,Matrix
B=os.path.dirname(os.path.abspath(__file__)); COSA,ID,OUT,RES,SPP,FR=sys.argv[1:7]; W,H=map(int,RES.split('x'))
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; random.seed(4)
def mat(n,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']
    for a,v in k.items(): p.inputs[a.replace('_',' ')].default_value=v
    return m,p
def ob(n,me,m=None):
    o=bpy.data.objects.new(n,me); sc.collection.objects.link(o)
    if m: me.materials.append(m)
    return o
def tornio(n,prof,m,seg=192,uvz=None,liscio=30):
    bm=bmesh.new(); an=[]
    for r,z in prof: an.append([bm.verts.new((r*math.sin(2*math.pi*i/seg),-r*math.cos(2*math.pi*i/seg),z)) for i in range(seg)] if r>1e-6 else [bm.verts.new((0,0,z))])
    uv=bm.loops.layers.uv.new('u')
    for a,b in zip(an,an[1:]):
        for i in range(seg):
            j=(i+1)%seg
            v=[a[i%len(a)],a[j%len(a)],b[j%len(b)],b[i%len(b)]]; v=list(dict.fromkeys(v))
            if len(v)<3: continue
            f=bm.faces.new(v)
            for l in f.loops:
                k=i if l.vert in (a[i%len(a)],b[i%len(b)]) else i+1
                l[uv].uv=(k/seg,0 if uvz is None else (l.vert.co.z-uvz[0])/(uvz[1]-uvz[0]))
    me=bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(liscio)); return ob(n,me,m)
def arco(cx,cz,r,a0,a1,n=8): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cz+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def cil(n,r,z0,z1,b,m): return tornio(n,[(0,z0)]+arco(r-b,z0+b,b,-90,0)+arco(r-b,z1-b,b,0,90)+[(0,z1)],m,96)
def area(loc,rot,sx,sy,e,col=(1,1,1)):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=e; l.color=col; o=ob('a',l); o.location=loc; o.rotation_euler=(Vector(rot)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def nero(loc,verso,sx,sy):
    me=bpy.data.meshes.new('n'); me.from_pydata([(-sx/2,-sy/2,0),(sx/2,-sy/2,0),(sx/2,sy/2,0),(-sx/2,sy/2,0)],[],[(0,1,2,3)]); m,p=mat('nero',Base_Color=(.012,.014,.014,1),Roughness=1.); o=ob('n',me,m); o.location=loc; o.rotation_euler=(Vector(verso)-Vector(loc)).to_track_quat('Z','Y').to_euler(); o.visible_camera=False; o.visible_diffuse=False; o.visible_shadow=False
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.93,.97,1,1); bg.inputs[1].default_value=.42
cam=bpy.data.cameras.new('c'); co=ob('c',cam); sc.camera=co
allu,p=mat('allu',Base_Color=(.86,.87,.88,1),Metallic=1.,Roughness=.22)
if COSA=='lattina':
    # lattina 33 cl slim, unità = cm: raggio 2,9, altezza 13,4
    R=2.9; Z0=.62; Z1=12.1
    lab,p=mat('lab',Roughness=.3,Metallic=.0); p.inputs['Coat Weight'].default_value=.35; p.inputs['Coat Roughness'].default_value=.12; p.inputs['Metallic'].default_value=.25
    t=lab.node_tree.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{B}/lab/{ID}.png'); t.extension='EXTEND'; lab.node_tree.links.new(t.outputs[0],p.inputs['Base Color'])
    ass=bpy.data.objects.new('asse',None); sc.collection.objects.link(ass)
    prof=arco(R-.5,Z0+.02,.5,-38,0,8)+[(R,2),(R,5),(R,9),(R,11.2)]+arco(R-.7,11.2,.7,0,42,10)
    zt=prof[-1]; prof+=[(2.42,12.28),(2.38,12.42),(2.36,12.55)]
    corpo=tornio('corpo',prof,lab,192,(prof[0][1],12.55))
    fondo=tornio('fondo',[(0,.75),(1.6,.5),(2.1,.12),(2.2,.0),(2.32,.03),(2.45,.16),prof[0]],allu)
    orlo=tornio('orlo',[(2.36,12.55),(2.38,12.62)]+arco(2.44,12.78,.13,-60,180,12)+[(2.27,12.6),(2.2,12.42),(2.12,12.36),(2.03,12.42),(1.95,12.52),(0,12.54)],allu)
    # linguetta
    me=bpy.data.meshes.new('t'); bm=bmesh.new(); N=48
    def an(rx,ry,dx,z): return [bm.verts.new((rx*math.cos(2*math.pi*i/N),dx+ry*math.sin(2*math.pi*i/N),z)) for i in range(N)]
    e=[an(.72,1.12,.15,12.62),an(.76,1.16,.15,12.66),an(.72,1.12,.15,12.71),an(.46,.42,.62,12.71),an(.43,.39,.62,12.665),an(.46,.42,.62,12.62)]
    for a,b in zip(e,e[1:]+e[:1]):
        for i in range(N): bm.faces.new((a[i],a[(i+1)%N],b[(i+1)%N],b[i]))
    bm.to_mesh(me); bm.free(); me.shade_smooth(); ling=ob('t',me,allu); riv=cil('riv',.2,12.5,12.74,.06,allu); riv.location.y=-.35
    # condensa: gocce vere appoggiate alla latta
    acq,p=mat('acqua',Base_Color=(1,1,1,1),Roughness=.0,IOR=1.33); p.inputs['Transmission Weight'].default_value=1.
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1); g=[(v.co.copy()) for v in bm.verts]; gf=[[v.index for v in f.verts] for f in bm.faces]; bm.free(); V=[];F=[];pos=[]
    def raggio(z):
        for (r0,a),(r1,b) in zip(prof,prof[1:]):
            if a<=z<=b: return r0+(r1-r0)*(z-a)/(b-a+1e-9)
        return R
    tent=0
    while len(pos)<1050 and tent<30000:
        tent+=1; z=random.uniform(.75,12.2); a=random.uniform(0,math.pi); s=min(.15,.02*random.paretovariate(1.75)); 
        if any(abs(z-q)<(s+u)*1.05 and abs((a-b+math.pi/2)%math.pi-math.pi/2)*R<(s+u)*1.05 for q,b,u in pos): continue
        pos.append((z,a,s)); r=raggio(z); al=random.uniform(1,1.25) if s<.09 else random.uniform(1.15,1.6); 
        for giro in (0,math.pi):
            o=len(V); T=Matrix.Rotation(a+giro,4,'Z')@Matrix.Translation((0,-r+s*.04,z))
            for v in g: V.append((T@Vector((v.x*s*(1-.12*v.z*(al-1)),v.y*s*.42,v.z*s*al)))[:])
            F+= [[i+o for i in f] for f in gf]
    me=bpy.data.meshes.new('gocce'); me.from_pydata(V,[],F); me.shade_smooth(); go=ob('gocce',me,acq); go.visible_shadow=False; go.visible_diffuse=False
    for o in (corpo,fondo,orlo,ling,riv,go): o.parent=ass
    # piano che raccoglie solo l'ombra
    me=bpy.data.meshes.new('pi'); me.from_pydata([(-40,-40,0),(40,-40,0),(40,40,0),(-40,40,0)],[],[(0,1,2,3)]); m,p=mat('pi',Base_Color=(.9,.9,.9,1),Roughness=.9); pi=ob('pi',me,m); pi.visible_camera=False
    area((-13,-9,13),(0,0,7),4,16,1300); area((12,-7,9),(0,0,7),2.2,15,800); area((2,12,15),(0,0,8),10,6,900); area((0,-22,20),(0,0,6),12,5,420)
    nero((-6,-20,7),(0,0,7),4.5,22); nero((14,-1,7),(0,0,7),5,20); nero((-15,3,7),(0,0,7),6,20)
    cam.lens=100; T=Vector((0,0,6.45)); d=48; el=.13; co.location=T+Vector((0,-math.cos(el),math.sin(el)))*d; co.rotation_euler=(T-co.location).to_track_quat('-Z','Y').to_euler(); cam.sensor_fit='VERTICAL'; cam.sensor_height=32.5
    cam.dof.use_dof=False
else:
    ss,p=mat('inox',Base_Color=(.78,.79,.8,1),Metallic=1.,Roughness=.16); sp,p=mat('spaz',Base_Color=(.62,.63,.64,1),Metallic=1.,Roughness=.34); p.inputs['Anisotropic'].default_value=.6
    pl,p=mat('pomo',Base_Color=(.006,.3,.09,1),Roughness=.22); p.inputs['Coat Weight'].default_value=.6
    corpo=[]; leva=[]
    # becco con foro vero
    corpo.append(tornio('becco',[(.27,.55),(.27,.02)]+arco(.33,.05,.05,-150,0,8)+[(.4,.3),(.47,1.0),(.5,1.55)]+arco(.62,1.6,.06,-90,0,5)+[(.68,1.85)]+arco(.62,1.85,.06,0,90,5)+[(.58,1.92),(.58,1.96)],ss,96))
    corpo.append(tornio('botte',[(.55,1.94)]+arco(.86,2.06,.12,-90,0,6)+[(.98,2.3),(.98,2.34),(.945,2.37),(.945,2.42),(.98,2.45),(.98,3.35),(.98,3.38),(.945,3.41),(.945,3.46),(.98,3.49)]+arco(.86,3.6,.12,0,90,6)+[(.6,3.73)]+arco(.52,3.8,.07,-60,90,6)+[(0,3.9)],ss,128))
    tubo=tornio('tubo',[(.46,.9)]+arco(.44,30,.02,0,90,3)+[(0,30.02)],sp,96); 
    dado=tornio('dado',[(.5,.94)]+arco(.66,1.02,.08,-90,0,4)+arco(.66,1.5,.08,0,90,4)+[(.5,1.58)],ss,6,liscio=20)
    anello=tornio('anello',[(.46,1.58)]+arco(.58,1.64,.05,-90,0,4)+arco(.58,1.74,.05,0,90,4)+[(.46,1.8)],ss,96)
    for o in (tubo,dado,anello): o.rotation_euler=(0,math.pi/2,0); o.location=(0,0,2.9); corpo.append(o)
    # leva: perno in (0,3.78)
    st=tornio('stelo',[(.17,-.1),(.17,.55),(.14,.8),(.13,1.25)],ss,64); im=tornio('imp',[(0,1.12)]+arco(.17,1.2,.07,-90,0,5)+[(.25,1.6),(.33,2.4),(.36,2.9)]+arco(.2,3.05,.17,0,90,10)+[(0,3.22)],pl,96)
    fo=tornio('forc',[(0,-.34)]+arco(.27,-.27,.07,-90,0,5)+arco(.27,.2,.07,0,90,5)+[(0,.27)],ss,96)
    for o in (st,im,fo): o.location=(0,0,3.95); leva.append(o)
    # mensola di prova luce
    area((-9,-8,9),(0,0,2.5),4,9,900); area((3,-14,11),(3,0,2.5),14,3,900); area((14,-8,5),(8,0,2.5),4,8,500); area((0,8,9),(2,0,3),14,4,500)
    nero((-3.2,-14,1.5),(0,0,2.5),3.4,16); nero((4.5,-15,3),(0,0,2.5),1.6,16); nero((6,-12,-4),(6,0,2.5),30,4); nero((-11,-2,2),(0,0,2.5),3,12)
    for o in (leva if ID=='corpo' else corpo): o.visible_camera=False; o.visible_shadow=False; o.visible_glossy=False; o.visible_diffuse=False
    # inquadratura ortografica: x da -4 a 14, z da 0 a 7.4
    cam.type='ORTHO'; L=18. if ID=='corpo' else 7.4; cam.ortho_scale=max(L,L*H/W); cx=5. if ID=='corpo' else 0; cz=0+L*H/W/2-.02 if ID=='corpo' else 3.95; co.location=(cx,-40,cz); co.rotation_euler=(math.pi/2,0,0)
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=int(SPP); cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=8; cy.transmission_bounces=6; cy.glossy_bounces=4; cy.diffuse_bounces=2; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.03; sc.render.use_persistent_data=True; sc.render.film_transparent=True
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
for a in FR.split(','):
    f=f'{OUT}/{ID}_{int(a):03d}.png'
    if os.path.exists(f) and 'prova' not in OUT: continue
    if COSA=='lattina': ass.rotation_euler[2]=-math.radians(90)-math.radians(float(a))
    t=time.time(); sc.render.filepath=f; bpy.ops.render.render(write_still=True); print('RESO',ID,a,round(time.time()-t,1),flush=True)
