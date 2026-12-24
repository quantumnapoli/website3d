# campo da padel in scala 1:1 (metri). uso: campo.py <g|p> <cartella> <LxA> <spp> <k,k,…|gioco|alto-giorno|alto-notte|rete|matrici>
import sys,os,json; B=os.path.dirname(os.path.abspath(__file__)); exec(open(B+'/comune.py').read())
V,OUT,RES,SPP,FR=sys.argv[1:6]; W,H=map(int,RES.split('x')); rng=np.random.default_rng(7); NF=48; KI=lambda i:i*63/47   # 48 fotogrammi su una regia pensata in 64 tempi
lis=lambda t:t*t*(3-2*t); cl=lambda t:min(1.,max(0.,t)); span=lambda t,a,b:cl((t-a)/(b-a))
# ---------- materiali: ogni pezzo sale dal terreno, sotto z=0 non si vede
def taglio(m,t,b,asse='z',nome=None):
    g=G(t); p=g.n('NewGeometry').outputs['Position']; s=g.n('SeparateXYZ'); g.l(p,s.inputs[0]); tr=g.n('BsdfTransparent'); mx=g.n('MixShader')
    if asse=='z': via=g.m('LESS_THAN',s.outputs[2],-.004)
    else: a=g.n('Attribute',attribute_type='OBJECT',attribute_name=nome); via=g.m('GREATER_THAN',s.outputs['xyz'.index(asse)],a.outputs['Fac'])
    out=t.nodes['Material Output']; src=out.inputs['Surface'].links[0].from_socket; g.l(via,mx.inputs[0]); g.l(src,mx.inputs[1]); g.l(tr.outputs[0],mx.inputs[2]); g.l(mx.outputs[0],out.inputs['Surface']); return m
def acc(n,col,r=.38,me=.35,**k):
    m,t,b=prin(n,col,r,me,**k); g=G(t); o=g.n('TexCoord').outputs['Object']; f=g.rum(o,9,4); g.l(g.m('MULTIPLY_ADD',f,.22,r-.1),b.inputs['Roughness']); return taglio(m,t,b)
ACC=acc('acciaio',lin('#20262f'),**{'Coat Weight':.25}); ZIN=acc('zinco',(.55,.57,.6),.35,.9); BIA=acc('biancov',(.85,.86,.87),.45,0)
FIL=acc('filo',lin('#161b22'),.45,.3)
def velo():
    m=bpy.data.materials.new('velo'); m.use_nodes=True; t=m.node_tree; g=G(t); b=t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*lin('#161b22'),1); b.inputs['Roughness'].default_value=.6; tr=g.n('BsdfTransparent'); mx=g.n('MixShader'); mx.inputs[0].default_value=.2; g.l(tr.outputs[0],mx.inputs[1]); g.l(b.outputs[0],mx.inputs[2]); g.l(mx.outputs[0],t.nodes['Material Output'].inputs['Surface']); return taglio(m,t,b)
VEL=velo(); VELI=[]; FILI=[]
def pan(L): # rettangoli del velo: (pa,pb,z0,z1)
    return [([(*a,z0),(*b_,z0),(*b_,z1),(*a,z1)],[(0,1,2,3)],0) for a,b_,z0,z1 in L]
RET=prin('retef',(.012,.013,.016),.7); RET=taglio(*RET,'x','cx'); NAS=prin('nastro',(.86,.87,.88),.7); NAS=taglio(*NAS,'x','cx')
def vetro():
    m,t,b=prin('vetro',(1,1,1),.03); g=G(t); tr=g.n('BsdfTransparent'); tr.inputs[0].default_value=(.955,.985,.98,1); gl=g.n('BsdfGlossy'); gl.inputs['Roughness'].default_value=.015; fr=g.n('LayerWeight'); mx=g.n('MixShader'); g.l(g.m('MULTIPLY_ADD',g.m('POWER',fr.outputs['Facing'],4),.7,.03,cl=True),mx.inputs[0]); g.l(tr.outputs[0],mx.inputs[1]); g.l(gl.outputs[0],mx.inputs[2]); g.l(mx.outputs[0],t.nodes['Material Output'].inputs['Surface']); return taglio(m,t,b)
VET=vetro(); BOR,t,b=prin('bordo',lin('#8fd8c6'),.15,**{'Emission Color':(*lin('#6fcdb8'),1),'Emission Strength':.12}); BOR=taglio(BOR,t,b)
def tappeto():
    m,t,b=prin('tappeto',lin('#0a66dc'),.92,**{'Sheen Weight':.08,'Specular IOR Level':.2}); g=G(t); P=g.n('NewGeometry').outputs['Position']; s=g.n('SeparateXYZ'); g.l(P,s.inputs[0]); x,y=s.outputs[0],s.outputs[1]
    ab=lambda v:g.m('ABSOLUTE',v); lt=lambda a,b:g.m('LESS_THAN',a,b); AN=lambda a,b:g.m('MULTIPLY',a,b); L=.025
    serv=AN(lt(ab(g.m('SUBTRACT',ab(y),6.95)),L),lt(ab(x),5.)); cen=AN(lt(ab(x),L),lt(ab(y),7.15)); lin_=g.m('MAXIMUM',serv,cen); lin_=g.m('MULTIPLY',lin_,g.m('MULTIPLY_ADD',g.rum(P,55,3),.5,.68,cl=True))
    n1=g.rum(P,1.1,5,.6); n2=g.rum(P,14,4,.6); n3=g.rum(P,190,2,.6); mp=g.n('Mapping'); mp.inputs['Scale'].default_value=(1,.12,1); g.l(P,mp.inputs[0]); pet=g.rum(mp.outputs[0],7,3)
    c=g.mix(n1,lin('#045bcb'),lin('#0a76ec')); c=g.mix(g.m('MULTIPLY',g.m('SUBTRACT',n3,.32,cl=True),.75),c,lin('#04307c'))
    # sabbia di quarzo: prima a mucchi davanti alla spazzola, poi pettinata nel pelo
    a=g.n('Attribute',attribute_type='OBJECT',attribute_name='sabbia'); d=g.m('SUBTRACT',a.outputs['Fac'],g.m('ADD',y,g.m('MULTIPLY',n2,.8))); fin=g.m('GREATER_THAN',d,0.); fresca=g.m('SUBTRACT',1,g.m('MULTIPLY',d,.28),cl=True)
    q=g.m('MULTIPLY',fin,g.m('MAXIMUM',g.m('MULTIPLY',fresca,g.m('MULTIPLY_ADD',n2,1.1,.22,cl=True)),g.m('MULTIPLY',g.m('MULTIPLY',g.m('SUBTRACT',g.m('ADD',g.m('MULTIPLY',n1,.6),g.m('MULTIPLY',pet,.2)),.32,cl=True),.75),n2),cl=True))
    c=g.mix(lin_,c,(.86,.88,.9)); c=g.mix(q,c,lin('#d9cfae')); hs=g.n('HueSaturation'); g.l(g.m('MULTIPLY_ADD',g.m('SUBTRACT',n2,.5),.35,1),hs.inputs['Value']); g.l(c,hs.inputs['Color']); g.l(hs.outputs[0],b.inputs['Base Color'])
    bp=g.n('Bump'); bp.inputs['Strength'].default_value=.7; bp.inputs['Distance'].default_value=.012; g.l(g.m('ADD',n3,g.m('MULTIPLY',n2,.4)),bp.inputs['Height']); g.l(bp.outputs[0],b.inputs['Normal']); t['c']=0; return taglio(m,t,b,'y','cy'),hs
TAP,_h=tappeto()
def cemento(n,c1,c2,ghiaia=False):
    m,t,b=prin(n,c1,.9); g=G(t); P=g.n('NewGeometry').outputs['Position']; n1=g.rum(P,1.3,6,.6); n2=g.rum(P,30,4,.6)
    if ghiaia:
        v=g.n('TexVoronoi'); v.inputs['Scale'].default_value=9; g.l(P,v.inputs[0]); w=g.n('SeparateColor'); g.l(v.outputs['Color'],w.inputs[0]); c=g.mix(w.outputs[0],c1,c2); dd=g.m('POWER',v.outputs['Distance'],1.6); c=g.mix(g.m('MULTIPLY',dd,1.5,cl=True),c,[k*.25 for k in c1]); h=g.m('SUBTRACT',1,dd); D=.09
    else: c=g.mix(g.m('MULTIPLY_ADD',g.m('SUBTRACT',n1,.5),2,.5,cl=True),c1,c2); h=n2; D=.006
    g.l(c,b.inputs['Base Color']); bp=g.n('Bump'); bp.inputs['Strength'].default_value=.9 if ghiaia else .35; bp.inputs['Distance'].default_value=D; g.l(h,bp.inputs['Height']); g.l(bp.outputs[0],b.inputs['Normal']); return m,t,b
CEM=cemento('cemento',lin('#c9cbc9'),lin('#aeb1b1')); CEM=taglio(*CEM,'y','cy'); GHI=cemento('ghiaia',lin('#b3a893'),lin('#83796b'),True)[0]; BAS=prin('base',lin('#e3e9ee'),.5,**{'Coat Weight':.15})[0]
# ---------- geometria
def unisci(n,parti,mats,smusso=0,liscia=False):   # parti: (vertici, facce, indice materiale)
    v=[];f=[];mi=[];o=0
    for a,b_,m in parti: v+=[tuple(q) for q in a]; f+=[tuple(i+o for i in q) for q in b_]; mi+=[m]*len(b_); o+=len(a)
    me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); [me.materials.append(m) for m in mats]; me.polygons.foreach_set('material_index',mi); ob=nuovo(n,me)
    if smusso:
        bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.calc_face_angle(0)>.8],offset=smusso,segments=2,affect='EDGES',profile=.6,clamp_overlap=True); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(45))
    return ob
FC=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def scat(x0,x1,y0,y1,z0,z1,m=0): return ([(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)],FC,m)
def cil(x,y,z0,z1,r,n=10,m=0,asse='z'):
    a=[2*math.pi*i/n for i in range(n)]; v=[]
    for z in (z0,z1): v+=[(x+r*math.cos(q),y+r*math.sin(q),z) for q in a]
    if asse=='x': v=[(p[2],p[0],p[1]) for p in v]
    return (v,[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],m)
TT=[]   # (oggetto, t0, t1, altezza)
def sale(ob,t0,t1,h): ob['h']=h; TT.append((ob,t0,t1,h)); return ob
unisci('basamento',[scat(-6.1,6.1,-11.1,11.1,-.95,-.3)],[BAS],.05); unisci('letto',[scat(-5.75,5.75,-10.75,10.75,-.31,-.16)],[GHI]); 
unisci('sponda',[scat(-6.1,-5.75,-11.1,11.1,-.32,-.03),scat(5.75,6.1,-11.1,11.1,-.32,-.03),scat(-5.75,5.75,-11.1,-10.75,-.32,-.03),scat(-5.75,5.75,10.75,11.1,-.32,-.03)],[BAS],.02)
soletta=unisci('soletta',[scat(-5.74,5.74,-10.74,10.74,-.2,-.02)],[CEM])
strisce=[]
for i in range(5):
    x=-5+2*i; o=unisci(f'tap{i}',[scat(x+.002,x+1.998,-10,10,-.018,0)],[TAP]); 
    r=[]; n=40; pr=[(math.cos(2*math.pi*j/n),math.sin(2*math.pi*j/n)) for j in range(n)]; v=[(x+.01,a,b) for a,b in pr]+[(x+1.99,a,b) for a,b in pr]
    ro=unisci(f'rot{i}',[(v,[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(j,n+j,n+(j+1)%n,(j+1)%n) for j in range(n)],0)],[prin('rotolo',lin('#0a55c4'),.95)[0]]); ro.data.shade_smooth(); ro.data.set_sharp_from_angle(angle=.8); strisce.append((o,ro))
def filo(L,m=0,r=.0026):   # fili di rete: prismi a 4 lati  L: (p0,p1)
    out=[]
    for a,b_ in L:
        a=np.array(a,float); b_=np.array(b_,float); d=b_-a; d/=np.linalg.norm(d); u=np.cross(d,[0,0,1] if abs(d[2])<.9 else [1,0,0]); u/=np.linalg.norm(u); w=np.cross(d,u); q=[u*r,w*r,-u*r,-w*r]; out.append(([a+k for k in q]+[b_+k for k in q],[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)],m))
    return out
def rett(pa,pb,z0,z1,p=.05):  # pannello di rete elettrosaldata tra due punti in pianta
    pa=np.array(pa,float); pb=np.array(pb,float); L=np.linalg.norm(pb-pa); n=round(L/p); k=round((z1-z0)/p); R=[]
    for i in range(1,n): q=pa+(pb-pa)*i/n; R.append(((*q,z0),(*q,z1)))
    for j in range(1,k): z=z0+(z1-z0)*j/k; R.append(((*pa,z),(*pb,z)))
    return R
E_=.045
def palo(x,y,h,s=.04): return [scat(x-s,x+s,y-s,y+s,-.02,h),scat(x-.11,x+.11,y-.09,y+.09,-.02,-.004)]+[cil(x+a*.082,y+b_*.062,-.01,.016,.011,6,1) for a in(-1,1) for b_ in(-1,1)]
def trav(a,b_,z,s=.025):
    (x0,y0),(x1,y1)=a,b_; return scat(min(x0,x1)-(s if x0==x1 else 0),max(x0,x1)+(s if x0==x1 else 0),min(y0,y1)-(s if y0==y1 else 0),max(y0,y1)+(s if y0==y1 else 0),z-s,z+s)
XP=[-5.06,-3,-1,1,3,5.06]; YP=[-10.06,-8,-6,-4,-2.,-1.05,1.05,2.,4,6,8,10.06]
def lastra(a,b_,h,n,t0,t1):  # vetro temperato 12 mm, bordo verde, quattro fissaggi
    (x0,y0),(x1,y1)=a,b_; d=.006; g_=.012
    if y0==y1: A=scat(min(x0,x1)+g_,max(x0,x1)-g_,y0-d,y0+d,.02,h-.02); nn=(0,1)
    else: A=scat(x0-d,x0+d,min(y0,y1)+g_,max(y0,y1)-g_,.02,h-.02); nn=(1,0)
    v,f,_=A; big=[4,2] if y0==y1 else [3,5]; P=[(v,[q for i,q in enumerate(FC) if i in big],0),(v,[q for i,q in enumerate(FC) if i not in big],1)]
    ob=unisci(n,P,[VET,BOR]); sale(ob,t0,t1,h)
for s in (-1,1):       # fondi: vetro 3 m + rete fino a 4 m
    y=10.06*s; dt=.02*(s>0)
    pp=[]; [pp.extend(palo(x,y,4.03)) for x in XP]; pp+=[trav((-5.06,y),(5.06,y),4.0),trav((-5.06,y),(5.06,y),3.02)]; sale(unisci('fondo',pp,[ACC,ZIN],.006),.40+dt,.53+dt,4.05)
    Z=[((-5.02,y),(5.02,y),3.05,3.98)]; FILI.append(sale(unisci('retef',filo(rett(*Z[0])),[FIL]),.52+dt,.62+dt,4.05)); VELI.append(sale(unisci('velo',pan(Z),[VEL]),.52+dt,.62+dt,4.05))
    X=[-5.02,-3,-1,1,3,5.02]
    for i in range(5): lastra((X[i],10.0*s),(X[i+1],10.0*s),3,'v',.60+.014*i+dt,.70+.014*i+dt)
for s in (-1,1):       # lati
    x=5.06*s; dt=.02*(s<0); pp=[]
    for y in YP[1:-1]: pp+=palo(x,y,4.03 if abs(y)==8 else 3.03)
    for q in (-1,1): pp+=[trav((x,8*q),(x,10*q),4.0),trav((x,8*q),(x,10*q),3.02),trav((x,6*q),(x,8*q),2.02),trav((x,1.05*q),(x,8*q),3.0)]
    pp+=[trav((x,-1.05),(x,1.05),3.0),trav((x,-1.05),(x,1.05),2.1)]; sale(unisci('lato',pp,[ACC,ZIN],.006),.43+dt,.56+dt,4.05)
    Z=[((x,-1.05),(x,1.05),2.13,2.98)]
    for q in (-1,1): Z+=[((x,8*q),(x,10*q),3.05,3.98),((x,6*q),(x,8*q),2.05,2.98),((x,1.09*q),(x,6*q),.03,2.98)]
    R=[]; [R.extend(rett(*z)) for z in Z]; FILI.append(sale(unisci('retel',filo(R),[FIL]),.54+dt,.65+dt,4.05)); VELI.append(sale(unisci('velo',pan(Z),[VEL]),.54+dt,.65+dt,4.05))
    for q in (-1,1): lastra((5.0*s,8*q),(5.0*s,10.0*q),3,'v',.66+dt,.76+dt); lastra((5.0*s,6*q),(5.0*s,8*q),2,'v',.68+dt,.78+dt)
# rete di gioco: 0,88 al centro, 0,92 ai pali
sale(unisci('palir',[cil(s*4.93,0,-.02,.95,.032,20) for s in(-1,1)]+[cil(s*4.93,0,.95,.965,.036,20) for s in(-1,1)],[ACC]),.76,.82,1.)
zt=lambda x:.88+.04*(abs(x)/4.93)**1.6; R=[]; xs=np.arange(-4.9,4.91,.045)
for x in xs: R.append(((x,0,.02),(x,0,zt(x)-.03)))
for j in range(19):
    z=lambda x:.02+(zt(x)-.05)*j/18; Q=np.linspace(-4.9,4.9,15); R+=[((a,0,z(a)),(b_,0,z(b_))) for a,b_ in zip(Q,Q[1:])]
rete=unisci('rete',filo(R,0,.0026),[RET]); na=[]
Q=np.linspace(-4.92,4.92,41)
for a,b_ in zip(Q,Q[1:]): na.append(([(a,-.011,zt(a)-.05),(a,.011,zt(a)-.05),(a,.013,zt(a)-.004),(a,0,zt(a)+.004),(a,-.013,zt(a)-.004),(b_,-.011,zt(b_)-.05),(b_,.011,zt(b_)-.05),(b_,.013,zt(b_)-.004),(b_,0,zt(b_)+.004),(b_,-.013,zt(b_)-.004)],[(i,(i+1)%5,5+(i+1)%5,5+i) for i in range(5)],0))
na.append(scat(-.025,.025,-.008,.008,0,.86)); nastro=unisci('nastro',na,[NAS]); nastro.data.shade_smooth(); nastro.data.set_sharp_from_angle(angle=.9); RN=[rete,nastro]
# fari: quattro pali da 6 m con due proiettori a led ciascuno
LED,t,b=prin('led',(.9,.93,1),.3,**{'Emission Color':(1,.98,.93,1)}); g=G(t); at=g.n('Attribute',attribute_type='OBJECT',attribute_name='luce'); g.l(g.m('MULTIPLY',at.outputs['Fac'],14),b.inputs['Emission Strength']); taglio(LED,t,b); FARI=[]
for s in (-1,1):
    for q in (-1,1):
        x,y=5.3*s,4*q; P=[scat(x-.05,x+.05,y-.05,y+.05,-.02,6.),scat(x-.15,x+.15,y-.15,y+.15,-.02,0),scat(x-.03,x+.03,y-.75,y+.75,5.97,6.03)]+[cil(x+a*.11,y+b_*.11,-.01,.03,.014,6,1) for a in(-1,1) for b_ in(-1,1)]
        for e in (-.5,.5):
            M=Matrix.Translation((x-.1*s,y+e,6.1))@Matrix.Rotation(-s*math.radians(28),4,'Y'); v,f,_=scat(-.17,.17,-.24,.24,-.03,.03); P.append(([M@Vector(k) for k in v],FC,0)); v,f,_=scat(-.14,.14,-.21,.21,-.034,-.029); P.append(([M@Vector(k) for k in v],FC,2))
            for j in range(6): v,f,_=scat(-.15+.05*j,-.14+.05*j,-.2,.2,.03,.07); P.append(([M@Vector(k) for k in v],FC,0))
        o=unisci('faro',P,[ACC,ZIN,LED],.004); o['luce']=0.; sale(o,.84+.03*(q>0)+.015*(s>0),.94+.03*(q>0)+.015*(s>0),6.3); L=area('lf',(x-.2*s,y,5.95),(x*.12,y*.75,0),1.1,1,(1,.97,.9),.5); L.data.spread=math.radians(150); FARI.append((o,L))
# pelo del tappeto vicino alla camera bassa
def pelo():
    n=170000; y=-8.6+9*rng.random(n)**2.1; x=(rng.random(n)-.5)*(2.2+(y+8.6)*1.55); K=3; P=np.zeros((n,K,3)); a=rng.random(n)*6.28; inc=.006+.007*rng.random(n); h=.009+.006*rng.random(n)
    for j in range(K): s=j/(K-1); P[:,j]=np.c_[x+np.cos(a)*inc*s**1.5,y+np.sin(a)*inc*s**1.5-.003*s,h*s*(1-.15*s)-.001]
    o=capelli('pelo',P,np.tile([.00085,.0007,.0003],(n,1)),TAP); lk.objects.link(o); o['cy']=99.; o['sabbia']=99.; return o
# ---------- luce e aria
mondo_=mondo((.72,.86,1),1.); l=bpy.data.lights.new('sole','SUN'); l.angle=.035; l.color=(1,.955,.88); SO=nuovo('sole',l); SO.rotation_euler=(-Vector((-6,-5,9))).to_track_quat('-Z','Y').to_euler()
lk=bpy.data.collections.new('illuminati'); [lk.objects.link(o) for o in list(sc.collection.objects) if o.type=='MESH']; [setattr(L.light_linking,'receiver_collection',lk) for _,L in FARI]
bpy.ops.mesh.primitive_plane_add(size=160,location=(0,0,-.951)); pl=bpy.context.object; pl.is_shadow_catcher=True
cam=bpy.data.cameras.new('c'); co=nuovo('c',cam); sc.camera=co; cam.sensor_width=36; cam.dof.use_dof=True; cam.clip_end=500; motore(W,H,int(SPP),True,4); sc.cycles.adaptive_threshold=.05; sc.cycles.glossy_bounces=2; sc.cycles.transparent_max_bounces=24
ZN=1.
def notte(n):  # 0 giorno, 1 sera con i fari accesi
    e=lis(n); mondo_.inputs[1].default_value=.42*(1-e)+.16*e; mondo_.inputs[0].default_value=(*[a+(b_-a)*e for a,b_ in zip((.72,.86,1),(.25,.42,1))],1); l.energy=3.2*(1-e)**1.5
    for i,(o,L) in enumerate(FARI): k=span(n,.1+.17*i,.3+.17*i); o['luce']=float(k); L.data.energy=520*k; L.hide_render=k<=0; o.update_tag()
def stato(c):
    soletta['cy']=float(-10.8+21.7*span(c,.015,.13)); soletta.hide_render=c<=.015
    for i,(o,ro) in enumerate(strisce):
        s=lis(span(c,.12+.022*i,.24+.022*i)); L=20*s; o['cy']=float(-10+L+.001); o.hide_render=s<=0; o['sabbia']=float(-11.+27*span(c,.33,.45)); r=(.04+math.sqrt(max(0,20-L)*.032/math.pi))*max(.01,lis(span(c,.075,.12))); ro.hide_render=s>=1 or c<.075; ro.scale=(1,r,r); ro.location=(0,-10+L+r*.35,r-.012); o.update_tag()
    for o,a,b_,h in TT:
        s=span(c,a,b_); s=1-(1-s)**2.4; o.location.z=-(h+.02)*(1-s); o.hide_render=s<=0
    n=lis(span(c,.80,.88)); 
    for o in RN: o['cx']=float(-4.95+9.95*n); o.hide_render=n<=0; o.update_tag()
def punti(P,t):  # catmull-rom su una lista di (t, valori)
    for i in range(len(P)-1):
        if t<=P[i+1][0] or i==len(P)-2: break
    q=lambda j:np.array(P[min(max(j,0),len(P)-1)][1],float); a,b_,c,d=q(i-1),q(i),q(i+1),q(i+2); u=cl((t-P[i][0])/(P[i+1][0]-P[i][0])); T=lambda j:P[min(max(j,0),len(P)-1)][0]
    m1=(c-a)/max(1e-6,T(i+1)-T(i-1))*(T(i+1)-T(i)); m2=(d-b_)/max(1e-6,T(i+2)-T(i))*(T(i+1)-T(i)); return (2*u**3-3*u*u+1)*b_+(u**3-2*u*u+u)*m1+(-2*u**3+3*u*u)*c+(u**3-u*u)*m2
# camera: posizione, bersaglio, semiapertura tangente orizzontale (g) o verticale (p)
if V=='g': CAM=[(0,(-19,-31,20.5,0,.2,-.4,.40)),(20,(-14.5,-33,19,0,.2,.2,.385)),(40,(-9,-34,16.5,0,0,1.,.385)),(46,(-5.5,-29.5,13.5,0,0,1.2,.39)),(52,(-1.6,-18.5,8.6,0,1,1.1,.47)),(57,(-.3,-11.7,5.05,0,2,.9,.62)),(60,(0,-9.75,2.6,0,2.4,.8,.68)),(63,(0,-9.05,.92,0,4,.98,.70))]
else: CAM=[(0,(-13,-35,27,.9,-.6,0,.47)),(20,(-9.5,-36.5,25.5,-.2,-.6,.2,.47)),(40,(-5.5,-37.5,23,-.9,-.4,.6,.47)),(46,(-3.4,-31,18,-.5,0,1.,.49)),(52,(-1,-19,10,0,.8,1.,.66)),(57,(-.2,-11.9,5.1,0,2,.9,.9)),(60,(0,-9.8,2.6,0,2.4,.8,.98)),(63,(0,-9.05,.92,0,4,.85,1.0))]
def camera(k):
    v=punti(CAM,k); p=Vector(v[:3]); T=Vector(v[3:6]); co.location=p; co.rotation_euler=(T-p).to_track_quat('-Z','Y').to_euler(); cam.sensor_fit='HORIZONTAL' if V=='g' else 'VERTICAL'; cam.sensor_height=36; sh=1-lis(span(k,38,52)); cam.lens=18/v[6]*(1-.05*sh); cam.shift_x=-.078*sh if V=='g' else 0; cam.shift_y=0 if V=='g' else -.11*sh; d=(T-p).length; n=span(k,48,60); cam.dof.focus_distance=d*(1-n)+6*n; cam.dof.aperture_fstop=(.14*(1-n)+1.6*n)*cam.lens/40; return v
def matrice():
    bpy.context.view_layer.update(); r=sc.render; P=co.calc_matrix_camera(bpy.context.evaluated_depsgraph_get(),x=r.resolution_x,y=r.resolution_y)@co.matrix_world.inverted(); return [round(P[i][j],5) for i in (0,1,3) for j in range(4)]
PE=None
def quadro(k):
    global PE
    stato(min(1,k/39)); notte(span(k,39,46)); camera(k)
    for o in FILI: o.hide_render=o.hide_render or k<50
    for o in VELI: o.hide_render=o.hide_render or k>=50
    if k>=54 and PE is None: PE=pelo()
if FR=='matrici':
    M=[]
    for k in range(NF): camera(KI(k)); M.append(matrice())
    json.dump(M,open(f'{OUT}/mat-{V}.json','w')); print('RESO matrici')
elif FR=='gioco' or FR=='rete':
    quadro(63)
    if FR=='rete':   # solo la rete davanti alla palla
        for o in list(sc.collection.objects):
            if o.type in('MESH','CURVES') and o not in RN and not o.name.startswith('palir'): o.visible_camera=False
        pl.hide_render=True
    scatta(f'{OUT}/{FR}-{V}.png')
elif FR.startswith('alto'):
    stato(1); [setattr(o,'hide_render',True) for o in FILI]; notte(1 if 'notte' in FR else 0); cam.type='ORTHO'; cam.sensor_fit='AUTO'; cam.ortho_scale=23.6; co.location=(0,0,60); co.rotation_euler=(0,0,0); cam.dof.use_dof=False; scatta(f'{OUT}/{FR}.png')
else:
    for k in FR.split(','):
        k=int(k); f=f'{OUT}/{V}_{k:03d}.png'
        if os.path.exists(f): continue
        quadro(KI(k)); scatta(f)
