# VELMARA, la lavorazione in un'unica ripresa: grana d'oro → fusione → colata → fede grezza → lucidatura → castone → pietra.
# uso: film.py <g|p> <LxA> <campioni> <cartella> <fotogrammi, separati da virgola>   (NF fotogrammi, 0…NF-1)
import sys,os; exec(open(os.path.dirname(os.path.abspath(__file__))+'/lib.py').read())
FORM,RES,SPP,OUT,FR=sys.argv[1:6]; W,H=map(int,RES.split('x')); NF=64 if FORM=='g' else 48; random.seed(7); rnd=np.random.default_rng(7)
motore(W,H,int(SPP),False,10,.07); sc.cycles.sample_clamp_indirect=4
ZPV=RI+.155; L=2.75; ZR=ZPV+L; W0=.30       # perno, distanza anello-perno, quota della fusione
# --- fondale unico: piano e parete raccordati
PV=[];n=26
prof=[(-30,0),(9,0)]+[(9+7*math.sin(a),7-7*math.cos(a)) for a in np.linspace(0,pi/2,n)[1:]]+[(16,60)]
for x in (-60,60):
    for y,z in prof: PV.append((x,y,z))
k=len(prof); mf,tf,pf=nodi('fondale'); FO=mesh('fondale',PV,[(i,i+1,k+i+1,k+i) for i in range(k-1)],mf,None,80)
pf.inputs['Roughness'].default_value=.62; pf.inputs['Specular IOR Level'].default_value=.25
fn=noise(tf,1.3,6); fb=N(tf,'ShaderNodeBump'); fb.inputs['Strength'].default_value=.06; fb.inputs['Distance'].default_value=.1; f2=noise(tf,60,2); tf.links.new(f2.outputs[0],fb.inputs['Height']); tf.links.new(fb.outputs[0],pf.inputs['Normal'])
SCURO=np.array(lin('#20463e')[:3]); CHIARO=np.array(lin('#adb7b0')[:3])
# --- metallo caldo: temperatura per vertice (T), lucidatura per vertice (L)
def caldo(n,liquido=False):
    m,t,p=nodi(n); p.inputs['Metallic'].default_value=1; aT=N(t,'ShaderNodeAttribute',attribute_name='T'); aL=N(t,'ShaderNodeAttribute',attribute_name='L')
    ns=noise(t,2.3 if liquido else 5,4); nn=rampa(t,ns.outputs[0],.36,.62,.60 if liquido else .85,1.06); mu=N(t,'ShaderNodeMath',operation='MULTIPLY'); t.links.new(aT.outputs['Fac'],mu.inputs[0]); t.links.new(nn,mu.inputs[1])
    r=N(t,'ShaderNodeValToRGB'); e=r.color_ramp; e.elements[0].position=.12; e.elements[0].color=(0,0,0,1); e.elements[1].position=1.; e.elements[1].color=(1,.50,.10,1)
    for q,c in ((.35,(.10,.004,0,1)),(.58,(.42,.035,.002,1)),(.80,(1,.20,.015,1))): x=e.elements.new(q); x.color=c
    t.links.new(mu.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],p.inputs['Emission Color']); st=N(t,'ShaderNodeMath',operation='POWER'); st.inputs[1].default_value=2.2; t.links.new(mu.outputs[0],st.inputs[0]); s2=N(t,'ShaderNodeMath',operation='MULTIPLY'); s2.inputs[1].default_value=2.1; t.links.new(st.outputs[0],s2.inputs[0]); t.links.new(s2.outputs[0],p.inputs['Emission Strength'])
    # superficie: grezza e ossidata → specchio
    cm=N(t,'ShaderNodeMix',data_type='RGBA'); g2=noise(t,9,6); cr=N(t,'ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.35; cr.color_ramp.elements[0].color=(.42,.20,.075,1); cr.color_ramp.elements[1].position=.7; cr.color_ramp.elements[1].color=(.86,.50,.20,1); t.links.new(g2.outputs[0],cr.inputs[0]); t.links.new(aL.outputs['Fac'],cm.inputs['Factor']); t.links.new(cr.outputs[0],cm.inputs['A']); cm.inputs['B'].default_value=(*METALLI['giallo'],1); t.links.new(cm.outputs['Result'],p.inputs['Base Color'])
    g3=noise(t,14,6); ro=N(t,'ShaderNodeMix'); t.links.new(aL.outputs['Fac'],ro.inputs['Factor']); t.links.new(rampa(t,g3.outputs[0],.3,.7,.28,.62),ro.inputs['A']); ro.inputs['B'].default_value=.06; t.links.new(ro.outputs['Result'],p.inputs['Roughness'])
    b=N(t,'ShaderNodeBump'); b.inputs['Distance'].default_value=.03; iv=rampa(t,aL.outputs['Fac'],0,1,.12 if liquido else .6,.0); t.links.new(iv,b.inputs['Strength']); t.links.new(g3.outputs[0],b.inputs['Height']); t.links.new(b.outputs[0],p.inputs['Normal']); return m
CALDO=caldo('caldo'); GRANA=caldo('grana')
for n_ in GRANA.node_tree.nodes:
    if n_.type=='VALTORGB' and len(n_.color_ramp.elements)==5: n_.color_ramp.elements[2].color=(.55,.10,.006,1); n_.color_ramp.elements[3].color=(1,.36,.045,1)
LIQ=caldo('liquido',True)
def attr(o,n,v):
    me=o.data; a=me.attributes.get(n) or me.attributes.new(n,'FLOAT','POINT'); a.data.foreach_set('value',np.broadcast_to(np.asarray(v,'f4'),(len(me.vertices),)).copy())
# --- crogiolo
RC,HC=1.62,2.35
def becco(r,a,z):  # il becco spinge in fuori il bordo verso +x
    return r+.34*math.exp(-(((a+pi)%(2*pi)-pi)/.30)**2)*ss(z,HC-.85,HC)
def tornito(n,prof,mat,par,becco_=True,seg=160):
    o=rivolta(n,prof,mat,par,seg,50)
    if becco_:
        for v in o.data.vertices:
            r=math.hypot(v.co.x,v.co.y); a=math.atan2(v.co.y,v.co.x)
            if r>.3: q=becco(r,a,v.co.z); v.co.x*=q/r; v.co.y*=q/r; v.co.z-=.10*(q-r)/.34
    return o
mc,tc,pc=nodi('crogiolo'); cc=N(tc,'ShaderNodeTexCoord'); cs=N(tc,'ShaderNodeSeparateXYZ'); tc.links.new(cc.outputs['Object'],cs.inputs[0]); c1=noise(tc,1.6,8); c2=noise(tc,22,3)
ad=N(tc,'ShaderNodeMath',operation='MULTIPLY_ADD'); ad.inputs[1].default_value=1.1; tc.links.new(c1.outputs[0],ad.inputs[0]); tc.links.new(rampa(tc,cs.outputs[2],.2,HC,-.35,.30),ad.inputs[2]); rr=N(tc,'ShaderNodeValToRGB'); rr.color_ramp.elements[0].position=.25; rr.color_ramp.elements[0].color=lin('#b9b2a4'); rr.color_ramp.elements[1].position=1.; rr.color_ramp.elements[1].color=lin('#3a302a'); x=rr.color_ramp.elements.new(.62); x.color=lin('#8d8375'); tc.links.new(ad.outputs[0],rr.inputs[0]); tc.links.new(rr.outputs[0],pc.inputs['Base Color'])
tc.links.new(rampa(tc,c1.outputs[0],.4,.65,.75,.28),pc.inputs['Roughness']); cb=N(tc,'ShaderNodeBump'); cb.inputs['Strength'].default_value=.35; cb.inputs['Distance'].default_value=.02; tc.links.new(c2.outputs[0],cb.inputs['Height']); tc.links.new(cb.outputs[0],pc.inputs['Normal'])
CR=vuoto('crog'); pr=[(0,0),(.9,0),(1.0,.03),(1.09,.12)]+[(mix(1.10,RC,ss(z/HC,-.1,1.1)),z) for z in np.linspace(.2,HC-.09,16)]+[(RC-.01,HC-.04),(RC-.05,HC-.01),(RC-.10,HC),(RC-.15,HC-.01),(RC-.19,HC-.04)]+[(mix(1.10,RC,ss(z/HC,-.1,1.1))-.21,z) for z in np.linspace(HC-.10,.55,14)]+[(.75,.34),(.4,.26),(0,.24)]
tornito('coppa',pr,mc,CR)
pi_=[(0,.262)]+[(.4,.282),(.745,.362)]+[(mix(1.10,RC,ss(z/HC,-.1,1.1))-.218,z) for z in np.linspace(.56,HC-.10,14)]+[(RC-.2,HC-.03),(0,HC-.03)]
INT=tornito('interno',pi_,None,CR); INT.hide_render=True
# pinza d'acciaio che regge il crogiolo
ma,ta,pa=nodi('acciaio'); pa.inputs['Base Color'].default_value=(.62,.63,.63,1); pa.inputs['Metallic'].default_value=1; an=noise(ta,4,6); ta.links.new(rampa(ta,an.outputs[0],.35,.7,.16,.36),pa.inputs['Roughness'])
mz=mix(1.10,RC,ss(1.25/HC,-.1,1.1))
fas=rivolta('fascia',[(mz-.03,1.05),(mz+.13,1.05),(mz+.15,1.07),(mz+.17,1.43),(mz+.15,1.45),(mz+.02,1.45)],ma,CR,128,40)
man=tubo('manico',curva([(-mz-.05,0,1.25),(-mz-.9,0,1.28),(-mz-3,0,1.5),(-mz-9,0,2.4)],40),[.13]*41,ma,CR,24)
# grana d'oro
GR=[]; 
for i in range(120):
    for _ in range(60):
        r=1.22*math.sqrt(rnd.random()); a=rnd.random()*2*pi; s=rnd.uniform(.10,.19); z=1.10+rnd.random()*(.10+.44*(1-(r/1.25)**2)); p=Vector((r*math.cos(a),r*math.sin(a),z))
        if all((p-q).length>(s+s2)*.80 for q,s2,_ in GR): break
    else: continue
    GR.append((p,s,None))
GO=[]
for i,(p,s,_) in enumerate(GR):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=18,radius=s); o=bpy.context.object; o.parent=CR; o.location=p; o.data.materials.append(GRANA); o.data.shade_smooth()
    k1,k2=rnd.uniform(2,4,2)
    for v in o.data.vertices: q=v.co/s; v.co*=1+.09*math.sin(q.x*k1+i)+.08*math.sin(q.y*k2+2*i)-.10*max(0,q.z-.6)
    o.rotation_euler=rnd.uniform(0,6,3); o.scale=(1,rnd.uniform(.8,1.1),rnd.uniform(.65,.95)); o['s0']=list(o.scale); GO.append((o,p,rnd.random())); 
LQ=mesh('liquido',[(0,0,0),(1,0,0),(0,1,0)],[(0,1,2)],LIQ,None,0)
CL=bpy.data.lights.new('caloreC','POINT'); CL.color=(1,.33,.06); CL.shadow_soft_size=.8; CLO=bpy.data.objects.new('caloreC',CL); sc.collection.objects.link(CLO); CLO.visible_glossy=False
def livello(z):   # il metallo liquido resta orizzontale: interno del crogiolo tagliato alla quota z
    bpy.context.view_layer.update(); bm=bmesh.new(); bm.from_mesh(INT.data); bm.transform(CR.matrix_world); r=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,z),plane_no=(0,0,1),clear_outer=True)
    ed=[e for e in r['geom_cut'] if isinstance(e,bmesh.types.BMEdge)]; 
    if ed: bmesh.ops.edgenet_fill(bm,edges=ed)
    f=[f for f in bm.faces if abs(f.normal.z)>.999 and abs(f.calc_center_median().z-z)<1e-4]; bmesh.ops.triangulate(bm,faces=f)
    bm.to_mesh(LQ.data); bm.free(); LQ.data.materials.clear(); LQ.data.materials.append(LIQ); LQ.data.update()
# --- staffa di grafite in due metà attorno al fuso
mg,tg,pg=nodi('grafite'); g1=noise(tg,30,4); g2=noise(tg,2.2,5); gr=N(tg,'ShaderNodeValToRGB'); gr.color_ramp.elements[0].color=lin('#24282a'); gr.color_ramp.elements[1].color=lin('#474c4e'); gr.color_ramp.elements[0].position=.3; gr.color_ramp.elements[1].position=.72; tg.links.new(g2.outputs[0],gr.inputs[0]); tg.links.new(gr.outputs[0],pg.inputs['Base Color']); pg.inputs['Metallic'].default_value=.35; tg.links.new(rampa(tg,g1.outputs[0],.3,.7,.34,.56),pg.inputs['Roughness']); gb=N(tg,'ShaderNodeBump'); gb.inputs['Strength'].default_value=.12; gb.inputs['Distance'].default_value=.02; tg.links.new(g1.outputs[0],gb.inputs['Height']); tg.links.new(gb.outputs[0],pg.inputs['Normal'])
ZT=ZR+W0/2+.045; ROG=RI+.185; ST=[]
def meta(sg):
    # pianta: rettangolo 5.2×4.2 tagliato a metà, foro centrale a gradini, svaso in alto
    seg=56; an=[-pi/2+pi*i/seg for i in range(seg+1)]; liv=[(0,.99),(ZR-W0/2-.004,.99),(ZR-W0/2,ROG),(ZT-.05,ROG),(ZT,ROG+.055)]
    vs=[];fs=[]
    for z,r in liv: vs+=[(r*math.cos(a),r*math.sin(a),z) for a in an]
    m=seg+1
    for j in range(len(liv)-1):
        for i in range(seg): fs.append((j*m+i,j*m+i+1,(j+1)*m+i+1,(j+1)*m+i))
    est=[(0,-2.1),(2.35,-2.1),(2.6,-1.85),(2.6,1.85),(2.35,2.1),(0,2.1)]; o0=len(vs); vs+=[(x,y,0) for x,y in est]+[(x,y,ZT) for x,y in est]; e=len(est)
    for i in range(e-1): fs.append((o0+i,o0+i+1,o0+e+i+1,o0+e+i))
    top=(len(liv)-1)*m; fs.append(tuple(o0+e+i for i in range(e))+tuple(top+i for i in range(seg,-1,-1))); fs.append(tuple(o0+i for i in range(e))+tuple(i for i in range(seg,-1,-1)))
    for a,b in ((0,0),(seg,e-1)): fs.append(tuple(j*m+a for j in range(len(liv)))+(o0+e+b,o0+b))
    if sg<0: vs=[(-x,y,z) for x,y,z in vs]
    o=mesh('staffa',vs,fs,mg,None,35); bevel(o,.028,3,40); return o
STD,STS=meta(1),meta(-1)
for s,o in ((1,STD),(-1,STS)):   # perni e fori di centraggio, viti
    for y in (-1.5,1.5): v=rivolta('vite',[(0,.0),(.16,.0),(.19,-.02),(.19,-.2)],ma,o,48); v.location=(s*1.75,y,ZT+.035); q=mesh('taglio',[(-.13,-.018,.002),(.13,-.018,.002),(.13,.018,.002),(-.13,.018,.002)],[(0,1,2,3)],mg,v,0); q.rotation_euler[2]=.6+y+s
# --- fuso graduato, imperniato alla base
mu_,tu,pu=nodi('fuso'); pu.inputs['Base Color'].default_value=(.60,.61,.60,1); pu.inputs['Metallic'].default_value=1; uc=N(tu,'ShaderNodeTexCoord'); um=N(tu,'ShaderNodeMapping'); um.inputs['Scale'].default_value=(1.2,1.2,55); tu.links.new(uc.outputs['Object'],um.inputs[0]); un=noise(tu,2,3,src=um.outputs[0]); tu.links.new(rampa(tu,un.outputs[0],.3,.7,.17,.30),pu.inputs['Roughness'])
AS=vuoto('asta'); AS.location=(0,0,ZPV); gir=vuoto('giro',AS); LP=L+.62; pf_=[(0,LP),(.60,LP),(.66,LP-.015),(.70,LP-.05),(.775,LP-.16),(RI-.012,LP-.30),(RI-.006,L+W0/2-.02),(RI-.002,L-W0/2+.004),(RI+.045,L-W0/2-.002),(RI+.055,L-W0/2-.012)]
z=L-W0/2-.25
while z>-7: pf_+=[(RI+.055,z),(RI+.043,z-.008),(RI+.043,z-.022),(RI+.055,z-.030)]; z-=.25
pf_+=[(RI+.055,-9)]; fuso=rivolta('fuso',pf_,mu_,gir,160,30); fo=rivolta('foro',[(0,LP+.002),(.17,LP+.002),(.2,LP+.012),(.22,LP+.002)],mg,gir,64)
# --- la fede: da grezza a finita, stessa topologia
SEG=220;KP=40; an=np.repeat(2*pi*np.arange(SEG)/SEG,KP); w0,w1,t0,t1=.27,.185,.155,.15; fin=[];gz=[]
sg=[]; 
for j in range(KP):
    a=2*pi*j/KP; c,s=math.cos(a),math.sin(a); e=5.; q=(abs(c)**e+abs(s)**e)**(-1/e); sg.append((W0/2*c*q,.0855+.0835*s*q))
for i in range(SEG):
    a=2*pi*i/SEG; u=(1+math.cos(a))/2; 
    for (y,z),(gy,gz_) in zip(profilo(mix(w0,w1,u**1.6),mix(t0,t1,u)),sg): fin.append((RI+z,y)); gz.append((RI+gz_+(.006*math.sin(5*a+1)*math.sin(gy*9+3*a)+.005*math.sin(13*a+gy*20) if gz_>.1 else 0),gy))
fin=np.array(fin); gz=np.array(gz); AN=vuoto('anello',gir); AN.location=(0,0,L); AN.rotation_euler[0]=-pi/2
fs=[(i*KP+j,i*KP+(j+1)%KP,((i+1)%SEG)*KP+(j+1)%KP,((i+1)%SEG)*KP+j) for i in range(SEG) for j in range(KP)]
FE=mesh('fede',np.c_[gz[:,0]*np.sin(an),gz[:,1],gz[:,0]*np.cos(an)],fs,CALDO,AN,60)
A0=-pi/2          # angolo locale su cui cade la colata (mondo: -x)
dang=np.abs((an-A0+pi)%(2*pi)-pi)/pi
def fede(riemp,T,Lu):
    h=np.clip((riemp*1.25-dang*.95)/.30,0,1); h=h*h*(3-2*h); g=gz.copy(); g[:,1]=W0/2-(W0/2-g[:,1])*np.maximum(h,.012); Q=g*(1-Lu[:,None])+fin*Lu[:,None]
    FE.data.vertices.foreach_set('co',np.c_[Q[:,0]*np.sin(an),Q[:,1],Q[:,0]*np.cos(an)].astype('f4').ravel()); FE.data.update(); attr(FE,'T',T); attr(FE,'L',Lu)
# --- spazzola di cotone
SP=vuoto('spazzola'); mw,tw,pw=nodi('cotone'); pw.inputs['Base Color'].default_value=lin('#e9e2d2'); pw.inputs['Roughness'].default_value=1; pw.inputs['Sheen Weight'].default_value=.4; pw.inputs['Specular IOR Level'].default_value=.1; wn=noise(tw,7,5); wr=N(tw,'ShaderNodeValToRGB'); wr.color_ramp.elements[0].color=lin('#cfc3aa'); wr.color_ramp.elements[1].color=lin('#f3eee2'); wr.color_ramp.elements[0].position=.3; wr.color_ramp.elements[1].position=.65; tw.links.new(wn.outputs[0],wr.inputs[0]); tw.links.new(wr.outputs[0],pw.inputs['Base Color'])
RW=1.75; NL=15
for l in range(NL):
    y0=(l-(NL-1)/2)*.058; vs=[];fs=[]; Sg=260; rr_=[.3,.7,1.1,1.4,1.6,1.7]; ph=rnd.random(6)*6
    for i in range(Sg):
        a=2*pi*i/Sg; wv=.5*math.sin(17*a+ph[0])+.35*math.sin(41*a+ph[1])+.4*math.sin(7*a+ph[2])
        for r in rr_: q=ss(r,1.0,1.7); vs.append(((r+q*(.03*math.sin(29*a+ph[3])+.025*math.sin(63*a+ph[4])))*math.cos(a),y0+q*.055*wv*(1+abs(l-7)*.05)+(l-7)*.012*q,(r+q*.03*math.sin(29*a+ph[3]))*math.sin(a)))
    kk=len(rr_)
    for i in range(Sg):
        for j in range(kk-1): fs.append((i*kk+j,i*kk+j+1,((i+1)%Sg)*kk+j+1,((i+1)%Sg)*kk+j))
    mesh('telo',vs,fs,mw,SP,70)
cv=bpy.data.hair_curves.new('fili'); nh=5200; cv.add_curves([4]*nh); pos=np.zeros((nh*4,3),'f4'); ra=np.zeros(nh*4,'f4')
for i in range(nh):
    a=rnd.random()*2*pi; y=rnd.uniform(-.5,.5); da,dy=rnd.normal(0,.035),rnd.normal(0,.07); l_=rnd.uniform(.05,.17)
    for j in range(4): u=j/3; r=1.62+u*l_+.05; pos[i*4+j]=(r*math.cos(a+da*u*u*2),y+dy*u,r*math.sin(a+da*u*u*2)); ra[i*4+j]=.0042*(1-.6*u)
cv.attributes['position'].data.foreach_set('vector',pos.ravel()); (cv.attributes.get('radius') or cv.attributes.new('radius','FLOAT','POINT')).data.foreach_set('value',ra); link(cv,'fili',mw,SP)
for s in (-1,1): fl=rivolta('flangia',[(0,.54),(.42,.54),(.55,.50),(.58,.44),(.58,.38)],ma,SP,64); fl.rotation_euler[0]=s*pi/2
al=rivolta('albero',[(0,-9),(.16,-9),(.16,.75),(.13,.8),(0,.8)],ma,SP,48); al.rotation_euler[0]=pi/2
# --- pinzette
def pinzetta():
    e=vuoto('pinz'); a=[]
    for s in (1,-1):
        c=curva([(0,0,0),(s*.02,0,.5),(s*.10,0,1.5),(s*.26,0,3.2),(s*.24,0,5.5),(s*.05,0,8),(0,0,12)],60); o=tubo('braccio',c,[mix(.030,.16,ss(i/60,0,.45)) for i in range(61)],ma,e,24,.55); a.append((o,s))
    return e,a
PZ_,BR=pinzetta()
TESTA=vuoto('testa'); GEM=brillante('pietra',gemma('gemma','diamante',.42),None); GEM.scale=(.42,)*3; GEM.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Transmission Dispersion Scale'].default_value=.4; GEM.rotation_euler[2]=pi/8; ORO=oro('oroC','giallo'); ct,tt,pt=nodi('saldato')
LU=[(pannello('sx',(-7,-5,7.5),(0,-1,2),7,8,800,(1,.985,.965)),1,.10),(pannello('dx',(7.5,-3.5,4),(0,-1,2),1.8,9,520,(.95,.98,1)),1,.22),(pannello('top',(0,-1,12),(0,-1,1),7,5,900),1,.10),(pannello('front',(3,-15,3),(0,-2,1.2),4,6,420,(1,.98,.95)),1,.06),(pannello('ctr',(-2,7,8),(0,-1,2),9,2.4,650,(1,.97,.93)),1,.30)]
for x,y,z in ((-3,-9,8),(4,-9,9),(.8,-6,11),(2,-11,6)): LU.append((pannello('p',(x,y,z),(0,-2.7,2),.5,.5,130),1,.0))
pannello('fondo',(0,2,16),(0,18,4),30,6,1,(1,1,1)); FND=bpy.data.objects['fondo']
def bandiera(pos,lx,lz,rot):
    m,t,p=nodi('nero'); p.inputs['Base Color'].default_value=(.012,.02,.018,1); p.inputs['Roughness'].default_value=1; p.inputs['Specular IOR Level'].default_value=0
    o=mesh('band',[(-lx,0,-lz),(lx,0,-lz),(lx,0,lz),(-lx,0,lz)],[(0,1,2,3)],m,None,0); o.location=pos; o.rotation_euler=rot; o.visible_camera=False; o.visible_shadow=False; o.visible_diffuse=False
bandiera((-1.7,-13,1.6),.45,5,(0,0,0)); bandiera((4.8,-10,2),.6,5,(0,0,.5)); bandiera((-7,-1.2,2),.7,5,(0,0,1.4)); bandiera((0,-12,7.2),1.15,1.15,(-.6,0,0))
# scintille finali: si vedono solo riflesse, non schiariscono il fondale
SCI=[pannello('sc',(x,y,z),(0,-2.7,2),.5,.5,0) for x,y,z in ((-3.6,-10,8.5),(4.6,-10,8.5),(.2,-7,11.5),(-6,0,8),(6,1,7),(2,-12,6.5))]
for o in SCI: o.visible_diffuse=False
EN=[l[0].data.energy for l in LU]; MO=mondo('#5f6a65','#f1f4f0',.7)
co=camera(100,1.)
# --- ripresa: (tempo, bersaglio, azimut, alzo, distanza, larghezza inquadrata)
KEY=[(0,(-3.25,0,4.6),-14,47,19,5.0),(.13,(-3.0,0,4.75),-6,38,19,4.6),(.23,(-1.7,0,4.75),4,30,19,5.2),(.33,(-.45,0,3.9),12,36,19,4.3),(.42,(0,0,3.75),20,44,19,3.9),(.50,(0,0,3.6),24,36,19,4.3),(.585,(0,-.5,3.0),16,30,19,4.9),(.67,(0,-2.4,1.35),-26,15,19,4.9),(.77,(0,-2.7,1.3),-32,17,19,4.4),(.86,(0,-2.75,1.75),-24,22,19,3.3),(.94,(0,-2.75,1.75),-6,25,19,3.0),(1,(0,-2.75,1.27),32,24.5,19,3.9)]
KT=[k[0] for k in KEY]; KV=np.array([[*k[1],*k[2:]] for k in KEY],float)
def pchip(t):
    i=max(0,min(len(KT)-2,sum(1 for x in KT if x<=t)-1)); h=[KT[j+1]-KT[j] for j in range(len(KT)-1)]; d=[(KV[j+1]-KV[j])/h[j] for j in range(len(h))]
    def m(j):
        if j==0 or j==len(KT)-1: return d[0]*0 if j==0 else d[-1]*0
        a,b=d[j-1],d[j]; o=np.zeros_like(a); q=a*b>0; w1_,w2=2*h[j]+h[j-1],h[j]+2*h[j-1]; o[q]=(w1_+w2)/(w1_/a[q]+w2/b[q]); return o
    s=(t-KT[i])/h[i]; return (2*s**3-3*s*s+1)*KV[i]+(s**3-2*s*s+s)*h[i]*m(i)+(-2*s**3+3*s*s)*KV[i+1]+(s**3-s*s)*h[i]*m(i+1)
XL,ZL=-1.62,ZT+1.62     # punto del becco da cui cade il metallo
BX=RC-.19+.34; COL=None
def via(o,v): 
    for x in [o,*o.children_recursive]: x.hide_render=v
def stato(t):
    global COL
    buio=ss(t,.015,.11)*(1-ss(t,.41,.62)*.86-ss(t,.86,1.)*.14); 
    for (o,_,mn),e in zip(LU,EN): o.data.energy=e*mix(.66,mn*.8,buio)
    for o in SCI: o.data.energy=230*ss(t,.86,1.)
    MO.inputs[1].default_value=mix(.7,.10,buio); FND.data.energy=mix(420,30,buio); chi=max(1-ss(t,.02,.12),ss(t,.86,1.)); pf.inputs['Base Color'].default_value=(*(SCURO*(1-chi)+CHIARO*chi),1)
    # crogiolo
    fuso_=ss(t,.045,.125); th=R(mix(0,63,ss(t,.15,.255))+34*ss(t,.255,.405)); esce=ss(t,.40,.47)
    M=Matrix.Translation((XL-esce*6,0,ZL+esce*5))@Matrix.Rotation(th,4,'Y')@Matrix.Translation((-BX,0,-(HC-.10))); CR.matrix_world=M; via(CR,t>.475); INT.hide_render=True
    liq=t>.05 and t<.405; LQ.hide_render=not liq
    if liq:
        bpy.context.view_layer.update(); z0=(M@Vector((0,0,mix(1.0,1.52,fuso_)))).z; livello(min(z0,ZL+.075-.0*t) if t>.16 else z0); attr(LQ,'T',mix(.5,1.,ss(t,.05,.12))); attr(LQ,'L',.7)
    for o,p,u in GO:
        q=ss(t,.045+.035*u,.085+.045*u); o.location=Vector((p.x*(1-.34*q),p.y*(1-.34*q),p.z-.34*q)); o.scale=[v*(1-.35*q) for v in o['s0']]; o.hide_render=t>.16 or q>=1; attr(o,'T',ss(t,.03,.10)*.80); attr(o,'L',mix(.92,.5,q))
    CL.energy=520*ss(t,.04,.12)*(1-ss(t,.36,.42)); CLO.location=M@Vector((0,0,HC-.55)) if t<.2 else Vector((XL-.6,-.3,ZL+.7))
    # colata: testa che scende, coda che stacca
    if COL: me=COL.data; bpy.data.objects.remove(COL); bpy.data.meshes.remove(me); COL=None
    a,b=ss(t,.215,.238),ss(t,.392,.415)
    if a>0 and b<1:
        P0=Vector((XL-.16,0,ZL-.045)); Xf=-(RI+.0855); zb=ZR-W0/2+W0*ss(t,.25,.39)*.8; pts=[];rad=[]; T_=1.0
        for i in range(61):
            s=i/60; s=b+(a-b)*s; x=P0.x+(Xf-P0.x)*(1-(1-s)**1.9); z=P0.z+(zb-P0.z)*(s**1.75); wob=.010*math.sin(s*11+t*170)*s; pts.append((x+wob,.012*math.sin(s*8+t*120)*s,z)); rd=mix(.135,.058,ss(s,0,.55))*(1+.10*math.sin(s*23-t*260)*s); 
            rad.append(rd*(math.sqrt(max(.02,1-((i-55)/5.2)**2)) if i>55 and a<1 else 1)*(math.sqrt(max(.02,1-((5-i)/5.2)**2)) if i<5 and b>0 else 1))
        COL=tubo('colata',pts,rad,LIQ,None,24); COL.data.shade_smooth(); attr(COL,'T',1.02); attr(COL,'L',.9)
    # fede
    rie=ss(t,.236,.40)*.55+.45*cl((t-.236)/(.40-.236)); ra=cl((t-.40)/.13); T=np.clip(1.0-ra*1.25+.18*(1-dang)*(1-ra)-.0,0,1.05) if t>.40 else np.full(len(an),1.); rho=2*pi*ss(t,.675,.785)
    # contatto con la spazzola: punto locale rivolto a +x mentre l'anello gira
    ac=(pi/2-rho); pas=((an-pi/2+rho+.12)%(2*pi)) if rho<2*pi-.02 else None
    Lu=np.clip((rho+.25-((.91+.12-an)%(2*pi)))/.35,0,1)*ss(t,.672,.69) if t<.785 else np.ones(len(an)); Lu=Lu*Lu*(3-2*Lu)
    if t>.785: Lu=np.ones(len(an))
    fede(1.0 if t>.40 else rie,T,Lu); FE.hide_render=t<.232
    gir.rotation_euler[2]=-rho if False else 0; AS.rotation_euler[0]=pi/2*ss(t,.575,.665); AN.rotation_euler=(-pi/2,0,0); gir.rotation_euler[2]=rho
    via(STD,t>.60); via(STS,t>.60); ap=ss(t,.495,.60); STD.location.x=ap*9; STS.location.x=-ap*9; 
    via(fuso,False); arr=ss(t,.945,.99); fuso.location.z=-arr*13; fo.location.z=-arr*13; fuso.hide_render=fo.hide_render=arr>=1
    # spazzola
    en=ss(t,.645,.685)-ss(t,.785,.835); SP.location=((RI+.155+RW-.10)*math.sin(.91)+(1-en)*7,-L-.02,ZPV+(RI+.155+RW-.10)*math.cos(.91)+(1-en)*2.2); SP.rotation_euler[1]=t*21; via(SP,t<.64 or t>.84)
    # castone e pietra, portati dalla pinzetta
    top=Vector((0,-L,ZPV)); zc=ss(t,.79,.845); zg=ss(t,.862,.925); pie=ss(t,.925,.955)
    for o in list(TESTA.children): me=o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    cs_=t>.785; sal=ss(t,.838,.848)*(1-ss(t,.85,.885))
    if cs_: castone('cast',ORO,TESTA,.42,ZP,pie); TESTA.location=top+Vector((0,0,(1-zc)*4.2)); 
    GEM.hide_render=t<.858; GEM.location=top+Vector((0,0,ZP+(1-zg)*4.2))
    if t<.853: q,rila,su,rg_=zc,ss(t,.845,.853),0,.36
    else: q,rila,su,rg_=zg,ss(t,.925,.935),0,.435
    if t<.857: qz=(1-zc)*4.2+ss(t,.848,.857)*4.2; hz=ZP-.12
    else: qz=(1-zg)*4.2+ss(t,.932,.958)*4.6; hz=ZP+.0
    if t<.785 or t>.957: via(PZ_,True)
    else:
        via(PZ_,False); PZ_.location=top+Vector((0,0,hz+qz)); PZ_.rotation_euler=(R(-24),R(9),R(-20))
        for o,s in BR: o.location.x=s*(rg_+.022+rila*.10); o.rotation_euler[1]=0
    SAL.energy=26*sal; SAO.location=top+Vector((0,-.25,RI+.20))
    cy=sc.cycles; g_=t>.855; cy.max_bounces=10 if g_ else 4; cy.transmission_bounces=10 if g_ else 1; cy.glossy_bounces=3; cy.diffuse_bounces=1
    # ripresa
    v=pchip(t); C=Vector(v[:3]); az,el,d,lg=R(v[3]),R(v[4]),v[5],v[6]; P=C+Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))*d
    F=C if t<.6 else Vector((0,-L,ZPV+RI)); cam=co.data; cam.sensor_fit='HORIZONTAL'
    if FORM=='g': lg*=1.62*(W/H)/1.78; cam.shift_x=-.115; cam.shift_y=0
    else: lg*=1.02; cam.shift_x=0; cam.shift_y=-.22
    guarda(co,P,C,C+(F-C)*.8+(P-C).normalized()*.35); cam.lens=36*(d)/lg; cam.dof.aperture_fstop=cam.lens/(2*1000*.115)
SAL=bpy.data.lights.new('salda','POINT'); SAL.color=(1,.35,.08); SAL.shadow_soft_size=.12; SAO=bpy.data.objects.new('salda',SAL); sc.collection.objects.link(SAO)
for k in FR.split(','):
    f=f'{OUT}/{int(k):03d}.png'
    if os.path.exists(f): continue
    stato(min(1,int(k)/(NF-1)))
    if int(k)==NF: via(AN,True); via(TESTA,True); GEM.hide_render=True
    scatta(f)
