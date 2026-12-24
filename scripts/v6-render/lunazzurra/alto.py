# LUNAZZURRA ─ apertura: la vasca dall'alto (senz'acqua: l'acqua la muove la pagina) e i galleggianti
# uso: alto.py <g|p|ciambella|materassino|palla> <out> <LxA> <campioni> [mappa=1]
import sys, os; B=os.path.dirname(os.path.abspath(__file__)); exec(open(B+'/base.py').read())
VISTA,OUT,RES,SPP=sys.argv[1:5]; OPT=dict(a.split('=') for a in sys.argv[5:]); MAPPA='mappa' in OPT; NOTTE=False; RIV='azzurro'; W,H=map(int,RES.split('x')); LX=15
SCENA=VISTA in 'gp'
exec(open(B+'/materia.py').read())
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.62,.78,1,1); bg.inputs[1].default_value=.75 if SCENA else .6
l=bpy.data.lights.new('l','SUN'); SO=bpy.data.objects.new('l',l); sc.collection.objects.link(SO); SO.rotation_euler=(-Vector((-5.2,-3.4,8.6))).to_track_quat('-Z','Y').to_euler(); l.energy=3.2 if SCENA else 1.9; l.color=(1,.95,.87); l.angle=.012
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
if SCENA:
    # vasca: x da xa a xb, y da ya a yb; gradini sul lato corto
    if VISTA=='g': xa,xb,ya,yb=-1.15,9.,-2.72,1.2; LV=12.; CX,CY=0,0
    else: xa,xb,ya,yb=-2.05,2.05,-9,.75; LV=5.4; CX,CY=0,0
    V=[];F=[];U=[]
    def q(p,uv): b=len(V); V.extend(p); U.extend(uv); F.append((b,b+1,b+2,b+3))
    def piano(x0,x1,y0,y1,z): q([(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],[(x0,y0),(x1,y0),(x1,y1),(x0,y1)])
    def par(a,b,z0,z1): d=0 if abs(a[0]-b[0])>.01 else 1; q([(*a,z0),(*b,z0),(*b,z1),(*a,z1)],[(a[d],z0),(b[d],z0),(b[d],z1),(a[d],z1)])
    ZF=-1.45; gr=[(0,-.3),(1.0 if VISTA=='g' else .8,-.62),(1.35 if VISTA=='g' else 1.13,-.96),(1.7 if VISTA=='g' else 1.46,ZF)]
    if VISTA=='g':
        for i,(d,z) in enumerate(gr):
            x1=xa+gr[i+1][0] if i<3 else xb; piano(xa+d,x1,ya,yb,z)
            if i: par((xa+d,ya),(xa+d,yb),z,gr[i-1][1])
            par((xa+d,yb),(x1,yb),z,0); par((x1,ya),(xa+d,ya),z,0)
        par((xa,yb),(xa,ya),gr[0][1],0); par((xb,ya),(xb,yb),ZF,0)
    else:
        for i,(d,z) in enumerate(gr):
            y1=yb-gr[i+1][0] if i<3 else ya; piano(xa,xb,y1,yb-d,z)
            if i: par((xa,yb-d),(xb,yb-d),z,gr[i-1][1])
            par((xa,y1),(xa,yb-d),z,0); par((xb,yb-d),(xb,y1),z,0)
        par((xa,yb),(xb,yb),gr[0][1],0)
    o=maglia('interno',V,F,RIVM,uv=U); o['posa']=99.; o['livello']=-9.; o['caus']=0.; o['tempo']=0.
    # bordo e lastre
    g=.009; bw=.42
    def la(x,y,a,b): scatola('lastra',(x,y,.012),(a-g,b-g,.05),TRAV,.007)
    def fila(x0,x1,y,b,l):
        n=max(1,round((x1-x0)/l)); d=(x1-x0)/n
        for i in range(n): la(x0+d*(i+.5),y,d,b)
    def filay(y0,y1,x,a,l):
        n=max(1,round((y1-y0)/l)); d=(y1-y0)/n
        for i in range(n): la(x,y0+d*(i+.5),a,d)
    s=.02
    if VISTA=='g':
        filay(ya-bw,yb+bw,xa+s-bw/2,bw,.95); fila(xa+s,xb,yb-s+bw/2+.0,bw,1.1); fila(xa+s,xb,ya+s-bw/2,bw,1.1)
        xz=xa+s-bw; k=0
        for y in np.arange(-4.6,4.6,.72):
            x=xz; k+=1; ls=[1.44 if not(k%2) else .72]
            while x>-7: l_=ls[0]; la(x-l_/2,y+.36,l_,.72); x-=l_; ls=[1.44]
        k=0
        for y0,n in((yb-s+bw,3),(ya+s-bw-1.44,2)):
            for r in range(n):
                x=xz; k+=1; f=True
                while x<7: l_=.72 if (f and k%2) else 1.44; la(x+l_/2,y0+.72*r+.36,l_,.72); x+=l_; f=False
        prato_y=99
    else:
        fila(xa+s-bw,xb-s+bw,yb-s+bw/2,bw,.95); filay(ya,yb-s,xa+s-bw/2,bw,1.); filay(ya,yb-s,xb-s+bw/2,bw,1.); y=yb-s+bw; k=0
        while y<8:
            x=-3.6+(k%2)*.6
            while x<4: la(x,y+.36,1.2,.72); x+=1.2
            y+=.72; k+=1
        for X in(-1,1):
            y=yb-s+bw
            for i in range(9): la(X*(xb+bw+.45),y-.4-.8*i,.9,.8)
        prato_y=99
    if prato_y<50:
        v,f=(lambda n:lame(np.c_[R.uniform(-7,7,n),R.uniform(prato_y+.01,prato_y+1.6,n),np.zeros(n)],R.uniform(.04,.09,n),R.uniform(.006,.012,n),R.uniform(.4,1,n),R.uniform(0,6.28,n)))(60000); maglia('pr',v,f,ERBA); scatola('te',(0,prato_y+1.5,-.02),(20,3,.02),semplice('t',lin('#4f6b2a'),.9),0)
    # lettini con telo, ombra d'olivo
    VISTA_=VISTA; VISTA='x'; src=open(B+'/giardino.py').read(); a=src.index('# ── alberi'); b=src.index('for i,(x,y,s) in enumerate([(-8.6'); exec(src[a:b]); LANTERNE=[]; a=src.index('# ── arredi'); b=src.index("lettino(-1.55"); exec(src[a:b]); a=src.index('def ombrellone'); b=src.index('ombrellone(-.62'); exec(src[a:b]); a=src.index('def vaso'); b=src.index('vaso(-5.6'); exec(src[a:b])
    n0=set(bpy.data.objects)
    if VISTA_=='g': lettino(1.75,yb+.98,-1.55,.42); lettino(4.35,yb+.95,-1.6,.42); vaso(-.35,yb+1.02,.9); olivo('om',(-7.4,-5.2,0),1.5,20000)
    else: olivo('om',(-4.9,-.6,0),1.25,20000)
    for o in bpy.data.objects:
        if o.name.startswith('om') : o.visible_camera=False
    VISTA=VISTA_
    hz=15.; cam.lens=36*hz/LV; cam.sensor_fit='HORIZONTAL'; co.location=(CX,CY,hz)
else:
    cam.type='ORTHO'; co.location=(0,0,6)
    def lucido(n,c): m=M(n); m.set(col=c,rough=.22,coat=.6,sss=.12,spec=.5); m.b.inputs['Subsurface Scale'].default_value=.05; m.bump(m.rum(5,3),.18,.02); return m.m
    CO=lucido('corallo',lin('#f4583a')); BI=lucido('bianco2',lin('#f7f5ef')); GI=lucido('giallo2',lin('#ffc53a')); BL=lucido('blu2',lin('#1f7fc4'))
    if VISTA=='ciambella':
        R0,r0=.42,.165; nu,nv=192,48; u=np.linspace(0,2*np.pi,nu,endpoint=False); v=np.linspace(0,2*np.pi,nv,endpoint=False); Uu,Vv=np.meshgrid(u,v,indexing='ij'); gr=1+.006*np.sin(Uu*40)*np.exp(-((Vv-np.pi)/.5)**2)+.006*np.sin(Uu*31+Vv*3); rr=r0*gr; X=(R0+rr*np.cos(Vv))*np.cos(Uu); Y=(R0+rr*np.cos(Vv))*np.sin(Uu); Z=rr*.92*np.sin(Vv); I=np.arange(nu*nv).reshape(nu,nv); f=np.stack([I,np.roll(I,-1,0),np.roll(np.roll(I,-1,0),-1,1),np.roll(I,-1,1)],-1).reshape(-1,4); o=maglia('c',np.stack([X,Y,Z],-1),f,CO,smooth=True); o.data.materials.append(BI); mi=((np.repeat(np.arange(nu),nv)//(nu//8))%2).astype('i4'); o.data.polygons.foreach_set('material_index',mi); tubo('val',[(R0*.72,.12,.13),(R0*.7,.12,.185)],.018,BI,12); cam.ortho_scale=1.26
    elif VISTA=='materassino':
        n=7; wd=.72/n; L_=1.8
        for i in range(n):
            x=-.36+wd*(i+.5); m=GI if i%2==0 else BI; ny=120; na=24; y=np.linspace(-L_/2,L_/2,ny); e=np.clip((L_/2-np.abs(y))/.07,0,1); pr=np.sqrt(1-(1-e)**2)*(1-.1*np.exp(-(((y+.0)%.36-.18)/.02)**2)); a=np.linspace(0,2*np.pi,na,endpoint=False); X=x+np.cos(a)[None]*wd*.53*(.25+.75*pr[:,None]); Z=np.sin(a)[None]*wd*.5*pr[:,None]; Y=np.repeat(y[:,None],na,1); I=np.arange(ny*na).reshape(ny,na); f=np.stack([I[:-1],I[1:],np.roll(I,-1,1)[1:],np.roll(I,-1,1)[:-1]],-1).reshape(-1,4); maglia('m',np.stack([X,Y,Z],-1),f,m,smooth=True)
        scatola('cuscino',(0,.76,.07),(.7,.3,.15),GI,.07,seg=6); cam.ortho_scale=2.0
    else:
        bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=72,v_segments=36,radius=.2); me=bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free(); me.shade_smooth(); [me.materials.append(m) for m in(CO,BI,BL,BI,GI,BI)]
        for p in me.polygons: a=math.atan2(p.center.y,p.center.x)%(2*math.pi); p.material_index=int(a/(2*math.pi)*6)%6
        o=bpy.data.objects.new('p',me); sc.collection.objects.link(o); o.rotation_euler=(.6,.35,.2); d=bmesh.new(); cam.ortho_scale=.46
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=int(SPP); cy.use_denoising=not MAPPA; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=5; cy.diffuse_bounces=3; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.03; sc.render.film_transparent=not SCENA
if MAPPA:
    m=M('mappa'); d=m.ma('MULTIPLY',m.z,-.5,cl=True); em=m.N('ShaderNodeEmission'); m.L(d,em.inputs[0]); m.L(em.outputs[0],m.o.inputs[0]); bg.inputs[1].default_value=0; bpy.context.view_layer.material_override=m.m; sc.view_settings.view_transform='Raw'
else: sc.view_settings.view_transform='Standard'
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGB' if SCENA else 'RGBA'
a=time.time(); sc.render.filepath=f'{OUT}/alto_{VISTA}{"_m" if MAPPA else ""}.png'; bpy.ops.render.render(write_still=True); print('RESO',round(time.time()-a,1))
