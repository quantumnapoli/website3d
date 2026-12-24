# ── giardino fermo: prato, muretto a secco, casa, olivi, cipressi, lavanda, arredi
ZX,ZY=6.25,6.2     # area lastricata
def fili(n,x0,x1,y0,y1,dentro=None,hmin=.045,hmax=.1):
    P=np.c_[R.uniform(x0,x1,n),y0+(y1-y0)*R.random(n)**1.25,np.zeros(n)]
    if dentro is not None: P=P[dentro(P)]
    k=len(P); h=R.uniform(hmin,hmax,k)*(1+.35*np.sin(P[:,0]*1.7+P[:,1]*2.3)*np.sin(P[:,1]*1.1-P[:,0]*.6)); return P,h,R.uniform(.007,.013,k)*(1+P[:,1]*.05),R.uniform(.15,1,k),R.uniform(0,6.28,k)
def prato(n,dati): v,f=lame(*dati); return maglia(n,v,f,ERBA)
fuori=lambda P:(np.abs(P[:,0])>ZX)|(P[:,1]>ZY)
LX=15 if VISTA=='g' else 11
prato('prato',fili(230000,-LX,LX,-.02,9.4,fuori))
bordo=fili(9000,-LX,LX,-.05,.12,fuori,.07,.13); prato('ciglio',bordo)
GR=fili(120000,-ZX,ZX,-.03,ZY,None); GR_OB=None     # prato della zona di lavoro: sparisce dove si scava
# muretto a secco
def pietra(n,a,b,ru=.9):
    m=M(n); oi=m.N('ShaderNodeObjectInfo'); gi=m.g.outputs['Random Per Island']; f=m.rum(6,6,ro=.65); m.set(col=m.val(m.mix(gi,a,b),m.ma('MULTIPLY_ADD',f,.8,.58)),rough=ru,spec=.2); m.bump(m.rum(22,6,ro=.65),.7,.02); return m.m
PIE=pietra('pietra',lin('#c9b896'),lin('#a08f72'))
def sassi(n,C,D,mat,g=.18,bev=.13):
    """conci irregolari: cubi smussati e deformati, una sola maglia"""
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=2,affect='EDGES'); bm.verts.ensure_lookup_table(); bmesh.ops.triangulate(bm,faces=bm.faces[:]); v0=np.array([v.co[:] for v in bm.verts]); f0=np.array([[v.index for v in f.verts] for f in bm.faces]); bm.free()
    k=len(C); s=np.sign(v0); ang=R.normal(0,g,(k,8,3)); idx=((s[:,0]>0)*4+(s[:,1]>0)*2+(s[:,2]>0)).astype(int); v=(v0[None]+ang[:,idx]*.5)*np.asarray(D)[:,None]+np.asarray(C)[:,None]; f=(np.arange(k)[:,None,None]*len(v0)+f0[None]).reshape(-1,3); return maglia(n,v.reshape(-1,3),f,mat,smooth=True)
C=[];D=[]
for r in range(5):
    x=-LX-1
    while x<LX+1: l=R.uniform(.22,.52); C.append((x+l/2,9.6+R.normal(0,.03),.09+r*.17)); D.append((l*.97,.42,.175)); x+=l
sassi('muro',C,D,PIE,.13,.09)
# ── alberi
def ramo(P,D,L,r,liv,out,punte):
    n=5; pts=[P]; 
    for i in range(n): D=(D+Vector(R.normal(0,.2,3))+Vector((0,0,.05))).normalized(); P=P+D*L/n; pts.append(P)
    out.append((pts,r))
    if liv==0: punte.append((pts[2],pts[-1])); return
    for k in range(3 if liv>1 else 4):
        a=pts[2+(k%4)] if k<3 else pts[-1]; q=(D+Vector(R.normal(0,.62,3))+Vector((0,0,.18))).normalized(); ramo(a,q,L*R.uniform(.62,.8),r*.6,liv-1,out,punte)
def olivo(n,pos,s,nf=26000):
    out=[];pu=[]
    for q in((-.45,.1),(.5,-.15),(.05,.45)): ramo(Vector((0,0,.75)),Vector((q[0],q[1],.8)).normalized(),.95,.085,3,out,pu)
    tr=[Vector((.05,0,-.1)),Vector((-.03,.02,.25)),Vector((.05,-.03,.55)),Vector((0,0,.8))]; tubo(n+'t',tr,.17,LEGNO).location=pos; bpy.data.objects[n+'t'].scale=(s,)*3
    cu=bpy.data.curves.new(n+'r','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=1; cu.materials.append(LEGNO)
    for pts,r in out:
        sl=cu.splines.new('POLY'); sl.points.add(len(pts)-1)
        for i,(p,q) in enumerate(zip(sl.points,pts)): p.co=(*q,1); p.radius=r*(1-.5*i/len(pts))
    o=bpy.data.objects.new(n+'r',cu); o.location=pos; o.scale=(s,)*3; sc.collection.objects.link(o)
    A=np.array([a[:] for a,b in pu]); Bq=np.array([b[:] for a,b in pu]); i=R.integers(0,len(pu),nf); u=R.random(nf)[:,None]*1.25; C=A[i]*(1-u)+Bq[i]*u+R.normal(0,.085,(nf,3)); D=(Bq-A)[i]+R.normal(0,.28,(nf,3)); v,f=foglie(C,D,R.uniform(.07,.12,nf),R.uniform(.016,.026,nf)); o=maglia(n+'f',v,f,OLIVO); o.location=pos; o.scale=(s,)*3
def cipresso(n,pos,h,r,nf=42000):
    u=R.random(nf)**.8; a=R.uniform(0,6.283,nf); pr=np.sin(np.minimum(1,u*1.02+.03)*np.pi)**.55*(1-u*.55); lob=1+.16*np.sin(a*5+u*23)+.1*np.sin(a*9-u*41); q=r*pr*lob*R.uniform(.78,1.04,nf); C=np.c_[np.cos(a)*q,np.sin(a)*q,.12+u*h]; D=np.c_[np.cos(a)*.45,np.sin(a)*.45,np.full(nf,1.)]+R.normal(0,.25,(nf,3)); v,f=foglie(C,D,R.uniform(.1,.2,nf),R.uniform(.03,.06,nf)); maglia(n,v,f,CIPR).location=pos; tubo(n+'t',[(pos[0],pos[1],-.1),(pos[0],pos[1],h*.8)],r*.16,LEGNO)
def cespo(n,pos,r,h,nf,mat):
    q=R.normal(size=(nf,3)); q/=np.linalg.norm(q,axis=1)[:,None]; q[:,2]=np.abs(q[:,2]); lob=1+.12*np.sin(q[:,0]*7+pos[0]*3)*np.cos(q[:,1]*6); C=q*np.array([r,r,h])*(R.uniform(.7,1.03,nf)*lob)[:,None]; D=q+R.normal(0,.5,(nf,3)); v,f=foglie(C,D,R.uniform(.05,.1,nf),R.uniform(.025,.045,nf)); maglia(n,v,f,mat).location=pos
def lavanda(n,pos,k=260):
    P=np.c_[R.normal(0,.13,k),R.normal(0,.13,k),np.zeros(k)]+np.array(pos); an=np.arctan2(P[:,1]-pos[1],P[:,0]-pos[0])+R.normal(0,.3,k); h=R.uniform(.34,.56,k); pg=np.clip(np.hypot(P[:,0]-pos[0],P[:,1]-pos[1])*4,.1,1); v,f=lame(P,h,np.full(k,.008),pg,an); maglia(n,v,f,GAMBI)
    d=np.c_[np.cos(an),np.sin(an),np.zeros(k)]; T=P+np.array([0,0,1.])*(h*(1-.25*pg**2))[:,None]+d*(pg*h)[:,None]; m=9; C=np.repeat(T,m,0)+np.c_[R.normal(0,.008,k*m),R.normal(0,.008,k*m),R.uniform(-.1,.02,k*m)]; D=R.normal(0,1,(k*m,3))+np.array([0,0,.8]); v,f=foglie(C,D,np.full(k*m,.028),np.full(k*m,.017)); maglia(n+'f',v,f,FIORI)
for i,(x,y,s) in enumerate([(-8.6,7.6,1.5),(-12.6,8.4,1.25)] if VISTA=='g' else [(-5.4,7.7,1.3)]): olivo(f'ol{i}',(x,y,0),s)
for i,(x,y,h) in enumerate([(3.6,10.8,5.6),(4.7,11.1,6.4),(14.2,10.5,5.4)] if VISTA=='g' else [(1.2,10.8,5.4),(-7.6,10.9,6)]): cipresso(f'ci{i}',(x,y,0),h,.62)
for i in range(26): lavanda(f'la{i}',(-LX+i*LX*2/26+R.uniform(-.2,.2),9.05+R.uniform(-.1,.1),0))
for i in range(4): lavanda(f'lb{i}',(7.1+R.uniform(-.1,.1),1.5+i*.7,0),200)
for i in range(9): cespo(f'ce{i}',(-LX+.8+i*(LX*2-1.6)/8+R.uniform(-.4,.4),10.3,.55),R.uniform(.5,.85),R.uniform(.5,.75),5200,SIEPE)
# ── casa in pietra
FINESTRE=[]; LANTERNE=[(-5.4,4.6),(5.45,5.2),(-1.2,6.6),(7.4,1.2)]
def casa(cx,cy,larg,alt,prof):
    y0=cy; C=[];D=[]
    buchi=[(cx-larg*.28,2.95,.95,1.35),(cx+larg*.02,2.95,.95,1.35),(cx+larg*.31,2.95,.95,1.35),(cx-larg*.28,.0,1.15,2.2),(cx+larg*.02,.75,1.0,1.4),(cx+larg*.31,.75,1.0,1.4)]
    libero=lambda x,z,l,h: all(not(x+l/2>b[0]-b[2]/2-.02 and x-l/2<b[0]+b[2]/2+.02 and z+h/2>b[1]-.02 and z-h/2<b[1]+b[3]+.02) for b in buchi)
    scatola('casa',(cx,y0+prof/2-.045,alt/2),(larg-.05,prof,alt),semplice('malta2',lin('#cdbfa4'),.95,.15,8,.6),.02)
    z=0
    while z<alt:
        h=R.uniform(.13,.21); x=cx-larg/2
        while x<cx+larg/2-.05:
            l=min(R.uniform(.2,.52),cx+larg/2-x)
            if libero(x+l/2,z+h/2,l*.8,h*.8): C.append((x+l/2,y0,z+h/2)); D.append((l*.96,.16,h*.93))
            x+=l
        z+=h
    sassi('conci',C,D,pietra('pietra2',lin('#d9c9a8'),lin('#b39d7b')),.05,.05); VE=semplice('vetri',lin('#33454d'),.05,.3,.6) if not NOTTE else semplice('vetri',lin('#ffc27a'),.3,0,em=lin('#ffad5a'),emf=2.6); PER=semplice('persiane',lin('#6f8f87'),.55,.1)
    for i,(x,z,l,h) in enumerate(buchi):
        scatola(f'v{i}',(x,y0-.075,z+h/2),(l,.03,h),VE,0); 
        for a,b,c,d in((x,z+h+.07,l+.35,.16),(x,z-.05,l+.3,.1)): scatola('ar',(a,y0-.14,b),(c,.22,d),TRAV,.02)
        for s in(-1,1): scatola('te',(x+s*(l/2-.03),y0-.1,z+h/2),(.06,.1,h),BIANCO,.01)
        scatola('te',(x,y0-.1,z+h/2),(.05,.08,h),BIANCO,.01)
        for s in(-1,1):
            scatola('pe',(x+s*(l/2+l/4+.04),y0-.24,z+h/2),(l/2,.045,h),PER,.01)
            for k in range(int(h/.09)): scatola('st',(x+s*(l/2+l/4+.04),y0-.268,z+.07+k*.09),(l/2-.12,.02,.05),PER,.004,(.5,0,0),1)
        if i in(0,3,4): FINESTRE.append((x,y0-.55,z+h*.6))
    # tetto a coppi
    COP=pietra('coppi',lin('#c8764a'),lin('#a9553a'),.85); n=int((larg+.8)/.2); fal=prof*.5+.5; inc=.34; vs=[];fs=[]; seg=6; a=np.linspace(0,np.pi,seg+1)
    for i in range(n):
        for j in range(int(fal/.32)):
            x=cx-larg/2-.4+i*.2+.1+R.normal(0,.006); q=j*.32; r1=.095;r2=.075; 
            for e,r in((0,r1),(.4,r2)): dd=q+e; vs+= [(x-math.cos(t)*r,y0-.45+dd*math.cos(inc),alt+.02+dd*math.sin(inc)+math.sin(t)*r*.9+(.03 if e==0 else 0)) for t in a]
            b=len(vs)-2*(seg+1); fs+=[(b+k,b+k+1,b+seg+2+k,b+seg+1+k) for k in range(seg)]
    maglia('coppi',vs,fs,COP,smooth=True); m=fal/2; scatola('fal',(cx,y0-.45+m*math.cos(inc),alt-.02+m*math.sin(inc)),(larg+.8,fal,.09),COP,.01,(inc,0,0)); scatola('com',(cx+larg*.3,y0+prof*.32,alt+.95),(.6,.6,1.2),PIE,.03); scatola('com2',(cx+larg*.3,y0+prof*.32,alt+1.58),(.75,.75,.1),TRAV,.03)
if VISTA=='g': casa(10.2,11.6,8.0,4.7,5)
else: casa(5.6,11,6.6,4.8,5)
# ── arredi (arrivano alla fine)
ARR=[]; reg=lambda o:(ARR.append(o),o)[1]
def lettino(x,y,rot,sch=.55):
    G=Matrix.Translation((x,y,.055))@Matrix.Rotation(rot,4,'Z'); p=[]
    for s in(-1,1): p.append(scatola('l',(s*.33,0,.3),(.05,1.95,.07),TEAK,.012)); 
    for yy in(-.85,.6):
        for s in(-1,1): p.append(scatola('l',(s*.33,yy,.14),(.05,.06,.28),TEAK,.01))
    for k in range(11): p.append(scatola('l',(0,-.93+k*.11,.33),(.7,.075,.022),TEAK,.006))
    p.append(scatola('l',(0,-.33,.40),(.62,1.24,.11),TELA,.045,seg=4)); L_=.78; cx=.3+math.cos(sch)*L_/2; p.append(scatola('l',(0,cx,.41+math.sin(sch)*L_/2),(.62,L_,.11),TELA,.045,(sch,0,0),4)); p.append(scatola('l',(0,cx-.02,.36+math.sin(sch)*L_/2),(.66,L_,.03),TEAK,.008,(sch,0,0)))
    p.append(scatola('l',(0,.3+math.cos(sch)*.62-.05,.5+math.sin(sch)*.62),(.44,.24,.1),semplice('cusc',lin('#e8795a'),.9,.05,40,.3),.05,(sch,0,0),4))
    for o in p: o.matrix_world=G@o.matrix_basis; reg(o)
lettino(-1.55,5.05,-.06); lettino(.35,5.1,.05)
def ombrellone(x,y,h=2.35,r=1.45):
    reg(tubo('pal',[(x,y,.05),(x,y,h+.12)],.026,TEAK)); reg(scatola('bas',(x,y,.09),(.5,.5,.09),TRAV,.03)); n=8; v=[(x,y,h)];f=[];m=6
    for j in range(1,m+1):
        for i in range(n*4):
            a=i/(n*4)*2*math.pi; sp_=abs(((i%4)/4)-.0 if i%4<=2 else 1-(i%4)/4); q=j/m; rr=r*q*(1-.045*sp_*2*q); v.append((x+math.cos(a)*rr,y+math.sin(a)*rr,h-.42*q**1.25-.05*sp_*q))
    K=n*4; f=[(0,1+i,1+(i+1)%K,1+(i+1)%K) for i in range(K)]; T=[(0,1+i,1+(i+1)%K) for i in range(K)]
    for j in range(m-1):
        for i in range(K): a=1+j*K+i; b=1+j*K+(i+1)%K; T+=[(a,a+K,b+K),(a,b+K,b)]
    k=len(v); 
    for i in range(K): v.append((v[1+(m-1)*K+i][0],v[1+(m-1)*K+i][1],v[1+(m-1)*K+i][2]-.13))
    for i in range(K): a=1+(m-1)*K+i; b=1+(m-1)*K+(i+1)%K; T+=[(a,k+i,k+(i+1)%K),(a,k+(i+1)%K,b)]
    o=reg(maglia('omb',v,T,TELA,smooth=True)); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.008
    for i in range(n): a=i/n*2*math.pi; reg(tubo('st',[(x,y,h-.02),(x+math.cos(a)*r*.98,y+math.sin(a)*r*.98,h-.45)],.011,TEAK,6))
ombrellone(-.62,5.75)
def vaso(x,y,s=1):
    pr=[(.0,.0),(.2,.0),(.26,.18),(.31,.42),(.3,.52),(.34,.54),(.34,.6),(.29,.6),(.27,.5),(0,.48)]; k=28; v=[(x+math.cos(a)*r*s,y+math.sin(a)*r*s,z*s+.05) for r,z in pr for a in np.linspace(0,2*math.pi,k,endpoint=False)]; f=[(j*k+i,j*k+(i+1)%k,(j+1)*k+(i+1)%k,(j+1)*k+i) for j in range(len(pr)-1) for i in range(k)]; reg(maglia('vaso',v,f,semplice('coccio',lin('#bd6b45'),.85,.2,5,.3),smooth=True)); n0=set(bpy.data.objects); cespo('pv',(x,y,.62*s+.05),.42*s,.5*s,5200,SIEPE); [reg(o) for o in set(bpy.data.objects)-n0]
vaso(-5.6,5.5,1.05); vaso(5.35,5.6,.95)
for x,y in LANTERNE:
    LA=semplice('lant',lin('#30363a'),.4,.05); LU=semplice('luce',(1,.95,.85),.4,0,**(dict(em=(1,.6,.25),emf=14) if NOTTE else {})); z0=.05 if abs(x)<ZX and y<ZY else 0
    for o in(scatola('la',(x,y,z0+.03),(.2,.2,.04),LA,.01),scatola('lu',(x,y,z0+.17),(.1,.1,.16),LU,.03),scatola('la',(x,y,z0+.36),(.21,.21,.03),LA,.01)): reg(o)
    for a in(-1,1):
        for b in(-1,1): reg(scatola('la',(x+a*.085,y+b*.085,z0+.2),(.016,.016,.3),LA,.003,seg=1))
