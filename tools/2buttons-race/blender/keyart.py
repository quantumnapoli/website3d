# Copertina (og:image, miniatura, schermata di caricamento): la Mustang del gioco fra i due bottoni, di notte, sul bagnato.
# Uso: python keyart.py AUTO.glb USCITA.png [campioni] [larghezza]
import sys, math, bpy
from mathutils import Vector
auto, out = sys.argv[1], sys.argv[2]   # AUTO.glb senza compressione Draco (bpy non ha il decodificatore)
spp = int(sys.argv[3]) if len(sys.argv) > 3 else 96
W = int(sys.argv[4]) if len(sys.argv) > 4 else 1600
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = 'CYCLES'; S.cycles.samples = spp; S.cycles.use_denoising = True; S.cycles.device = 'CPU'
S.cycles.max_bounces = 6; S.cycles.caustics_reflective = S.cycles.caustics_refractive = False
S.render.resolution_x = W; S.render.resolution_y = round(W * 630 / 1200)
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - High Contrast'
bpy.ops.import_scene.gltf(filepath=auto)
ms = [o for o in S.objects if o.type == 'MESH']
bpy.context.view_layer.update()
P = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]
lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)])
size = hi - lo; ax = 0 if size.x > size.y else 1
print('auto', lo, hi)
root = bpy.data.objects.new('auto', None); S.collection.objects.link(root)
for o in S.objects:
    if o.parent is None and o is not root: o.parent = root
k = 4.75 / max(size.x, size.y); root.scale = (k,) * 3
c = (lo + hi) / 2; root.location = (-c.x * k, -c.y * k, -lo.z * k)
turn = bpy.data.objects.new('giro', None); S.collection.objects.link(turn); root.parent = turn
turn.rotation_euler.z = 0 if ax == 0 else math.pi / 2
# materiali come nel gioco: vernice blu metallizzata con trasparente, vetri scuri, fari accesi
def principled(m): m.use_nodes = True; return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
def put(b, **kw):
    for k2, v in kw.items():
        i = b.inputs[k2.replace('_', ' ')]
        for l in list(i.links): b.id_data.links.remove(l)
        i.default_value = v
for m in bpy.data.materials:
    n = m.name
    if 'aint' in n and 'ob' in n: put(principled(m), Base_Color=(.012, .035, .55, 1), Metallic=.6, Roughness=.3, Coat_Weight=1, Coat_Roughness=.03)
    elif n in ('M_Glass1', 'M_WindShield'): put(principled(m), Base_Color=(.004, .005, .008, 1), Metallic=0, Roughness=.03, Alpha=1); 
    elif n.startswith('M_HeadLight'): put(principled(m), Emission_Color=(1, .88, .68, 1), Emission_Strength=5)

def mat(name, col, rough, emit=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough
    if emit: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = emit
    return m
# asfalto bagnato: pozzanghere lisce e grana ruvida
g = mat('asfalto', (.012, .013, .016), .3); t = g.node_tree; b = t.nodes['Principled BSDF']
n1 = t.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = .5; n1.inputs['Detail'].default_value = 5
r = t.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = .42; r.inputs[2].default_value = .6; r.inputs[3].default_value = .05; r.inputs[4].default_value = .42
tc = t.nodes.new('ShaderNodeTexCoord'); t.links.new(tc.outputs['Object'], n1.inputs['Vector']); t.links.new(n1.outputs['Fac'], r.inputs[0]); t.links.new(r.outputs[0], b.inputs['Roughness'])
n2 = t.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 90; t.links.new(tc.outputs['Object'], n2.inputs['Vector'])
bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Distance'].default_value = .004; t.links.new(n2.outputs['Fac'], bu.inputs['Height']); t.links.new(r.outputs[0], bu.inputs['Strength']); t.links.new(bu.outputs[0], b.inputs['Normal'])
bpy.ops.mesh.primitive_plane_add(size=160); bpy.context.object.data.materials.append(g)
RED, BLUE = (1, .03, .075), (.02, .06, 1)
for col, y in ((RED, 4.1), (BLUE, -4.1)):
    for rad, th, e in ((2.75, .1, 3.2), (1.9, .06, 1.8)):
        bpy.ops.mesh.primitive_torus_add(major_radius=rad, minor_radius=th, major_segments=128, location=(-.2, y, .02)); o = bpy.context.object; o.scale.z = .25; o.data.materials.append(mat('anello', col, .4, e))
    l = bpy.data.lights.new('disco', 'AREA'); l.shape = 'DISK'; l.size = 5; l.energy = 420; l.color = col
    o = bpy.data.objects.new('disco', l); S.collection.objects.link(o); o.location = (-1.6, y * 1.35, 3.2); o.rotation_euler = (Vector((0, 0, .6)) - o.location).to_track_quat('-Z', 'Y').to_euler()
# muro LED in fondo e fari di pista
for z, col in ((.95, RED), (.45, BLUE)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(-17, 0, z)); o = bpy.context.object; o.scale = (.1, 90, .12); o.data.materials.append(mat('led', col, .4, 2.6))
for y in range(-40, 41, 10):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(-60, y * 1.5 + 5, 12.5)); o = bpy.context.object; o.scale = (.1, 4.6, 1.3); o.data.materials.append(mat('faro', (1, .9, .74), .4, 14)); o.visible_camera = False   # solo nei riflessi
def area(loc, sx, sy, e, col=(1, .95, .88)):
    l = bpy.data.lights.new('softbox', 'AREA'); l.shape = 'RECTANGLE'; l.size = sx; l.size_y = sy; l.energy = e; l.color = col
    o = bpy.data.objects.new('softbox', l); S.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector((0, 0, .5)) - o.location).to_track_quat('-Z', 'Y').to_euler()
area((.5, 0, 4.6), .9, 5.5, 260); area((8, 5, 2.4), 4, .5, 70); area((-7, 0, 3.4), .4, 9, 420, (.75, .82, 1))
w = bpy.data.worlds.new('notte'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.007, .007, .018, 1)
cam = bpy.data.cameras.new('cam'); cam.lens = 66; cam.shift_x = -.12; cam.shift_y = .055; cam.dof.use_dof = True; cam.dof.aperture_fstop = 2.2
co = bpy.data.objects.new('cam', cam); S.collection.objects.link(co); co.location = (9.6, 3.3, .72)
aim = Vector((0, .15, .95)); co.rotation_euler = (aim - co.location).to_track_quat('-Z', 'Y').to_euler(); cam.dof.focus_distance = (Vector((1.6, .3, .7)) - co.location).length
S.camera = co; S.render.filepath = out; bpy.ops.render.render(write_still=True)
