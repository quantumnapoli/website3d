# uso: scena.py <cosa> <dir> <LxA> <campioni> <angoli,>
# cosa: bottiglia (piena, con etichetta e tappo) | vuota | piena | vaso-vuoto | vaso-pieno | vaso-tuo | datterini | pelati | tubo | tappo
import bpy,bmesh,sys,math,random,os,time
from mathutils import Vector,Matrix
B=os.path.dirname(os.path.abspath(__file__)); COSA,OUT,RES,SPP,FR=sys.argv[1:6]; W,H=map(int,RES.split('x'))
if COSA=='bottiglia' and FR=='0' and OUT.endswith('/fin') and not os.environ.get('SOLO'):  # un solo turno di coda per tutti i fermi
    import subprocess
    for q in ('bottiglia 540x1350 20 0','vuota 540x1350 24 0','piena 540x1350 20 0','vaso-vuoto 1000x1000 24 0','vaso-pieno 1000x1000 20 0','vaso-tuo 1000x1000 20 0','datterini 1000x1000 22 0','pelati 960x1100 20 0','tubo 640x1300 20 0','bottiglia 540x1350 16 10,20,30,40,50,60,70,80,90,100,110,120,130,140,150,160,170'):
        c,r,n,f=q.split(); subprocess.run([sys.executable,'-I',os.path.abspath(__file__),c,OUT,r,n,f],env={**os.environ,'SOLO':'1'})
    sys.exit()
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; random.seed(5)
def mat(n,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']
    for a,v in k.items(): p.inputs[a.replace('_',' ')].default_value=v
    return m,p
def ob(n,me,m=None):
    o=bpy.data.objects.new(n,me); sc.collection.objects.link(o)
    if m: me.materials.append(m)
    return o
def tornio(n,prof,m,seg=192,uvz=None,liscio=34):
    bm=bmesh.new(); an=[]
    for r,z in prof: an.append([bm.verts.new((r*math.sin(2*math.pi*i/seg),-r*math.cos(2*math.pi*i/seg),z)) for i in range(seg)] if r>1e-6 else [bm.verts.new((0,0,z))])
    uv=bm.loops.layers.uv.new('u')
    for a,b in zip(an,an[1:]):
        for i in range(seg):
            j=(i+1)%seg; v=[a[i%len(a)],a[j%len(a)],b[j%len(b)],b[i%len(b)]]; v=list(dict.fromkeys(v))
            if len(v)<3: continue
            f=bm.faces.new(v)
            for l in f.loops:
                k=i if l.vert in (a[i%len(a)],b[i%len(b)]) else i+1
                l[uv].uv=(k/seg,0 if uvz is None else (l.vert.co.z-uvz[0])/(uvz[1]-uvz[0]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(liscio)); return ob(n,me,m)
def arco(cx,cz,r,a0,a1,n=8): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cz+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def morbido(p,n=10):  # Catmull-Rom sui punti del profilo
    o=[]; q=[p[0]]+p+[p[-1]]
    for i in range(1,len(q)-2):
        a,b,c,d=q[i-1:i+3]
        for k in range(n):
            t=k/n; o.append(tuple(.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3) for j in (0,1)))
    return o+[p[-1]]
def area(loc,rot,sx,sy,e,col=(1,1,1)):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=e; l.color=col; o=ob('a',l); o.location=loc; o.rotation_euler=(Vector(rot)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def nero(loc,verso,sx,sy,c=.012):
    me=bpy.data.meshes.new('n'); me.from_pydata([(-sx/2,-sy/2,0),(sx/2,-sy/2,0),(sx/2,sy/2,0),(-sx/2,sy/2,0)],[],[(0,1,2,3)]); m,p=mat('nero',Base_Color=(c,c,c,1),Roughness=1.); o=ob('n',me,m); o.location=loc; o.rotation_euler=(Vector(verso)-Vector(loc)).to_track_quat('Z','Y').to_euler(); o.visible_camera=False; o.visible_diffuse=False; o.visible_shadow=False
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(1,1,1,1); bg.inputs[1].default_value=.55
cam=bpy.data.cameras.new('c'); co=ob('c',cam); sc.camera=co
vetro,p=mat('vetro',Base_Color=(.985,1,.99,1),Roughness=.0,IOR=1.5); p.inputs['Transmission Weight'].default_value=1.
# la luce attraversa il vetro senza caustiche: per ombre e raggi diffusi il vetro è trasparente
def limpido(m,p,tinta=(.97,.985,.975,1)):
    nt=m.node_tree; lp=nt.nodes.new('ShaderNodeLightPath'); tr=nt.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=tinta; mx=nt.nodes.new('ShaderNodeMixShader'); mm=nt.nodes.new('ShaderNodeMath'); mm.operation='MAXIMUM'
    nt.links.new(lp.outputs['Is Shadow Ray'],mm.inputs[0]); nt.links.new(lp.outputs['Is Diffuse Ray'],mm.inputs[1]); nt.links.new(mm.outputs[0],mx.inputs[0]); nt.links.new(p.outputs[0],mx.inputs[1]); nt.links.new(tr.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0].inputs[0])
limpido(vetro,p)
# passata: opaca e satura, con grana fine di polpa
pas,p=mat('passata',Base_Color=(.62,.022,.006,1),Roughness=.42); nt=pas.node_tree
n1=nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=3.2; n1.inputs['Detail'].default_value=6; tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],n1.inputs['Vector'])
cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.3; cr.color_ramp.elements[0].color=(.56,.016,.005,1); cr.color_ramp.elements[1].position=.72; cr.color_ramp.elements[1].color=(.74,.045,.012,1); nt.links.new(n1.outputs[0],cr.inputs[0]); nt.links.new(cr.outputs[0],p.inputs['Base Color'])
bianco,p=mat('bianco',Base_Color=(.93,.925,.9,1),Roughness=.32)
verde,p=mat('verde',Base_Color=(.005,.19,.06,1),Roughness=.3); p.inputs['Coat Weight'].default_value=.5; p.inputs['Coat Roughness'].default_value=.1
allu,p=mat('allu',Base_Color=(.86,.87,.87,1),Metallic=1.,Roughness=.2)
def carta(f,rough=.5,coat=.12):
    m,p=mat('carta',Roughness=rough); p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.2
    t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{B}/lab/{f}.png'); t.extension='REPEAT'; m.node_tree.links.new(t.outputs[0],p.inputs['Base Color']); return m
asse=bpy.data.objects.new('asse',None); sc.collection.objects.link(asse); gira=[]
def tappo(r,z0,h,m,n=60):
    # capsula twist-off: bordo arricciato, fianco con zigrino leggero, gradino in alto
    seg=n*6; pr=[(r-.16,z0+.05)]+arco(r-.02,z0+.09,.1,-110,80,8)+[(r+.01,z0+.22),(r-.005,z0+h*.55)]+arco(r-.22,z0+h-.22,.22,0,90,8)+[(r-.45,z0+h)]+[(r-.52,z0+h-.05),(r-.62,z0+h-.06),(0,z0+h-.06)]
    o=tornio('tappo',pr,m,seg,liscio=60)
    for v in o.data.vertices:
        rr=math.hypot(v.co.x,v.co.y); z=v.co.z
        if rr>r-.12 and z0+.22<z+1e-3<z0+h*.6:
            k=1+.011*math.cos(math.atan2(v.co.x,v.co.y)*n)*1.0; v.co.x*=k; v.co.y*=k
    return o
if COSA in('bottiglia','vuota','piena','tappo'):
    ALT=25.2
    est=arco(3.75,.5,.5,-90,0,6)+[(4.25,1.4),(4.28,2.4)]+[(4.28,4),(4.28,8),(4.28,14),(4.28,16.2)]+morbido([(4.28,16.2),(4.22,17.2),(3.85,18.6),(3.05,20.0),(2.42,21.1),(2.2,22.2),(2.18,23.3)])[1:]+arco(2.2,23.5,.14,-60,60,5)+[(2.14,23.75),(2.12,24.3)]+arco(1.98,24.42,.12,0,90,5)
    fondo=[(0,.55),(2.4,.42),(3.0,.12)]+[(3.35,.0)]
    dent=[(1.86,24.54)]+arco(1.9,24.4,.12,120,180,3)+[(1.8,23.4),(1.82,22.2),(2.03,21.0),(2.66,19.85),(3.45,18.4),(3.84,17.1),(3.9,16.2),(3.9,8),(3.88,1.9)]+[(3.6,1.25),(3.0,1.0),(0,1.12)]
    if COSA!='tappo': tornio('vetro',fondo+est+dent,vetro,192,liscio=50)
    if COSA in('bottiglia','piena'):
        zt=22.6; li=[(0,1.05),(3.0,.94),(3.62,1.2),(3.92,1.9),(3.93,8),(3.93,16.2),(3.87,17.1),(3.48,18.42),(2.69,19.87),(2.06,21.02),(1.85,22.2),(1.835,zt-.06),(1.75,zt),(0,zt)]
        tornio('liquido',li,pas,160,liscio=50)
    if COSA=='bottiglia':
        e=tornio('etic',[(4.295,z) for z in (3.1,6,9,12,14.5)],carta('passata'),256,(3.1,14.5)); gira.append(e)
    if COSA in('bottiglia','tappo'): gira.append(tappo(2.42,23.05,1.75,verde,44))
elif COSA.startswith('vaso') or COSA=='datterini':
    ALT=11.6
    est=arco(3.7,.55,.55,-90,0,7)+[(4.25,1.5),(4.28,2.2),(4.28,5),(4.28,8)]+morbido([(4.28,8),(4.24,8.7),(4.02,9.35),(3.66,9.8),(3.5,10.05)])[1:]+arco(3.5,10.35,.12,-70,70,5)+[(3.46,10.55),(3.46,10.95)]+arco(3.34,11.05,.12,0,90,5)
    fondo=[(0,.5),(2.4,.38),(3.0,.1),(3.4,.0)]; dent=[(3.24,11.16),(3.14,11.02),(3.12,10.1),(3.3,9.62),(3.68,9.15),(3.92,8.55),(3.95,8),(3.95,5),(3.93,1.9),(3.6,1.15),(3.0,.92),(0,1.05)]
    tornio('vetro',fondo+est+dent,vetro,192,liscio=50)
    if COSA in('vaso-pieno','vaso-tuo'):
        zt=9.75; tornio('liquido',[(0,.98),(3.0,.86),(3.64,1.12),(3.96,1.9),(3.98,5),(3.98,8),(3.95,8.57),(3.71,9.17),(3.33,9.64),(3.27,zt-.05),(3.15,zt),(0,zt)],pas,160,liscio=50)
    if COSA=='vaso-tuo': gira.append(tornio('etic',[(4.295,z) for z in (1.9,4,6,7.65)],carta('tua'),256,(1.9,7.65))); gira.append(tappo(3.78,9.95,1.55,verde))
    if COSA=='datterini':
        suc,p=mat('succo',Base_Color=(.60,.035,.006,1),Roughness=.3)
        gira.append(tornio('liquido',[(0,.98),(3.0,.9),(3.55,1.25),(3.68,1.9),(3.66,5),(3.66,8),(3.55,8.57),(3.3,9.17),(3.0,9.64),(0,9.7)],suc,160,liscio=50))
        dat,p=mat('dat',Base_Color=(.72,.02,.005,1),Roughness=.2); p.inputs['Coat Weight'].default_value=.6; nt=dat.node_tree
        oi=nt.nodes.new('ShaderNodeObjectInfo'); r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(.60,.010,.004,1); r.color_ramp.elements[1].color=(.86,.075,.010,1); nt.links.new(oi.outputs['Random'],r.inputs[0]); nt.links.new(r.outputs[0],p.inputs['Base Color'])
        bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=32,v_segments=20,radius=1)
        for v in bm.verts: z=v.co.z; k=1-.10*z-.06*z*z; v.co=Vector((v.co.x*.92*k,v.co.y*.92*k,z*1.42-(.05 if z>.98 else 0)))
        me=bpy.data.meshes.new('d'); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.materials.append(dat)
        riga=0; z=1.62
        while z<9.6:
            n=11; Rr=2.98 if z<8.6 else 2.55
            for i in range(n):
                a=2*math.pi*(i+.5*(riga%2)+random.uniform(-.12,.12))/n; o=bpy.data.objects.new('d',me); sc.collection.objects.link(o); gira.append(o)
                T=Matrix.Rotation(a,4,'Z')@Matrix.Translation((0,-Rr,z+random.uniform(-.2,.2)))@Matrix.Rotation(random.uniform(-.8,.8)+(math.pi if random.random()<.5 else 0),4,'Y')@Matrix.Rotation(random.uniform(-.14,.14),4,'X')@Matrix.Rotation(random.uniform(0,6),4,'Z'); o.matrix_world=T
            z+=1.5; riga+=1
        gira.append(tornio('etic',[(4.295,z) for z in (1.9,4,6,7.65)],carta('datterini'),256,(1.9,7.65))); giallo,p=mat('tg',Base_Color=(.93,.925,.9,1),Roughness=.3); p.inputs['Coat Weight'].default_value=.5; gira.append(tappo(3.78,9.95,1.55,giallo))
elif COSA=='pelati':
    ALT=11.1; R=3.65
    gira.append(tornio('corpo',[(R,.42),(R,3),(R,8),(R,10.62)],carta('pelati',.4,.2),256,(.42,10.62)))
    prb=[(0,.35),(3.2,.35),(3.42,.2)]+arco(3.62,.13,.13,-150,60,10)+[(R-.01,.36),(R-.03,.44)]
    tornio('base',prb,allu,192,liscio=60)
    tornio('testa',[(R-.03,10.6),(R-.0,10.7)]+arco(3.66,10.93,.14,-60,170,12)+[(3.5,10.8),(3.46,10.55),(3.36,10.46),(3.2,10.5),(3.1,10.58),(2.95,10.6),(2.86,10.55),(0,10.55)],allu,192,liscio=60)
    me=bpy.data.meshes.new('t'); bm=bmesh.new(); N=56
    def an(rx,ry,dy,z): return [bm.verts.new((rx*math.cos(2*math.pi*i/N),dy+ry*math.sin(2*math.pi*i/N),z)) for i in range(N)]
    e=[an(1.0,1.3,-.9,10.68),an(1.06,1.36,-.9,10.74),an(1.0,1.3,-.9,10.8),an(.72,.78,-1.15,10.8),an(.68,.74,-1.15,10.74),an(.72,.78,-1.15,10.68)]
    for a,b in zip(e,e[1:]+e[:1]):
        for i in range(N): bm.faces.new((a[i],a[(i+1)%N],b[(i+1)%N],b[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); me.shade_smooth(); o=ob('t',me,allu); o.rotation_euler=(0,0,.5); gira.append(o)
else: # tubo di alluminio, in piedi sul tappo
    ALT=16.6; R=1.95; bm=bmesh.new(); uv=bm.loops.layers.uv.new('u'); N=160; M=90; z0,z1=2.6,15.6; rows=[]
    import mathutils.noise as mn
    for j in range(M+1):
        t=j/M; z=z0+(z1-z0)*t; s=max(0,(t-.10)/.90); s=s*s*(3-2*s)*.55+s*.45; a=R*(1-s)+math.pi*R/2*s; b=R*(1-s)+.05*s; row=[]
        for i in range(N):
            f=2*math.pi*i/N; x=a*math.sin(f); y=-b*math.cos(f); q=mn.noise(Vector((x*.55,z*.38,(1 if y<0 else 9)+.3)))*.17*min(1,t*3)*min(1,(1-t)*5+.12); d=-1 if y<0 else 1; row.append(bm.verts.new((x,y+d*q*abs(math.cos(f)),z)))
        rows.append(row)
    for a,b,j in zip(rows,rows[1:],range(M)):
        for i in range(N):
            f=bm.faces.new((a[i],a[(i+1)%N],b[(i+1)%N],b[i]))
            for l,(u,v) in zip(f.loops,((i,j),(i+1,j),(i+1,j+1),(i,j+1))): l[uv].uv=((u/N+.5),v/M)
    # fronte: angolo 0 => u=.5
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('tubo'); bm.to_mesh(me); bm.free(); me.shade_smooth(); tb=ob('tubo',me,carta('concentrato',.34,.3)); gira.append(tb)
    # piega in cima, tre giri di alluminio
    for k,(h,sp) in enumerate(((.62,.13),)):
        me=bpy.data.meshes.new('p'); bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); L=math.pi*R+.05
        for v in bm.verts: v.co=Vector((v.co.x*L,v.co.y*sp*2,15.5+(v.co.z+.5)*h))
        bmesh.ops.bevel(bm,geom=bm.edges[:],offset=.06,segments=3,affect='EDGES'); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=.6); gira.append(ob('p',me,allu))
    for zz in (15.68,15.86): 
        me=bpy.data.meshes.new('p2'); bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
        for v in bm.verts: v.co=Vector((v.co.x*(math.pi*R-.1),v.co.y*.30,zz+v.co.z*.05))
        bmesh.ops.bevel(bm,geom=bm.edges[:],offset=.02,segments=2,affect='EDGES'); bm.to_mesh(me); bm.free(); gira.append(ob('p2',me,allu))
    gira.append(tornio('spalla',[(R,2.6)]+arco(R-.12,2.52,.12,20,-60,5)+[(1.0,2.15),(1.0,1.9)],allu,128)); ta=tornio('tp',[(0,0)]+arco(1.62,.12,.12,-90,0,5)+[(1.55,1.95)]+arco(1.45,2.0,.1,0,90,5)+[(0,2.1)],verde,40*6)
    for v in ta.data.vertices:
        if .15<v.co.z<1.98: k=1+.014*math.cos(math.atan2(v.co.x,v.co.y)*40); v.co.x*=k; v.co.y*=k
for o in gira: 
    mw=o.matrix_world.copy(); o.parent=asse; o.matrix_parent_inverse=Matrix.Identity(4)
E=1.0; Hh=ALT
area((-15,-10,Hh*.6+6),(0,0,Hh*.5),4.2,Hh*1.5+4,1900); area((14,-8,Hh*.6+3),(0,0,Hh*.5),2.4,Hh*1.4+4,1150); area((3,14,Hh+4),(0,0,Hh*.6),12,8,1100); area((0,-26,Hh+14),(0,0,Hh*.45),14,6,900)
nero((-6.5,-22,Hh*.5),(0,0,Hh*.5),3.4,Hh*2.2,.03); nero((15,1,Hh*.5),(0,0,Hh*.5),5,Hh*2); nero((-16,3,Hh*.5),(0,0,Hh*.5),6,Hh*2)
me=bpy.data.meshes.new('pi'); me.from_pydata([(-60,-60,0),(60,-60,0),(60,60,0),(-60,60,0)],[],[(0,1,2,3)]); m,p=mat('pi',Base_Color=(.9,.9,.88,1),Roughness=.9); pi=ob('pi',me,m); pi.visible_camera=False; pi.visible_transmission=False
# macchina: focale lunga, appena dall'alto. L'altezza inquadrata è ALT*1.05
d=90; el=math.radians(5.5 if COSA!='pelati' else 9); T=Vector((0,0,ALT*.5)); co.location=T+Vector((0,-math.cos(el),math.sin(el)))*d; co.rotation_euler=(T-co.location).to_track_quat('-Z','Y').to_euler()
cam.sensor_fit='VERTICAL'; cam.sensor_height=24; cam.lens=24*d/(ALT*1.075 if COSA!='pelati' else ALT*1.13)
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=int(SPP); cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=10; cy.transmission_bounces=9; cy.transparent_max_bounces=12; cy.glossy_bounces=4; cy.diffuse_bounces=2; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.03; cy.film_transparent_glass=True; cy.film_transparent_roughness=.3; sc.render.film_transparent=True; sc.render.use_persistent_data=True
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
for a in FR.split(','):
    f=f'{OUT}/{COSA}_{float(a):05.1f}.png'
    if os.path.exists(f) and 'prova' not in OUT: continue
    asse.rotation_euler[2]=math.radians(90 if COSA in('bottiglia','vaso-tuo','datterini','pelati') else 0)-math.radians(float(a))
    t=time.time(); sc.render.filepath=f; bpy.ops.render.render(write_still=True); print('RESO',COSA,a,round(time.time()-t,1),flush=True)
