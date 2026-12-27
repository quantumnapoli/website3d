"""Alberi (impostor colore + normali) e orizzonte a 360 gradi. Uso: python3 nature.py CARTELLA tree N | skyline"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import numpy as np
out, what = sys.argv[1], sys.argv[2]


def quads(name, P, m):
    """P: (n,4,3) vertici di n quadrilateri."""
    n = len(P); me = bpy.data.meshes.new(name)
    me.vertices.add(n * 4); me.vertices.foreach_set('co', P.astype(np.float32).ravel())
    me.loops.add(n * 4); me.loops.foreach_set('vertex_index', np.arange(n * 4, dtype=np.int32))
    me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * 4, 4, dtype=np.int32))
    me.materials.append(m); me.update(calc_edges=True)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o


def norm(v): return v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))


def leaf_mat(name, c0, c1):
    m = mat(name, c0, .75); nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    g = nt.nodes.new('ShaderNodeNewGeometry'); r = nt.nodes.new('ShaderNodeMix'); r.data_type = 'RGBA'
    r.inputs[6].default_value = (*c0, 1); r.inputs[7].default_value = (*c1, 1)
    nt.links.new(g.outputs['Random Per Island'], r.inputs[0]); nt.links.new(r.outputs[2], b.inputs['Base Color'])
    return m


def conifer(rng, H=10.0, R=2.1):
    needle = leaf_mat('needle', (.030, .070, .030), (.085, .135, .05)); bark = mat('bark', (.09, .06, .04), .95)
    b = Builder(); b.tube((0, 0, 0), (0, 0, H * .55), .16, bark, 8); b.tube((0, 0, H * .5), (0, 0, H * .97), .07, bark, 6); b.build('t')
    C, D, U = [], [], []
    for k in range(330):
        f = (k + rng.random()) / 330; z = H * (.09 + .87 * f); a = k * 2.39996 + rng.normal() * .3
        L = R * (1 - f) ** .8 * rng.uniform(.7, 1.12) + .12
        d = np.array([math.cos(a), math.sin(a), 0]); droop = -.28 + .55 * f + rng.normal() * .06 + 3.2 * max(0, f - .9) / .1
        n = int(150 * L / R) + 26; t = rng.random(n) ** .7
        pos = np.array([0, 0, z]) + d * (t * L)[:, None] + np.array([0, 0, 1]) * (droop * t * L + .12 * t * t * L)[:, None]
        side = np.cross(d, [0, 0, 1]); sgn = rng.choice([-1, 1], n)
        spread = (1.05 - t) * L * .42 * rng.random(n)
        pos = pos + side * (sgn * spread)[:, None]
        dirv = norm(d * .8 + side * (sgn * .75)[:, None] + rng.normal(size=(n, 3)) * .28 + np.array([0, 0, .08]))
        C.append(pos); D.append(dirv); U.append(norm(np.cross(dirv, rng.normal(size=(n, 3)))))
    C, D, U = map(np.concatenate, (C, D, U)); n = len(C); l = rng.uniform(.10, .24, n)[:, None]; w = rng.uniform(.012, .028, n)[:, None]
    quads('needles', np.stack([C - U * w, C + U * w, C + D * l + U * w * .4, C + D * l - U * w * .4], 1), needle)


def broad(rng, H=9.0, R=3.0):
    leaf = leaf_mat('leaf', (.045, .085, .022), (.12, .16, .045)); bark = mat('bark', (.12, .09, .065), .95)
    b = Builder(); tips = []
    def grow(p, d, L, r, k):
        q = p + d * L; b.tube(p, q, r, bark, 7 if k < 2 else 4)
        if k >= 4: tips.append(q); return
        for _ in range(3 if k else 5):
            e = norm(d * .75 + rng.normal(size=3) * .62 + np.array([0, 0, .18])); grow(q, e, L * rng.uniform(.62, .82), r * .58, k + 1)
        if k >= 2: tips.append(q)
    grow(np.zeros(3), np.array([0, 0, 1.0]), H * .24, .2, 0); b.build('t')
    T = np.array(tips); C = np.repeat(T, 70, 0); C = C + rng.normal(size=C.shape) * .42
    c = T.mean(0); s = np.array([R, R, H * .36]); C = C[(((C - c) / s) ** 2).sum(1) < 1.6]
    n = len(C); D = norm(rng.normal(size=(n, 3))); U = norm(np.cross(D, rng.normal(size=(n, 3)))); l = rng.uniform(.07, .14, n)[:, None]
    quads('leaves', np.stack([C - D * l, C - U * l * .55, C + D * l, C + U * l * .55], 1), leaf)


def tree(i):
    s = reset(56); rng = np.random.default_rng(20 + i)
    if i < 2: conifer(rng, 10, [2.1, 2.7][i])
    else: broad(rng, [9, 8.4][i - 2], [3.1, 3.4][i - 2])
    world((1, 1, 1), 1.0)
    s.render.resolution_x, s.render.resolution_y = 512, 768; s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 10.6; co = bpy.data.objects.new('c', cam)
    co.location = (0, -40, 5.2); co.rotation_euler = (math.pi / 2, 0, 0); s.collection.objects.link(co); s.camera = co
    s.cycles.max_bounces = 3
    s.render.filepath = f'{out}/tree{i}_c.png'; s.render.image_settings.color_mode = 'RGBA'; bpy.ops.render.render(write_still=True)
    # normali: verso la camera, ammorbidite con la direzione dal tronco così la chioma prende luce come un volume
    m = bpy.data.materials.new('N'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new
    g = N('ShaderNodeNewGeometry'); sep = N('ShaderNodeVectorMath'); sep.operation = 'MULTIPLY'; sep.inputs[1].default_value = (.42, .42, .16)
    sub = N('ShaderNodeVectorMath'); sub.operation = 'SUBTRACT'; sub.inputs[1].default_value = (0, 0, 3.2)
    add = N('ShaderNodeVectorMath'); add.operation = 'ADD'; nn = N('ShaderNodeVectorMath'); nn.operation = 'NORMALIZE'
    ma = N('ShaderNodeVectorMath'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = (.5, -.5, .5); ma.inputs[2].default_value = (.5, .5, .5)
    e = N('ShaderNodeEmission'); o = N('ShaderNodeOutputMaterial'); L = nt.links.new
    L(g.outputs['Position'], sub.inputs[0]); L(sub.outputs[0], sep.inputs[0]); L(sep.outputs[0], add.inputs[0])
    h = N('ShaderNodeVectorMath'); h.operation = 'SCALE'; h.inputs['Scale'].default_value = .55; L(g.outputs['Normal'], h.inputs[0]); L(h.outputs[0], add.inputs[1])
    L(add.outputs[0], nn.inputs[0]); L(nn.outputs[0], ma.inputs[0]); L(ma.outputs[0], e.inputs[0]); L(e.outputs[0], o.inputs[0])
    s.view_layers[0].material_override = m; s.cycles.samples = 24; s.cycles.use_denoising = False; s.view_settings.view_transform = 'Raw'
    s.render.filepath = f'{out}/tree{i}_n.png'; bpy.ops.render.render(write_still=True)


def fbm(x, y, oct=7, seed=0):
    rng = np.random.default_rng(seed); P = rng.random((256, 256)); r = np.zeros_like(x); a, f = .5, 1.0
    for o in range(oct):
        u, v = x * f, y * f; i, j = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = u - i, v - j
        fu = fu * fu * (3 - 2 * fu); fv = fv * fv * (3 - 2 * fv); q = lambda a, b: P[a & 255, b & 255]
        n = (q(i, j) * (1 - fu) + q(i + 1, j) * fu) * (1 - fv) + (q(i, j + 1) * (1 - fu) + q(i + 1, j + 1) * fu) * fv
        r += a * (1 - np.abs(2 * n - 1)) if o < 4 else a * n; a *= .5; f *= 2.03
    return r


def skyline():
    s = reset(20); rng = np.random.default_rng(5); na, nr = 1800, 130
    A, K = np.meshgrid(np.linspace(0, math.tau, na, endpoint=False), np.linspace(0, 1, nr), indexing='ij'); R = 1600 + 7400 * K ** 1.3
    X, Y = np.cos(A) * R, np.sin(A) * R; ridge = fbm(X / 2300 + 9, Y / 2300 + 4)
    # valle bassa verso il sole (+x): lì si apre l'orizzonte e sta la città
    d = np.abs(np.angle(np.exp(1j * (A + .1)))); valley = np.clip((d - .28) / .8, 0, 1) ** 1.2
    Z = (np.clip(ridge - .34, 0, 1) ** 1.25) * 2700 * np.clip((R - 1700) / 5200, 0, 1) ** .8 * (.16 + .84 * valley)
    V = np.stack([X, Y, Z], -1).reshape(-1, 3); a = np.arange(na)[:, None]; k = np.arange(nr - 1)[None]; a1 = (a + 1) % na
    F = np.stack([a * nr + k, a1 * nr + k, a1 * nr + k + 1, a * nr + k + 1], -1).reshape(-1, 4)
    me = bpy.data.meshes.new('m'); me.from_pydata(V.tolist(), [], F.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(F))
    m = mat('rock', (.8, .8, .8), 1); me.materials.append(m); s.collection.objects.link(bpy.data.objects.new('m', me))
    # case sparse e un centro con torri: scatole, più finestre accese (quadrilateri emissivi)
    b = Builder(); win = []; wall = mat('wall', (.6, .6, .6), .8)
    for i in range(1500):
        tow = i < 230; ang = rng.normal(-.33, .17) if tow else rng.normal(-.1, .6) if i < 1100 else rng.uniform(0, math.tau); r = rng.uniform(1750, 2500) if tow else rng.uniform(1650, 3600)
        h = rng.gamma(2.2, 26) + 18 if tow else rng.uniform(6, 16); w = rng.uniform(16, 34) if tow else rng.uniform(9, 20)
        i0 = int(((ang % math.tau) / math.tau) * na) % na; j0 = int(np.searchsorted(R[0], r)); z = Z[i0, min(j0, nr - 1)]
        c = np.array([math.cos(ang) * r, math.sin(ang) * r, z]); e = np.array([-math.sin(ang), math.cos(ang), 0]); g = np.array([math.cos(ang), math.sin(ang), 0])
        q = [c - e * w / 2, c + e * w / 2, c + e * w / 2 + g * w, c - e * w / 2 + g * w]; up = np.array([0, 0, h])
        for n in range(4): b.poly([q[n], q[(n + 1) % 4], q[(n + 1) % 4] + up, q[n] + up], wall)
        b.poly([v + up for v in q], wall)
        ny = max(1, int(h / 5)); nx = max(1, int(w / 5))
        for u in range(nx):
            for v in range(ny):
                if rng.random() > (.42 if tow else .5): continue
                p = c - g * .6 - e * w / 2 + e * (u + .5) * w / nx + np.array([0, 0, (v + .5) * h / ny]); ww = 1.5
                win.append([p - e * ww - np.array([0, 0, 1.3]), p + e * ww - np.array([0, 0, 1.3]), p + e * ww + np.array([0, 0, 1.3]), p - e * ww + np.array([0, 0, 1.3])])
    b.build('city'); wm = mat('win', (0, 0, 0), 1, 0, (1, 1, 1), 5); W = quads('win', np.array(win), wm)
    cam = bpy.data.cameras.new('c'); cam.type = 'PANO'; cam.clip_end = 30000; co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co
    tgt = cam if hasattr(cam, 'panorama_type') else cam.cycles
    tgt.panorama_type = 'EQUIRECTANGULAR'; tgt.latitude_min = math.radians(-1.5); tgt.latitude_max = math.radians(14.5)
    co.location = (0, 0, 14); co.rotation_euler = (math.pi / 2, 0, -math.pi / 2)            # centro dell'immagine: +x
    s.render.resolution_x, s.render.resolution_y = 8192, 364; s.render.film_transparent = True; s.view_settings.view_transform = 'Raw'
    s.cycles.max_bounces = 1
    def shot(n): s.render.filepath = f'{out}/sky_{n}.png'; bpy.ops.render.render(write_still=True)
    # B: luce radente dal lato del sole; R: solo finestre; G: distanza per la foschia
    world((1, 1, 1), .12); l = bpy.data.lights.new('S', 'SUN'); l.energy = 2.6; l.angle = .02; lo = bpy.data.objects.new('S', l); s.collection.objects.link(lo)
    lo.rotation_euler = Vector((1, -.45, .42)).to_track_quat('Z', 'Y').to_euler(); W.hide_render = True; shot('sun')
    W.hide_render = False; lo.hide_render = True; world((0, 0, 0), 0); s.cycles.use_denoising = False; shot('win')
    m2 = bpy.data.materials.new('D'); m2.use_nodes = True; nt = m2.node_tree; nt.nodes.clear(); cd = nt.nodes.new('ShaderNodeCameraData'); mp = nt.nodes.new('ShaderNodeMapRange')
    mp.inputs[1].default_value = 1500; mp.inputs[2].default_value = 9500; em = nt.nodes.new('ShaderNodeEmission'); ou = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(cd.outputs['View Distance'], mp.inputs[0]); nt.links.new(mp.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], ou.inputs[0])
    s.view_layers[0].material_override = m2; s.cycles.samples = 8; shot('dist')


skyline() if what == 'skyline' else tree(int(sys.argv[3]))
