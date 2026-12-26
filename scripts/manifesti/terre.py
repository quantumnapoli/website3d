"""Tre vasi di terracotta con l'ombra di una finestra."""
from comune import *

s = pulita(vista='AgX', contrasto='AgX - Medium High Contrast', esposizione=.15)
cielo('#ffe9d2', .8)
def argilla(nome, a, b, ruvido=.75, punti=0):
    m, t, p = materia(nome, a, ruvido)
    n = t.nodes; r, bu = rilievo(t, p, 22, .28, distanza=.02, dettaglio=9)
    ra = n.new('ShaderNodeTexNoise'); ra.inputs['Scale'].default_value = 3.2; ra.inputs['Detail'].default_value = 8
    mi = n.new('ShaderNodeMix'); mi.data_type = 'RGBA'; mi.inputs[6].default_value = lin(a); mi.inputs[7].default_value = lin(b)
    t.links.new(ra.outputs[0], mi.inputs[0]); t.links.new(mi.outputs[2], p.inputs['Base Color'])
    return m
muro = argilla('muro', '#e4cfb4', '#dcc4a6', .95)
fondale(muro, 2.2, 0, curva=.05)
alto = tornito('alto', [(0, 0), (.34, 0), (.4, .05), (.62, .55), (.66, 1.05), (.46, 1.62), (.2, 1.98), (.17, 2.3), (.27, 2.5), (.25, 2.52), (.14, 2.3), (.15, 1.95), (.1, 1.5)], argilla('cotto', '#b5532c', '#9c3f1f'))
alto.location = (-.5, .35, 0)
tondo = tornito('tondo', [(0, 0), (.3, 0), (.42, .05), (.78, .4), (.8, .78), (.5, 1.12), (.26, 1.2), (.27, 1.3), (.24, 1.31), (.22, 1.2), (.4, 1.05), (.5, .8)], argilla('gesso', '#efe3d0', '#e2d0b6', .85))
tondo.location = (.72, .1, 0)
basso = tornito('basso', [(0, 0), (.24, 0), (.3, .03), (.52, .3), (.56, .42), (.53, .43), (.46, .3), (.2, .1), (0, .08)], argilla('nero', '#2c2622', '#3d332c', .6))
basso.location = (-.1, -.75, 0)
# rametto secco
le, _, _ = materia('ramo', '#6b4a2a', .8)
rng = np.random.default_rng(12)
def ramo(a, d, l, sp, liv=0):
    pt = [Vector(a)]; d = Vector(d).normalized()
    for i in range(14):
        d = (d + Vector(rng.normal(0, .09, 3)) + Vector((0, 0, .015))).normalized(); pt.append(pt[-1] + d * l / 14)
    c = bpy.data.curves.new('ramo', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = sp; c.bevel_resolution = 3
    q = c.splines.new('NURBS'); q.points.add(len(pt) - 1); q.use_endpoint_u = True
    for i, x in enumerate(pt): q.points[i].co = (*x, 1); q.points[i].radius = 1 - .7 * i / 14
    o = bpy.data.objects.new('ramo', c); bpy.context.collection.objects.link(o); c.materials.append(le)
    if liv < 2:
        for i in range(4, 14, 2 if liv else 1):
            ramo(pt[i], d + Vector(rng.normal(0, .75, 3)), l * rng.uniform(.25, .45), sp * .55, liv + 1)
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=rng.uniform(.018, .034), location=pt[-1], segments=16, ring_count=10); b = bpy.context.object; b.data.materials.append(bacca); bpy.ops.object.shade_smooth()
bacca, _, _ = materia('bacca', '#c8331a', .35)
ramo((-.5, .35, 2.2), (.35, -.1, 1), 1.7, .016)
ramo((-.5, .35, 2.2), (-.32, .05, 1), 1.3, .014)
# finestra a croce che taglia il sole
tm, _, _ = materia('telaio', '#000000', 1)
D = Vector((.62, .72, -.5)).normalized(); C = Vector((0, .6, 1.25)) - D * 7
q = D.to_track_quat('-Z', 'Y').to_matrix()
def barra(x, y, w, h):
    o = smussato('barra', (w, h, .02), .001, tm); o.matrix_world = Matrix.Translation(C + q @ Vector((x, y, 0))) @ q.to_4x4()
for x in (-6.75, 6.75): barra(x, 0, 10, 20)
for y in (-6.9, 7.1): barra(0, y, 20, 10)
for x in (-.62, .62): barra(x, 0, .06, 20)
for y in (-.75, .75): barra(0, y, 20, .06)
sole(D, 6.2, '#ffdcae', .7)
occhio((0, -8.6, 1.7), (0, 0, 1.5), 62)
scatta('terre')
