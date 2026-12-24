# unità: 1 = 10 cm. racchetta sul piano xy, faccia verso +z, manico verso -y. uso: racchetta.py <out> <LxA> <spp> <lista di ang>
import sys,os; B=os.path.dirname(os.path.abspath(__file__)); exec(open(B+'/comune.py').read())
OUT,RES,SPP,ANG=sys.argv[1:5]; W,H=map(int,RES.split('x'))
rng=np.random.default_rng(4)
# ---- profilo (mm): sagoma intera, apertura del piatto, cuore
def liscio(pts,sub=14):   # catmull-rom sul lato destro, poi specchio
    p=[np.array(q,float) for q in pts]; q=[p[0]*[-1,1] if p[0][0] else p[1]*[-1,1]]+p+[p[-1]*[-1,1] if p[-1][0] else p[-2]*[-1,1]]; o=[]
    for i in range(1,len(q)-2):
        for j in range(sub):
            t=j/sub; a,b,c,d=q[i-1:i+3]; o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    o.append(p[-1]); return o
def specchia(o): return [tuple(v) for v in o]+[(-v[0],v[1]) for v in o[::-1] if v[0]>1e-6]
SAG=specchia(liscio([(0,130),(52,119),(96,87.5),(123,42),(129,-6),(117,-54),(91,-98),(60,-136),(35,-164),(20.5,-184),(17,-204)]))
FAC=specchia(liscio([(0,120),(48,110),(88.5,81),(113.5,38),(119,-6),(107,-51),(80,-90),(43,-114),(0,-122)]))
CUO=specchia(liscio([(0,-134.5),(24,-131.5),(41,-129.5),(45,-134),(36,-147),(20,-164),(8,-176),(0,-180)],8))
def curva(n,liste,ext,bev,res=3,off=0):
    c=bpy.data.curves.new(n,'CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=ext; c.bevel_depth=bev; c.bevel_resolution=res; c.offset=off
    for L in liste:
        s=c.splines.new('POLY'); s.points.add(len(L)-1); s.use_cyclic_u=True
        for q,(x,y) in zip(s.points,L): q.co=(x/100,y/100,0,1)
    o=nuovo(n,c); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); o=nuovo(n,me)
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(40)); return o
def cerchio(x,y,r,n=28): return [(x+r*math.cos(2*math.pi*i/n),y+r*math.sin(2*math.pi*i/n)) for i in range(n)]
# ---- fori: file sfalsate, mai vicino al bordo
F=[]
for j in range(-7,8):
    for i in range(-7,8):
        x=i*22+(11 if j%2 else 0); y=j*19+12
        r=math.hypot(x/92,(y-6)/(92 if y>6 else 96))
        if r<1 and y>-42: F.append((x,y,6.2 if r<.8 else 5.2))
dentro=[(x*.994,y*.994) for x,y in FAC]
GR=bpy.data.images.load(B+'/grafica.png')
# ---- materiali
def carbonio(n,grafica,lucido=.6):
    m,t,b=prin(n,(.02,.021,.024),.36); g=G(t); tc=g.n('TexCoord'); o=tc.outputs['Object']; s=g.n('SeparateXYZ'); g.l(o,s.inputs[0])
    # tessuto 3K a spina: quadri da 2 mm con fili ruotati di 90 gradi
    u=g.m('MULTIPLY',s.outputs[0],1/.034); v=g.m('MULTIPLY',s.outputs[1],1/.034)
    iu=g.m('FLOOR',u); iv=g.m('FLOOR',v); q=g.m('LESS_THAN',g.m('FLOORED_MODULO',g.m('ADD',iu,iv),4),2)
    fu=g.m('SUBTRACT',g.m('FRACT',u),.5); fv=g.m('SUBTRACT',g.m('FRACT',v),.5)
    ha=g.m('SQRT',g.m('SUBTRACT',1,g.m('MULTIPLY',g.m('MULTIPLY',fu,fu),3.2))); hb=g.m('SQRT',g.m('SUBTRACT',1,g.m('MULTIPLY',g.m('MULTIPLY',fv,fv),3.2)))
    h=g.m('ADD',g.m('MULTIPLY',q,ha),g.m('MULTIPLY',g.m('SUBTRACT',1,q),hb)); f=g.rum(o,60,2)
    c=g.mix(q,(.008,.0085,.01),(.03,.032,.037)); r=g.m('ADD',g.m('MULTIPLY',q,.16),.24)
    bp=g.n('Bump'); bp.inputs['Strength'].default_value=.45; bp.inputs['Distance'].default_value=.004; g.l(g.m('ADD',h,g.m('MULTIPLY',f,.2)),bp.inputs['Height'])
    b.inputs['Coat Weight'].default_value=lucido; b.inputs['Coat Roughness'].default_value=.1
    if grafica:
        mp=g.n('Mapping'); mp.inputs['Location'].default_value=(.5,.5,0); mp.inputs['Scale'].default_value=(1/3,1/3,1); g.l(o,mp.inputs[0]); im=g.n('TexImage',image=GR,extension='CLIP'); g.l(mp.outputs[0],im.inputs[0])
        us=g.m('GREATER_THAN',g.rum(o,26,5,.7),.36); a=g.m('MULTIPLY',im.outputs[1],g.m('MULTIPLY_ADD',us,.06,.94)); c=g.mix(a,c,im.outputs[0]); r=g.m('ADD',g.m('MULTIPLY',g.m('SUBTRACT',1,a),r),g.m('MULTIPLY',a,.42))
        # superficie sabbiata: grana fine che dà il giro alla palla
        gr=g.rum(o,420,2); bp2=g.n('Bump'); bp2.inputs['Strength'].default_value=.22; bp2.inputs['Distance'].default_value=.003; g.l(gr,bp2.inputs['Height']); g.l(bp.outputs[0],bp2.inputs['Normal']); g.l(bp2.outputs[0],b.inputs['Normal'])
    else: g.l(bp.outputs[0],b.inputs['Normal'])
    g.l(c,b.inputs['Base Color']); g.l(r,b.inputs['Roughness']); return m
CF=carbonio('cf',True,.35); CT=carbonio('ct',False,1)
WH,_,_=prin('bianco',(.86,.88,.9),.32,**{'Coat Weight':.5}); BLU,_,_=prin('blu',lin('#1c56d6'),.34,**{'Coat Weight':.6}); NE,_,_=prin('gomma',(.018,.018,.02),.6)
EVA,_,_=prin('eva',(.62,.65,.68),.85)
tutto=bpy.data.objects.new('racchetta',None); sc.collection.objects.link(tutto)
def su(o,m): o.data.materials.clear(); o.data.materials.append(m); o.parent=tutto; return o
# piatto con i fori veri (il bordo del foro è smussato)
piatto=curva('piatto',[dentro]+[cerchio(*f) for f in F],.165,.008,2); su(piatto,CF); piatto.data.materials.append(EVA)
for p in piatto.data.polygons:   # interno dei fori: la gomma chiara del cuore
    c=p.center
    if abs(p.normal.z)<.3 and any((c.x*100-x)**2+(c.y*100-y)**2<(r+1)**2 for x,y,r in F): p.material_index=1
# telaio: tubolare a sezione arrotondata lungo tutto il bordo
def sweep(n,path,prof,mat,chiuso=True,scala=None):
    N=len(path); K=len(prof); V=[]; fa=[]
    for i,(x,y,z) in enumerate(path):
        a=path[(i-1)%N] if chiuso or i else path[i]; b=path[(i+1)%N] if chiuso or i<N-1 else path[i]
        t=Vector(b)-Vector(a); t.normalize(); no=Vector((t.y,-t.x,0)).normalized(); s=scala[i] if scala else (1,1)
        for u,w in prof: V.append(Vector((x,y,z))+no*u*s[0]+Vector((0,0,1))*w*s[1])
    for i in range(N if chiuso else N-1):
        for k in range(K): j=(i+1)%N; fa.append((i*K+k,j*K+k,j*K+(k+1)%K,i*K+(k+1)%K))
    me=bpy.data.meshes.new(n); me.from_pydata([tuple(v) for v in V],[],fa); bm=bmesh.new(); bm.from_mesh(me)
    if not chiuso: bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); o=nuovo(n,me); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(50)); return su(o,mat)
def arro(w,h,r,n=5): # rettangolo smussato
    p=[]
    for cx,cy,a0 in ((w-r,h-r,0),(-w+r,h-r,90),(-w+r,-h+r,180),(w-r,-h+r,270)):
        for i in range(n+1): a=math.radians(a0+90*i/n); p.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    return p
su(curva('telaio',[SAG,FAC,CUO],.15,.04,5),CT)
# protezione in gomma dura sulla testa
tes=[(x/100,y/100,0) for x,y in SAG if y>30]; i0=max(range(len(tes)),key=lambda i:math.dist(tes[i],tes[i-1])); tes=tes[i0:]+tes[:i0]
sweep('para',tes,arro(.062,.115,.045),WH,False,[(min(1,.35+min(i,len(tes)-1-i)*.16),min(1,.5+min(i,len(tes)-1-i)*.12)) for i in range(len(tes))])
for z in (.118,-.118): sweep('filo',[(x*1.004,y*1.004,z) for x,y,_ in tes],arro(.05,.007,.006,2),BLU,False)
# manico: ottagono morbido + nastro a spirale con sormonto + tappo
def manico():
    N=560;K=28;V=[];fa=[]
    L=112; passo=20.
    for i in range(N+1):
        y=-190-L*i/N
        for k in range(K):
            a=2*math.pi*k/K; ca,sa=math.cos(a),math.sin(a); r=1/((abs(ca)/15.2)**3.4+(abs(sa)/17.6)**3.4)**(1/3.4)
            fase=((i/N*L)/passo+k/K)%1; bordo=.95*math.exp(-((fase if fase<.5 else fase-1)/.05)**2 if fase<.5 else -((1-fase)/.012)**2); gon=.55*math.sin(math.pi*fase)
            r+=bordo+gon+.4*max(0,1-i/12)+(1.6*max(0,(i/N-.93)/.07)); V.append((r*ca/100,y/100,r*sa/100))
    for i in range(N):
        for k in range(K): fa.append((i*K+k,i*K+(k+1)%K,(i+1)*K+(k+1)%K,(i+1)*K+k))
    me=bpy.data.meshes.new('m'); me.from_pydata(V,[],fa); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); me.shade_smooth(); return nuovo('manico',me)
NA,t,b=prin('nastro',(.88,.9,.91),.62,**{'Subsurface Weight':.12,'Subsurface Scale':.05}); g=G(t); o=g.n('TexCoord').outputs['Object']; vo=g.n('TexVoronoi'); vo.inputs['Scale'].default_value=62; g.l(o,vo.inputs[0]); bp=g.n('Bump'); bp.inputs['Strength'].default_value=.35; bp.inputs['Distance'].default_value=.006; g.l(g.m('GREATER_THAN',vo.outputs['Distance'],.22),bp.inputs['Height']); g.l(bp.outputs[0],b.inputs['Normal'])
su(manico(),NA)
sweep('collare',[(0,-1.86,0),(0,-1.885,0),(0,-1.93,0),(0,-1.95,0)],[(.175*math.cos(a),.2*math.sin(a)) for a in np.linspace(0,2*math.pi,33)[:-1]],NE,False,[(.9,.9),(1,1),(1,1),(.94,.94)])
sweep('tappo',[(0,-3.0,0),(0,-3.03,0),(0,-3.09,0),(0,-3.115,0),(0,-3.125,0)],[(.19*math.cos(a),.21*math.sin(a)) for a in np.linspace(0,2*math.pi,33)[:-1]],NE,False,[(.95,.95),(1.04,1.04),(1.04,1.04),(.96,.96),(.8,.8)])
# laccetto
c=bpy.data.curves.new('lac','CURVE'); c.dimensions='3D'; c.bevel_depth=.022; c.bevel_resolution=3; s=c.splines.new('NURBS'); pts=[(0,-3.1,0),(.1,-3.3,.05),(.42,-3.62,.12),(.5,-4.15,.02),(.12,-4.5,-.1),(-.28,-4.2,-.05),(-.16,-3.65,.03),(-.02,-3.3,.03),(0,-3.1,0)]; s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=4
for q,p in zip(s.points,pts): q.co=(*p,1)
su(nuovo('lac',c),NE)
# ---- luce da studio e camera
mondo((.62,.8,1),.3)
area('velo',(3.2,3.6,9),(0,0,0),5,150,(.93,.97,1)); area('chiave',(-4.5,5,7),(0,0,0),4,520,(1,.98,.94)); area('striscia',(5.2,1.5,3.2),(0,-.3,0),.9,330,(1,1,1),6); area('retro',(2.5,4.5,-5),(0,0,0),3,420,(.75,.88,1)); area('basso',(-3,-6,3),(0,-1.5,0),3,120,(.8,.92,1))
cam=bpy.data.cameras.new('c'); cam.lens=85; co=nuovo('c',cam); sc.camera=co; motore(W,H,int(SPP)); cam.sensor_fit='VERTICAL' if H>W else 'HORIZONTAL'
D=16; co.location=(0,-1.45,D); cam.angle=2*math.atan(3.05/D) if H>=W else 2*math.atan(3.05/D)
for k in ANG.split(','):
    a=float(k); f=f'{OUT}_{k}.png'
    if os.path.exists(f): continue
    tutto.rotation_euler=(math.radians(-10-a*.28),math.radians(a),0); scatta(f)
