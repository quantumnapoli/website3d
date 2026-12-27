# ── cantiere: terra che si scava, ferro, cemento, rivestimento, lastre, acqua
ZB=-5.2 if VISTA=='g' else -8.5
gx=np.arange(-LX-1,LX+1.01,.065); gy=np.unique(np.r_[np.arange(0,5.001,.06),np.linspace(5,11,24)]); GX,GY=np.meshgrid(gx,gy,indexing='ij'); nx,ny=GX.shape
nn=lambda x,y,z,s: np.array([mn.fractal(Vector((a*s,b*s,z)),.8,2.,4) for a,b in zip(np.ravel(x),np.ravel(y))]).reshape(np.shape(x))
NG=nn(GX,GY,0,2.3); NB=nn(GX,GY,5,.9)
pit=(np.abs(GX+NB*.0)<X0+SP+.34+.1*NB)&(GY<Y1+SP+.34+.1*NB); vasca=(np.abs(GX)<X0+SP-.01)&(GY<Y1+SP-.01)
bersaglio=fondo(np.clip(GX,-X0,X0))-SP-MAG-.02
IDX=np.arange(nx*ny).reshape(nx,ny); Ftop=np.stack([IDX[:-1,:-1],IDX[1:,:-1],IDX[1:,1:],IDX[:-1,1:]],-1).reshape(-1,4)
NZ=100; FI=np.arange(nx*(NZ+1)).reshape(nx,NZ+1); Ffr=np.stack([FI[:-1,:-1],FI[1:,:-1],FI[1:,1:],FI[:-1,1:]],-1).reshape(-1,4)+nx*ny
zz=np.linspace(0,1,NZ+1); XF=np.repeat(gx[:,None],NZ+1,1)
def quota(t):
    s=sp(t,.055,.275); xf=-5.6+12.2*s; a=np.clip((xf-GX-NG*.35)/1.5,0,1); a=a*a*(3-2*a); h=bersaglio*a*pit; h=np.where(pit,h+NG*.05*a,h)
    ri=sp(t,.565,.625); an=pit&~vasca; h=np.where(an,h*(1-np.clip(ri*1.0+0*GX,0,1))-.05*ri,h)
    sbanco=sp(t,.60,.66)*13-6.5; zona=(np.abs(GX)<ZX)&(GY<ZY)&~vasca&(GX<sbanco); h=np.where(zona&(h>-.06),-.05,h); return h,xf,sbanco
def superfici(t):
    h,xf,sb=quota(t); v1=np.stack([GX,GY,h-.002],-1).reshape(-1,3); hf=h[:,0]; Z=np.minimum(ZB+(0-ZB)*zz[None],hf[:,None]); k=nn(XF,Z,2,1.6)*.035+nn(XF,Z,8,6)*.014; 
    Y=-np.abs(k)-.004; Y[:,-1]=0; v2=np.stack([XF,Y,Z],-1).reshape(-1,3); return np.r_[v1,v2],h,xf,sb
FF=np.r_[Ftop,Ffr]; v,_,_,_=superfici(0); SUOLO=maglia('suolo',v,FF,TERRA,smooth=True)
# prato verde scuro sotto i fili
bt=TERRA.node_tree; 
def verde_sotto():
    N=bt.nodes.new; L=bt.links.new; b=bt.nodes['Principled BSDF']; vec=b.inputs['Base Color'].links[0].from_socket; g=N('ShaderNodeNewGeometry'); s=N('ShaderNodeSeparateXYZ'); L(g.outputs['Position'],s.inputs[0]); r=N('ShaderNodeMapRange'); r.inputs[1].default_value=-.03; r.inputs[2].default_value=-.008; L(s.outputs[2],r.inputs[0]); m=N('ShaderNodeMix'); m.data_type='RGBA'; L(r.outputs[0],m.inputs[0]); L(vec,m.inputs[6]); m.inputs[7].default_value=(*lin('#4f6b2a'),1); L(m.outputs[2],b.inputs['Base Color'])
verde_sotto()
# sassi veri che sporgono dal taglio
nS=300; SX=R.uniform(-LX,LX,nS); SZ=-.35-R.random(nS)**.75*4.4 if VISTA=='g' else -.35-R.random(nS)**.75*7.4; SR=(.02+.12*R.random(nS)**2.2)*(1+.6*(SZ<-2))
SASC=pietra('ciot',lin('#d3c7b0'),lin('#8e8375')); SAS=[]
fuorib=lambda x,z: not(abs(x)<X0+SP+.5 and z>fondo(np.clip(x,-X0,X0))-SP-MAG-.12)
ok=np.array([fuorib(a,b) for a,b in zip(SX,SZ)]); sassi('sassi',np.c_[SX,np.full(nS,-.0),SZ][ok],np.c_[SR*R.uniform(1.1,1.9,nS),SR*1.1,SR*R.uniform(.7,1.1,nS)][ok],SASC,.22)
i=~ok; SASDENTRO=np.c_[SX,np.zeros(nS),SZ][i]; SDO=sassi('sassi2',SASDENTRO,np.c_[SR*1.5,SR*1.1,SR][i],SASC,.22); SDV=np.zeros(len(SDO.data.vertices)*3,'f4'); SDO.data.vertices.foreach_get('co',SDV); SDV=SDV.reshape(-1,3); nv=len(SDV)//len(SASDENTRO); fS=np.zeros(len(SDO.data.polygons)*3,'i4'); SDO.data.loops.foreach_get('vertex_index',fS); fS=fS.reshape(-1,3); nf_=len(fS)//len(SASDENTRO)
# ── prismi con sezione qualsiasi (lungo y)
def prisma(pts,y0,y1):
    k=len(pts); v=[(x,y0,z) for x,z in pts]+[(x,y1,z) for x,z in pts]; return v,[tuple(range(k)),tuple(range(2*k-1,k-1,-1))]+[(i,i+k,(i+1)%k+k,(i+1)%k) for i in range(k)]
def poly(n,mat):
    me=bpy.data.meshes.new(n); me.materials.append(mat); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); return o
def riempi(o,pezzi):
    m=o.data.materials[0]; bm=bmesh.new()
    for v,f in pezzi:
        q=[bm.verts.new(p) for p in v]
        for a in f: bm.faces.new([q[i] for i in a])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new(o.name); bm.to_mesh(me); bm.free(); me.materials.append(m); old=o.data; o.data=me; bpy.data.meshes.remove(old)
def profilo(x0,x1,dz=0): xs=[x0]+[x for x in px if x0<x<x1]+[x1]; return [(float(x),float(fondo(x))+dz) for x in xs]
def nastro(x0,x1,a,b): return profilo(x0,x1,a)+profilo(x0,x1,b)[::-1]
O_GH=poly('ghiaia',GHIA); O_MA=poly('magrone',MAGR); O_CE=poly('cem',CEM)
E=SP
def fondazioni(t):
    g=sp(t,.28,.335); m=sp(t,.31,.36); e=X0+SP+.12; ext=lambda x1,a,b:[(-e,fondo(-X0)+a)]+profilo(-X0,min(x1,X0),a)+([(x1,fondo(X0)+a)] if x1>X0 else [])+([(x1,fondo(X0)+b)] if x1>X0 else [])+profilo(-X0,min(x1,X0),b)[::-1]+[(-e,fondo(-X0)+b)]
    O_GH.hide_render=g<=0; O_MA.hide_render=m<=0
    if g>0: riempi(O_GH,[prisma(ext(-X0+.05+(e+X0-.05)*g,-SP-MAG,-SP-.055),.0,Y1+SP+.1)])
    if m>0: riempi(O_MA,[prisma(ext(-X0+.05+(e+X0-.05)*m,-SP-.055,-SP),.001,Y1+SP+.1)])
    c=sp(t,.46,.515); O_CE.hide_render=c<=0
    if c>0:
        x1=-X0-SP+(2*X0+2*SP)*c; P=[prisma([(-X0-SP,fondo(-X0)-SP),(-X0,fondo(-X0)-SP)]+[(-X0,fondo(-X0)-.012),(-X0-SP,fondo(-X0)-.012)],.002,Y1+SP)]
        if x1>-X0+.02: P.append(prisma(nastro(-X0,min(x1,X0),-SP,-.012),.002,Y1+SP))
        if x1>X0+.01: P.append(prisma([(X0,fondo(X0)-SP),(x1,fondo(X0)-SP),(x1,fondo(X0)-.012),(X0,fondo(X0)-.012)],.002,Y1+SP))
        s=sp(t,.51,.575); 
        if s>0:
            top=lambda f:f+(-.0-f)*s
            for a,b in((-X0-SP,-X0-.012),(X0+.012,X0+SP)): zf=float(fondo(np.clip(a,-X0,X0)))-.012; P.append(prisma([(a,zf),(b,zf),(b,top(zf)),(a,top(zf))],.002,Y1+SP))
            zt=top(-2.05); pr=profilo(-X0,X0,-.012); up=[(x,max(z,min(0,zt)) ) for x,z in pr]
            if zt>-2.03: 
                xs=[p for p in pr if p[1]<zt]
                # parete di fondo: sale tutta insieme, in piano
                xx=np.linspace(-X0,X0,161); seg=[x for x in xx if fondo(x)-.012<zt-.001]
                if len(seg)>1: P.append(prisma([(seg[0],zt),(seg[-1],zt)]+[(x,z) for x,z in profilo(seg[0],seg[-1],-.012)][::-1],Y1+.012,Y1+SP))
        riempi(O_CE,P)
# ── ferro
def ferri():
    S=[]; r=.013; a=.09; xs=np.arange(-X0-SP/2,X0+SP/2+.01,.2)
    for dz in(-SP+.07,-.07):
        for y in np.arange(.02,Y1+SP/2,.2): p=[(x,fondo(np.clip(x,-X0,X0))+dz) for x in np.arange(-X0-SP/2,X0+SP/2+.01,.1)]; S+=[('x',(p[i][0],y,p[i][1]),(p[i+1][0],y,p[i+1][1])) for i in range(len(p)-1)]
        for x in xs: z=float(fondo(np.clip(x,-X0,X0)))+dz; S.append(('x',(x,.0,z),(x,Y1+SP/2,z)))
    for q in(.07,SP-.07):
        for s in(-1,1):
            X=s*(X0+q); zf=float(fondo(s*X0))-SP+.07
            for y in np.arange(.02,Y1+q,.2): S.append(('z',(X,y,zf),(X,y,-.06)))
            for z in np.arange(zf+.2,-.05,.2): S.append(('z',(X,.0,z),(X,Y1+q,z)))
        for x in xs: S.append(('z',(x,Y1+q,float(fondo(np.clip(x,-X0,X0)))-SP+.07),(x,Y1+q,-.06)))
        for z in np.arange(-2.2,-.05,.2):
            v=[x for x in np.arange(-X0,X0+.01,.1) if fondo(x)-SP<z]
            if len(v)>1: S.append(('z',(v[0],Y1+q,z),(v[-1],Y1+q,z)))
    return S,r
FE,fr_=ferri(); TF=[s[0] for s in FE]; FA=np.array([s[1] for s in FE],'f8'); FB=np.array([s[2] for s in FE],'f8'); O_FE=maglia('ferri',np.zeros((3,3)),[[0,1,2]],FERRO,smooth=True)
def ferro(t):
    s=sp(t,.355,.42); z=sp(t,.40,.462); O_FE.hide_render=s<=0 or t>.60
    if O_FE.hide_render: return
    isx=np.array([k=='x' for k in TF]); A=FA.copy(); Bb=FB.copy(); xl=-4.4+8.9*s; zl=-2.4+2.4*z; ax=isx&(np.minimum(A[:,0],Bb[:,0])<xl); az=~isx&(np.minimum(A[:,2],Bb[:,2])<zl)&(z>0); Bb[~isx,2]=np.minimum(Bb[~isx,2],np.maximum(zl,A[~isx,2])); k=ax|az; A=A[k];Bb=Bb[k]; d=Bb-A; ln=np.linalg.norm(d,axis=1); g=ln>1e-4; A=A[g];Bb=Bb[g];d=d[g]/ln[g][:,None]; u=np.cross(d,[.3,.5,.81]); u/=np.linalg.norm(u,axis=1)[:,None]; w_=np.cross(d,u); n=6; an=np.arange(n)/n*2*np.pi; ri=(np.cos(an)[None,:,None]*u[:,None]+np.sin(an)[None,:,None]*w_[:,None])*fr_; v=np.concatenate([A[:,None]+ri,Bb[:,None]+ri],1); m=len(A); f=[]; b=np.arange(m)[:,None]*2*n
    for i in range(n): j=(i+1)%n; f+=[b+[i,j,n+j],b+[i,n+j,n+i]]
    rimaglia(O_FE,v.reshape(-1,3),np.concatenate(f,0))
# ── rivestimento interno: fondo+gradini, tre pareti (uv in metri)
def interno():
    V=[];F=[];U=[]
    def q(p,uv): b=len(V); V.extend(p); U.extend(uv); F.append((b,b+1,b+2,b+3))
    d=0
    for i in range(len(PR)-1):
        (a,za),(b,zb)=PR[i],PR[i+1]; l=math.hypot(b-a,zb-za); q([(a,0,za),(b,0,zb),(b,Y1,zb),(a,Y1,za)],[(d,0),(d+l,0),(d+l,Y1),(d,Y1)]); d+=l
    for s in(-1,1): z=float(fondo(s*X0)); p=[(s*X0,0,z),(s*X0,Y1,z),(s*X0,Y1,.0),(s*X0,0,.0)]; q(p,[(y,zz_) for _,y,zz_ in p])
    xs=sorted(set([p[0] for p in PR]))
    for a,b in zip(xs[:-1],xs[1:]):
        za=float(fondo(a+2e-5)); zb_=float(fondo(b)) if abs(b-a)<.5 or True else 0; zb_=[z for x,z in PR if x==b][0]; p=[(a,Y1,za),(b,Y1,zb_),(b,Y1,0),(a,Y1,0)]; q(p,[(x,z) for x,_,z in p])
    o=maglia('interno',V,F,RIVM,uv=U); return o
O_RI=interno(); 
def bordo_taglio():   # filo del rivestimento visto nel taglio
    o=poly('filo',semplice('malta',lin('#e9ecea'),.7,.05)); P=[prisma(nastro(-X0,X0,-.012,-.001),-.002,.02)]; 
    for s in(-1,1): a,b=sorted((s*X0,s*(X0+.012))); P.append(prisma([(a,float(fondo(s*X0))),(b,float(fondo(s*X0))),(b,0),(a,0)],-.002,.02))
    riempi(o,P); return o
O_FI=bordo_taglio()
# fari
FARI=[]; 
for x,z in((-1.2,-.62),(1.0,-.62),(3.1,-.75)):
    for r,d,m in((.13,.02,semplice('inox',lin('#d5dade'),.25,.02,metal=.9)),(.1,.03,semplice('lente',(.9,.97,1),.15,0,**(dict(em=(.75,.95,1),emf=30) if NOTTE else {})))):
        bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=36,radius1=r,radius2=r*.94,depth=d); me=bpy.data.meshes.new('faro'); bm.to_mesh(me); bm.free(); me.materials.append(m); o=bpy.data.objects.new('faro',me); o.location=(x,Y1-d/2,z); o.rotation_euler=(math.pi/2,0,0); sc.collection.objects.link(o); FARI.append(o)
# ── lastre: bordo e lastricato, posate una dopo l'altra da sinistra
LASTRE=[]
def lastricato():
    g=.008; bw=.4; q=[]
    for s in(-1,1):
        for i in range(4): l=Y1/4; q.append((s*(X0-.03+bw/2),i*l+l/2,bw,l))
    n=11; l=(2*X0+2*bw-.06)/n
    for i in range(n): q.append((-X0-bw+.03+l*(i+.5),Y1-.03+bw/2,l,bw))
    a0=X0+bw-.03
    for s in(-1,1):
        for r,yy in enumerate(np.arange(0,ZY-.01,.62)):
            c=[.92,ZX-a0-.92] if r%2 else [ZX-a0-.92,.92]; x=a0
            for l in c: q.append((s*(x+l/2),yy+.31,l,.62)); x+=l
    y=Y1+bw-.03
    for r,yy in enumerate(np.arange(y,ZY-.05,(ZY-y)/4)):
        x=-a0-(0 if r%2 else .0); k=0
        while x<a0-.01: l=min(1.13 if not(r%2 and k==0) else .56,a0-x); q.append((x+l/2,yy+(ZY-y)/8,l,(ZY-y)/4)); x+=l; k+=1
    for x,yc,l,h in q: o=scatola('lastra',(x,yc,.012),(l-g,h-g,.05),TRAV,.006); LASTRE.append((o,x+yc*.35+R.uniform(-.2,.2)))
lastricato(); XM=max(a for _,a in LASTRE); Xm=min(a for _,a in LASTRE)
sotto=scatola('letto',(0,ZY/2,-.032),(1,1,.03),semplice('sabbione',lin('#cbbd9f'),.95,.2,20,.6),0); sotto.hide_render=True
# ── acqua
def acqua_maglia(l):
    n=2; e=.01; top=l; xs=np.linspace(-X0-e,X0+e,3); P=[(-X0-e,PR[0][1]-e)]+[(x,z-e) for x,z in PR]+[(X0+e,PR[-1][1]-e),(X0+e,top),(-X0-e,top)]
    # taglia il profilo sotto il livello
    out=[]; k=len(P)
    for i in range(k):
        a,b=P[i],P[(i+1)%k]
        if a[1]<=top: out.append(a)
        if (a[1]-top)*(b[1]-top)<0: u=(top-a[1])/(b[1]-a[1]); out.append((a[0]+(b[0]-a[0])*u,top))
    return prisma([p for i,p in enumerate(out) if i==0 or math.dist(p,out[i-1])>1e-6],-.0035,Y1+e)
O_AC=poly('acqua',ACQUA)
# ── picchetti e cordino
PIC=[]; CO=semplice('corda',lin('#f25f3a'),.7,.02)
an=[(-4.35,.12),(4.35,.12),(4.35,3.95),(-4.35,3.95)]
for x,y in an: PIC.append(scatola('pic',(x,y,.2),(.05,.05,.5),TEAK,.008))
for a,b in zip(an,an[1:]+an[:1]): PIC.append(tubo('corda',[(*a,.36),((a[0]+b[0])/2,(a[1]+b[1])/2,.345),(*b,.36)],.011,CO,6))
exec(open(B+'/scavatore.py').read())
def stato(t):
    global GR_OB
    v,h,xf,sb=superfici(t); rimaglia(SUOLO,v,FF)
    # erba ancora viva
    P=GR[0]; dig=(np.abs(P[:,0])<X0+SP+.46)&(P[:,1]<Y1+SP+.46)&(P[:,0]<xf-.15); via=dig|(P[:,0]<sb)
    if GR_OB: me=GR_OB.data; bpy.data.objects.remove(GR_OB); bpy.data.meshes.remove(me); GR_OB=None
    if (~via).any(): GR_OB=prato('prato2',tuple(a[~via] for a in GR))
    hh=np.interp(SASDENTRO[:,0],gx,h[:,0]); vis=SASDENTRO[:,2]<hh-.05; SDO.hide_render=not bool(vis.any()); vv=SDV.reshape(len(vis),nv,3).copy(); vv[~vis]=(0,3,-4); SDO.data.vertices.foreach_set('co',vv.astype('f4').ravel()); SDO.data.update()
    fondazioni(t); ferro(t); po=-4.7+9.6*sp(t,.60,.735); O_RI['posa']=float(po); O_RI.hide_render=t<.585; O_FI.hide_render=t<.60
    for o in FARI: o.hide_render=t<.72
    s=sp(t,.66,.815); fr=Xm-1.2+(XM-Xm+2.3)*s
    for o,x in LASTRE: k=min(1,max(0,(fr-x)/.9)); o.hide_render=bool(k<=0); o.location.z=.012+.22*(1-liscia(k))
    for o in ARR: o.hide_render=t<.83
    k=sp(t,.835,.985); l=-2.0+(ACQ+2.0)*(k**.8 if k<1 else 1); O_AC.hide_render=k<=0
    if k>0: riempi(O_AC,[acqua_maglia(l)])
    for o in(O_RI,O_AC): o['tempo']=t*9.; o['livello']=float(l if k>0 else -9); o['caus']=.16 if NOTTE else .95*min(1,k*3); o.update_tag()
    for o in PIC: o.hide_render=t>.07
    macchina(t)
