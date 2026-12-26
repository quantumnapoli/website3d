"""Tre fotografie in bianco e nero: scala, sfere, archi."""
from comune import *

def scena(): 
    s = pulita(vista='AgX', contrasto='AgX - Very High Contrast', misura=(LARGO, LARGO * 3 // 4)); cielo('#ffffff', .16); return s
def ferro(): return materia('ferro', '#111111', .3)[0]
def cemento():
    m, t, p = materia('cemento', '#d6d6d6', .85); rilievo(t, p, 14, .25, distanza=.03, dettaglio=10); return m
# scala a chiocciola vista dall'alto
scena(); c = cemento(); n = 40
for i in range(n):
    a0, a1 = i * .262, (i + 1) * .262; z = -i * .34; P = np.zeros((9, 2, 3))
    for k, a in enumerate(np.linspace(a0, a1, 9)): P[k, 0] = (.7 * math.cos(a), .7 * math.sin(a), z); P[k, 1] = (3.2 * math.cos(a), 3.2 * math.sin(a), z)
    v, f = reticolo(P); o = solido('gradino', v, f, c, liscio=False); q = o.modifiers.new('sp', 'SOLIDIFY'); q.thickness = .36; q.offset = -1
fe = ferro()
for r, h in ((.7, .95), (3.12, .95)):
    cu = bpy.data.curves.new('mano', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .05; sp = cu.splines.new('NURBS'); pt = [(r * math.cos(t), r * math.sin(t), -t / .262 * .34 + h) for t in np.linspace(-.5, n * .262, 400)]; sp.points.add(len(pt) - 1); sp.use_endpoint_u = True
    for i, x in enumerate(pt): sp.points[i].co = (*x, 1)
    o = bpy.data.objects.new('mano', cu); bpy.context.collection.objects.link(o); cu.materials.append(fe)
pannello((2.2, 1.6, 6), (0, 0, -4), .7, 900); occhio((-.5, -.7, 4.3), (.2, .15, 0), 30); scatta('ombre_scala')
# sfere e ombre lunghe
scena(); c = cemento(); fe = ferro(); fondale(c, 60, 0, 80, 1)
for i in range(-4, 5):
    for j in range(7):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.5, segments=64, ring_count=32, location=(i * 1.9 + (j % 2) * .95, j * 1.65, .5)); o = bpy.context.object; o.data.materials.append(fe if (i * 3 + j * 5) % 7 == 0 else c); bpy.ops.object.shade_smooth()
sole((.9, -.35, -.42), 5, apertura=.3); occhio((-1.2, -7.5, 6.6), (.3, 3.4, 0), 42); scatta('ombre_sfere')
# archi in fila
scena(); c = cemento(); fondale(c, 60, 0, 80, 1)
for j in range(8):
    y = j * 2.2; pr = [(-9, 0), (-1.25, 0), (-1.25, 2.5)] + [(1.25 * math.cos(t), 2.5 + 1.25 * math.sin(t)) for t in np.linspace(math.pi, 0, 40)][1:-1] + [(1.25, 2.5), (1.25, 0), (9, 0), (9, 7), (-9, 7)]
    cu = bpy.data.curves.new('arco', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = .3; q = cu.splines.new('POLY'); q.points.add(len(pr) - 1); q.use_cyclic_u = True
    for i, (x, z) in enumerate(pr): q.points[i].co = (x, z, 0, 1)
    o = bpy.data.objects.new('arco', cu); bpy.context.collection.objects.link(o); cu.materials.append(c); o.location = (0, y, 0); o.rotation_euler = (math.pi / 2, 0, 0)
sole((-.8, .25, -.62), 6, apertura=.3); occhio((.35, -4.6, 1.55), (-.15, 8, 1.95), 34); scatta('ombre_archi')
