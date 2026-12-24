# LUNAZZURRA ─ il giardino in sezione. uso: scena.py <g|p> <out> <LxA> <campioni> <t,t,…> [riv=azzurro] [notte=0]
import sys, os; B=os.path.dirname(os.path.abspath(__file__)); exec(open(B+'/base.py').read())
VISTA,OUT,RES,SPP,FR=sys.argv[1:6]; OPT=dict(a.split('=') for a in sys.argv[6:]); RIV=OPT.get('riv','azzurro'); NOTTE=OPT.get('notte','0')=='1'; W,H=map(int,RES.split('x'))
X0,Y1=4.0,3.6; ACQ=.022      # mezza lunghezza, profondità dopo il taglio, livello finale
PR=[(-4,-.28),(-2.7,-.28),(-2.7,-.62),(-2.38,-.62),(-2.38,-.96),(-2.06,-.96),(-2.06,-1.3),(.5,-1.3),(2.3,-2.05),(4,-2.05)]
px=np.array([p[0]+i*1e-5 for i,p in enumerate(PR)]); pz=np.array([p[1] for p in PR]); fondo=lambda x: np.interp(x,px,pz)
SP=.26; MAG=.14   # spessore cemento, magrone
exec(open(B+'/materia.py').read()); exec(open(B+'/giardino.py').read()); exec(open(B+'/cantiere.py').read())
# ── luce
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; wt=w.node_tree; N=wt.nodes.new; L=wt.links.new; bg=wt.nodes['Background']; tc=N('ShaderNodeTexCoord'); sx=N('ShaderNodeSeparateXYZ'); L(tc.outputs['Generated'],sx.inputs[0]); cr=N('ShaderNodeValToRGB'); L(sx.outputs[2],cr.inputs[0]); L(cr.outputs[0],bg.inputs[0])
e=cr.color_ramp.elements
if NOTTE: e[0].color=(.05,.085,.17,1); e[1].color=(.012,.03,.09,1); bg.inputs[1].default_value=.55
else: e[0].color=(.95,.97,1,1); e[1].position=.75; e[1].color=(.2,.46,.86,1); m_=cr.color_ramp.elements.new(.2); m_.color=(.7,.84,.97,1); bg.inputs[1].default_value=.8
l=bpy.data.lights.new('l','SUN'); SO=bpy.data.objects.new('l',l); sc.collection.objects.link(SO); SO.rotation_euler=(-Vector((-5.2,-3.6,7.4))).to_track_quat('-Z','Y').to_euler()
if NOTTE: l.energy=.16; l.color=(.6,.75,1); l.angle=.02
else: l.energy=3.9; l.color=(1,.94,.84); l.angle=.012
if NOTTE:
    def fuoco(p,en,c,r=.08,d=None):
        a=bpy.data.lights.new('f','SPOT' if d else 'POINT'); a.energy=en; a.color=c; a.shadow_soft_size=r; o=bpy.data.objects.new('f',a); o.location=p; sc.collection.objects.link(o); o.visible_camera=o.visible_glossy=o.visible_transmission=False
        if d: a.spot_size=2.6; a.spot_blend=1; o.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler()
    for x in (-1.2,1.0,3.1): fuoco((x,Y1-.12,-.62 if x<2 else -.75),150,(.72,.93,1),.1,(0,-1,-.12))
    fuoco((3.86,1.7,-.75),190,(.72,.93,1),.1,(-1,0,-.1)); fuoco((-3.3,1.5,.6),20,(.6,.88,1),.3); fuoco((-.6,1.5,-.75),34,(.72,.93,1),.25); fuoco((2.6,1.5,-1.1),46,(.72,.93,1),.25); fuoco((0,2,.9),26,(.35,.8,1),.6)
    for p in LANTERNE: fuoco((*p,.3),9,(1,.62,.28),.06)
    for p in FINESTRE: fuoco(p,26,(1,.62,.3),.3)
# ── camera
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.dof.use_dof=True; cam.dof.aperture_fstop=1.1; cam.sensor_fit='HORIZONTAL'
def camera(t):
    u=liscia(t)
    if VISTA=='g': cam.lens=45-2*(1-u); P=Vector((-3.4+4.2*u,-19+.6*u,5.9+.7*u)); T=Vector((.1,1.2,.95)); cam.shift_y=.05
    else: cam.lens=82; P=Vector((-3.2+4.4*u,-24.6,8.6)); T=Vector((0,1.2,.1)); cam.shift_y=0
    co.location=P; co.rotation_euler=(T-P).to_track_quat('-Z','Y').to_euler(); cam.dof.focus_distance=(Vector((0,.6,-.4))-P).length
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=int(SPP); cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=int(OPT.get('b','9')); cy.diffuse_bounces=2; cy.glossy_bounces=2; cy.transmission_bounces=6; cy.transparent_max_bounces=24; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.use_adaptive_sampling=True; cy.adaptive_threshold=float(OPT.get('th','.05')); cy.sample_clamp_indirect=4; sc.render.use_persistent_data=True; sc.render.film_transparent=True
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'; sc.view_settings.exposure=float(OPT.get('exp','0'))
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
for t in FR.split(','):
    f=f'{OUT}/{VISTA}_{RIV}{"_n" if NOTTE else ""}_{float(t):.4f}.png'
    if os.path.exists(f) and 'rifai' not in OPT: continue
    
    t=float(t); a=time.time(); stato(t); print('STATO',round(time.time()-a,1)); camera(t); sc.render.filepath=f; bpy.ops.render.render(write_still=True); print('RESO',f,round(time.time()-a,1),flush=True)
