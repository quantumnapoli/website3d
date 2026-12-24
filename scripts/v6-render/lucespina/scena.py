# LUCESPINA: una finestra a due ante nella sua stanza, costruita come una vera (misure in metri).
# uso: python -I scena.py <d|m> <cartella> <LxA> <campioni> <lavoro,lavoro,...>
# lavori: mNNN montaggio · aNNN apertura · s0..s3 luce di stagione · sNaMMM stagione+apertura · cNOME campione di finitura
import bpy, bmesh, sys, math, os, time, json, random
from mathutils import Vector, Matrix
from mathutils.geometry import tessellate_polygon
from bpy_extras.object_utils import world_to_camera_view
from shapely.geometry import Polygon, box, Point, MultiPolygon
from shapely.ops import unary_union
VER,OUT,RES,SPP,JOBS=sys.argv[1:6]; IW,IH=map(int,RES.split('x')); MOB=VER=='m'; JOBS=JOBS.split(',')
CAMP=JOBS[0][0]=='c'; NM,NA,NR=(40,14,21) if MOB else (50,18,25)
W,H,S=(1.72,2.0,.30) if MOB else (2.3,1.76,.30)
if CAMP: W,H,S=1.5,1.5,.30
Y0=.10; EPS=5e-5; os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def lin(h): h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'materiali.py')).read())
PZ=[] # (oggetto, z originali, nome, inizio, fine)
def ogg(n,vs,fs,m,liscia=30,smusso=0):
    me=bpy.data.meshes.new(n); me.from_pydata(vs,[],fs); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    me.materials.append(m); ob=bpy.data.objects.new(n,me); sc.collection.objects.link(ob)
    if liscia: me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(liscia))
    if smusso: b=ob.modifiers.new('b','BEVEL'); b.width=smusso; b.segments=3; b.limit_method='ANGLE'; b.angle_limit=.6; b.harden_normals=False
    return ob
def scat(n,a,b,m,smusso=.002):
    x0,y0,z0=a; x1,y1,z1=b; v=[(x,y,z) for z in (z0,z1) for x,y in ((x0,y0),(x1,y0),(x1,y1),(x0,y1))]
    return ogg(n,v,[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m,30,smusso)
def tondo(p,r): return p.buffer(-r,quad_segs=5).buffer(r,quad_segs=5).buffer(r*.0,quad_segs=5)
def pol(*r): return unary_union([box(*x) for x in r])
# lista di poligoni (s = distanza dal bordo del rettangolo, y = profondità) → quattro barre tagliate a 45°
def anello(n,geo,ret,m,lati='sdbt',ob_par=None):
    x0,x1,z0,z1=ret; vs=[];fs=[]
    gs=[g for g in (geo.geoms if hasattr(geo,'geoms') else [geo]) if g.geom_type=='Polygon' and g.area>1e-8]
    for g in gs:
        cer=[list(g.exterior.coords)[:-1]]+[list(i.coords)[:-1] for i in g.interiors]; tri=tessellate_polygon([[Vector((a,b,0)) for a,b in c] for c in cer]); piatto=[p for c in cer for p in c]
        for l in lati:
            A=[];B=[]
            for s,y in piatto:
                if l=='s': A.append((x0+s,y,z0+s)); B.append((x0+s,y,z1-s))
                if l=='d': A.append((x1-s,y,z0+s)); B.append((x1-s,y,z1-s))
                if l=='b': A.append((x0+s,y,z0+s)); B.append((x1-s,y,z0+s))
                if l=='t': A.append((x0+s,y,z1-s)); B.append((x1-s,y,z1-s))
            o=len(vs); N=len(piatto); vs+=A+B
            for t in tri: fs.append(tuple(o+i for i in t)); fs.append(tuple(o+N+i for i in t))
            k=0
            for c in cer:
                for i in range(len(c)): j=(i+1)%len(c); fs.append((o+k+i,o+k+j,o+N+k+j,o+N+k+i))
                k+=len(c)
    return ogg(n,vs,fs,m,34)
def cresce(ob,nome,a,b): PZ.append((ob,[v.co.z for v in ob.data.vertices],nome,a,b)); return ob
def cornice(n,geo,ret,m,nome,a,b,l=None):
    for la in (('s','d','b','t') if CAMP else ('sdb','t')):
        o=cresce(anello(n+la,geo,ret,m if not isinstance(m,tuple) else m[la in 'bt'],la),nome,a,b); o['alto']=la=='t'
        if l is not None: ANTE[l].append(o)

# ---------- profilo ----------
sp=.0028; y=lambda v:Y0+v
def guscio(p,r=.0016): p=tondo(p,r); return p.difference(p.buffer(-sp,quad_segs=4)),p.buffer(-sp-EPS,quad_segs=4)
TEL=pol((0,y(0),.045,y(.086)),(.044,y(.066),.066,y(.086)))
ANT=pol((.057,y(-.018),.104,y(.062)),(.103,y(.048),.125,y(.062)),(.037,y(-.018),.058,y(-.004)))
FER=pol((.1065,y(-.014),.127,y(.002)))
gT,iT=guscio(TEL); gA,iA=guscio(ANT); gF,iF=guscio(FER)
def seta(i,*r): return [i.intersection(box(*a)) for a in r]
t=.0019
cT=seta(iT,(0,y(.011),.045,y(.011)+t),(0,y(.022),.045,y(.022)+t),(0,y(.063),.045,y(.063)+t),(0,y(.074),.045,y(.074)+t),(.0445,y(.0688),.0445+t,y(.09)),(.021,y(.0002),.021+t,y(.011)-EPS),(.021,y(.0760),.021+t,y(.09)))
cA=seta(iA,(.057,y(-.0075),.104,y(-.0075)+t),(.057,y(.003),.104,y(.003)+t),(.057,y(.043),.104,y(.043)+t),(.057,y(.0525),.104,y(.0525)+t),(.0575,y(-.02),.0575+t,y(-.0075)-EPS),(.103,y(.0545),.103+t,y(.07)),(.079,y(-.02),.079+t,y(-.0075)-EPS))
def cavo(a,b,c,d,s=.0016,ap=.012): p=tondo(box(a,b,c,d),.0025); q=p.difference(p.buffer(-s)); m=(a+c)/2; return q.difference(box(m-ap/2,d-.004,m+ap/2,d+.01))
acT=cavo(.0065,y(.0265),.0385,y(.0605)); acA=cavo(.0635,y(.0075),.0975,y(.0405))
bul=lambda x,yy,r,b:unary_union([Point(x,yy).buffer(r),b])
gu1=unary_union([Point(.0555,y(.0639)).buffer(.00195),box(.0535,y(.0642),.0615,y(.0659))]); gu2=unary_union([Point(.0405,y(-.0021)).buffer(.0018),box(.0392,y(-.0039),.0445,y(-.0022))])
gu3=unary_union([Point(.1215,y(.0462)).buffer(.0017),box(.1085,y(.0452),.1225,y(.0479))]); gu4=unary_union([Point(.1235,y(.0039)).buffer(.0017),box(.110,y(.0022),.1245,y(.0052))])
feA=pol((.0535,y(.012),.0566,y(.030)))
VX=[(.0063,.0103),(.0233,.0273),(.0403,.0443)]; disG=.109
# ---------- parti ----------
FULL=(-W/2,W/2,S,S+H); GAP=.057-.034 # le due ante si toccano al centro
AS=(-W/2,.057-.0215,S,S+H); AD=(-.057+.0215,W/2,S,S+H)
ANTE=[[],[]]; col=FIN[JOBS[0][1:]] if CAMP else M['pvc']; colI=col
def su(l,ob): ANTE[l].append(ob); return ob
f=1/36 # passo dei fotogrammi nella fase ravvicinata (t 0..1)
cornice('telaio',gT,FULL,col,'telaio',.0,.11)
for i,c in enumerate(cT): cornice(f'ct{i}',c,FULL,M['pvc'],'camere',.12+i*.014,.19+i*.014)
cornice('acciaioT',acT,FULL,M['zinco'],'acciaio',.29,.36)
cornice('gu1',gu1,FULL,M['gomma'],'guarnizioni',.60,.66)
for l,R in enumerate((AS,AD)):
    cornice(f'anta{l}',gA,R,col,'anta',.37,.46,l)
    for i,c in enumerate(cA): cornice(f'ca{l}{i}',c,R,M['pvc'],'anta',.44+i*.008,.49+i*.008,l)
    cornice(f'acA{l}',acA,R,M['zinco'],'anta',.50,.545,l)
    cornice(f'fe{l}',feA,R,M['acciaio'],'ferramenta',.55,.60,l)
    cornice(f'gu2{l}',gu2,R,M['gomma'],'guarnizioni',.62,.67,l)
    cornice(f'gu3{l}',gu3,R,M['gomma'],'guarnizioni',.64,.69,l)
    x0,x1=R[0]+disG,R[1]-disG; z0,z1=S+disG,S+H-disG
    for i,(a,b) in enumerate(VX):
        v=scat(f'vetro{l}{i}',(x0,y(a),z0),(x1,y(b),z1),M['vetro'],0); su(l,cresce(v,'vetro',.70+(2-i)*.055,.77+(2-i)*.055))
    for i,(a,b) in enumerate(((.0104,.0232),(.0274,.0402))):
        cornice(f'can{l}{i}',box(disG+.001,y(a),disG+.0095,y(b)).buffer(-.0004),R,M['canalina'],'vetro',.755+(1-i)*.055,.80+(1-i)*.055,l)
    cornice(f'gu4{l}',gu4,R,M['gomma'],'fermavetro',.90,.95,l); cornice(f'fermav{l}',gF,R,col,'fermavetro',.92,.99,l)
# riporto centrale sull'anta che si apre per prima
rp=tondo(box(-.021,y(-.0285),.021,y(-.0185)),.003); 
def prisma(n,p,z0,z1,m):
    c=list(p.exterior.coords)[:-1]; N=len(c); return ogg(n,[(a,b,z0) for a,b in c]+[(a,b,z1) for a,b in c],[tuple(range(N)),tuple(range(N,2*N))]+[(i,(i+1)%N,N+(i+1)%N,N+i) for i in range(N)],m,34)
su(1,cresce(prisma('riporto',rp,S+.041,S+H-.041,col if not isinstance(col,tuple) else col[0]),'fermavetro',.95,1))
# cerniere
for l in (0,1):
    for z in ((S+.17,S+H-.17) if not CAMP else ()):
        xh=(-1 if l==0 else 1)*(W/2-.030); 
        for a,b in ((-.045,-.001),(.001,.045)): su(l,cresce(prisma(f'cern{l}{z}{a}',Point(xh,y(-.0275)).buffer(.0078,quad_segs=8),z+a,z+b,M['metalloB']),'ferramenta',.56,.6))
# maniglia
MZ=S+H*.5 if not CAMP else S+.36; MX=.0705
def lev(n,pts,r,m,sx=1):
    cu=bpy.data.curves.new(n,'CURVE'); cu.dimensions='3D'; s=cu.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for p,(c,h1,h2) in zip(s.bezier_points,pts): p.co=c; p.handle_left=h1; p.handle_right=h2
    cu.bevel_depth=r; cu.bevel_resolution=8; cu.use_fill_caps=True; cu.resolution_u=14; o=bpy.data.objects.new(n,cu); sc.collection.objects.link(o); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(m); me.shade_smooth(); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); return o
yr=y(-.018)
if CAMP and JOBS[0] in ('cantracite','cnoce'): M['maniglia']=liscio('manigliaC','#c4c5c4',.26,1,0,700,.04,.02)
ros=prisma('ros',tondo(box(-.015,-.034,.015,.034),.0149),0,.010,M['maniglia']); ros.data.transform(Matrix.Translation((MX,yr,MZ))@Matrix.Rotation(math.radians(90),4,'X')); b=ros.modifiers.new('b','BEVEL'); b.width=.0025; b.segments=4; b.limit_method='ANGLE'; b.angle_limit=.6
LEVA=lev('leva',[((0,.002,0),(0,.01,0),(0,-.014,0)),((0,-.046,-.018),(0,-.046,-.004),(0,-.046,-.045)),((0,-.044,-.128),(0,-.044,-.1),(0,-.044,-.129))],.0088,M['maniglia'])
for v in LEVA.data.vertices:
    if v.co.z<-.02: v.co.y=-.045+(v.co.y+.045)*.72
LEVA.location=(MX,yr-.009,MZ)
col2=lev('collo',[((0,.004,0),(0,.01,0),(0,-.0,0)),((0,-.012,0),(0,-.008,0),(0,-.014,0))],.0108,M['maniglia']); col2.location=(MX,yr-.009,MZ)
MAN=[ros,LEVA,col2]
# gruppi delle ante, girano sul cardine
PER=[]
for l in (0,1):
    e=bpy.data.objects.new(f'perno{l}',None); sc.collection.objects.link(e); e.location=((-1 if l==0 else 1)*(W/2-.030),y(-.0275),0); PER.append(e); bpy.context.view_layer.update()
    for o in ANTE[l]+(MAN if l==1 else []): o.parent=e; o.matrix_parent_inverse=e.matrix_world.inverted()

# ---------- muro, davanzale, stanza ----------
L=9
mu=box(-L,-.6,L,5).difference(box(-W/2,S-.0305,W/2,S+H)); q=[list(mu.exterior.coords)[:-1],list(mu.interiors[0].coords)[:-1]]
tr=tessellate_polygon([[Vector((a,b,0)) for a,b in c] for c in q]); fl=[p for c in q for p in c]; n=len(fl); vs=[(a,0,b) for a,b in fl]+[(a,.36,b) for a,b in fl]; fs=[tuple(i) for i in tr]+[tuple(n+j for j in i) for i in tr]+[(a,a+1 if a<7 else 4,(a+1 if a<7 else 4)+n,a+n) for a in range(4,8)]
muro=ogg('muro',vs,fs,M['muro'],30,.006)
scat('davanzale',(-W/2-.05,-.045,S-.03),(W/2+.05,Y0+.0005,S-.0004),M['pietra'],.004)
scat('davanzaleF',(-W/2+.0005,y(.0865),S-.03),(W/2-.0005,.42,S-.004),M['pietraF'],.004)
scat('zocc',(-L,-.014,0),(L,-.0002,.09),M['bianco'],.003)
fp=ogg('pav',[(-L,-9,0),(L,-9,0),(L,0,0),(-L,0,0)],[(0,1,2,3)],M['parquet'],0)
fr=ogg('fuori',[(-9,.42,-.5),(9,.42,-.5),(9,9,-.5),(-9,9,-.5)],[(0,1,2,3)],M['erba'],0); fr.visible_camera=False
# tende
TD=[]
def tenda(l,x0,x1,z1,seme):
    nx,nz=150,46; vs=[];fs=[]; o=ogg(f'tenda{l}',[(0,0,0)]*((nx+1)*(nz+1)),[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(nz) for i in range(nx)],M['lino'],0); o.data.shade_smooth(); TD.append((o,nx,nz,x0,x1,z1,seme,l)); return o
def vento(t):
    for o,nx,nz,x0,x1,z1,se,l in TD:
        d=1 if l==0 else -1; k=0; r=random.Random(se); fa=[r.uniform(0,6.28) for _ in range(6)]
        for j in range(nz+1):
            v=j/nz; g=1-v # g: 1 in basso
            for i in range(nx+1):
                u=i/nx; w=x1-x0; pie=.021*(.75+.35*v)*math.sin(u*2*math.pi*6.5+fa[0]+.5*math.sin(v*2.2+u*4+fa[1]))+.007*math.sin(u*2*math.pi*13+fa[2]+v*1.5); str_=1+.10*math.sin(v*3+fa[3])*g
                gonf=t*(g**1.25); b=gonf*(.34*math.sin(u*math.pi*.9+.35)+.06*math.sin(u*7+g*4+fa[4])); x=x0+w*(.5+(u-.5)*str_)+d*gonf*(.05+.16*u if l==0 else .05+.16*(1-u))
                o.data.vertices[k].co=(x,-.105+pie-b,.03+(z1-.03)*v+.05*gonf); k+=1
        o.data.update()
if not CAMP:
    zt=S+H+.22; tw=.24 if MOB else .36
    tenda(0,-W/2-tw-.03,-W/2-.03,zt,3); tenda(1,W/2+.03,W/2+tw+.03,zt,8)
    a=ogg('asta',[],[],M['metalloB']); bpy.data.objects.remove(a); bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=24,radius1=.011,radius2=.011,depth=W+2*tw+.3); me=bpy.data.meshes.new('asta'); bm.to_mesh(me); bm.free(); me.materials.append(M['maniglia']); me.shade_smooth(); a=bpy.data.objects.new('asta',me); a.rotation_euler=(0,math.pi/2,0); a.location=(0,-.105,zt+.004); sc.collection.objects.link(a)

# ---------- tavolino con brocca e limoni ----------
def tornio(n,prof,m,x,y_,z,seg=64):
    vs=[(r_*math.cos(2*math.pi*i/seg),r_*math.sin(2*math.pi*i/seg),h) for r_,h in prof for i in range(seg)]; k=len(prof)
    fs=[(j*seg+i,j*seg+(i+1)%seg,(j+1)*seg+(i+1)%seg,(j+1)*seg+i) for j in range(k-1) for i in range(seg)]+[tuple(range(seg))]
    o=ogg(n,vs,fs,m,40); o.location=(x,y_,z); return o
if not CAMP:
    TX,TY,TH=(W/2-.18,-1.15,.40) if MOB else (-W/2-.82,-.50,.42)
    tornio('piano',[(.0001,-.03),(.20,-.03),(.222,-.026),(.226,-.018),(.226,-.008),(.222,-.001),(.215,0),(.0001,0)],M['rovereC'],TX,TY,TH)
    for a in (0.5,2.6,4.7):
        c,s_=math.cos(a),math.sin(a); g=tornio('gamba',[(.0001,0),(.010,0),(.0125,.01),(.0165,TH-.03),(.0001,TH-.03)],M['rovereC'],TX+.15*c,TY+.15*s_,0,24); g.rotation_euler=(.10*s_,-.10*c,0); g.location=(TX+.19*c,TY+.19*s_,0)
    pr=[(.0001,0),(.052,0),(.058,.004),(.072,.05),(.080,.10),(.076,.15),(.058,.19),(.040,.215),(.035,.24),(.037,.262),(.041,.272),(.038,.272),(.033,.255),(.031,.235),(.036,.21),(.05,.18)]
    def morb(p,n=4):
        q=p
        for _ in range(2): q=[q[0]]+[v for a,b in zip(q[1:-1],q[2:]) for v in ((a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25),(a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75))]+[q[-1]]
        return q
    tornio('brocca',morb(pr),M['ceramica'],TX-.05,TY+.05,TH)
    r_=random.Random(5)
    for i,(dx,dy) in enumerate(((.075,-.07),(.135,.0),(.02,-.12))):
        pf=[(.0001,-.043)]+[(max(.0001,.0315*math.sin(t_)**.92+.004*math.exp(-((t_-.18)/.16)**2)+.003*math.exp(-((t_-2.98)/.14)**2)),-.040*math.cos(t_)) for t_ in [k*math.pi/26 for k in range(1,26)]]+[(.0001,.043)]
        o=tornio(f'limone{i}',pf,M['limone'],TX+dx,TY+dy,TH+.0315,40); o.rotation_euler=(math.pi/2,r_.uniform(-.2,.2),r_.uniform(0,3))
# ---------- luce ----------
STAG=[dict(e=2.7,c=(1,.94,.85),d=(1.6,3.2,3.5),w=(.80,.90,1),wk=.74,i=195,ic=(1,.95,.9)),dict(e=3.3,c=(1,.90,.74),d=(1.2,2.6,4.2),w=(.88,.94,1),wk=.82,i=205,ic=(1,.95,.88)),dict(e=2.8,c=(1,.70,.42),d=(2.6,3.6,1.7),w=(1,.86,.76),wk=.55,i=140,ic=(1,.86,.72)),dict(e=1.3,c=(.90,.95,1),d=(1.8,3.4,2.2),w=(.78,.88,1),wk=.74,i=126,ic=(.86,.93,1))]
wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; bg=wd.node_tree.nodes['Background']
sl=bpy.data.lights.new('sole','SUN'); sl.angle=.02; SOLE=bpy.data.objects.new('sole',sl); sc.collection.objects.link(SOLE)
al=bpy.data.lights.new('stanza','AREA'); al.shape='RECTANGLE'; al.size=3.2; al.size_y=2.2; ST=bpy.data.objects.new('stanza',al); sc.collection.objects.link(ST); ST.location=(2.9,-4.4,2.7); ST.rotation_euler=(Vector((-.5,0,1.2))-ST.location).to_track_quat('-Z','Y').to_euler()
pl=bpy.data.lights.new('cielo','AREA'); pl.shape='RECTANGLE'; pl.size=W*1.1; pl.size_y=H*1.1; PL=bpy.data.objects.new('cielo',pl); sc.collection.objects.link(PL); PL.location=(0,.75,S+H/2+.25); PL.rotation_euler=(Vector((0,-1.,S+H/2-.35))-PL.location).to_track_quat('-Z','Y').to_euler(); PL.visible_camera=False; PL.visible_glossy=False
def stagione(i):
    s=STAG[i]; sl.energy=s['e']; sl.color=s['c']; SOLE.rotation_euler=(-Vector(s['d'])).to_track_quat('-Z','Y').to_euler(); bg.inputs[0].default_value=(*s['w'],1); bg.inputs[1].default_value=s['wk']; al.energy=s['i']*(1.5 if CAMP else 1); al.color=s['ic']; pl.energy=26*s['wk']; pl.color=s['w']
# ---------- camera ----------
cam=bpy.data.cameras.new('c'); CO=bpy.data.objects.new('c',cam); sc.collection.objects.link(CO); sc.camera=CO; cam.dof.use_dof=True; cam.sensor_fit='HORIZONTAL'; cam.clip_start=.02
ss=lambda a:a*a*(3-2*a); cl=lambda v,a=0,b=1:min(b,max(a,v)); sp_=lambda v,a,b:cl((v-a)/(b-a))
TZ=S+.27
if MOB: FINALE=dict(p=Vector((0,-5.2,.98)),t=Vector((0,0,.98)),l=36*5.2/2.16,sx=0,sy=.30); MACRO=dict(p=Vector((-W/2+.17,-.30,TZ+.60)),t=Vector((-W/2+.066,.135,TZ-.02)),l=132,sx=-.02,sy=.24)
else: FINALE=dict(p=Vector((0,-4.6,.98)),t=Vector((0,0,.98)),l=36*4.6/4.0,sx=-.172,sy=.030); MACRO=dict(p=Vector((-W/2+.19,-.30,TZ+.60)),t=Vector((-W/2+.075,.135,TZ-.02)),l=72,sx=-.13,sy=0)
def riprendi(k,deriva=0):
    e=k; a=MACRO; b=FINALE; g=ss(e); da=(a['p']-a['t']); db=(b['p']-b['t']); 
    r=math.exp(math.log(da.length)*(1-g)+math.log(db.length)*g); v=(da.normalized()*(1-g)+db.normalized()*g).normalized(); k3=1-(1-g)**1.6; h=sp_(math.log(r),math.log(da.length),math.log(db.length)); f=(r-da.length)/(db.length-da.length); f=f*.55+g*.45
    T=a['t'].lerp(b['t'],f); rot=Matrix.Rotation(deriva,3,'Z'); CO.location=T+rot@(v*r); CO.rotation_euler=(T-CO.location).to_track_quat('-Z','Y').to_euler(); cam.lens=a['l']*(b['l']/a['l'])**g; cam.shift_x=a['sx']+(b['sx']-a['sx'])*g; cam.shift_y=a['sy']+(b['sy']-a['sy'])*g; cam.dof.focus_distance=r; cam.dof.aperture_fstop=9 if g<.5 else 5
def altezza(z):
    for ob,zs,*_ in PZ:
        pass
def taglio(tm,cut):
    base=S+.27
    for ob,zs,n,a,b in PZ:
        k=ss(sp_(tm,a,b)); z0=min(zs); zr=max((v for v in zs if v<S+.24),default=z0); z=max(z0+(base-z0)*k,zr+.003 if zr>z0+.004 else 0) if k<1 else cut; # mai un taglio dentro la traversa bassa
        ob.hide_render=k<=0 or z<=z0+1e-4 or (bool(ob.get('alto')) and z<z0+.004)
        ob.data.vertices.foreach_get('co',(buf:=[0.]*(3*len(zs))))
        for i,zz in enumerate(zs): buf[3*i+2]=min(zz,z)
        ob.data.vertices.foreach_set('co',buf); ob.data.update()
    for o in MAN: o.hide_render=cut<MZ+.045
def apri(t):
    # 0-.2 gira la maniglia, .12-.86 anta destra, .34-1 anta sinistra
    LEVA.rotation_euler[1]=-math.radians(90)*ss(sp_(t,0,.2)); PER[1].rotation_euler[2]=math.radians(94)*ss(sp_(t,.13,.86)); PER[0].rotation_euler[2]=-math.radians(94)*ss(sp_(t,.36,1)); vento(.04+.96*ss(sp_(t,.25,1)))
ANC=dict(telaio=(.022,.0),camere=(.03,.078),acciaio=(.022,.043),anta=(.08,-.018),ferramenta=(.055,.021),guarnizioni=(.0555,.0639),vetro=(.118,.0253),fermavetro=(.117,-.006))
def bordo(si): # nella fase ravvicinata cambia solo la zona del profilo: si ricalcola quella (il resto è il fotogramma 0)
    R=sc.render; R.use_border=bool(si); R.use_crop_to_border=False
    if si: R.border_min_x,R.border_max_x,R.border_min_y,R.border_max_y=(.36,1,0,.86) if not MOB else (.12,1,0,.58)
def punti():
    bpy.context.view_layer.update(); f=lambda x,y_,z:[round(v,4) for v in (lambda q:(q.x,1-q.y))(world_to_camera_view(sc,CO,Vector((x,y_,z))))]
    return dict(f=[f(-W/2,Y0,S+H),f(W/2,Y0,S)],m=f(*(LEVA.matrix_world@Vector((0,-.045,-.06)))),a={k:f(-W/2+u,Y0+v,TZ) for k,(u,v) in ANC.items()})
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=int(SPP); cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.denoising_quality='BALANCED'; cy.denoising_prefilter='FAST'; cy.max_bounces=4; cy.diffuse_bounces=2; cy.glossy_bounces=3; cy.transparent_max_bounces=24; cy.transmission_bounces=2; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.05; cy.sample_clamp_indirect=4; sc.render.use_persistent_data=False
sc.render.resolution_x=IW; sc.render.resolution_y=IH; sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'; sc.view_settings.exposure=-.42 if JOBS[0]=='cbianco' else 0; sc.render.film_transparent=True
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
if CAMP: exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'campione.py')).read())
if JOBS[0]=='xquadri': # solo i dati per la pagina, senza render
    D=dict(w=IW,h=IH,nr=NR,m=[],a=[]); taglio(1,99); apri(0)
    for n in range(NM): riprendi(sp_(n,NR,NM-1)); q=punti(); D['m'].append(q if n<=NR else dict(f=q['f'],m=q['m']))
    riprendi(1)
    for n in range(NA): apri(n/(NA-1)); q=punti(); D['a'].append(dict(f=q['f'],m=q['m']))
    json.dump(D,open(f'{OUT}/quadri-{VER}.json','w'),separators=(',',':')); JOBS=[]
for j in JOBS:
    fn=f'{OUT}/{j}.png'; q=time.time(); qc=time.process_time()
    if os.path.exists(fn): continue
    if CAMP: campione(j[1:])
    else:
        st=0; r=j
        if r[0]=='s': st=int(r[1]); r=r[2:] or 'a000'
        stagione(st); n=int(r[1:])
        if r[0]=='m':
            tm=cl(n/NR); tz=sp_(n,NR,NM-1); cut=S+.27+(H+.05-.27)*ss(cl(tz*1.12)) ; taglio(tm,cut if tz<.9 else 99); apri(0); riprendi(tz); bordo(n<NR and n>0)
        else: taglio(1,99); apri(n/(NA-1)); riprendi(1); bordo(False)
        json.dump(punti(),open(f'{OUT}/{j}.json','w'))
    sc.render.filepath=fn; bpy.ops.render.render(write_still=True); print('RESO',j,round(time.time()-q,1),'cpu',round(time.process_time()-qc,1),flush=True)
