# Annaffiatoio smaltato: un solo fotogramma con fondo trasparente (qualità "prova", 700 px)
import bpy,bmesh,math,sys
from mathutils import Vector as V
OUT=sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; C=bpy.context
def mat(n,c,r=.28,me=0,coat=.6):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=me
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.12
    nt=m.node_tree; no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=9; bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.035; nt.links.new(no.outputs[0],bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal']); return m
R=mat('smalto',(1.0,.075,.018)); D=mat('dentro',(.75,.05,.012),.4); O=mat('ottone',(.93,.62,.2),.22,1,0); N=mat('fori',(.02,.012,.008),.8,0,0)
def tornio(prof,mm,seg=128,name='t'):
    me=bpy.data.meshes.new(name); bm=bmesh.new(); vs=[bm.verts.new((r,0,z)) for r,z in prof]
    es=[bm.edges.new((a,b)) for a,b in zip(vs,vs[1:])]
    bmesh.ops.spin(bm,geom=vs+es,cent=(0,0,0),axis=(0,0,1),angle=2*math.pi,steps=seg); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); C.collection.objects.link(o); me.materials.append(mm); [setattr(p,'use_smooth',True) for p in me.polygons]; return o
def tubo(pts,rr,mm,n='c',res=10):
    cu=bpy.data.curves.new(n,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=res; cu.resolution_u=32; cu.use_fill_caps=True; s=cu.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for b,p,r in zip(s.bezier_points,pts,rr): b.co=p; b.radius=r; b.handle_left_type=b.handle_right_type='AUTO'
    o=bpy.data.objects.new(n,cu); C.collection.objects.link(o); cu.materials.append(mm); return o
# corpo
tornio([(0,0),(.92,0),(.975,.012),(1.0,.05),(1.0,.085),(.972,.11),(.955,.13),(.93,.7),(.9,1.35),(.875,1.62),(.872,1.655),(.892,1.675),(.905,1.70),(.892,1.727),(.868,1.733),(.845,1.72),(.838,1.69),(.84,1.6),(.86,1.2)],R,name='corpo')
for z in(.42,.47): pass
tornio([(.944,.40),(.957,.415),(.957,.435),(.943,.45)],R,name='nervo'); tornio([(.915,1.20),(.927,1.215),(.927,1.235),(.913,1.25)],R,name='nervo2')
# coperchio a mezzaluna
me=bpy.data.meshes.new('luna'); bm=bmesh.new(); cv=[]; 
for i in range(65): a=-math.pi/2+math.pi*i/64; cv.append(bm.verts.new((-.86*math.cos(a),.86*math.sin(a),1.70+.10*math.cos(a)*.9)))
f=bm.faces.new(cv); bmesh.ops.triangulate(bm,faces=[f]); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('luna',me); C.collection.objects.link(o); me.materials.append(R); mo=o.modifiers.new('s','SOLIDIFY'); mo.thickness=.02
# becco
A=V((-.66,0,.24)); B=V((-2.35,0,1.92)); tubo([A,A.lerp(B,.33)+V((-.05,0,-.06)),A.lerp(B,.72)+V((-.02,0,-.02)),B],[.30,.215,.145,.115],R,'becco')
tubo([V((-.84,0,1.32)),V((-1.62,0,1.16))],[.028,.028],R,'tirante')
d=(B-(A.lerp(B,.72))).normalized()
# soffione: tronco di cono piegato in giù
s=tornio([(0,-.02),(.118,-.02),(.128,0),(.135,.05),(.30,.40),(.335,.455),(.34,.49),(.325,.515),(.30,.52)],R,name='soff'); g=tornio([(0,.545),(.12,.543),(.24,.532),(.31,.515)],O,name='griglia')
ax=(d+V((-.5,-.62,-.5))).normalized(); q=V((0,0,1)).rotation_difference(ax)
for t in(s,g): t.rotation_mode='QUATERNION'; t.rotation_quaternion=q; t.location=B-d*.02
n=0
for k in range(1,5):
    for i in range(6*k):
        a=2*math.pi*i/(6*k)+k*.2; r=.064*k; bpy.ops.mesh.primitive_cylinder_add(vertices=14,radius=.013,depth=.02,location=(0,0,0)); h=C.object; h.data.materials.append(N); h.rotation_mode='QUATERNION'; h.rotation_quaternion=q; h.location=B-d*.02+q@V((r*math.cos(a),r*math.sin(a),.545-.03*(r/.31)**2.4)); n+=1
# manici
tubo([V((-.80,0,1.70)),V((-.62,0,2.28)),V((.1,0,2.62)),V((.98,0,2.36)),V((1.62,0,1.62)),V((1.55,0,.86)),V((.93,0,.46))],[.062]*7,R,'manico')
for p,rx in((V((.95,0,.47)),0),(V((-.80,0,1.68)),0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.10,location=p); h=C.object; h.scale=(.6,1,1); h.data.materials.append(R); bpy.ops.object.shade_smooth()
# luce e camera
def luce(p,e,s,c=(1,1,1)): l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=s; l.color=c; o=bpy.data.objects.new('l',l); o.location=p; o.rotation_euler=(V((-.3,0,1.1))-V(p)).to_track_quat('-Z','Y').to_euler(); C.collection.objects.link(o)
luce((-3.5,-5,5),330,3,(1,.97,.92)); luce((5,-3.5,3),190,2.5,(.92,.96,1)); luce((1,5,5),150,3); luce((-1,-5,-1.5),60,4)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.22
ca=bpy.data.cameras.new('c'); ca.type='PERSP'; ca.lens=85; co=bpy.data.objects.new('c',ca); C.collection.objects.link(co); co.location=(-.3,-13.2,3.4); co.rotation_euler=(V((-.62,0,1.27))-co.location).to_track_quat('-Z','Y').to_euler(); sc.camera=co
sc.render.engine='CYCLES'; sc.cycles.samples=12; sc.cycles.use_denoising=True; sc.render.film_transparent=True; sc.render.resolution_x=700; sc.render.resolution_y=470; sc.view_settings.view_transform='Standard'; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
