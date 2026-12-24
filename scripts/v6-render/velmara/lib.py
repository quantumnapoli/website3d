# VELMARA: geometrie, materiali e luci. Unità: 1 = 1 cm.
import bpy, bmesh, math, os, sys, time, random
import numpy as np
from mathutils import Vector, Matrix
R=math.radians; pi=math.pi
def cl(x,a=0.,b=1.): return max(a,min(b,x))
def ss(x,a=0.,b=1.): t=cl((x-a)/(b-a)); return t*t*(3-2*t)
def mix(a,b,t): return a+(b-a)*t
def lin(h): h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def link(me,n,mat=None,par=None):
    o=bpy.data.objects.new(n,me); sc.collection.objects.link(o)
    if mat: me.materials.append(mat)
    if par: o.parent=par
    return o
def vuoto(n,par=None): return link(None,n,None,par)
def mesh(n,vs,fs,mat=None,par=None,smooth=35):
    me=bpy.data.meshes.new(n); me.from_pydata([tuple(v) for v in vs],[],fs); me.validate(); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    if smooth: me.shade_smooth(); me.set_sharp_from_angle(angle=R(smooth))
    return link(me,n,mat,par)
def bevel(o,w,s=3,ang=30): m=o.modifiers.new('b','BEVEL'); m.width=w; m.segments=s; m.limit_method='ANGLE'; m.angle_limit=R(ang); m.harden_normals=True; return o
# --- gemme: poliedri veri, tagliati piano per piano
def taglia(n,piani,mat,par=None,L=4):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=L)
    for p,nn in piani:
        g=bm.verts[:]+bm.edges[:]+bm.faces[:]; r=bmesh.ops.bisect_plane(bm,geom=g,plane_co=p,plane_no=nn,clear_outer=True,dist=1e-6)
        ed=[e for e in r['geom_cut'] if isinstance(e,bmesh.types.BMEdge)]
        if ed: bmesh.ops.edgenet_fill(bm,edges=ed)
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); return link(me,n,mat,par)
def P3(a,b,c):
    a,b,c=map(Vector,(a,b,c)); n=(b-a).cross(c-a).normalized(); return (a,n if n.dot(a)>0 else -n)
def pol(r,f,z): return (r*math.cos(f),r*math.sin(f),z)
def brillante(n,mat,par=None,tav=.56,ca=34.5,pa=40.8,g=.018,nseg=96):
    q=pi/8; h=g+(1-tav)*math.tan(R(ca)); pl=[((0,0,h),(0,0,1))]; c=math.cos(q)
    rs=.775; zs=g+(1-rs*c)*math.tan(R(ca)); rl=.24; zl=-g-(1-rl*c)*math.tan(R(pa))
    for k in range(8):
        f=k*2*q; d=(math.cos(f),math.sin(f))
        pl.append((pol(1,f,g),Vector((d[0]*math.sin(R(ca)),d[1]*math.sin(R(ca)),math.cos(R(ca))))))
        pl.append((pol(1,f,-g),Vector((d[0]*math.sin(R(pa)),d[1]*math.sin(R(pa)),-math.cos(R(pa))))))
        pl.append(P3(pol(tav,f,h),pol(tav,f+2*q,h),pol(rs,f+q,zs)))
        for s in (1,-1):
            pl.append(P3(pol(1,f,g),pol(1,f+s*q,g*1.0001+.012),pol(rs,f+s*q,zs)))
            pl.append(P3(pol(1,f,-g),pol(1,f+s*q,-g-.012),pol(rl,f+s*q,zl)))
    for k in range(nseg): f=(k+.5)*2*pi/nseg; pl.append((pol(1,f,0),(math.cos(f),math.sin(f),0)))
    return taglia(n,pl,mat,par)
def smeraldo(n,mat,par=None,lx=1.32,ly=.95,co=.3):
    # taglio a gradini, angoli smussati
    D=[((1,0),lx),((-1,0),lx),((0,1),ly),((0,-1),ly)]+[((a*.7071,b*.7071),(lx+ly-co)*.7071) for a in (1,-1) for b in (1,-1)]
    pl=[((0,0,.36),(0,0,1))]
    for (x,y),d in D:
        pl.append(((x*d,y*d,0),(x,y,0)))
        for a,off,z in ((46,0,.03),(34,.13,.165),(24,.29,.274)): pl.append(((x*(d-off),y*(d-off),z),(x*math.sin(R(a)),y*math.sin(R(a)),math.cos(R(a)))))
        for a,off,z in ((56,0,-.03),(46,.19,-.31),(37,.45,-.58)): pl.append(((x*(d-off),y*(d-off),z),(x*math.sin(R(a)),y*math.sin(R(a)),-math.cos(R(a)))))
    return taglia(n,pl,mat,par)
# --- materiali
def nodi(n): m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; return m,t,t.nodes['Principled BSDF']
def N(t,k,**v):
    n=t.nodes.new(k)
    for a,b in v.items():
        if a.startswith('_'): n.inputs[a[1:].replace('_',' ')].default_value=b
        else: setattr(n,a,b)
    return n
def noise(t,sc_,det=3,obj=True,src=None):
    c=N(t,'ShaderNodeTexCoord'); n=N(t,'ShaderNodeTexNoise',_Scale=sc_,_Detail=det); t.links.new(src or c.outputs['Object' if obj else 'Generated'],n.inputs['Vector']); return n
def rampa(t,src,a,b,va,vb):
    m=N(t,'ShaderNodeMapRange'); m.inputs[1].default_value=a; m.inputs[2].default_value=b; m.inputs[3].default_value=va; m.inputs[4].default_value=vb; t.links.new(src,m.inputs[0]); return m.outputs[0]
METALLI={'giallo':(1.0,.655,.27),'bianco':(.86,.85,.82),'rosa':(.98,.60,.44)}
def oro(n,col,r0=.045,r1=.13,bump=.012):
    m,t,p=nodi(n); p.inputs['Base Color'].default_value=(*METALLI[col],1); p.inputs['Metallic'].default_value=1
    a=noise(t,3.2,5); t.links.new(rampa(t,a.outputs[0],.35,.7,r0,r1),p.inputs['Roughness'])
    c=N(t,'ShaderNodeTexCoord'); mp=N(t,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(14,90,14); t.links.new(c.outputs['Object'],mp.inputs[0]); g=noise(t,3,4,src=mp.outputs[0])
    b=N(t,'ShaderNodeBump'); b.inputs['Strength'].default_value=bump; b.inputs['Distance'].default_value=.05; t.links.new(g.outputs[0],b.inputs['Height']); t.links.new(b.outputs[0],p.inputs['Normal']); return m
GEMME={'diamante':((1,1,1),2.417,55,None,0),'zaffiro':((.55,.68,.98),1.77,72,(.04,.14,.85),1.5),'smeraldo':((.62,.95,.76),1.58,76,(.01,.62,.27),1.5),'rubino':((.98,.55,.6),1.77,72,(.86,.02,.09),1.5)}
def gemma(n,k,scala=.4):
    col,ior,abbe,ass,den=GEMME[k]; m,t,p=nodi(n); p.inputs['Base Color'].default_value=(1,1,1,1) if ass else (*col,1)
    p.inputs['Roughness'].default_value=0; p.inputs['IOR'].default_value=ior; p.inputs['Transmission Weight'].default_value=1; p.inputs['Transmission Dispersion Scale'].default_value=1.; p.inputs['Transmission Dispersion Abbe Number'].default_value=abbe*1.1
    if ass: v=N(t,'ShaderNodeVolumeAbsorption'); v.inputs['Color'].default_value=(*ass,1); v.inputs['Density'].default_value=den/scala; t.links.new(v.outputs[0],t.nodes['Material Output'].inputs['Volume'])
    return m
# --- anello: gambo a D rastremato + castone a quattro griffe
RI=.86
def profilo(w,th,k=20):
    # sezione: interno appena bombato, fianchi stondati, esterno a mandorla. (y, spessore)
    P=[]
    for i in range(k*2):
        a=2*pi*i/(k*2); c,s=math.cos(a),math.sin(a); e=.62 if s>0 else .32
        y=w/2*math.copysign(abs(c)**.72,c); z=th*(.42+ (.58*abs(s)**.9 if s>0 else -.42*abs(s)**e)); P.append((y,z))
    return P
def gambo(n,mat,par=None,w0=.27,w1=.185,t0=.155,t1=.15,seg=220,ri=RI,spalla=0.):
    vs=[];fs=[];k=40
    for i in range(seg):
        a=2*pi*i/seg; u=(1+math.cos(a))/2; w=mix(w0,w1,u**1.6); th=mix(t0,t1,u)+spalla*math.exp(-(a if a<pi else 2*pi-a)**2/.03)
        for y,z in profilo(w,th): r=ri+z; vs.append((r*math.sin(a),y,r*math.cos(a)))
    for i in range(seg):
        for j in range(k): a=i*k+j; b=i*k+(j+1)%k; c=((i+1)%seg)*k+(j+1)%k; d=((i+1)%seg)*k+j; fs.append((a,b,c,d))
    return mesh(n,vs,fs,mat,par,60)
def tubo(n,pts,rad,mat,par=None,k=20,sch=1.,cap=True,smooth=60):
    # tubo lungo una curva, raggio variabile, sezione schiacciabile, punte arrotondate
    pts=[Vector(p) for p in pts]; vs=[];fs=[]; up=None; T=[(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized() for i in range(len(pts))]
    for i,p in enumerate(pts):
        if up is None: up=T[0].orthogonal().normalized()
        up=(up-T[i]*up.dot(T[i])).normalized(); b=T[i].cross(up)
        for j in range(k): a=2*pi*j/k; vs.append(p+(up*math.cos(a)*sch+b*math.sin(a))*rad[i])
    for i in range(len(pts)-1):
        for j in range(k): fs.append((i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j))
    if cap: fs.append(tuple(range(k))[::-1]); fs.append(tuple((len(pts)-1)*k+j for j in range(k)))
    return mesh(n,vs,fs,mat,par,smooth)
def curva(P,n=40):
    P=[Vector(p) for p in P]; Q=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]; o=[]; m=len(P)-1
    for i in range(n+1):
        t=i/n*m; k=min(int(t),m-1); u=t-k; a,b,c,d=Q[k:k+4]; o.append(.5*((2*b)+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3))
    return o
def castone(n,mat,par,rg=.42,zc=0.,piega=1.,ng=4):
    # zc = altezza del filetto della pietra; piega 0 = griffe aperte, 1 = chiuse sulla corona
    ob=[]; z0=zc-.375
    for k in range(ng):
        f=pi/4+k*2*pi/ng if ng==4 else k*2*pi/ng+pi/6; P=[]; rad=[]
        def q(r,z): P.append((r*math.cos(f),r*math.sin(f),z))
        ap=(1-piega)
        q(.09,z0); q(.15,z0+.10); q(rg*.76,zc-.17); q(rg*1.055,zc-.03); q(rg*(1.055+.05*ap),zc+.03); q(rg*(.975+.22*ap),zc+.066+.03*ap); q(rg*(.85+.42*ap),zc+.088+.09*ap)
        c=curva(P,46); rad=[mix(.042,.031,ss(i/46,0,.7)) for i in range(47)]
        for i in range(7): rad[46-i]*=math.sqrt(max(.02,1-((6-i)/6.6)**2)) if i<7 else 1
        for i,(x) in enumerate(c):
            if i>39: pass
        # punta stondata: gli ultimi anelli si chiudono
        ln=[0]; 
        for i in range(46,0,-1): ln.append(ln[-1]+(c[i]-c[i-1]).length)
        for i in range(47):
            d=ln[46-i]; r=.031
            if d<r: rad[i]=max(.002,math.sqrt(max(0,r*r-(r-d)**2)))
        ob.append(tubo(f'{n}g{k}',c,rad,mat,par,20))
    def cerchio(r,z,s,nn): return anellino(nn,r,z,s,mat,par)
    ob.append(anellino(n+'c1',rg*.70,zc-.215,.030,mat,par)); ob.append(anellino(n+'c0',.125,z0+.03,.045,mat,par)); return ob
def anellino(n,r,z,s,mat,par,seg=96,k=20,sz=1.25):
    vs=[];fs=[]
    for i in range(seg):
        a=2*pi*i/seg
        for j in range(k): b=2*pi*j/k; q=r+s*math.cos(b); vs.append((q*math.cos(a),q*math.sin(a),z+s*sz*math.sin(b)))
    for i in range(seg):
        for j in range(k): fs.append((i*k+j,i*k+(j+1)%k,((i+1)%seg)*k+(j+1)%k,((i+1)%seg)*k+j))
    return mesh(n,vs,fs,mat,par,60)
def rivolta(n,prof,mat,par=None,seg=128,smooth=35):
    vs=[];fs=[];k=len(prof)
    for i in range(seg):
        a=2*pi*i/seg
        for r,z in prof: vs.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(seg):
        for j in range(k-1): fs.append((i*k+j,i*k+j+1,((i+1)%seg)*k+j+1,((i+1)%seg)*k+j))
    o=mesh(n,vs,fs,mat,par,smooth); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=R(smooth)); return o
ZP=RI+.15+.345
def anello(metallo,pietra,par=None,rg=.42,piega=1.):
    e=vuoto('anello',par); M=oro('oro',metallo); g=gambo('gambo',M,e); c=castone('cast',M,vuoto('testa',e),rg,ZP,piega); 
    s=brillante('pietra',gemma('gemma',pietra,rg),e); s.scale=(rg,)*3; s.location=(0,0,ZP); s.rotation_euler[2]=pi/8; return e,[g]+c,s
# --- luci da studio
def pannello(n,pos,mira,lx,ly,pot,col=(1,1,1),par=None,cam=False,spread=180):
    l=bpy.data.lights.new(n,'AREA'); l.shape='RECTANGLE'; l.size=lx; l.size_y=ly; l.energy=pot; l.color=col; l.spread=R(spread); o=bpy.data.objects.new(n,l); sc.collection.objects.link(o); o.location=pos; o.rotation_euler=(Vector(mira)-Vector(pos)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=cam
    if par: o.parent=par
    return o
def mondo(basso='#6f8a82',alto='#e9f1ee',forza=.55,cam=None):
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; t=w.node_tree; bg=t.nodes['Background']; c=N(t,'ShaderNodeTexCoord'); s=N(t,'ShaderNodeSeparateXYZ'); t.links.new(c.outputs['Generated'],s.inputs[0]); r=N(t,'ShaderNodeValToRGB'); e=r.color_ramp; e.elements[0].position=.30; e.elements[0].color=lin(basso); e.elements[1].position=.78; e.elements[1].color=lin(alto)
    m=rampa(t,s.outputs[2],-1,1,0,1); t.links.new(m,r.inputs[0]); t.links.new(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=forza; return bg
def camera(lens=85,f=None):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); sc.camera=o; c.lens=lens; c.clip_end=500
    if f: c.dof.use_dof=True; c.dof.aperture_fstop=f
    return o
def guarda(co,pos,mira,fuoco=None,roll=0):
    co.location=pos; q=(Vector(mira)-Vector(pos)).to_track_quat('-Z','Y'); co.rotation_euler=(q@Matrix.Rotation(roll,3,'Z').to_quaternion()).to_euler(); co.data.dof.focus_distance=(Vector(fuoco or mira)-Vector(pos)).length
def motore(W,H,spp,alfa=False,rimb=14,soglia=.03):
    sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=spp; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=rimb; cy.diffuse_bounces=2; cy.glossy_bounces=4; cy.transmission_bounces=rimb; cy.transparent_max_bounces=16; cy.volume_bounces=0; cy.caustics_reflective=False; cy.caustics_refractive=True; cy.sample_clamp_indirect=6; cy.sample_clamp_direct=0; cy.blur_glossy=.2; cy.use_adaptive_sampling=True; cy.adaptive_threshold=soglia; sc.render.use_persistent_data=True
    sc.render.resolution_x=W; sc.render.resolution_y=H; sc.view_settings.view_transform='Khronos PBR Neutral'; sc.render.film_transparent=alfa; im=sc.render.image_settings; im.file_format='PNG'; im.color_mode='RGBA' if alfa else 'RGB'
def scatta(f):
    if os.path.exists(f): return
    a=time.time(); sc.render.filepath=f; bpy.ops.render.render(write_still=True); print('RESO',os.path.basename(f),round(time.time()-a,1),flush=True)
if os.environ.get('RIT'):
    x0,x1,y0,y1=map(float,os.environ['RIT'].split(',')); r=sc.render; r.use_border=True; r.use_crop_to_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=x0,x1,y0,y1
