# Logo 3D di Con Mollica o Senza — render Cycles della sequenza per la hero.
# Il logo NON è ridisegnato: le curve sono ricavate dal logo ufficiale (media/brand/logo.webp).
#   - lettere bianche  = area bianca del logo, estrusa e smussata (tubo laccato)
#   - contorno nero    = area bianca dilatata dello spessore del contorno ufficiale (15 px), lastra profonda:
#                        la sua profondità prende il posto dell'ombra disegnata nel logo 2D
# Riflessi: luce arancio (mondo CON) da sinistra, azzurra (mondo SENZA) da destra.
# Uso (bpy 5.x come modulo Python):
#   python logo3d.py --out <dir> [--res 1280x560] [--samples 96] [--n 41] [--frames 1-41] [--still yaw,pitch]
import bpy, math, os, sys, argparse
import numpy as np, cv2
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
LOGO = os.path.join(HERE, '..', 'media', 'brand', 'logo.webp')
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
ap = argparse.ArgumentParser()
ap.add_argument('--out', default=os.path.join(HERE, 'render-logo'))
ap.add_argument('--res', default='1280x560')
ap.add_argument('--samples', type=int, default=96)
ap.add_argument('--n', type=int, default=41)          # fotogrammi della rotazione
ap.add_argument('--yaw', type=float, default=34.0)    # rotazione massima a destra e a sinistra (gradi)
ap.add_argument('--frames', default='')               # es. 1-41; vuoto = tutti
ap.add_argument('--still', default='')                # "yaw,pitch" per un fotogramma di prova
ap.add_argument('--threads', type=int, default=4)
ap.add_argument('--blend', default='')
args = ap.parse_args(argv)

# ------------------------------------------------------------------ maschere dal logo ufficiale
im = np.asarray(Image.open(LOGO).convert('RGBA')).astype(np.float32)
A, L = im[..., 3], im[..., :3].mean(-1)
H, W = A.shape
white = ((A > 128) & (L >= 150)).astype(np.uint8)
# il contorno ufficiale misura ~15 px attorno al bianco (misurato sui lati senza ombra)
OUT_R = 15
ker = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * OUT_R + 1, 2 * OUT_R + 1))
outline = cv2.dilate(white, ker)

S = 16.0 / W  # 1600 px -> 16 unità


def contours(mask, up=4, blur=0.9, step=4.0, sigma=2.6):
    """Contorni sub-pixel lisci: maschera ingrandita e sfocata, findContours, smoothing periodico,
    ricampionamento a passo costante (px). Ritorna liste di punti in pixel del logo."""
    m = cv2.resize(mask.astype(np.float32), None, fx=up, fy=up, interpolation=cv2.INTER_LINEAR)
    m = cv2.GaussianBlur(m, (0, 0), blur * up)
    b = (m > 0.5).astype(np.uint8)
    cs, _ = cv2.findContours(b, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    out = []
    for c in cs:
        p = c[:, 0, :].astype(np.float64) / up
        if len(p) < 12 * up:
            continue
        # smoothing gaussiano periodico lungo il contorno (passo dei punti = 1/up px)
        sp = sigma * up
        k = np.exp(-0.5 * (np.arange(-int(3 * sp), int(3 * sp) + 1) / sp) ** 2)
        k /= k.sum()
        n = len(p)
        pad = len(k) // 2
        pp = np.concatenate([p[-pad:], p, p[:pad]])
        p = np.stack([np.convolve(pp[:, 0], k, 'valid'), np.convolve(pp[:, 1], k, 'valid')], 1)[:n]
        # ricampionamento a passo costante
        seg = np.linalg.norm(np.diff(np.vstack([p, p[:1]]), axis=0), axis=1)
        s = np.concatenate([[0], np.cumsum(seg)])
        tot = s[-1]
        m_ = max(8, int(tot / step))
        t = np.linspace(0, tot, m_, endpoint=False)
        pc = np.vstack([p, p[:1]])
        x = np.interp(t, s, pc[:, 0])
        y = np.interp(t, s, pc[:, 1])
        out.append(np.stack([x, y], 1))
    return out


# ------------------------------------------------------------------ scena
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = scene.collection


def curve_obj(name, polys, extrude, bevel, z, res=10):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '2D'
    cu.fill_mode = 'BOTH'
    cu.extrude = extrude
    cu.bevel_depth = bevel
    cu.bevel_resolution = res
    cu.offset = -bevel  # la smussatura non allarga la sagoma ufficiale
    cu.resolution_u = 8
    for p in polys:
        sp = cu.splines.new('BEZIER')
        sp.bezier_points.add(len(p) - 1)
        for bp, (px, py) in zip(sp.bezier_points, p):
            bp.co = ((px - W / 2) * S, -(py - H / 2) * S, 0)
            bp.handle_left_type = bp.handle_right_type = 'AUTO'
        sp.use_cyclic_u = True
        sp.use_smooth = True
    ob = bpy.data.objects.new(name, cu)
    ob.location.z = z
    col.objects.link(ob)
    return ob


def to_mesh(ob):
    """Curva -> mesh, normali pesate per facce piatte pulite e bordi morbidi."""
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.view_layer.objects:
        o.select_set(o == ob)
    bpy.ops.object.convert(target='MESH')
    me = ob.data
    for p in me.polygons:
        p.use_smooth = True
    try:
        bpy.ops.object.shade_auto_smooth(angle=math.radians(40))
    except Exception:
        pass
    return ob


def inflated(mask, R=20.0, g=1.0, up=4, z0=0.004):
    """Lettere gonfiate: superficie ad altezza h(d) dove d è la distanza (px) dal bordo della maschera.
    Profilo circolare di raggio R: i tratti larghi diventano tubi pieni, quelli stretti e i punti di contatto
    tra lettere restano bassi e lisci (niente smussature che collassano). Griglia di passo g px; i vertici
    appena fuori dal bordo sono proiettati sull'isolinea zero del campo di distanza (bordo liscio)."""
    m = cv2.resize(mask.astype(np.float32), None, fx=up, fy=up, interpolation=cv2.INTER_LINEAR)
    m = cv2.GaussianBlur(m, (0, 0), 0.9 * up)
    b = (m > 0.5).astype(np.uint8)
    sdf = (cv2.distanceTransform(b, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - b, cv2.DIST_L2, 5)) / up
    sdf = cv2.GaussianBlur(sdf, (0, 0), 1.0 * up)
    gy, gx = np.gradient(sdf * up)
    xs = np.arange(0, W + 0.001, g)
    ys = np.arange(0, H + 0.001, g)
    X, Y = np.meshgrid(xs, ys)
    ix = np.clip((X * up).astype(int), 0, sdf.shape[1] - 1)
    iy = np.clip((Y * up).astype(int), 0, sdf.shape[0] - 1)
    d = sdf[iy, ix]
    q = (d[:-1, :-1] > 0) | (d[1:, :-1] > 0) | (d[:-1, 1:] > 0) | (d[1:, 1:] > 0)
    used = np.zeros_like(d, bool)
    used[:-1, :-1] |= q; used[1:, :-1] |= q; used[:-1, 1:] |= q; used[1:, 1:] |= q
    # vertici esterni: sul bordo
    gxs, gys = gx[iy, ix], gy[iy, ix]
    gn = np.maximum(np.hypot(gxs, gys), 1e-6)
    out = used & (d < 0)
    X = np.where(out, X - d * gxs / gn, X)
    Y = np.where(out, Y - d * gys / gn, Y)
    dd = np.clip(d, 0, R)
    h = R * np.sqrt(np.clip(1 - (1 - dd / R) ** 2, 0, 1))
    idx = -np.ones_like(d, int)
    idx[used] = np.arange(used.sum())
    verts = np.stack([(X[used] - W / 2) * S, -(Y[used] - H / 2) * S, h[used] * S + z0], 1)
    jj, ii = np.nonzero(q)
    faces = np.stack([idx[jj, ii], idx[jj + 1, ii], idx[jj + 1, ii + 1], idx[jj, ii + 1]], 1)
    me = bpy.data.meshes.new('lettere')
    me.from_pydata(verts.tolist(), [], faces.tolist())
    me.update()
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new('lettere', me)
    col.objects.link(ob)
    return ob


SLAB = 0.34   # profondità della lastra nera
letters = inflated(white)
slab = to_mesh(curve_obj('contorno', contours(outline), SLAB / 2, 0.045, -SLAB / 2 - 0.045, res=6))


def mat(name, base, rough, coat=0.0, coat_rough=0.05, sss=0.0, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*base, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = coat_rough
    b.inputs['Subsurface Weight'].default_value = sss
    b.inputs['Subsurface Radius'].default_value = (0.3, 0.3, 0.3)
    b.inputs['Subsurface Scale'].default_value = 0.05
    b.inputs['Specular IOR Level'].default_value = spec
    return m


letters.data.materials.append(mat('bianco', (0.9, 0.9, 0.89), 0.35, coat=1.0, coat_rough=0.04, sss=0.12))
slab.data.materials.append(mat('nero', (0.006, 0.006, 0.007), 0.75, coat=1.0, coat_rough=0.07, spec=0.25))

# pivot: tutto ruota insieme attorno al centro del logo
piv = bpy.data.objects.new('pivot', None)
col.objects.link(piv)
for o in (letters, slab):
    o.parent = piv

# ------------------------------------------------------------------ camera e luci (fisse: i riflessi scorrono)
cam_d = bpy.data.cameras.new('cam')
cam_d.lens = 85
cam_d.sensor_width = 36
cam = bpy.data.objects.new('cam', cam_d)
col.objects.link(cam)
scene.camera = cam
rw, rh = (int(v) for v in args.res.split('x'))
# inquadratura: logo a yaw 0 largo ~93% del fotogramma
fit_w = 16.0 / 0.93
dist = fit_w * cam_d.lens / cam_d.sensor_width
cam.location = (0, 0, dist)
cam.rotation_euler = (0, 0, 0)


def area(name, loc, size, color, power, sx=None, rot=None):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.shape = 'RECTANGLE'
    ld.size = size
    ld.size_y = sx if sx else size
    ld.color = color
    ld.energy = power
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    col.objects.link(lo)
    # punta verso l'origine
    d = -np.array(loc, dtype=float)
    d /= np.linalg.norm(d)
    from mathutils import Vector
    lo.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()
    return lo


area('key', (-9, 11, 26), 9, (1, 0.98, 0.95), 9000, sx=5)            # softbox principale, alto a sinistra
area('strip', (4, 14, 22), 22, (1, 1, 1), 2600, sx=1.2)              # striscia alta: filo di luce sui tubi
fill = area('fill', (8, -6, 28), 14, (1, 1, 1), 1600)               # riempimento morbido dal basso
fill.visible_glossy = False                                          # non si specchia sulla lastra nera
area('rim_con', (-26, 2, -4), 10, (1.0, 0.31, 0.10), 9000, sx=24)    # arancio CON da sinistra, dietro
area('rim_senza', (26, 2, -4), 10, (0.09, 0.60, 0.94), 9000, sx=24)  # azzurro SENZA da destra, dietro

world = bpy.data.worlds.new('w')
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes['Background']
bg.inputs['Color'].default_value = (0.42, 0.40, 0.40, 1)
bg.inputs['Strength'].default_value = 0.06

# ------------------------------------------------------------------ render
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = args.samples
scene.cycles.use_denoising = True
scene.cycles.use_adaptive_sampling = True
scene.cycles.max_bounces = 8
scene.render.threads_mode = 'FIXED'
scene.render.threads = args.threads
scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y = rw, rh
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = 0.5

os.makedirs(args.out, exist_ok=True)
if args.blend:
    bpy.ops.wm.save_as_mainfile(filepath=args.blend)


def pose(yaw, pitch):
    piv.rotation_euler = (math.radians(pitch), math.radians(yaw), 0)


if args.still:
    y, p = (float(v) for v in args.still.split(','))
    pose(y, p)
    scene.render.filepath = os.path.join(args.out, 'still_%+03d_%+03d.png' % (y, p))
    bpy.ops.render.render(write_still=True)
    sys.exit(0)

# sequenza: rotazione da -yaw a +yaw, leggero beccheggio che segue (il logo "guarda" chi lo muove)
N = args.n
fr = range(1, N + 1)
if args.frames:
    a, b = (int(v) for v in args.frames.split('-'))
    fr = range(a, b + 1)
for i in fr:
    t = (i - 1) / (N - 1) * 2 - 1        # -1 .. 1
    pose(t * args.yaw, -7 + 3 * abs(t))   # dal basso: si vede la profondità della lastra sotto
    scene.render.filepath = os.path.join(args.out, 'f_%04d.png' % i)
    bpy.ops.render.render(write_still=True)
    print('frame', i, flush=True)
