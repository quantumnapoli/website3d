"""Pesce d'aprile: palloncino metallizzato, gonfiato con una simulazione di stoffa."""
from comune import *

s = pulita(trasparente=True)
# sagoma: corpo a goccia, coda, pinne
def liscia(p, n=500):
    p = np.array(p, float); m = len(p); t = np.linspace(0, m, n, endpoint=False); i = t.astype(int); f = (t - i)[:, None]
    a, b, c, d = (p[(i + k) % m] for k in (-1, 0, 1, 2))
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (-a + 3 * b - 3 * c + d) * f ** 3)
sag = liscia([(-1.75, -.02), (-1.6, .3), (-1.2, .66), (-.75, .86), (-.42, 1.16), (.02, 1.3), (.2, 1.02), (.36, .72), (.8, .42), (1.06, .3), (1.38, .74), (1.86, 1.0), (1.98, .82), (1.7, .3), (1.62, 0), (1.72, -.34), (1.96, -.86), (1.82, -1.02), (1.36, -.74), (1.05, -.32), (.78, -.46), (.5, -.66), (.44, -1.0), (.16, -1.12), (-.08, -.84), (-.6, -.86), (-1.16, -.7), (-1.58, -.38)])
# maglia piana regolare dentro la sagoma, doppia, cucita sul bordo
passo = .034
from matplotlib.path import Path
from scipy.spatial import Delaunay
pa = Path(sag)
seg = np.r_[0, np.cumsum(np.hypot(*(np.diff(np.vstack([sag, sag[:1]]), axis=0).T)))]
nb = int(seg[-1] / passo); tt = np.linspace(0, seg[-1], nb, endpoint=False)
chi = np.vstack([sag, sag[:1]]); bordo = np.stack([np.interp(tt, seg, chi[:, k]) for k in (0, 1)], -1)
xs = np.arange(-2.1, 2.1, passo); ys = np.arange(-1.4, 1.5, passo * .866)
G = np.array([(x + (passo / 2 if j % 2 else 0), y) for j, y in enumerate(ys) for x in xs])
G = G[pa.contains_points(G)]
from scipy.spatial import cKDTree
G = G[cKDTree(bordo).query(G)[0] > passo * .62]
Pt = np.vstack([bordo, G]); T = Delaunay(Pt).simplices
T = T[pa.contains_points(Pt[T].mean(1))]
a1, a2 = Pt[T[:, 1]] - Pt[T[:, 0]], Pt[T[:, 2]] - Pt[T[:, 0]]
ar = a1[:, 0] * a2[:, 1] - a1[:, 1] * a2[:, 0]; T[ar < 0] = T[ar < 0][:, ::-1]
nT, nB = len(Pt), nb
idx2 = np.r_[np.arange(nB), nT + np.arange(nT - nB)]
V = np.vstack([np.c_[Pt, np.r_[np.zeros(nB), np.full(nT - nB, .012)]], np.c_[Pt[nB:], np.full(nT - nB, -.012)]])
F = np.vstack([T, idx2[T][:, ::-1]])
m, a, p = materia('foglio', '#ff4fa3', .14, metallo=1, lacca=.6, lacca_ruvida=.03)
o = solido('pesce', V, F, m)
c = o.modifiers.new('stoffa', 'CLOTH'); q = c.settings
q.quality = 7; q.mass = .25; q.tension_stiffness = q.compression_stiffness = 60; q.shear_stiffness = 30; q.bending_stiffness = .06
q.use_pressure = True; q.uniform_pressure_force = 15; q.air_damping = 3; q.effector_weights.gravity = 0; q.shrink_min = 0
c.collision_settings.use_collision = False
sub = o.modifiers.new('finezza', 'SUBSURF'); sub.levels = sub.render_levels = 1
s.frame_end = 34
c.point_cache.frame_end = 34
t = time.time()
for k in range(1, 35): s.frame_set(k)
print('gonfiato', len(V), round(time.time() - t, 1), flush=True)
dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
W = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', W); W = W.reshape(-1, 3); print('spessore', W[:, 2].min(), W[:, 2].max(), 'x', W[:, 0].min(), W[:, 0].max())
# occhio: due dischi bombati appoggiati alla pancia, e boccaglio
def quota(x, y):
    d = np.hypot(W[:, 0] - x, W[:, 1] - y); return W[(d < .07) & (W[:, 2] > 0), 2].max()
bi, _, _ = materia('bianco', '#ffffff', .2, lacca=1); ne, _, _ = materia('pupilla', '#140812', .08, lacca=1)
perno = bpy.data.objects.new('perno', None); bpy.context.collection.objects.link(perno); o.parent = perno
for r, sp, mt, dx, dy, dz in ((.2, .1, bi, 0, 0, 0), (.115, .1, ne, -.045, .02, .062)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=64, ring_count=32, location=(-1.08 + dx, .22 + dy, quota(-1.08, .22) + dz - .012)); b = bpy.context.object; b.scale = (r, r, sp); b.data.materials.append(mt); bpy.ops.object.shade_smooth(); b.rotation_euler = (math.radians(-10), math.radians(-24), 0); b.parent = perno
co = bpy.data.curves.new('filo', 'CURVE'); co.dimensions = '3D'; co.bevel_depth = .011
sp = co.splines.new('NURBS'); fi = [(.14, -1.1, 0), (.1, -1.35, .05), (.3, -1.7, .1), (.05, -2.1, .0), (.32, -2.6, .1), (.1, -3.3, 0)]; sp.points.add(len(fi) - 1); sp.use_endpoint_u = True
for i, x in enumerate(fi): sp.points[i].co = (*x, 1)
fo = bpy.data.objects.new('filo', co); bpy.context.collection.objects.link(fo); co.materials.append(bi); fo.parent = perno
perno.rotation_euler = (math.radians(84), math.radians(-13), math.radians(-17))
# riflessi: ambiente a fasce, come in uno studio
n, bg = cielo('#ffffff', 1)
tc = n.nodes.new('ShaderNodeTexCoord'); se = n.nodes.new('ShaderNodeSeparateXYZ'); ra = n.nodes.new('ShaderNodeValToRGB'); ma = n.nodes.new('ShaderNodeMapRange'); ma.inputs[1].default_value = -1
n.links.new(tc.outputs['Generated'], se.inputs[0]); n.links.new(se.outputs[2], ma.inputs[0]); n.links.new(ma.outputs[0], ra.inputs[0]); n.links.new(ra.outputs[0], bg.inputs[0])
cr = ra.color_ramp; cr.elements[0].position = 0; cr.elements[0].color = lin('#c9f23a', .55); cr.elements[1].position = 1; cr.elements[1].color = lin('#ffffff', .8)
for x, k, f in ((.38, '#5a1a4a', .35), (.5, '#ffd9ee', .9), (.56, '#3b0f3a', .25), (.7, '#ff9bd0', .7), (.8, '#fff6fb', 1.3)):
    e = cr.elements.new(x); e.color = lin(k, f)
parete_ombra((0, 1.9, 0))
pannello((-3, -3.4, 4.4), (0, 0, 0), 2.2, 420); pannello((4, -2.6, 1), (0, 0, 0), .7, 90, '#ffffff', 4)
occhio((0, -9, .1), (.16, 0, -.2), 50)
scatta('pesce')
