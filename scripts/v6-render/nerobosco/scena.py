# uso: scena.py <salsa|burro|olio|sale|taglia|ciotola> <dir> <LxA> <campioni>   (cm)
import bpy,bmesh,sys,math,random,os,time
from mathutils import Vector,Matrix
import mathutils.noise as mn
B='/tmp/claude-0/s/628897985262/scratchpad/v6/nerobosco'; COSA,OUT,RES,SPP=sys.argv[1:5]; W,H=map(int,RES.split('x'))
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; random.seed(7)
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
            j=(i+1)%seg; v=list(dict.fromkeys([a[i%len(a)],a[j%len(a)],b[j%len(b)],b[i%len(b)]]))
            if len(v)<3: continue
            f=bm.faces.new(v)
            for l in f.loops:
                k=i if l.vert in (a[i%len(a)],b[i%len(b)]) else i+1
                l[uv].uv=(k/seg+.5,0 if uvz is None else (l.vert.co.z-uvz[0])/(uvz[1]-uvz[0]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(liscio)); return ob(n,me,m)
def arco(cx,cz,r,a0,a1,n=8): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cz+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def area(loc,rot,sx,sy,e,col=(1,1,1)):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=e; l.color=col; o=ob('a',l); o.location=loc; o.rotation_euler=(Vector(rot)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def nero(loc,verso,sx,sy,c=.012):
    me=bpy.data.meshes.new('n'); me.from_pydata([(-sx/2,-sy/2,0),(sx/2,-sy/2,0),(sx/2,sy/2,0),(-sx/2,sy/2,0)],[],[(0,1,2,3)]); m,p=mat('nero',Base_Color=(c,c,c,1),Roughness=1.); o=ob('n',me,m); o.location=loc; o.rotation_euler=(Vector(verso)-Vector(loc)).to_track_quat('Z','Y').to_euler(); o.visible_camera=False; o.visible_diffuse=False; o.visible_shadow=False
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(1,1,1,1); bg.inputs[1].default_value=.32
cam=bpy.data.cameras.new('c'); co=ob('c',cam); sc.camera=co
def punta(pos,verso,lente): co.location=pos; co.rotation_euler=(Vector(verso)-co.location).to_track_quat('-Z','Y').to_euler(); cam.lens=lente; cam.sensor_width=36; cam.sensor_height=36
def grana(m,p,scala,a,b,pos=(.35,.65),det=6,bump=0,coord='Object'):
    nt=m.node_tree; tc=nt.nodes.new('ShaderNodeTexCoord'); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scala; n.inputs['Detail'].default_value=det; nt.links.new(tc.outputs[coord],n.inputs['Vector']); r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position,r.color_ramp.elements[1].position=pos; r.color_ramp.elements[0].color=(*a,1); r.color_ramp.elements[1].color=(*b,1); nt.links.new(n.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],p.inputs['Base Color'])
    if bump: u=nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump; u.inputs['Distance'].default_value=.05; nt.links.new(n.outputs[0],u.inputs['Height']); nt.links.new(u.outputs[0],p.inputs['Normal'])
    return r
def limpido(m,p,tinta=(.97,.985,.975,1)):
    nt=m.node_tree; lp=nt.nodes.new('ShaderNodeLightPath'); tr=nt.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=tinta; mx=nt.nodes.new('ShaderNodeMixShader'); mm=nt.nodes.new('ShaderNodeMath'); mm.operation='MAXIMUM'
    nt.links.new(lp.outputs['Is Shadow Ray'],mm.inputs[0]); nt.links.new(lp.outputs['Is Diffuse Ray'],mm.inputs[1]); nt.links.new(mm.outputs[0],mx.inputs[0]); nt.links.new(p.outputs[0],mx.inputs[1]); nt.links.new(tr.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0].inputs[0])
VETRO=COSA in('salsa','burro','olio','sale')
if VETRO:
    vetro,p=mat('vetro',Base_Color=(.99,1,.995,1),Roughness=0.,IOR=1.5); p.inputs['Transmission Weight'].default_value=1; limpido(vetro,p)
    tap,p=mat('tap',Base_Color=(.012,.035,.028,1),Roughness=.38); p.inputs['Coat Weight'].default_value=.35; p.inputs['Coat Roughness'].default_value=.25
    def carta(f):
        m,p=mat('carta',Roughness=.62); t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{B}/lab/{f}.png'); m.node_tree.links.new(t.outputs[0],p.inputs['Base Color'])
        n=m.node_tree.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=9; n.inputs['Detail'].default_value=8; u=m.node_tree.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=.06; m.node_tree.links.new(n.outputs[0],u.inputs['Height']); m.node_tree.links.new(u.outputs[0],p.inputs['Normal']); return m
    if COSA=='olio':
        R,ALT=3.0,17.2; hv=10.6
        est=arco(R-.5,.5,.5,-90,0,7)+[(R,1.2),(R,5),(R,hv)]+arco(R-1.5,hv,1.5,0,62,14)+[(1.62,12.55),(1.3,13.0),(1.22,13.6),(1.22,14.4)]+arco(1.27,14.6,.13,-60,70,5)+[(1.2,14.9)]
        dent=[(1.0,14.92),(.95,14.6),(.95,13.5),(1.05,12.95),(1.4,12.4)]+arco(R-1.5,hv,1.24,60,0,12)+[(R-.26,5),(R-.27,1.6)]+arco(R-.8,1.35,.5,0,-80,6)+[(0,1.0)]
        tornio('v',[(0,.45),(1.4,.35),(2.0,.05)]+est+dent,vetro,192,liscio=50)
        zt=12.0; li=[(0,.98)]+arco(R-.8,1.33,.52,-80,0,6)+[(R-.24,5),(R-.24,hv)]+[q for q in arco(R-1.5,hv,1.26,0,58,12) if q[1]<zt]+[(1.62,zt),(0,zt)]
        ol,p=mat('olio',Base_Color=(.80,.66,.06,1),Roughness=.0,IOR=1.47); p.inputs['Transmission Weight'].default_value=1; limpido(ol,p,(.9,.8,.25,1)); tornio('l',li,ol,160,liscio=50)
        tornio('e',[(R+.012,z) for z in (1.7,4,7,9.7)],carta('olio'),256,(1.7,9.7*1.0)); 
        tornio('t',[(1.12,14.6)]+arco(1.5,14.72,.1,-90,0,4)+[(1.6,16.9)]+arco(1.42,16.95,.18,0,90,8)+[(0,17.13)],tap,192)
        for q in range(1): pass
    else:
        R,ALT={'salsa':(4.2,11.9),'sale':(4.2,11.9),'burro':(4.4,7.4)}[COSA]; zc=ALT-1.9
        est=arco(R-.5,.5,.5,-90,0,7)+[(R,1.2),(R,3),(R,zc-.9)]+arco(R-.55,zc-.9,.55,0,70,8)+[(R-.42,zc-.2),(R-.42,zc+1.3)]
        dent=[(R-.68,zc+1.3),(R-.68,zc-.3),(R-.5,zc-.75),(R-.26,zc-1.2),(R-.26,1.5)]+arco(R-.8,1.35,.54,0,-80,6)+[(0,.85)]
        tornio('v',[(0,.42),(2.6,.32),(3.1,.05)]+est+dent,vetro,192,liscio=50)
        zt=zc-.55; ri=[(0,.83)]+arco(R-.8,1.33,.56,-80,0,6)+[(R-.24,1.6),(R-.24,zc-1.2),(R-.46,zt),(0,zt+.02)]
        if COSA=='salsa':
            m,p=mat('s',Roughness=.34); grana(m,p,2.1,(.010,.007,.005),(.21,.12,.055),(.42,.62),12,.9); p.inputs['Coat Weight'].default_value=.4
        elif COSA=='burro':
            m,p=mat('b',Roughness=.45); r=grana(m,p,5.2,(.05,.03,.02),(.93,.83,.52),(.315,.36),7,.12); p.inputs['Subsurface Weight'].default_value=.15; p.inputs['Subsurface Radius'].default_value=(.4,.3,.15)
        else:
            m,p=mat('sale',Roughness=.5); nt=m.node_tree; tc=nt.nodes.new('ShaderNodeTexCoord'); vo=nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=7; nt.links.new(tc.outputs['Object'],vo.inputs['Vector']); r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation='CONSTANT'; r.color_ramp.elements[0].color=(.06,.035,.02,1); r.color_ramp.elements[1].position=.13; r.color_ramp.elements[1].color=(.80,.77,.73,1); e=r.color_ramp.elements.new(.6); e.color=(.93,.92,.90,1); sp=nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(vo.outputs['Color'],sp.inputs[0]); nt.links.new(sp.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],p.inputs['Base Color']); u=nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=.8; u.inputs['Distance'].default_value=.06; u.invert=True; nt.links.new(vo.outputs['Distance'],u.inputs['Height']); nt.links.new(u.outputs[0],p.inputs['Normal'])
        tornio('l',ri,m,160,liscio=50)
        a,b=(1.35,zc-1.45) if COSA!='burro' else (1.0,zc-1.05); tornio('e',[(R+.012,a+(b-a)*k/4) for k in range(5)],carta(COSA),256,(a,b))
        tornio('t',[(R-.5,zc-.12)]+arco(R-.02,zc-.02,.1,-90,0,4)+[(R+.08,zc+1.65)]+arco(R-.1,zc+1.68,.18,0,90,8)+[(0,zc+1.87)],tap,192)
    d=62; punta((0,-d,ALT*.5+9),(0,0,ALT*.5-.1),36*d/ (max(ALT*1.16,(2*R)*1.2*H/W)*1.0)*(1 if W<=H else 1)*.99)
    area((-24,-20,22),(0,0,ALT*.5),7,24,6200); area((26,-12,14),(0,0,ALT*.5),3,20,4200); area((0,6,30),(0,0,ALT*.6),22,14,2600); nero((-9,14,8),(0,0,ALT*.5),4,30); nero((9.5,14,8),(0,0,ALT*.5),4,30)
elif COSA=='taglia':
    # affettatartufi: piastra d'acciaio con lama e regolazione, manico in legno scuro. La piastra guarda in alto, inclinata verso chi guarda
    acc,p=mat('acc',Base_Color=(.60,.61,.60,1),Metallic=1.,Roughness=.24); nt=acc.node_tree; tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.5,60,1); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=3; n.inputs['Detail'].default_value=5; nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],n.inputs['Vector']); mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.17; mr.inputs['To Max'].default_value=.34; nt.links.new(n.outputs[0],mr.inputs[0]); nt.links.new(mr.outputs[0],p.inputs['Roughness'])
    lam,p=mat('lam',Base_Color=(.86,.87,.87,1),Metallic=1.,Roughness=.1); buio,p=mat('buio',Base_Color=(.004,.005,.004,1),Roughness=.6)
    leg,p=mat('leg',Roughness=.42); nt=leg.node_tree; tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.35,5,5); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.6; n.inputs['Detail'].default_value=8; n.inputs['Distortion'].default_value=.7; nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],n.inputs['Vector']); r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.32; r.color_ramp.elements[1].position=.7; r.color_ramp.elements[0].color=(.045,.016,.008,1); r.color_ramp.elements[1].color=(.20,.082,.035,1); nt.links.new(n.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],p.inputs['Base Color']); p.inputs['Coat Weight'].default_value=.3
    G=[]
    def box(n,x,y,z,a,b,c,m,bev=.05,seg=3):
        me=bpy.data.meshes.new(n); bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
        for v in bm.verts: v.co=Vector((v.co.x*a,v.co.y*b,v.co.z*c))
        bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=seg,affect='EDGES',profile=.5); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=.7); o=ob(n,me,m); o.location=(x,y,z); G.append(o); return o
    # piastra: poligono con angoli tondi e fessura, estruso
    def lastra(n,punti,buco,z,sp,m,bev=.035):
        me=bpy.data.meshes.new(n); bm=bmesh.new(); ex=[]
        for P in (punti,buco):
            if P: v=[bm.verts.new((x,y,z)) for x,y in P]; ex+=[bm.edges.new((v[i],v[(i+1)%len(v)])) for i in range(len(v))]
        bmesh.ops.triangle_fill(bm,use_beauty=True,use_dissolve=False,edges=ex); r=bmesh.ops.extrude_face_region(bm,geom=bm.faces[:]); bmesh.ops.translate(bm,verts=[q for q in r['geom'] if isinstance(q,bmesh.types.BMVert)],vec=(0,0,sp)); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); o=ob(n,me,m); G.append(o); b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3; b.limit_method='ANGLE'; me.shade_smooth(); me.set_sharp_from_angle(angle=.7); return o
    def tondo(x0,x1,y0,y1,r,n=8):
        o=[]
        for cx,cy,a in ((x1-r,y1-r,0),(x0+r,y1-r,90),(x0+r,y0+r,180),(x1-r,y0+r,270)): o+=[(cx+r*math.cos(math.radians(a+90*i/n)),cy+r*math.sin(math.radians(a+90*i/n))) for i in range(n+1)]
        return o
    lastra('piastra',tondo(-6.6,6.6,-4.2,4.2,1.3),tondo(-.55,.75,-3.2,3.2,.2),0,.2,acc)
    l=lastra('lama',tondo(.45,3.6,-3.35,3.35,.12),None,.24,.09,lam,.02); l.rotation_euler=(0,math.radians(1.6),0)
    for y in(-2.1,2.1): 
        o=tornio('vite',[(0,.32),(.42,.32)]+arco(.36,.44,.08,-30,90,4)+[(0,.52)],lam,48); o.location=(2.9,y,0); G.append(o); box('t',2.9,y,.525,.62,.09,.03,buio,.01,1)
    # manico e collare
    box('collo',7.6,0,.05,2.6,2.1,.75,acc,.2,4)
    pr=[(0,8.6),(1.0,8.62),(1.32,8.8),(1.42,9.6),(1.5,11.5),(1.62,14),(1.58,16.5),(1.25,17.9),(.7,18.5),(0,18.65)]
    o=tornio('manico',pr,leg,96,liscio=60); o.data.transform(Matrix.Scale(.72,4,(0,1,0))); o.data.transform(Matrix.Rotation(math.radians(90),4,'Y')); o.data.transform(Matrix.Translation((0,0,.05))); G.append(o)
    ps=bpy.data.objects.new('asse',None); sc.collection.objects.link(ps)
    for o in G: o.parent=ps
    ps.rotation_euler=(math.radians(24),math.radians(3),math.radians(-7)); ps.location=(-3.4,0,0)
    punta((0,-50,17),(2.35,0,0),36*52/28); area((-16,-6,26),(0,0,0),12,10,5200); area((18,14,18),(0,0,0),5,18,3600); area((0,-28,8),(0,0,0),30,4,1500); nero((0,30,14),(0,0,0),34,10,.02)
else: # ciotola di gres con fonduta
    gr,p=mat('gres',Roughness=.36); grana(gr,p,2.2,(.012,.052,.042),(.030,.105,.080),(.3,.7),8,.05); p.inputs['Coat Weight'].default_value=.5; p.inputs['Coat Roughness'].default_value=.12
    pr=[(0,.0),(4.6,.0),(5.0,.18),(5.2,.55),(8.4,1.9),(11.2,3.0)]+arco(11.9,3.42,.32,-60,150,8)+[(10.9,3.35),(8.2,2.45),(6.6,1.75),(0,1.2)]
    o=tornio('ciotola',pr,gr,256,liscio=70)
    for v in o.data.vertices: r=v.co.xy.length; v.co.z+=mn.noise(Vector((v.co.x*.16,v.co.y*.16,3)))*.16*min(1,r/8)
    fo,p=mat('fonduta',Base_Color=(1.,.84,.50,1),Roughness=.23); p.inputs['Coat Weight'].default_value=.5; p.inputs['Coat Roughness'].default_value=.12; p.inputs['Subsurface Weight'].default_value=.2; p.inputs['Subsurface Radius'].default_value=(.8,.5,.2)
    bm=bmesh.new(); N,M=256,90; rows=[]; R0=8.35
    for j in range(M+1):
        r=R0*j/M; row=[]
        for i in range(N):
            a=2*math.pi*i/N; rr=r*(1+.05*mn.noise(Vector((math.cos(a)*1.1,math.sin(a)*1.1,8)))*(j/M)); x,y=rr*math.sin(a),-rr*math.cos(a); q=r/R0
            s=math.sin(a*1+math.log(r+.7)*5.2); z=2.30+.34*s*math.exp(-((q-.42)/.30)**2)+.05*mn.noise(Vector((x*.5,y*.5,1)))-.42*max(0,(q-.93)/.07)**2.2; row.append(bm.verts.new((x,y,z)))
        rows.append(row)
    for a,b in zip(rows[1:],rows[2:]):
        for i in range(N): bm.faces.new((a[i],a[(i+1)%N],b[(i+1)%N],b[i]))
    bm.faces.new(rows[1][::-1]) if False else [bm.faces.new((rows[1][i],rows[1][(i+1)%N],rows[0][0])) for i in range(N)]
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('f'); bm.to_mesh(me); bm.free(); me.shade_smooth(); ob('f',me,fo)
    punta((0,-34,48),(0,.1,1.2),36*59/26.5); area((-22,16,26),(0,0,0),12,12,7600); area((20,-10,22),(0,0,0),5,20,1500)
if False:
    pm,p=mat('ombra',Base_Color=(.5,.5,.5,1),Roughness=1.); me=bpy.data.meshes.new('p'); s=80; me.from_pydata([(-s,-s,0),(s,-s,0),(s,s,0),(-s,s,0)],[],[(0,1,2,3)]); o=ob('p',me,pm); o.is_shadow_catcher=True
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=int(SPP); cy.use_denoising=True; cy.max_bounces=12; cy.transmission_bounces=10; cy.transparent_max_bounces=14; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.sample_clamp_indirect=3; cy.film_transparent_glass=False
sc.view_settings.view_transform='Standard'; sc.render.film_transparent=True; sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.threads_mode='FIXED'; sc.render.threads=4
os.makedirs(OUT,exist_ok=True); sc.render.filepath=f'{OUT}/{COSA}.png'; t=time.time(); bpy.ops.render.render(write_still=True); print(COSA,round(time.time()-t,1),flush=True)
# il primo finale tira con sé gli altri, così basta un solo turno di coda
if COSA=='salsa' and OUT.endswith('/fin'):
    import subprocess
    subprocess.run([sys.executable,'-I',B+'/py/tutti.py'])
