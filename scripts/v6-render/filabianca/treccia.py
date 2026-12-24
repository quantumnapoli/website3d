# Treccia di mozzarella: geometria procedurale (numpy) + Cycles.
# uso: treccia.py <out> <W> <H> <spp> <vista> <fotogrammi "0,5,9" oppure "a-b">   vista = seq | eroe
import bpy, sys, math, time, os
import numpy as np
from mathutils import Vector
OUT,W,H,SPP,VISTA,FR=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5],sys.argv[6]
def lin(h): h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
ROSSO=lin('#d8391b')
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
NF=40; NT=9          # 0..NT-1: si tira; NT..NF-1: si intreccia
TH=math.pi*5.1       # avanzamento totale della treccia (ogni incrocio = pi/3*... )
A,B=.60,.40; K=1.95; RB=.50; RL=.33; S=9.9
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
rng=np.random.default_rng(7)
onde=[[(rng.uniform(.5,1),rng.uniform(.5,2.2),rng.uniform(0,6.28)) for _ in range(5)] for _ in range(3)]
def ond(k,s,g=0): return sum(a*np.sin(f*s*(1+g)+p+g) for a,f,p in onde[k])/3
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def fili(tira,intr):
    """centro, raggio, ascissa per i tre capi. tira 0..1, intr 0..1"""
    thp=.55+intr*TH; out=[]
    n=520; z=np.linspace(0,13,n)
    for k in range(3):
        ph=2*math.pi*k/3
        t=smin(K*z+.55,np.full(n,thp),1.1)
        sotto=ss(0,2.6,K*z+.55-thp)                 # 0 gia' intrecciato, 1 capo libero
        fine=1-ss(.93,1.,intr)*0
        ap=ss(-.1,.9,z)                              # in cima si raccolgono nel nodo
        a=A*(1+.62*sotto*(1-.35*ss(.9,1,intr)))*(.25+.75*ap); b=B*(1+.25*sotto)*(.3+.7*ap)
        x=a*np.sin(t+ph); y=b*np.sin(2*(t+ph))
        x+=.05*ond(k,z)*ap+sotto*.10*np.sin(z*.5+k*2+intr*9)*ap; y+=.04*ond(k,z,.4)*ap
        P=np.stack([x,y,-z],1)
        L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))])
        Sk=(1.7+(S-1.7+.45*math.sin(k*2.1+1))*tira)
        s=np.linspace(0,Sk,560); Q=np.stack([np.interp(s,L,P[:,i]) for i in range(3)],1); so=np.interp(s,L,sotto)
        q=s/Sk
        rl=RL*(1.0-.30*np.sin(np.pi*np.clip(q,0,1))**1)*(1.55-.55*tira)      # tirando si assottiglia
        r=RB*(1-so)+rl*so
        r=r*(1+.17*ond(k,s*1.3,.2)); r*= .72+.28*ss(0,1.1,s)
        r*=1-(.15+.52*tira)*ss(Sk-2.6,Sk-.05,s)**1.4          # la punta si assottiglia
        cod=np.sqrt(np.clip(1-np.clip((s-Sk+.24)/.24,0,1)**2,0,1)); r=r*np.maximum(cod,.0)+.002
        r*=np.sqrt(np.clip(s/.30,0,1))*1+.0
        out.append((Q,r,s,so))
    return out
def tubo(Q,r,s,so,k,M=112):
    T=np.gradient(Q,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]
    N=np.zeros_like(Q); N[0]=np.cross(T[0],[0,1,0]); N[0]/=np.linalg.norm(N[0])
    for i in range(1,len(Q)):
        v=N[i-1]-T[i]*np.dot(N[i-1],T[i]); N[i]=v/np.linalg.norm(v)
    Bn=np.cross(T,N); a=np.linspace(0,2*np.pi,M,endpoint=False)
    tw=s*.55+k; aa=a[None,:]+0*s[:,None]
    f=aa+tw[:,None]                                                  # pieghe lungo il filo, con torsione
    S_=s[:,None]
    pie=.020*np.sin(3*f+.8*np.sin(S_*1.1+k))+.014*np.sin(7*f+1.3*np.sin(S_*.9+2*k)+k)+.008*np.sin(13*f+1.7*np.sin(S_*1.4+k))
    pie*= (.7+.9*np.sin(S_*.8+k*2)**2); pie+=.006*np.sin(23*f+2.3*np.sin(S_*1.9+k))+.004*np.sin(37*f+2.9*np.sin(S_*2.3+k*3))
    # solco: la pasta ripiegata su se stessa
    g=np.angle(np.exp(1j*(f-1.2*np.sin(S_*.45+k*1.7)-k))); pie-=.055*np.exp(-(g/.10)**2)*ss(.3,1.,S_)
    R=r[:,None]*(1+pie*1.25); el=1+.10*(1-so)[:,None]*np.cos(2*aa)
    V=Q[:,None,:]+(R*el*np.cos(aa))[...,None]*N[:,None,:]+(R/el*np.sin(aa))[...,None]*Bn[:,None,:]
    F=np.stack([np.cos(f)*.5,np.sin(f)*.5,np.broadcast_to(S_*.055+k*3,f.shape)],-1)
    n=len(Q); i=np.arange(n-1)[:,None]*M; j=np.arange(M)[None,:]; j2=(j+1)%M
    q=np.stack([i+j,i+j2,i+M+j2,i+M+j],-1).reshape(-1,4)
    return V.reshape(-1,3),F.reshape(-1,3),q
def nodo():
    """il nodo in cima: la pasta raccolta e girata"""
    m,n=150,200; u=np.linspace(0,np.pi,m)[:,None]; v=np.linspace(0,2*np.pi,n,endpoint=False)[None,:]
    sp=v+2.1*np.cos(u)*1.2; pie=.05*np.sin(4*sp)+.018*np.sin(9*sp+1)+.007*np.sin(21*sp)
    g=np.angle(np.exp(1j*(sp*1-1.))); pie=pie*np.sin(u)**.7-.10*np.exp(-(g/.14)**2)*np.sin(u)
    R=1+pie; V=np.stack([.80*R*np.sin(u)*np.cos(v),.66*R*np.sin(u)*np.sin(v),.62*R*np.cos(u)+.02*v*0+.05],-1).reshape(-1,3)
    F=np.stack([np.cos(sp)*.5*np.sin(u),np.sin(sp)*.5*np.sin(u),u*.09+0*v+20],-1).reshape(-1,3)
    i=np.arange(m-1)[:,None]*n; j=np.arange(n)[None,:]; j2=(j+1)%n
    return V,F,np.stack([i+j,i+n+j,i+n+j2,i+j2],-1).reshape(-1,4)
def materiale():
    m=bpy.data.materials.new('pasta'); t=m.node_tree; b=t.nodes['Principled BSDF']; N=t.nodes.new; L=t.links.new
    b.inputs['Base Color'].default_value=(.94,.92,.85,1); b.inputs['Roughness'].default_value=.30
    b.inputs['Subsurface Weight'].default_value=.85; b.inputs['Subsurface Radius'].default_value=(1.,.72,.40); b.inputs['Subsurface Scale'].default_value=.13
    b.inputs['Coat Weight'].default_value=.9; b.inputs['Coat Roughness'].default_value=.09; b.inputs['Specular IOR Level'].default_value=.5
    at=N('ShaderNodeAttribute'); at.attribute_name='fib'
    n1=N('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=22; n1.inputs['Detail'].default_value=5; n1.inputs['Roughness'].default_value=.62; L(at.outputs['Vector'],n1.inputs['Vector'])
    g=N('ShaderNodeNewGeometry'); n2=N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=3.4; n2.inputs['Detail'].default_value=4; L(g.outputs['Position'],n2.inputs['Vector'])
    b1=N('ShaderNodeBump'); b1.inputs['Strength'].default_value=.26; b1.inputs['Distance'].default_value=.035; L(n1.outputs['Fac'],b1.inputs['Height'])
    b2=N('ShaderNodeBump'); b2.inputs['Strength'].default_value=.5; b2.inputs['Distance'].default_value=.10; L(n2.outputs['Fac'],b2.inputs['Height']); L(b1.outputs['Normal'],b2.inputs['Normal'])
    L(b2.outputs['Normal'],b.inputs['Normal'])
    b3=N('ShaderNodeBump'); b3.inputs['Strength'].default_value=.28; b3.inputs['Distance'].default_value=.05; L(n1.outputs['Fac'],b3.inputs['Height']); L(b3.outputs['Normal'],b.inputs['Coat Normal'])
    r=N('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.35; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=.20; r.inputs['To Max'].default_value=.44; L(n2.outputs['Fac'],r.inputs['Value']); L(r.outputs['Result'],b.inputs['Roughness'])
    return m
MAT=materiale(); vecchio=[None]
def scena(f):
    if f<NT: tira=float(ss(-.12,1,np.array(f/(NT-1)))); intr=0.
    else: tira=1.; intr=(f-NT+1)/(NF-NT)
    VV,FF,QQ=[],[],[]; o=0
    pezzi=[tubo(*c,k) for k,c in enumerate(fili(tira,intr))]+[nodo()]
    for V,Fa,q in pezzi: VV.append(V); FF.append(Fa); QQ.append(q+o); o+=len(V)
    V=np.concatenate(VV); q=np.concatenate(QQ); Fc=np.concatenate(FF)
    e=lambda a,b,c,p:np.sin(V@np.array([a,b,c])+p)
    d=np.stack([e(2.1,1.3,1.7,0)+.6*e(-3.3,2.2,2.9,1)+.35*e(5.1,-4.2,4.4,2),e(1.6,2.3,-1.9,3)+.6*e(3.1,3.4,2.3,.5),.7*e(2.6,-1.2,1.5,4)+.35*e(4.1,3.3,-5.2,1)],1)
    V=V+d*.036*np.clip((-V[:,2:3]+.8)/1.2,0,1)
    me=bpy.data.meshes.new('t'); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.astype('f4').ravel()); me.loops.add(q.size); me.loops.foreach_set('vertex_index',q.astype('i4').ravel())
    me.polygons.add(len(q)); me.polygons.foreach_set('loop_start',np.arange(0,q.size,4,dtype='i4'))
    at=me.attributes.new('fib','FLOAT_VECTOR','POINT'); at.data.foreach_set('vector',np.concatenate(FF).astype('f4').ravel())
    me.update(calc_edges=True); me.polygons.foreach_set('use_smooth',np.ones(len(q),bool)); me.materials.append(MAT)
    if vecchio[0]: bpy.data.objects.remove(vecchio[0])
    ob=bpy.data.objects.new('t',me); sc.collection.objects.link(ob); vecchio[0]=ob
    return ob
def area(loc,tgt,sx,sy,e,col=(1,1,1)):
    l=bpy.data.lights.new('a','AREA'); l.energy=e; l.color=col; l.shape='RECTANGLE'; l.size=sx; l.size_y=sy
    o=bpy.data.objects.new('a',l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('w'); sc.world=w; w.node_tree.nodes['Background'].inputs[0].default_value=(1,.93,.85,1); w.node_tree.nodes['Background'].inputs[1].default_value=.34
c=-3.6
area((-7,-6.5,c+5),(0,0,c+.5),1.9,7,860,(1,.985,.96)); area((7.5,1.5,c+3),(0,0,c),1.2,9,760,(1,.97,.94)); area((0,-3,c+13),(0,0,c),4,4,450)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
def guarda(loc,tgt,lens,rollio=0):
    co.location=loc; q=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y'); e=q.to_euler(); co.rotation_euler=e; cam.lens=lens
    if rollio: co.rotation_euler=(q.to_matrix()@__import__('mathutils').Matrix.Rotation(rollio,3,'Z')).to_euler()
if VISTA=='seq': guarda((0,-30,-4.1),(0,0,-4.35),50); cam.sensor_fit='VERTICAL'; cam.sensor_height=36; cam.lens=36/ (10.6/30)
else: guarda((-3,-17,-2.2),(0,0,-3.2),62,math.radians(-52))
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=SPP; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=5; cy.diffuse_bounces=2; cy.glossy_bounces=2; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.03; cy.sample_clamp_indirect=4
sc.render.film_transparent=True; sc.render.resolution_x=W; sc.render.resolution_y=H; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
fr=[int(x) for x in FR.split(',')] if '-' not in FR else range(int(FR.split('-')[0]),int(FR.split('-')[1])+1)
for f in fr:
    p=f'{OUT}/{VISTA}_{f:03d}.png'
    if os.path.exists(p) and 'prove' not in OUT: continue
    scena(f); a=time.time(); sc.render.filepath=p; bpy.ops.render.render(write_still=True); print('RESO',p,round(time.time()-a,1),flush=True)
