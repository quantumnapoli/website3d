# Pagnotta dall'alto (Cycles): uso pagnotta.py cruda|cotta uscita.png lato campioni
import bpy,sys,numpy as np,math
W='/tmp/claude-0/s/628897985262/scratchpad/v6/crostanera/'; T,U,L,C=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); cot=T=='cotta'
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
H=np.load(W+T+'_h.npy'); N=H.shape[0]; nt,nr=1500,560; R0,A=(.93,.62) if cot else (.88,.46)
t=np.linspace(0,2*np.pi,nt,endpoint=False); e=np.linspace(0,1,nr)**.72; t,e=np.meshgrid(t,e); b=1+.012*np.cos(2*t+.6)+.008*np.cos(3*t-1.1)+.004*np.cos(5*t+2)
r=R0*b*np.sin(e*np.pi/2*1.04); X,Y=r*np.cos(t),r*np.sin(t); z=A*np.cos(e*np.pi/2*1.04)**(.80 if cot else .74 ) if False else A*np.clip(np.cos(e*np.pi/2*1.04),-.06,1)
u=((X+1)/2*(N-1)).clip(0,N-1.01); v=((-Y+1)/2*(N-1)).clip(0,N-1.01); i,j=v.astype(int),u.astype(int); fu,fv=u-j,v-i
h=(H[i,j]*(1-fu)+H[i,j+1]*fu)*(1-fv)+(H[i+1,j]*(1-fu)+H[i+1,j+1]*fu)*fv; su=np.sin(e*np.pi/2); X=X+h*su*np.cos(t)*.9; Y=Y+h*su*np.sin(t)*.9; z=z+h*np.sqrt(np.clip(1-su**2,0,1)+.05)
V=np.stack([X,Y,z],-1).reshape(-1,3); a=np.arange(nr-1)[:,None]*nt+np.arange(nt)[None]; q=(np.arange(nt)+1)%nt; bb=np.arange(nr-1)[:,None]*nt+q[None]; F=np.stack([a,a+nt,bb+nt,bb],-1).reshape(-1,4)
m=bpy.data.meshes.new('p'); m.vertices.add(len(V)); m.vertices.foreach_set('co',V.astype(np.float32).ravel()); m.loops.add(F.size); m.loops.foreach_set('vertex_index',F.ravel().astype(np.int32)); m.polygons.add(len(F)); m.polygons.foreach_set('loop_start',np.arange(0,F.size,4,dtype=np.int32)); m.polygons.foreach_set('use_smooth',np.ones(len(F),bool)); m.update(calc_edges=True); m.validate()
uv=m.uv_layers.new(name='uv'); UV=np.stack([u/(N-1),1-v/(N-1)],-1).reshape(-1,2)[F.ravel()]; uv.data.foreach_set('uv',UV.astype(np.float32).ravel())
o=bpy.data.objects.new('p',m); S.collection.objects.link(o); M=bpy.data.materials.new('m'); M.use_nodes=True; n=M.node_tree; P=n.nodes['Principled BSDF']; I=n.nodes.new('ShaderNodeTexImage'); I.image=bpy.data.images.load(W+T+'_c.png'); I.interpolation='Cubic'; n.links.new(I.outputs[0],P.inputs['Base Color']); P.inputs['Roughness'].default_value=.62 if cot else .7; P.inputs['Specular IOR Level'].default_value=.35 if cot else .25
if not cot: P.inputs['Subsurface Weight'].default_value=.35; P.inputs['Subsurface Radius'].default_value=(.09,.05,.03); P.inputs['Subsurface Scale'].default_value=.35
m.materials.append(M)
def luce(p,e,s,c):
    d=bpy.data.lights.new('l','AREA'); d.energy=e; d.size=s; d.color=c; q=bpy.data.objects.new('l',d); q.location=p; from mathutils import Vector; q.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(q)
luce((-2.7,2.5,2.0),185 if cot else 112,1.0,(1,.96,.90)); luce((2.6,-1.4,2.0),14 if cot else 8,3,(1,.93,.9)); luce((0,0,5),14 if cot else 9,4,(1,1,1))
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,.97,.95,1); w.node_tree.nodes['Background'].inputs[1].default_value=.22 if cot else .34
c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=2; k=bpy.data.objects.new('c',c); k.location=(0,0,5); S.collection.objects.link(k); S.camera=k
S.render.engine='CYCLES'; S.cycles.samples=C; S.cycles.use_denoising=True; S.render.film_transparent=True; S.render.resolution_x=S.render.resolution_y=L; S.view_settings.view_transform='Standard'; S.render.image_settings.color_mode='RGBA'; S.render.filepath=U; bpy.ops.render.render(write_still=True)
