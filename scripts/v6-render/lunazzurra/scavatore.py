# ── miniescavatore: carro lungo x, torretta che ruota, braccio con cinematica inversa
GIA=semplice('giallo',lin('#f0a81c'),.32,.05,3,coat=.4); NER=semplice('gomma',lin('#24272a'),.75,.15,20,.3); GRI=semplice('grigio',lin('#4b5257'),.45,.08,metal=.3); CRO=semplice('cromo',lin('#dfe4e6'),.15,.02,metal=1); TERR=semplice('mucchio',lin('#6b4a32'),.95,.35,7,1)
VC=M('cabina'); VC.set(col=lin('#223036'),rough=.04,alpha=.55,spec=.8); VC=VC.m; ACC=semplice('dente',lin('#8f9698'),.4,.1,metal=.8)
def nodo(n,p=None): o=bpy.data.objects.new(n,None); sc.collection.objects.link(o); o.parent=p; return o
def figlio(o,p): o.parent=p; return o
CAR=nodo('carro'); TOR=nodo('torre',CAR); TOR.location=(0,0,.62); BRA=nodo('braccio',TOR); BRA.location=(.92,.05,.42); AVA=nodo('avambraccio',BRA); BEN=nodo('benna',AVA)
L1,L2,LB=2.35,1.45,.62
def estruso(n,pts,w,mat,bev=.012,par=None,yc=0):
    bm=bmesh.new(); k=len(pts); a=[bm.verts.new((x,yc-w/2,z)) for x,z in pts]; b=[bm.verts.new((x,yc+w/2,z)) for x,z in pts]; bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(k): bm.faces.new((a[i],b[i],b[(i+1)%k],a[(i+1)%k]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=2,affect='EDGES')
    me=bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=.6); me.materials.append(mat); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); o.parent=par; return o
ovale=lambda L,r,n=12,cx=0,cz=0: [(cx+L/2+math.cos(a)*r,cz+math.sin(a)*r) for a in np.linspace(-math.pi/2,math.pi/2,n)]+[(cx-L/2+math.cos(a)*r,cz+math.sin(a)*r) for a in np.linspace(math.pi/2,1.5*math.pi,n)]
for s in(-1,1):
    estruso('cing',ovale(1.55,.27,12,0,.29),.32,NER,.015,CAR,s*.62)
    for i in range(6): estruso('rul',ovale(0.001,.11 if 0<i<5 else .2,14,-.78+i*.312,.21 if 0<i<5 else .29),.34,GRI,.01,CAR,s*.62)
    for i in range(13):
        for z in(.012,.568): figlio(scatola('cost',(-.78+i*.13,s*.62,z),(.05,.33,.035),NER,.006,seg=1),CAR)
figlio(scatola('telaio',(0,0,.36),(1.1,1.0,.26),GRI,.03),CAR); figlio(scatola('lama',(1.32,0,.24),(.06,1.5,.36),GIA,.02),CAR); [figlio(scatola('bl',(1.1,s*.35,.26),(.5,.09,.1),GIA,.02),CAR) for s in(-1,1)]
o=estruso('ralla',ovale(.001,.42,24),.1,GRI,.01,CAR); o.rotation_euler=(math.pi/2,0,0); o.location=(0,0,.55)
bm=estruso('corpo',[(-1.02,.02),(-1.1,.2),(-1.08,.62),(-.95,.78),(-.1,.8),(.1,.62),(.85,.56),(.9,.02)],1.42,GIA,.05,TOR); figlio(scatola('zoc',(-.05,0,.02),(1.8,1.36,.09),GRI,.02),TOR)
for k in range(5): figlio(scatola('gri',(-.62,-.715,.32+k*.07),(.5,.02,.03),NER,.005,seg=1),TOR)
figlio(scatola('scar',(-.8,.35,.9),(.07,.07,.3),NER,.02),TOR)
# cabina
cab=[(-.42,.6),(.72,.5),(.84,1.05),(.62,1.92),(-.36,1.95),(-.42,.8)]; estruso('vetroc',[(x*.97,z) for x,z in cab],.80,VC,.02,TOR,.28)
for y in(-.13,.69):
    for a,b in zip(cab,cab[1:]+cab[:1]): m=((a[0]+b[0])/2,(a[1]+b[1])/2); l=math.dist(a,b); figlio(scatola('mont',(m[0],y,m[1]),(l+.05,.055,.06),GIA if 0 else NER,.012,(0,-math.atan2(b[1]-a[1],b[0]-a[0]),0)),TOR)
figlio(scatola('tetto',(.14,.28,1.98),(1.16,.92,.09),GIA,.035),TOR); figlio(scatola('sedile',(.0,.28,.95),(.42,.45,.5),NER,.08),TOR)
# braccio a banana, avambraccio, benna
estruso('b1',[(-.12,-.1),(.05,-.14),(1.1,.36),(1.28,.38),(L1,-.08),(L1+.1,.0),(L1+.02,.1),(1.35,.62),(1.0,.62),(-.1,.13)],.2,GIA,.018,BRA)
estruso('b2',[(-.36,.12),(-.3,-.05),(0,-.12),(L2,-.06),(L2+.06,0),(L2,.07),(.1,.13),(-.25,.22)],.16,GIA,.016,AVA)
be=[(-.04,.09),(.1,.12),(.32,.02),(.5,-.2),(.52,-.44),(.38,-.6),(.12,-.64),(.10,-.6),(.34,-.55),(.46,-.42),(.44,-.2),(.28,-.04),(.05,.0)]; estruso('ben',be,.62,GRI,.008,BEN)
for s in(-1,1): estruso('fianco',[(-.04,.09),(.1,.12),(.32,.02),(.5,-.2),(.52,-.44),(.38,-.6),(.12,-.64)],.03,GRI,.006,BEN,s*.31)
for k in range(4): figlio(scatola('dente',(.03,-.225+k*.15,-.63),(.18,.06,.045),ACC,.01),BEN)
me=bmesh.new(); bmesh.ops.create_icosphere(me,subdivisions=4,radius=1); 
for v in me.verts: v.co*=1+.22*mn.noise(v.co*2.2)+.1*mn.noise(v.co*6)
mm=bpy.data.meshes.new('car'); me.to_mesh(mm); me.free(); mm.materials.append(TERR); mm.shade_smooth(); CARICO=bpy.data.objects.new('carico',mm); sc.collection.objects.link(CARICO); CARICO.parent=BEN; CARICO.location=(.2,0,-.3); CARICO.scale=(.24,.29,.3)
def pistone(p,y=0):
    a=estruso('p1',ovale(.001,.055,12),1,GIA,0,p); b=estruso('p2',ovale(.001,.03,12),1,CRO,0,p); return a,b
def tendi(pp,A,Bq,y=0):
    A=Vector((A[0],y,A[1]));Bq=Vector((Bq[0],y,Bq[1])); d=Bq-A; q=d.to_track_quat('Y','Z').to_euler(); pp[0].location=A+d*.29; pp[0].scale=(1,d.length*.58,1); pp[1].location=A+d*.6; pp[1].scale=(1,d.length*.8,1); pp[0].rotation_euler=q; pp[1].rotation_euler=q
P1=pistone(TOR); P2=pistone(BRA); P3=pistone(AVA)
def ruota(p,a): c,s=math.cos(a),math.sin(a); return (p[0]*c-p[1]*s,p[0]*s+p[1]*c)
TUTTI=[]
def scendi(o):
    TUTTI.append(o); [scendi(c) for c in o.children]
scendi(CAR)
def posa(x,y,yaw,rx,rz,ab,carico,dirx=0):
    """rx,rz: punta dell'avambraccio nel piano della torretta, dal perno del braccio; ab: angolo della benna"""
    CAR.location=(x,y,0); CAR.rotation_euler=(0,0,dirx); TOR.rotation_euler=(0,0,yaw-dirx); d=min(L1+L2-.02,max(1.05,math.hypot(rx,rz))); a0=math.atan2(rz,rx); c1=math.acos((L1*L1+d*d-L2*L2)/(2*L1*d)); a1=a0+c1; ex,ez=L1*math.cos(a1),L1*math.sin(a1); tx,tz=d*math.cos(a0),d*math.sin(a0); a2=math.atan2(tz-ez,tx-ex)
    BRA.rotation_euler=(0,-a1,0); AVA.location=(L1,0,0); AVA.rotation_euler=(0,-(a2-a1),0); BEN.location=(L2,0,0); BEN.rotation_euler=(0,-(ab-a2),0); CARICO.hide_render=not carico
    q=ruota((1.15,.3),a1); tendi(P1,(.88,.12),(.92+q[0],.42+q[1]),.05); q=ruota((-.32,.1),a2-a1); tendi(P2,(1.2,.66),(L1+q[0],q[1])); q=ruota((.1,.12),ab-a2); tendi(P3,(.05,.17),(L2+q[0],q[1]))
def macchina(t):
    via=t>.385; [setattr(o,'hide_render',via) for o in TUTTI if o is not CARICO or via]
    if via: return
    Y=5.75; s=sp(t,.055,.275); lavoro=-4.6+8.6*s
    if t<.06: u=sp(t,0,.06); posa(-10.5+(lavoro+10.5)*liscia(u),Y,-1.57*liscia((u-.55)/.45),2.0,.6-.4*u,-1.2,False); return
    if t>.27: u=sp(t,.27,.38); posa(4.0+15*u*u,Y+.15*u,-1.57*(1-liscia(u/.35)),2.0,.75,-2.4,False); return
    c=(s*3)%1; bx=lavoro; f=float(np.interp(np.clip(bx,-4,4),px,pz))
    # ciclo: affonda, tira, alza, scarica di lato
    K=[(0,3.45,-.75,-1.0),(.3,3.1,-1.05+max(-1.15,f)-.05,-1.9),(.55,2.2,-1.2+max(-.6,f*.3),-2.9),(.8,2.3,.55,-3.0),(1,3.45,-.75,-1.0)]
    i=max(j for j in range(4) if K[j][0]<=c); a,b=K[i],K[i+1]; k=liscia((c-a[0])/(b[0]-a[0])); m=[a[j]+(b[j]-a[j])*k for j in(1,2,3)]; posa(bx,Y,-1.57,m[0],m[1],m[2],.35<c<.92)
