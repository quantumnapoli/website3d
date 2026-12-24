# Sala del planetario: poltrone reclinate, proiettore al centro, gola luminosa. sala.py <uscita.png> <L> <A> <campioni> <focale> [px]
import bpy,bmesh,math,sys,random
out,W,H,N,FOC=sys.argv[-5],int(sys.argv[-4]),int(sys.argv[-3]),int(sys.argv[-2]),float(sys.argv[-1])
D=bpy.data; [D.objects.remove(o) for o in list(D.objects)]
sc=bpy.context.scene; col=sc.collection; random.seed(4)
def mat(n,c,r=.5,m=0,em=None,es=0,bump=0,sc_=60,sheen=0,clear=0):
    M=D.materials.new(n); M.use_nodes=True; nt=M.node_tree; b=nt.nodes.get('Principled BSDF'); I=b.inputs
    I['Base Color'].default_value=(*c,1); I['Roughness'].default_value=r; I['Metallic'].default_value=m
    if em: I['Emission Color'].default_value=(*em,1); I['Emission Strength'].default_value=es
    if sheen: I['Sheen Weight'].default_value=sheen; I['Sheen Roughness'].default_value=.45; I['Sheen Tint'].default_value=(.6,.85,.95,1)
    if clear: I['Coat Weight'].default_value=clear; I['Coat Roughness'].default_value=.08
    if bump:
        t=nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=sc_; t.inputs['Detail'].default_value=4
        g=nt.nodes.new('ShaderNodeBump'); g.inputs['Strength'].default_value=bump; g.inputs['Distance'].default_value=.004
        co=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(co.outputs['Object'],t.inputs['Vector']); nt.links.new(t.outputs['Fac'],g.inputs['Height']); nt.links.new(g.outputs['Normal'],I['Normal'])
        mx=nt.nodes.new('ShaderNodeMixRGB'); mx.inputs[1].default_value=(*[x*.72 for x in c],1); mx.inputs[2].default_value=(*[min(1,x*1.3) for x in c],1); nt.links.new(t.outputs['Fac'],mx.inputs[0]); nt.links.new(mx.outputs[0],I['Base Color'])
    return M
TESS=mat('tessuto',(.022,.105,.125),.82,bump=.5,sc_=160,sheen=.7); BORDO=mat('bordo',(.5,.2,.07),.6); GUSCIO=mat('guscio',(.018,.02,.022),.32,clear=.3); MET=mat('metallo',(.35,.36,.37),.3,1)
MOQ=mat('moquette',(.012,.03,.037),.95,bump=.8,sc_=220); NERO=mat('nero',(.011,.012,.014),.28,.4,clear=.5); PAR=mat('parete',(.05,.075,.08),.7,bump=.2,sc_=40)
LED=mat('led',(1,.7,.4),.5,em=(1,.42,.13),es=2.2); PASSO=mat('segnapasso',(1,.7,.4),.5,em=(1,.52,.2),es=6); OTT=mat('ottone',(.75,.5,.2),.25,1)
VETRO=mat('lente',(.05,.09,.12),.03,.2,em=(.55,.8,1),es=.06,clear=1)
def me(n,bm,ms,smooth=True):
    m=D.meshes.new(n); bm.to_mesh(m); bm.free()
    for x in ms: m.materials.append(x)
    if smooth:
        for p in m.polygons: p.use_smooth=True
    return m
def cuscino(sx,sy,sz,bev=.05,puff=.02,taper=0,wrap=0):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=9,use_grid_fill=True)
    e=5.5
    for v in bm.verts:
        x,y,z=[c*2 for c in v.co]; k=(abs(x)**e+abs(y)**e+abs(z)**e)**(1/e) or 1; m=max(abs(x),abs(y),abs(z)); s=m/k
        x,y,z=x*s,y*s,z*s; w=1-taper*(z*.5+.5)
        v.co=(x*sx/2*w, y*sy/2+(-1 if y<0 else 1)*puff*(1-x*x)*(1-z*z)-wrap*x*x, z*sz/2)
    return bm
def ob(n,m,par=None,loc=(0,0,0),rot=(0,0,0),mods=()):
    o=D.objects.new(n,m); col.objects.link(o); o.location=loc; o.rotation_euler=rot
    if par: o.parent=par
    return o
# parti condivise della poltrona: fronte verso +Y, schienale reclinato indietro
P_back=me('schienale',cuscino(.56,.13,.78,taper=.1,puff=.03,wrap=.035),[TESS]); P_head=me('testa',cuscino(.44,.13,.25,taper=.1,puff=.03,wrap=.03),[TESS]); P_seat=me('seduta',cuscino(.54,.56,.15,puff=.0),[TESS])
P_guscio=me('guscio',cuscino(.61,.05,1.04,taper=.13,wrap=.045),[GUSCIO]); P_arm=me('bracciolo',cuscino(.075,.46,.055),[GUSCIO]); P_leg=me('gamba',cuscino(.07,.3,.42),[GUSCIO])
bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=20,radius1=.02,radius2=.02,depth=.62); P_tubo=me('tubo',bm,[MET])
bm=bmesh.new(); bmesh.ops.create_circle(bm,segments=8,radius=.0055)
def poltrona(x,y,z,ang,rec):
    E=ob('p',None,None,(x,y,z),(0,0,ang)); E.empty_display_size=.1
    B=ob('b',None,E,(0,-.2,.42),(rec,0,0))
    ob('s',P_back,B,(0,.03,.4)); ob('t',P_head,B,(0,.05,.9)); ob('g',P_guscio,B,(0,-.075,.52))
    ob('q',P_seat,E,(0,.08,.4),(math.radians(9),0,0))
    for s in (-1,1): ob('a',P_arm,E,(s*.325,.06,.62)); ob('l',P_leg,E,(s*.325,.04,.38))
# file concentriche con gradoni; il centro della sala è l'origine
CAM_Y=-6.6
def gradone(r0,r1,z):
    bm=bmesh.new(); n=180; ring=[]
    for r,zz in ((r0,-.4),(r0,z-.012),(r0+.012,z),(r1,z)): ring.append([bm.verts.new((r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),zz)) for i in range(n)])
    for a,b in zip(ring,ring[1:]):
        for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    ob('gradone',me('gradone',bm,[MOQ],False))
    # segnapasso sotto il bordo
    bm=bmesh.new(); rr=r0-.004; g=[[bm.verts.new((rr*math.cos(2*math.pi*i/n),rr*math.sin(2*math.pi*i/n),zz)) for i in range(n)] for zz in (z-.05,z-.035)]
    for i in range(n): bm.faces.new((g[0][i],g[0][(i+1)%n],g[1][(i+1)%n],g[1][i]))
    ob('led',me('led',bm,[PASSO],False))
R0=[2.35,3.55,4.75,5.95,7.15]; Z=[0,.16,.34,.54,.76]
gradone(.01,1.75,0)
for i,r in enumerate(R0): gradone(r-.62,r+.6 if i<4 else r+2,Z[i])
for i,r in enumerate(R0):
    n=int(2*math.pi*r/.74)
    for k in range(n):
        a=2*math.pi*(k+.5*(i%2))/n
        d=(a-(-math.pi/2)+math.pi)%(2*math.pi)-math.pi
        if abs(abs(d)-math.radians(58))<.36/r*1.25: continue       # corridoi
        if i==4 and abs(d)<math.radians(20): continue                 # dove sta chi guarda
        poltrona(r*math.cos(a),r*math.sin(a),Z[i],a+math.pi/2+random.uniform(-.012,.012),math.radians(27+random.uniform(-1.2,1.2)))
# parete e gola luminosa: qui poggia la cupola
def anello(prof,mt,n=220):
    bm=bmesh.new(); g=[[bm.verts.new((r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),z)) for i in range(n)] for r,z in prof]
    for a,b in zip(g,g[1:]):
        for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    return ob('anello',me('anello',bm,[mt]))
RW=9.1
anello([(RW,0),(RW,2.42),(RW-.02,2.44),(RW-.16,2.44),(RW-.18,2.46),(RW-.18,2.56),(RW-.16,2.58),(RW-.1,2.58)],PAR); anello([(RW-.1,2.6),(RW+.1,2.62)],LED)
# proiettore: sfera con ottiche, fascia, colonna
PZ=1.62; PR=.66
bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=72,v_segments=40,radius=PR); PJ=ob('proiettore',me('sfera',bm,[NERO]),None,(0,0,PZ),(math.radians(24),math.radians(10),0))
def ottica(dx,dy,dz,r,l=.055):
    from mathutils import Vector
    v=Vector((dx,dy,dz)).normalized(); q=v.to_track_quat('Z','Y').to_euler()
    bm=bmesh.new(); prof=[(r*1.22,-.03),(r*1.22,l*.6),(r*1.12,l),(r*1.0,l),(r*.96,l*.35)]; n=28
    g=[[bm.verts.new((a*math.cos(2*math.pi*i/n),a*math.sin(2*math.pi*i/n),z)) for i in range(n)] for a,z in prof]
    for a,b in zip(g,g[1:]):
        for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    ob('barile',me('barile',bm,[MET if r>.05 else GUSCIO]),PJ,v*PR*.985,q)
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=20,v_segments=10,radius=r*.97); bmesh.ops.scale(bm,verts=bm.verts[:],vec=(1,1,.32)); ob('lente',me('lente',bm,[VETRO]),PJ,v*(PR*.985+l*.4),q)
for lat,n,r in ((62,6,.055),(34,12,.066),(8,16,.04),(-34,12,.066),(-62,6,.055)):
    for k in range(n):
        a=2*math.pi*(k+(lat>0)*.5)/n; la=math.radians(lat); ottica(math.cos(la)*math.cos(a),math.cos(la)*math.sin(a),math.sin(la),r)
bm=bmesh.new()
g=[[bm.verts.new((r*math.cos(2*math.pi*i/90),r*math.sin(2*math.pi*i/90),z)) for i in range(90)] for r,z in ((PR+.0,-.06),(PR+.03,-.055),(PR+.035,-.03),(PR+.03,-.012),(PR,-.008))]
for a,b in zip(g,g[1:]):
    for i in range(90): bm.faces.new((a[i],a[(i+1)%90],b[(i+1)%90],b[i]))
ob('fascia',me('fascia',bm,[OTT]),PJ,(0,0,-.08))
anello([(.0,1.1),(.2,1.1),(.24,1.02),(.24,.5),(.3,.4),(.52,.34),(.56,.3),(.56,.02),(.62,0)],GUSCIO,72); anello([(.561,.2),(.561,.185)],PASSO,72)
for s in (-1,1):
    o=ob('forcella',me('forc',cuscino(.09,.2,1.05),[GUSCIO]),None,(s*(PR+.1),0,1.18)); 
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=32,radius1=.12,radius2=.12,depth=.12); ob('perno',me('perno',bm,[OTT]),None,(s*(PR+.1),0,PZ),(0,math.pi/2,0))
ob('trav',me('trav',cuscino(1.62,.2,.12),[GUSCIO]),None,(0,0,.7))
# luce: gola calda dal bordo, chiarore freddo dalla cupola
def luce(t,loc,rot,e,c,s,sy=None):
    l=D.lights.new('l',t); l.energy=e; l.color=c
    if t=='AREA': l.size=s; 
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=D.objects.new('l',l); o.location=loc; o.rotation_euler=rot; col.objects.link(o); o.visible_camera=False
luce('AREA',(0,1.5,8.5),(0,0,0),300,(1,.78,.5),5); luce('AREA',(0,8.2,3.2),(math.radians(-68),0,0),290,(1,.5,.2),11,.5)
for s in (-1,1): luce('AREA',(s*8,0.5,3.2),(math.radians(68),0,s*math.radians(90)),210,(1,.5,.2),9,.5)
luce('SPOT',(-3.2,-3.6,5.6),(math.radians(43),0,math.radians(-42)),150,(.62,.86,1),0)
w=D.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.03,.07,.09,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
c=D.cameras.new('c'); co=D.objects.new('c',c); col.objects.link(co); sc.camera=co; co.location=(0,-7.75,2.62); c.lens=FOC; c.sensor_width=36
alto=W<H*1.2; co.rotation_euler=(math.radians(90+(7.5 if not alto else 9)),0,0)
c.dof.use_dof=True; c.dof.focus_distance=7.4; c.dof.aperture_fstop=1.6
sc.render.engine='CYCLES'; cy=sc.cycles; cy.samples=N; cy.use_denoising=True; cy.max_bounces=5; cy.device='CPU'
r=sc.render; r.resolution_x=W; r.resolution_y=H; r.film_transparent=True; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; sc.view_settings.view_transform='Standard'
r.use_border=True; r.use_crop_to_border=True; r.border_min_x=0; r.border_max_x=1; r.border_min_y=0; r.border_max_y=.4 if alto else .37
r.filepath=out; bpy.ops.render.render(write_still=True)
