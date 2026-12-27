# la luna del marchio: sfera con crateri, luce radente
import sys, os; B=os.path.dirname(os.path.abspath(__file__)); exec(open(B+'/base.py').read())
OUT,R_,SPP=sys.argv[1:4]
bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=7,radius=1); C=[(Vector(R.normal(size=3)).normalized(),.03+.2*R.random()**4) for _ in range(260)]
P=np.array([v.co[:] for v in bm.verts]); H=np.zeros(len(P))
for c,r in C: d=np.linalg.norm(P-np.array(c[:]),axis=1)/r; H+=r*np.where(d<1,-.10*(1-d**2)+.0,0)+r*.05*np.exp(-((d-1)/.18)**2)
for v,h in zip(bm.verts,H): v.co*=1+h*.8+.006*mn.fractal(v.co*5,.7,2,5)
me=bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); me.shade_smooth(); m=M('luna'); mare=m.ss(m.rum(1.3,5,ro=.55),.46,.6); k=m.mix(mare,lin('#dbe9f7'),lin('#8fb1d6')); m.set(col=m.val(k,m.ma('MULTIPLY_ADD',m.rum(9,6,ro=.65),.6,.7)),rough=1,spec=0); m.bump(m.rum(26,6),.5,.02); me.materials.append(m.m); o=bpy.data.objects.new('l',me); sc.collection.objects.link(o)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.45,.65,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.35
l=bpy.data.lights.new('l','SUN'); l.energy=3; l.angle=.01; s=bpy.data.objects.new('s',l); sc.collection.objects.link(s); s.rotation_euler=(.35,-.75,0)
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=2.04; c=bpy.data.objects.new('c',cam); c.location=(0,0,5); sc.collection.objects.link(c); sc.camera=c
sc.render.engine='CYCLES'; sc.cycles.samples=int(SPP); sc.cycles.use_denoising=True; sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'; sc.render.resolution_x=sc.render.resolution_y=int(R_); sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=OUT+'/luna.png'; bpy.ops.render.render(write_still=True)
