# CONTESTO ─ la base del plastico: terreno, acqua, alberi, persone. Tutto chiaro: il colore è del monumento.
import random
rnd=random.Random(7); m_=SC
def semplice(n,col,rough=.8,**k):
    x=bpy.data.materials.new(n); x.use_nodes=True; b=x.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough
    for q,v in k.items(): b.inputs[q.replace('_',' ')].default_value=v
    return x
BIA=semplice('bia',(.84,.83,.81)); TER=semplice('ter',(.8,.79,.76),.95); PER=semplice('per',(.06,.06,.07)); 
def lastra(w,d,h=.16,z=0,ma=BIA,x=0,y=0,b=.02):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z-h/2)); o=bpy.context.object; o.scale=(w,d,h); bpy.ops.object.transform_apply(location=False,scale=True); q=o.modifiers.new('b','BEVEL'); q.width=b; q.segments=3; o.data.materials.append(ma); return o
def disco(r,h=.16,ma=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=160,radius=r,depth=h,location=(0,0,-h/2)); o=bpy.context.object; q=o.modifiers.new('b','BEVEL'); q.width=.02; q.segments=3; q.limit_method='ANGLE'; o.data.materials.append(ma or BIA); o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=.6); return o
def chioma(kind,col):
    # albero da plastico: grappoli di foglioline
    vs=[];fs=[]; r=random.Random(kind)
    pal=[]
    if kind<3:
        for _ in range(16): a=r.random()*6.28; q=r.random()**.5*.36; pal.append((math.cos(a)*q,math.sin(a)*q,.62+r.random()*.42,.2+r.random()*.12))
    elif kind==3:
        for k in range(14): z=.12+k/14*.95; pal.append((0,0,z,.13*(1-(k/14)**2)+.02))          # cipresso
    else:
        for _ in range(16): a=r.random()*6.28; q=r.random()**.5*.5; pal.append((math.cos(a)*q,math.sin(a)*q,.95+r.random()*.1,.13+r.random()*.05))   # pino a ombrello
    for x,y,z,R in pal:
        for _ in range(110 if kind!=3 else 90):
            d=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1))).normalized()*R*(.75+.3*r.random()); c=Vector((x,y,z))+d; u=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1))).normalized(); w=u.cross(d).normalized(); s=.032 if kind!=3 else .024; o=len(vs)
            vs+=[tuple(c+u*s),tuple(c+w*s*.6),tuple(c-u*s),tuple(c-w*s*.6)]; fs.append((o,o+1,o+2,o+3))
    o=len(vs); h=.7 if kind!=3 else .15
    if kind==4: h=.95
    for k in range(6): a=k/6*6.28; vs+=[(math.cos(a)*.03,math.sin(a)*.03,0),(math.cos(a)*.022,math.sin(a)*.022,h)]
    for k in range(6): q=(k+1)%6; fs.append((o+2*k,o+2*q,o+2*q+1,o+2*k+1))
    me=bpy.data.meshes.new('alb'); me.from_pydata(vs,[],fs); me.materials.append(col); return me
def alberi(punti,tipi,h,col):
    M_=[chioma(k,col) for k in tipi]
    for x,y in punti:
        o=bpy.data.objects.new('al',rnd.choice(M_)); s=h*m_*(.8+.4*rnd.random()); o.scale=(s,s,s*(.9+.25*rnd.random())); o.rotation_euler[2]=rnd.random()*6.28; o.location=(x*m_,y*m_,ZT); sc.collection.objects.link(o)
def persone(n,f,z=None,k=1.9):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=7,radius1=.16,radius2=.24,depth=1.3,matrix=Matrix.Translation((0,0,.65))); bmesh.ops.create_uvsphere(bm,u_segments=7,v_segments=5,radius=.17,matrix=Matrix.Translation((0,0,1.55))); me=bpy.data.meshes.new('pe'); bm.to_mesh(me); bm.free(); me.materials.append(PER)
    c=0
    while c<n:
        x,y=f()
        if x is None: continue
        o=bpy.data.objects.new('pe',me); o.scale=(k*m_,)*3; o.location=(x*m_,y*m_,ZT if z is None else z*m_); sc.collection.objects.link(o); c+=1
def acqua(col,ruvido=.05,onde=14,forza=.25):
    x=bpy.data.materials.new('acq'); x.use_nodes=True; t=x.node_tree; b=t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=ruvido; b.inputs['Coat Weight'].default_value=.6; b.inputs['Coat Roughness'].default_value=.02
    n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=onde; n.inputs['Detail'].default_value=4; g=t.nodes.new('ShaderNodeNewGeometry'); v=t.nodes.new('ShaderNodeMapping'); v.inputs['Scale'].default_value=(1,2.6,1); t.links.new(g.outputs['Position'],v.inputs[0]); t.links.new(v.outputs[0],n.inputs['Vector']); bu=t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=forza; bu.inputs['Distance'].default_value=.02; t.links.new(n.outputs['Fac'],bu.inputs['Height']); t.links.new(bu.outputs[0],b.inputs['Normal']); return x
ZT=0
if ID=='eiffel':
    lastra(200*m_,200*m_); PR=semplice('pr',lin('#e6ddd3'),.95); ALB=semplice('alb',lin('#ece2da'),.9)
    for sx in (-1,1):
        for sy in (-1,1): lastra(26*m_,60*m_,.012,.01,PR,sx*83*m_,sy*62*m_,.004); lastra(60*m_,22*m_,.012,.01,PR,sx*36*m_,sy*86*m_,.004)
    alberi([(sx*(75+q*9),y) for sx in(-1,1) for q in range(3) for y in range(-88,90,11) if abs(y)>18],[0,1,2],15,ALB); alberi([(x,sy*(80+q*10)) for sy in(-1,1) for q in range(2) for x in range(-62,64,11) if abs(x)>14],[0,1,2],14,ALB)
    persone(120,lambda:(rnd.gauss(0,32),rnd.gauss(0,34)))
    INQ=dict(d=6.35,z=1.84,el=.13,a0=.25,a1=.95,f=1.1)
elif ID=='colosseo':
    disco(124*m_); ALB=semplice('alb',lin('#eee0c8'),.9)
    lon=lambda x,y,k:(x/98/k)**2+(y/82/k)**2>1
    bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=1,depth=.02,location=(0,0,.02)); o=bpy.context.object; o.scale=(52*m_,42*m_,1); o.data.materials.append(semplice('sab',lin('#dcb67c'),.95))
    alberi([p for p in ((rnd.uniform(-116,116),rnd.uniform(-116,116)) for _ in range(700)) if lon(*p,1.2) and math.hypot(*p)<114][:64],[4,4,3],12,ALB)
    def f():
        x,y=rnd.uniform(-118,118),rnd.uniform(-118,118); return (x,y) if lon(x,y,1.08) and math.hypot(x,y)<119 else (None,None)
    persone(150,f)
    INQ=dict(d=6.9,z=.28,el=.42,a0=1.55,a1=2.75,f=1.1)
elif ID=='towerbridge':
    lastra(276*m_,112*m_,.16,.004,acqua(lin('#9fc0f2'),.06,11,.8)); ALB=semplice('alb',lin('#dfe5ee'),.9)
    INQ=dict(d=7.7,z=.6,el=.2,a0=.5,a1=-.25,f=1.1)
    # un battello che passa sotto quando il ponte si apre
    bm=bmesh.new(); BAT=bpy.data.objects.new('bat',None); sc.collection.objects.link(BAT)
    def pz(w,d,h,x,y,z,ma,punta=False):
        bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; me=o.data
        for v in me.vertices:
            if punta and v.co.y<0: v.co.x*=.12
            if punta and v.co.z<0: v.co.x*=.7
        o.scale=(w*m_,d*m_,h*m_); o.location=(x*m_,y*m_,(z+h/2)*m_); q=o.modifiers.new('b','BEVEL'); q.width=.006; q.segments=2; me.materials.append(ma); o.parent=BAT
    BB=semplice('bb',(.85,.85,.86),.35); BL=semplice('bl',lin('#1450d2'),.3); pz(11,30,5,0,0,0,BL,True); pz(8.4,18,4,0,4,5,BB); pz(6.4,9,3.6,0,5,9,BB); pz(6.6,8,1.4,0,5,10.4,V); pz(1.6,1.6,14,0,3,12,BB); pz(.6,.6,24,0,-3,5,BL)
    def vivo(t): BAT.location.y=(-.85+ (1-min(1,max(0,(t-.7)/.3)))*-1.2*0+ 1.8*(min(1,max(0,(t-.78)/.22))))*1.0
elif ID=='tajmahal':
    lastra(150*m_,176*m_,.16,0,BIA,0,-19*m_); ZT=0; ALB=semplice('alb',lin('#f3dfe2'),.9)
    lastra(9*m_,48*m_,.02,.006,acqua(lin('#e9a3b8'),.03,5,.05),0,-80*m_,.003); PR=semplice('pr',lin('#f2dcdf'),.95)
    for s in(-1,1): lastra(1.6*m_,86*m_,.02,.012,semplice('bo',(.86,.8,.8)),s*5.6*m_,-100*m_,0,.003) if 0 else lastra(1.6*m_,50*m_,.02,.012,BIA,s*5.6*m_,-80*m_,.003); lastra(50*m_,44*m_,.014,.008,PR,s*42*m_,-81*m_,.004)
    alberi([(s*10.5,-62-9*k) for s in(-1,1) for k in range(5)],[3],11,ALB); alberi([(s*(26+13*q),-66-14*k) for s in(-1,1) for q in range(4) for k in range(3)],[0,1,2],8,ALB)
    persone(70,lambda:(rnd.choice((-1,1))*rnd.uniform(6.5,14),-rnd.uniform(56,104)))
    INQ=dict(d=8.8,z=1.05,y=-13*m_,el=.17,a0=.55,a1=-.22,f=1.1)
else:
    lastra(218*m_,152*m_,.16,.004,acqua(lin('#a3dccf'),.06,12,.8)); ALB=semplice('alb',lin('#dcebe6'),.9)
    persone(70,lambda:(rnd.uniform(-60,75),rnd.choice((rnd.uniform(49,53),-rnd.uniform(49,53)))),4.0); persone(30,lambda:(rnd.uniform(-86,-60),rnd.uniform(-34,34)),9)
    VE=semplice('ve',(.9,.92,.91),.6)
    for x,y,a in((60,-66,.4),(-10,-69,.9),(98,-52,.2)):
        me=bpy.data.meshes.new('vl'); me.from_pydata([(0,-4,.6),(0,5,.6),(0,0,1.6),(0,0,17),(0,-5,2),(0,4,2),(1.6,0,.9),(-1.6,0,.9),(0,-6,1.2)],[],[(3,4,2),(3,2,5),(0,6,1),(0,1,7),(8,6,0),(8,0,7),(8,6,1,7)]); me.materials.append(VE); o=bpy.data.objects.new('vl',me); o.scale=(m_,)*3; o.rotation_euler[2]=a; o.location=(x*m_,y*m_,0); sc.collection.objects.link(o)
    GENTE=[o for o in sc.collection.objects if o.name.startswith('pe')]
    def vivo(t):
        for o in GENTE: o.hide_render=bool(t/.7<(.12 if o.location.z<5*m_ else .26))
    INQ=dict(d=8.35,z=.62,el=.24,a0=-.75,a1=.2,f=1.1)
