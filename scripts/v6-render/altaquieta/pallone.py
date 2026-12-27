# avvio: con l'uscita f/giorno.png fa in un solo turno di coda tutti i 12 fotogrammi finali (saltando quelli già pronti)
import sys, os, subprocess
if sys.argv[2].endswith('f/giorno.png') and not os.environ.get('LOTTO'):
    d=os.path.dirname(sys.argv[2])+'/'
    L=[('giorno','giorno','1000x1400','20'),('fuoco','fuoco','1000x1400','14'),('controluce','controluce','1000x1400','18')]
    L+=[('gonfia',f'g{i}','1120x1400','12','pose='+q,'cx=8') for i,q in enumerate('0.0,0.06 0.12,0.18 0.24,0.30 0.37,0.45 0.53,0.60 0.66,0.72 0.78,0.84 0.90,0.955'.split())]+[('altri','altri','1400x700','14')]
    for v,n,*r in L:
        o=d+n+'.png'
        if not os.path.exists(o): subprocess.run([sys.executable,'-I',os.path.abspath(__file__),v,o,*r],env={**os.environ,'LOTTO':'1'}); print('FATTO lotto',n,flush=True)
    sys.exit()
# ALTAQUIETA ─ la mongolfiera: involucro a 24 spicchi, bocca, cavi, bruciatore, cesta di vimini, passeggeri
# uso: pallone.py <vista> <out.png> <LxA> <campioni> [chiave=valore…]
#   vista: giorno | fuoco | controluce | gonfia (pose=0.10,0.18: due pose impilate) | altri
import sys, os; B=os.path.dirname(os.path.abspath(__file__)); exec(open(B+'/base.py').read())
VISTA,OUT,RES,SPP=sys.argv[1:5]; OPT=dict(a.split('=') for a in sys.argv[5:]); W,H=map(int,RES.split('x'))
NG,NU,NR=24,9,15; R=np.random.default_rng(5)
D=62.; INC=math.radians(9.)      # distanza e inclinazione dell'occhio (guarda dal basso)
ARA,COR,GIA,PAN,INK='#f2551c','#d8341c','#ffc22e','#fff6e6','#17324a'
# profilo: quota dalla bocca, raggio
PR=np.array([(0,1.75),(1.5,2.75),(3.4,4.1),(5.6,5.65),(8,7.05),(10.4,8.0),(12.6,8.3),(14.6,7.9),(16.3,6.75),(17.6,5.0),(18.35,3.1),(18.65,1.5),(18.72,0.02)],float)
def catmull(P,n):
    Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); o=[]
    for i in range(1,len(Q)-2):
        t=np.linspace(0,1,40,endpoint=False)[:,None]; a,b,c,d=Q[i-1:i+3]; o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    o=np.vstack(o+[P[-1:]]); l=np.r_[0,np.cumsum(np.hypot(*np.diff(o,axis=0).T))]; s=np.linspace(0,l[-1],n); return np.c_[np.interp(s,l,o[:,0]),np.interp(s,l,o[:,1])],s
def disegno(g,r):
    k=(g+r)%12
    if r==NR-1: return PAN
    if r==0: return INK
    return [ARA,ARA,ARA,COR,COR,GIA,GIA,GIA,PAN,PAN,INK,ARA][k] if OPT.get('dis','a')=='a' else ARA
def rumore(x,y,s):  # rumore liscio economico
    return np.sin(x*1.7*s+s)*np.cos(y*2.3*s+1.3)*.5+np.sin(x*3.1*s+y*2.1*s+2)*.3+np.sin(y*5.3*s-x*1.1*s)*.2
def involucro(posa=1.,dis=disegno,nt=NR*7+1):
    """posa 0 = steso e vuoto, .5 = steso e pieno d'aria, 1 = in piedi. ritorna vertici (nt, NG*NU, 3) con la bocca nell'origine"""
    prof,s=catmull(PR,nt); z,r=prof.T; r=np.maximum(r,.0)
    f=liscia(sp(posa,0,.52)); f=.10+.90*f; su=liscia(sp(posa,.5,1))
    # asse: angolo locale da steso a dritto
    mezza=r*(f if posa<1 else 1); ds=np.r_[0,np.diff(z)]
    if posa<1:
        zc=np.convolve(np.pad(mezza,(9,9),'edge'),np.ones(19)/19,'valid'); fi=np.arctan2(np.gradient(zc),np.maximum(np.gradient(z),1e-3)); fi=np.clip(fi,-1.1,1.0)
        lag=np.linspace(1.15,.86,nt)*su; lag=np.clip(np.where(su>=.999,1,lag),0,1); fi=fi*(1-lag)+math.pi/2*lag
        cx=np.cumsum(np.cos(fi)*ds); cz=np.cumsum(np.sin(fi)*ds)
    else: fi=np.full(nt,math.pi/2); cx=np.zeros(nt); cz=z.copy()
    u=np.arange(NG*NU)/(NG*NU); a=u*2*np.pi; q=(u*NG)%1; row=np.linspace(0,NR,nt); qr=row%1
    bo=.050*np.sin(np.pi*q)[None,:]**.8*np.clip(sp_(row,0,3),.15,1)[:,None]*np.clip(sp_(row,NR,NR-3),0,1)[:,None]*(.35+.65*f)
    bo=bo+.0045*np.sin(np.pi*qr)[:,None]
    molle=(1-f)+.5*(1-su)*su*2
    A,T=np.meshgrid(a,row); gr=rumore(A*6,T,1.)*.10*molle+rumore(A*11+3,T*1.3,1.7)*.055*molle+rumore(A*17,T*.55,1.3)*.004*(1+3*np.exp(-T/2.2))
    rr=r[:,None]*(1+bo+gr); X=np.cos(A+np.pi/NG)*rr; Y=np.sin(A+np.pi/NG)*rr   # X lungo la normale all'asse nel piano (x,z), Y profondità
    k=f+(1-f)*su; X=X*k; Y=Y*(1+.28*(1-k))
    # il lato basso si appoggia a terra
    P=np.stack([cx[:,None]-np.sin(fi)[:,None]*X,Y,cz[:,None]+np.cos(fi)[:,None]*X],-1)
    return P,row,q,f,su,fi
def sp_(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def tela():
    m=M('tela'); c=m.attr('col','GEOMETRY','Color'); uv=m.N('ShaderNodeUVMap'); q=m.N('ShaderNodeSeparateXYZ'); m.L(uv.outputs[0],q.inputs[0]); U,V=q.outputs[0],q.outputs[1]
    du=m.ma('ABSOLUTE',m.ma('SUBTRACT',m.ma('FRACT',m.ma('ADD',U,.5)),.5)); dv=m.ma('ABSOLUTE',m.ma('SUBTRACT',m.ma('FRACT',m.ma('ADD',V,.5)),.5))
    nas=m.ma('MAXIMUM',m.ss(du,.020,.013),m.ma('MULTIPLY',m.ss(dv,.022,.012),.75)); g=m.rum(1.1,5); f=m.rum(.35,3)
    base=m.val(c,m.ma('ADD',m.ma('MULTIPLY',g,.16),m.ma('MULTIPLY_ADD',f,.12,.90))); col=m.mix(m.ma('MULTIPLY',nas,.42),base,(.10,.05,.035))
    # grinze: sottili, tirate verso i nastri
    st=m.N('ShaderNodeCombineXYZ'); m.L(m.ma('MULTIPLY',U,2.2),st.inputs[0]); m.L(m.ma('MULTIPLY',V,9.),st.inputs[1]); gz=m.rum(1.6,5,st.outputs[0],ro=.62)
    vic=m.ss(du,.42,.0); h=m.ma('ADD',m.ma('MULTIPLY',gz,m.ma('MULTIPLY_ADD',vic,.16,.03)),m.ma('MULTIPLY',nas,.03)); m.bump(h,.7,1.)
    m.set(col=col,rough=.46,spec=.35,sheen=.15); tr=m.N('ShaderNodeBsdfTranslucent'); m.L(m.val(col,1.25),tr.inputs[0]); mx=m.N('ShaderNodeMixShader'); mx.inputs[0].default_value=.42; m.L(m.b.outputs[0],mx.inputs[1]); m.L(tr.outputs[0],mx.inputs[2]); m.L(mx.outputs[0],m.o.inputs[0]); return m.m
def vimini():
    m=M('vimini'); uv=m.N('ShaderNodeUVMap'); q=m.N('ShaderNodeSeparateXYZ'); m.L(uv.outputs[0],q.inputs[0]); U,V=q.outputs[0],q.outputs[1]
    # intreccio: file orizzontali che passano sopra e sotto i montanti
    ri=m.ma('FLOOR',m.ma('MULTIPLY',V,26)); fase=m.ma('MULTIPLY',ri,math.pi); on=m.ma('SINE',m.ma('ADD',m.ma('MULTIPLY',U,46),fase)); lv=m.ma('SINE',m.ma('MULTIPLY',m.ma('FRACT',m.ma('MULTIPLY',V,26)),math.pi)); h=m.ma('MULTIPLY',lv,m.ma('MULTIPLY_ADD',on,.45,.55))
    c=m.mix(m.rum(7,5),lin('#8a5528'),lin('#d8a261')); m.set(col=m.mix(m.ss(h,.0,.45),lin('#33190a'),c),rough=.55); m.bump(h,.8,.03); return m.m
TELA=tela(); VIM=vimini(); CUOIO=semplice('cuoio',lin('#2b1a12'),.5,.2,9,.3); ACC=semplice('acciaio',(.6,.62,.65),.22,.08,8,metal=1.); CAVO=semplice('cavo',lin('#3a3632'),.4)
def monta(posa=1.,off=(0,0,0),dis=disegno,persp=None,gente=True,scala=1.,yaw=0.):
    """costruisce tutto; persp(v) trasforma i punti (per le pose impilate in vista ortografica)"""
    ob=[]; off=Vector(off); CE=1.38; ALT=5.6/CE   # la bocca sta 5,25 m sopra la base della cesta
    P,row,q,f,su,fi=involucro(posa,dis); nt,nc,_=P.shape
    # cesta e bruciatore ruotano con la bocca: a pallone steso la cesta è coricata
    lie=math.pi/2*(1-liscia(sp(posa,.62,.97)))
    Mr=Matrix.Rotation(lie,4,'Y')
    def cesto(p):  # p: coordinate locali, base della cesta in 0
        v=Mr@(Vector((p[0],p[1],p[2]))*CE); 
        return v+Vector((0,0,math.sin(lie)*.95))
    boc=cesto((0,0,ALT)); boc.z=max(boc.z,1.0 if posa<1 else 0)
    P=P+np.array(boc)
    P[...,2]=np.maximum(P[...,2],.02+.0*P[...,2])
    def fine(v):
        v=np.asarray(v,float).reshape(-1,3).copy()
        if yaw: c,s=math.cos(yaw),math.sin(yaw); v[:,:2]=np.c_[v[:,0]*c-v[:,1]*s,v[:,0]*s+v[:,1]*c]
        v=v*scala
        if persp: v=persp(v)
        return v+np.array(off)
    i=np.arange(nt-1)[:,None]*nc+np.arange(nc)[None,:]; j=np.arange(nt-1)[:,None]*nc+((np.arange(nc)+1)%nc)[None,:]; F=np.stack([i,j,j+nc,i+nc],-1).reshape(-1,4)
    g=np.tile(np.arange(nc)//NU,nt-1); rr=np.repeat(np.minimum((row[:-1]+1e-4).astype(int),NR-1),nc); u0=np.tile(np.arange(nc)/NU,nt-1); v0=np.repeat(row[:-1],nc); v1=np.repeat(row[1:],nc); d=1/NU
    UV=np.stack([np.c_[u0,v0],np.c_[u0+d,v0],np.c_[u0+d,v1],np.c_[u0,v1]],1)
    o=maglia('involucro',fine(P),F,TELA,True,UV); T={}
    cols=np.array([(*T.setdefault((a,b),lin(dis(a,b))),1) for a,b in zip(g,rr)],'f4'); at=o.data.color_attributes.new('col','FLOAT_COLOR','CORNER'); at.data.foreach_set('color',np.repeat(cols,4,0).ravel())
    # gonnellino sotto la bocca
    b0=P[0]; n=nc; k=5; c0=np.array(cesto((0,0,ALT-1.25))) if posa>=1 else None
    if posa>=.9:
        G=[]; 
        for h in range(k+1): t=h/k; c=np.array(boc)*(1-t)+np.array(cesto((0,0,ALT-.62)))*t; G.append(c+(b0-np.array(boc))*(1-.42*t+.05*np.sin(np.pi*q*1)[:,None]*t))
        G=np.array(G); i=np.arange(k)[:,None]*n+np.arange(n)[None,:]; j=np.arange(k)[:,None]*n+((np.arange(n)+1)%n)[None,:]; F=np.stack([i,j,j+n,i+n],-1).reshape(-1,4); o=maglia('gonna',fine(G),F,TELA,True,np.full((len(F)*4,2),.5)); at=o.data.color_attributes.new('col','FLOAT_COLOR','CORNER'); at.data.foreach_set('color',np.tile((*lin(COR),1),(len(F)*4,1)).astype('f4').ravel())
    def tb(p,r,m,seg=8): return tubo('t',[tuple(x) for x in fine([tuple(x) for x in p])],r*scala*(CE if r>.02 else 1),m,seg)
    # cavi
    ang=[(sx*.62,sy*.62,2.62) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]
    for g in range(NG):
        a=(g+.5)/NG*2*np.pi; p=P[0,g*NU]; dd=p-np.array(boc); loc=min(ang,key=lambda c:(c[0]*3-(dd[0] if posa>=.9 else dd[2]))**2+(c[1]*3-dd[1])**2); tb([p,cesto(loc)],.012 if posa>=1 else .014,CAVO,4)
    # telaio, pali, bruciatori
    c4=ang+[ang[0]]; tb([cesto(c) for c in c4],.035,ACC); 
    for (sx,sy) in((-1,-1),(1,-1),(1,1),(-1,1)): tb([cesto((sx*(.86-.24*t+.05*math.sin(t*math.pi)),sy*(.6+.02*t),1.05+1.57*t)) for t in np.linspace(0,1,7)],.052,CUOIO)
    for sx in(-.2,.2):
        for h in range(7): tb([cesto((sx+.15*math.cos(t),.15*math.sin(t),2.62+.075*h)) for t in np.linspace(0,2*math.pi,15)],.022,ACC,4)
        tb([cesto((sx,0,2.35)),cesto((sx,0,2.62))],.10,ACC)
    # cesta: guscio con angoli tondi
    ns=48; an=np.linspace(0,2*np.pi,ns,endpoint=False); e=.42; bx=np.sign(np.cos(an))*np.abs(np.cos(an))**e; by=np.sign(np.sin(an))*np.abs(np.sin(an))**e; V=[]; HH=[0,.06,.25,.6,.95,1.1]; LA=[.93,.97,.985,.985,1.,1.01]
    for h,l in zip(HH,LA): V+=[cesto((x*.95*l,y*.70*l,h)) for x,y in zip(bx,by)]
    pe=np.r_[0,np.cumsum(np.hypot(np.diff(np.r_[bx,bx[0]])*.95,np.diff(np.r_[by,by[0]])*.7))]; i=np.arange(len(HH)-1)[:,None]*ns+np.arange(ns)[None,:]; j=np.arange(len(HH)-1)[:,None]*ns+((np.arange(ns)+1)%ns)[None,:]; F=np.stack([i,j,j+ns,i+ns],-1).reshape(-1,4)
    UV=[]; 
    for h in range(len(HH)-1):
        for s in range(ns): UV+=[(pe[s],HH[h]),(pe[s+1],HH[h]),(pe[s+1],HH[h+1]),(pe[s],HH[h+1])]
    maglia('cesta',fine([tuple(v) for v in V]),F,VIM,True,UV); maglia('fondo',fine([tuple(v) for v in V[ns*2:ns*3]]),np.array([[0,s,s+1] for s in range(1,ns-1)]),CUOIO)
    an2=list(range(ns))+[0]; tb([cesto((bx[s]*.965,by[s]*.715,1.11)) for s in an2],.062,CUOIO); tb([cesto((bx[s]*.90,by[s]*.665,.03)) for s in an2],.05,CUOIO)
    if gente and posa>=1:
        for x,y,h,c,k in((-.5,-.25,1.72,'#e8eef2','#3a2417'),(.08,-.3,1.66,'#1f5f73','#b98a4a'),(.52,-.18,1.8,'#c9402a','#241812')):
            ab=semplice('ab',lin(c),.8); pel=semplice('pel',lin('#c98d6a'),.5); cap=semplice('cap',lin(k),.7)
            for pos,sc3,m in(((x,y,h-.5),(.2,.13,.36),ab),((x,y,h-.12),(.085,.095,.115),pel),((x,y+.02,h-.075),(.095,.105,.095),cap)):
                bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=16,v_segments=10,radius=1); me=bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.materials.append(m); vv=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',vv); vv=fine((vv.reshape(-1,3)*np.array(sc3)+np.array(pos))*CE); me.vertices.foreach_set('co',vv.ravel()); me.update(); ob_=bpy.data.objects.new('p',me); sc.collection.objects.link(ob_)
    return Vector(fine([tuple(cesto((0,0,ALT+3.2)))])[0]),Vector(fine([tuple(cesto((0,0,3.5)))])[0])
# ── luce
def mondo(su,oriz,giu,forza,sole=None):
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; t=w.node_tree; bg=t.nodes['Background']; tc=t.nodes.new('ShaderNodeTexCoord'); se=t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(tc.outputs['Generated'],se.inputs[0]); mr=t.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1; t.links.new(se.outputs[2],mr.inputs[0]); cr=t.nodes.new('ShaderNodeValToRGB'); t.links.new(mr.outputs[0],cr.inputs[0]); e=cr.color_ramp.elements; e[0].color=(*giu,1); e[0].position=.40; e[1].color=(*su,1); e[1].position=.95; x=e.new(.53); x.color=(*oriz,1); t.links.new(cr.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=forza
def sole(da,en,col,ang):
    l=bpy.data.lights.new('s','SUN'); o=bpy.data.objects.new('s',l); sc.collection.objects.link(o); o.rotation_euler=(-Vector(da)).to_track_quat('-Z','Y').to_euler(); l.energy=en; l.color=col; l.angle=ang
def punto(p,en,col,r):
    l=bpy.data.lights.new('f','POINT'); o=bpy.data.objects.new('f',l); sc.collection.objects.link(o); o.location=p; l.energy=en; l.color=col; l.shadow_soft_size=r
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=int(SPP); cy.use_denoising=True; cy.max_bounces=5; cy.diffuse_bounces=3; cy.transmission_bounces=4; cy.glossy_bounces=2; cy.transparent_max_bounces=4; cy.sample_clamp_indirect=6
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
C=Vector((0,0,12.35)); occhio=C+Vector((0,-math.cos(INC),-math.sin(INC)))*D; co.rotation_euler=(C-occhio).to_track_quat('-Z','Y').to_euler(); co.location=occhio; cam.clip_end=500
def giorno(): mondo((.55,.68,.85),(.98,.95,.92),(.62,.58,.50),1.08); sole((-5,-7,5.),2.5,(1,.95,.88),.35)
if VISTA in('giorno','fuoco','controluce'):
    cam.type='PERSP'; alto=25.6; cam.lens_unit='FOV'; cam.sensor_fit='VERTICAL'; cam.angle=2*math.atan(alto/2/D)
    den,bru=monta(1.,yaw=float(OPT.get('yaw',0)))
    if VISTA=='giorno': giorno()
    if VISTA=='controluce': mondo((.40,.52,.74),(1.0,.70,.46),(.42,.27,.20),.62); sole((-6,8,2.6),9.5,(1,.66,.34),.06); sole((-7,-3,3),.9,(1,.8,.6),.4)
    if VISTA=='fuoco': mondo((0,0,0),(0,0,0),(0,0,0),0); punto(den,2100,(1,.50,.17),1.0); punto(den+Vector((0,0,4)),2300,(1,.44,.13),1.6); punto(bru+Vector((0,-.1,.4)),260,(1,.55,.2),.3)
if VISTA=='gonfia':
    pose=[float(x) for x in OPT['pose'].split(',')]; giorno(); cam.type='ORTHO'; cam.ortho_scale=max(W,H)/H*25.6*len(pose) if H>=W else 25.6*len(pose)*W/H
    up=co.rotation_euler.to_matrix()@Vector((0,1,0)); fw=(C-occhio).normalized(); rg=co.rotation_euler.to_matrix()@Vector((1,0,0)); E=np.array(occhio); f_,u_,r_=map(np.array,(fw,up,rg))
    def persp(v):
        w=v-E; d=w@f_; k=D/d; return E+f_*d[:,None]+u_*((w@u_)*k)[:,None]+r_*((w@r_)*k)[:,None]
    cx=float(OPT.get('cx',0))
    for n,p in enumerate(pose): monta(p,off=up*(25.6*((len(pose)-1)/2-n))+rg*(-cx),persp=persp)
if VISTA=='altri':
    giorno(); cam.type='ORTHO'; cam.sensor_fit='HORIZONTAL'; cam.ortho_scale=25.6*W/H*1.1; rg=co.rotation_euler.to_matrix()@Vector((1,0,0)); TEA,LAT,ROS,SAB='#1c6f7c','#f7efe0','#d5402c','#f4b53a'
    d1=lambda g,r: TEA if g%4<2 else LAT
    d2=lambda g,r: [SAB,SAB,ROS,LAT,ROS,SAB,SAB,SAB][max(0,min(7,r-3-(abs(g%4-2))))] if r>0 else ROS
    d3=lambda g,r: (LAT if (r>8 or r<3) else ('#e8742a' if (g+r)%2 else '#f7efe0'))
    for n,d in enumerate((d1,d2,d3)): monta(1.,off=rg*((n-1)*18.4),dis=d,yaw=.5*n)
t0=time.time(); sc.render.filepath=OUT; bpy.ops.render.render(write_still=True); print('FATTO',OUT,round(time.time()-t0,1),'s')
