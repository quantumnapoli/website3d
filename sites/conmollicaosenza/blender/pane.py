# NON PUBBLICATO (dicembre 2026): tentativo di rifare il panino in 3D, solo pane. La sezione con mollica è credibile,
# ma la crosta resta "da computer grafica" (forma troppo regolare, niente dettaglio fine): la regola del committente
# è "o benissimo o niente", quindi nella hero c'è solo il logo 3D (logo3d.py). Resta qui come base per riprovarci.
#
# Il panino di Con Mollica o Senza: SOLO il pane, niente ripieno. Render Cycles della sequenza per la hero.
# Il filone intero ruota, la linea lo taglia in due, le metà si aprono e mostrano le sezioni:
# a sinistra CON mollica (alveoli in rilievo vero, spostamento dalla texture), a destra SENZA (resta l'anello
# di crosta, l'interno è scavato e strappato).
# Unità: metri. Texture in ./tex (crust.jpg, crumb.jpg: generate su Higgsfield dalla foto ufficiale del panino).
# Uso (bpy 5.x come modulo Python):
#   python pane.py --out <dir> [--res 1600x900] [--samples 64] [--frames 1-72] [--still 54]
import bpy, math, os, sys, argparse, random
import numpy as np
from PIL import Image
from mathutils import Vector, noise

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, 'tex')
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
ap = argparse.ArgumentParser()
ap.add_argument('--out', default=os.path.join(HERE, 'render-pane'))
ap.add_argument('--res', default='1600x900')
ap.add_argument('--samples', type=int, default=64)
ap.add_argument('--frames', default='1-72')
ap.add_argument('--still', type=int, default=0)
ap.add_argument('--threads', type=int, default=4)
ap.add_argument('--blend', default='')
args = ap.parse_args(argv)
random.seed(3)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = scene.collection

# ------------------------------------------------------------------ forma (metri)
A = 0.140            # semilunghezza (filone di 28 cm)
WD = 0.043           # semilarghezza
HT, HB = 0.050, 0.018  # altezza sopra / sotto l'asse
ZC = HB              # l'asse sta a ZC dal piano d'appoggio
E1 = 0.55            # esponente longitudinale (estremità arrotondate)
EY, EZT, EZB = 0.95, 1.0, 0.40  # sezione: fianchi tondi, cupola morbida, fondo piatto
NU, NV = 260, 220    # risoluzione del guscio (per metà / attorno)


def section(th):
    """Punto della sezione (y, z) all'angolo th (z rispetto all'asse)."""
    c, s = math.cos(th), math.sin(th)
    y = WD * math.copysign(abs(c) ** EY, c)
    z = HT * abs(s) ** EZT if s >= 0 else -HB * abs(s) ** EZB
    return y, z


def bumps(x, y, z):
    """Irregolarità della superficie: bozzi grandi del pane lievitato + piccole ondulazioni."""
    p = Vector((x * 9.0, y * 9.0, z * 9.0))
    big = noise.fractal(p + Vector((3.1, 0, 0)), 0.6, 2.0, 3) * 0.0030
    mid = noise.noise(Vector((x * 60, y * 60, z * 60))) * 0.0006
    return big + mid


def shell_point(phi, th):
    sp = math.sin(phi)
    x = A * math.copysign(abs(sp) ** E1, sp)
    k = abs(math.cos(phi)) ** E1
    y, z = section(th)
    # le estremità si abbassano un po' più di quanto si stringano
    kz = k ** 0.85
    px, py, pz = x, y * k, z * kz
    # spinta radiale delle irregolarità (più forte sopra, il fondo resta piatto)
    r = math.hypot(py, pz) + 1e-9
    b = bumps(px, py, pz) * (0.35 + 0.65 * max(0.0, pz / HT + 0.2))
    px2 = px + (b * 0.3 * math.copysign(1, px) * (1 - k))
    return Vector((px2, py + b * py / r, pz + b * max(pz, 0) / r + ZC))


def mesh_obj(name, verts, faces, mat=None, smooth=True, uvs=None, attrs=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    if smooth:
        me.shade_smooth()
    if uvs is not None:
        uvl = me.uv_layers.new(name='UVMap')
        loop_uv = [uvs[li] for p in me.polygons for li in p.vertices]
        uvl.data.foreach_set('uv', [c for uv in loop_uv for c in uv])
    if attrs:
        for an, vals in attrs.items():
            at = me.attributes.new(an, 'FLOAT', 'POINT')
            at.data.foreach_set('value', vals)
    ob = bpy.data.objects.new(name, me)
    col.objects.link(ob)
    if mat:
        me.materials.append(mat)
    return ob


def shell_half(side, name, mat):
    """Guscio di crosta di una metà (side=-1 sinistra, +1 destra), aperto sul taglio (phi=0)."""
    verts, uvs, faces, top = [], [], [], []
    for i in range(NU + 1):
        t = i / NU
        phi = side * (t ** 1.15) * (math.pi / 2 - 1e-4)
        for j in range(NV):
            th = 2 * math.pi * j / NV - math.pi / 2
            p = shell_point(phi, th)
            verts.append(tuple(p))
            # UV in metri (la texture è applicata a scala reale nel materiale)
            uvs.append((p.x * 1.0, (th + math.pi / 2) / (2 * math.pi) * 0.30))
            top.append(max(0.0, (p.z - ZC) / HT))
    for i in range(NU):
        for j in range(NV):
            a, b = i * NV + j, i * NV + (j + 1) % NV
            c, d = a + NV, b + NV
            faces.append((a, b, d, c) if side > 0 else (a, c, d, b))
    return mesh_obj(name, verts, faces, mat, uvs=uvs, attrs={'top': top})


# ------------------------------------------------------------------ texture e materiali
crumb_img = bpy.data.images.load(os.path.join(TEX, 'crumb.jpg'))
crust_img = bpy.data.images.load(os.path.join(TEX, 'crust.jpg'))
crumb_np = np.asarray(Image.open(os.path.join(TEX, 'crumb.jpg')).convert('L'), dtype=np.float32) / 255.0
CRUMB_M = 0.085  # la texture della mollica copre 8,5 cm


def crumb_depth(y, z):
    """Profondità degli alveoli (m) dalla luminanza della texture: i buchi sono più scuri."""
    h, w = crumb_np.shape
    u = (y / CRUMB_M + 0.5) % 1.0
    v = ((z - ZC) / CRUMB_M + 0.45) % 1.0
    l = crumb_np[int((1 - v) * (h - 1)), int(u * (w - 1))]
    d = np.clip((0.86 - l) / 0.5, 0, 1)
    return (d ** 1.6) * 0.0032


def nodes_clear(m):
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(b.outputs[0], out.inputs[0])
    return nt, b, out


def mat_crust():
    """Crosta dorata e vellutata come nella foto ufficiale: colore da una sfumatura (sopra più cotta, fianchi
    chiari, fondo pallido), la texture serve solo a variare un poco il tono e per il rilievo; pori fini a rumore."""
    m = bpy.data.materials.new('crosta')
    nt, b, out = nodes_clear(m)
    L = nt.links.new
    at = nt.nodes.new('ShaderNodeAttribute')
    at.attribute_name = 'top'
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el.new(0.35)
    for e_, (pos, c) in zip(el, ((0.0, (0.78, 0.56, 0.28)),      # fondo e base dei fianchi: pallido
                                  (0.35, (0.80, 0.46, 0.15)),     # fianchi: dorato chiaro
                                  (0.85, (0.62, 0.27, 0.07)))):   # cupola: dorato cotto
        e_.position, e_.color = pos, (*c, 1)
    L(at.outputs['Fac'], ramp.inputs[0])
    # variazione di tono dalla texture (solo luminanza, leggera)
    uv = nt.nodes.new('ShaderNodeUVMap')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1 / 0.05, 1 / 0.05, 1)
    L(uv.outputs[0], mp.inputs[0])
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = crust_img
    t.interpolation = 'Cubic'
    L(mp.outputs[0], t.inputs[0])
    bw = nt.nodes.new('ShaderNodeRGBToBW')
    L(t.outputs['Color'], bw.inputs[0])
    tone = nt.nodes.new('ShaderNodeMapRange')
    tone.inputs['From Min'].default_value = 0.2
    tone.inputs['From Max'].default_value = 0.8
    tone.inputs['To Min'].default_value = 0.86
    tone.inputs['To Max'].default_value = 1.08
    L(bw.outputs[0], tone.inputs['Value'])
    # macchie di cottura morbide
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 14.0
    nz.inputs['Detail'].default_value = 3.0
    L(tc.outputs['Object'], nz.inputs['Vector'])
    spot = nt.nodes.new('ShaderNodeMapRange')
    spot.inputs['From Min'].default_value = 0.45
    spot.inputs['From Max'].default_value = 0.70
    spot.inputs['To Min'].default_value = 1.0
    spot.inputs['To Max'].default_value = 0.84
    L(nz.outputs['Fac'], spot.inputs['Value'])
    k = nt.nodes.new('ShaderNodeMath')
    k.operation = 'MULTIPLY'
    L(tone.outputs[0], k.inputs[0])
    L(spot.outputs[0], k.inputs[1])
    col_ = nt.nodes.new('ShaderNodeVectorMath')
    col_.operation = 'SCALE'
    L(ramp.outputs['Color'], col_.inputs[0])
    L(k.outputs[0], col_.inputs['Scale'])
    L(col_.outputs[0], b.inputs['Base Color'])
    # rilievo: texture + pori fini
    pores = nt.nodes.new('ShaderNodeTexNoise')
    pores.inputs['Scale'].default_value = 900.0
    pores.inputs['Detail'].default_value = 2.0
    L(tc.outputs['Object'], pores.inputs['Vector'])
    hmix = nt.nodes.new('ShaderNodeMath')
    hmix.operation = 'MULTIPLY_ADD'
    hmix.inputs[1].default_value = 0.35
    L(pores.outputs['Fac'], hmix.inputs[0])
    L(bw.outputs[0], hmix.inputs[2])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.45
    bump.inputs['Distance'].default_value = 0.0007
    L(hmix.outputs[0], bump.inputs['Height'])
    L(bump.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.58
    b.inputs['Coat Weight'].default_value = 0.10
    b.inputs['Coat Roughness'].default_value = 0.30
    b.inputs['Subsurface Weight'].default_value = 0.05
    b.inputs['Subsurface Radius'].default_value = (1.0, 0.7, 0.4)
    b.inputs['Subsurface Scale'].default_value = 0.001
    b.inputs['Sheen Weight'].default_value = 0.06
    b.inputs['Sheen Roughness'].default_value = 0.6
    b.inputs['Sheen Tint'].default_value = (1.0, 0.92, 0.8, 1)
    return m


def mat_crumb(name, tint=(1, 1, 1), torn=False):
    m = bpy.data.materials.new(name)
    nt, b, out = nodes_clear(m)
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = crumb_img
    t.interpolation = 'Cubic'
    if torn:
        # superficie strappata: proiezione a scatola in coordinate oggetto, scala reale
        tc = nt.nodes.new('ShaderNodeTexCoord')
        mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = (1 / CRUMB_M * 1.6,) * 3
        nt.links.new(tc.outputs['Object'], mp.inputs[0])
        t.projection = 'BOX'
        t.projection_blend = 0.35
        nt.links.new(mp.outputs[0], t.inputs[0])
    else:
        # taglio: UV calcolate sul piano della sezione, coerenti con lo spostamento degli alveoli
        uvn = nt.nodes.new('ShaderNodeUVMap')
        nt.links.new(uvn.outputs[0], t.inputs[0])
    # bordo crosta: l'attributo "edge" (1 sul bordo del taglio) scurisce verso il dorato
    at = nt.nodes.new('ShaderNodeAttribute')
    at.attribute_name = 'edge'
    cr = nt.nodes.new('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].position = 0.55
    cr.color_ramp.elements[0].color = (*tint, 1)
    cr.color_ramp.elements[1].position = 0.92
    cr.color_ramp.elements[1].color = (0.78, 0.50, 0.24, 1)
    nt.links.new(at.outputs['Fac'], cr.inputs[0])
    mul = nt.nodes.new('ShaderNodeMix')
    mul.data_type = 'RGBA'
    mul.blend_type = 'MULTIPLY'
    mul.inputs['Factor'].default_value = 1.0
    nt.links.new(t.outputs['Color'], mul.inputs[6])
    nt.links.new(cr.outputs['Color'], mul.inputs[7])
    nt.links.new(mul.outputs[2], b.inputs['Base Color'])
    bw = nt.nodes.new('ShaderNodeRGBToBW')
    nt.links.new(t.outputs['Color'], bw.inputs[0])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.25
    bump.inputs['Distance'].default_value = 0.0003
    nt.links.new(bw.outputs[0], bump.inputs['Height'])
    nt.links.new(bump.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.82
    b.inputs['Subsurface Weight'].default_value = 0.35
    b.inputs['Subsurface Radius'].default_value = (1.0, 0.8, 0.5)
    b.inputs['Subsurface Scale'].default_value = 0.0025
    b.inputs['Sheen Weight'].default_value = 0.4
    b.inputs['Sheen Roughness'].default_value = 0.5
    return m


M_CRUST = mat_crust()
M_CRUMB = mat_crumb('mollica', (1.0, 0.95, 0.84))
M_TORN = mat_crumb('scavato', (0.97, 0.90, 0.76), torn=True)

# ------------------------------------------------------------------ sezione (taglio a x=0)
NR = 150  # anelli concentrici della faccia di taglio


def boundary_ring():
    return [shell_point(0.0, 2 * math.pi * j / NV - math.pi / 2) for j in range(NV)]


B = boundary_ring()
CY = 0.0
CZ = ZC + (HT - HB) * 0.32   # centro "ottico" della sezione


def cut_face(side, s_in=0.0, name='taglio', mat=None, depth=True):
    """Faccia di taglio ad anelli concentrici dal bordo (s=1) fino a s_in (0 = piena).
    Gli alveoli sono spostati verso l'interno del pane (asse x) in base alla texture."""
    verts, faces, edge, uvs = [], [], [], []
    rings = []
    n = NR if s_in <= 0 else max(8, int(NR * (1 - s_in) * 1.6))
    for r in range(n + 1):
        s = 1 - (1 - s_in) * r / n if s_in > 0 else 1 - r / n
        s = max(s, 0.0)
        ring = []
        for j in range(NV):
            p = B[j]
            y = CY + (p.y - CY) * s
            z = CZ + (p.z - CZ) * s
            # distanza dal bordo (m) ~ (1-s) * raggio locale
            rl = math.hypot(p.y - CY, p.z - CZ)
            dist = (1 - s) * rl
            e = max(0.0, 1 - dist / 0.0035)         # banda di crosta: ~2-3 mm
            d = crumb_depth(y, z) if depth else 0.0
            d *= min(1.0, dist / 0.003)              # il bordo resta pulito
            x = -side * d * 1.0
            ring.append(len(verts))
            verts.append((x, y, z))
            edge.append(e)
            uvs.append((y / CRUMB_M + 0.5, (z - ZC) / CRUMB_M + 0.45))
        rings.append(ring)
    for r in range(n):
        for j in range(NV):
            a, b = rings[r][j], rings[r][(j + 1) % NV]
            c, d = rings[r + 1][j], rings[r + 1][(j + 1) % NV]
            if r == n - 1 and s_in <= 0:
                faces.append((a, b, c) if side < 0 else (a, c, b))
            else:
                faces.append((a, b, d, c) if side < 0 else (a, c, d, b))
    return mesh_obj(name, verts, faces, mat, uvs=uvs, attrs={'edge': edge})


def cavity(side, s_in, name, mat):
    """Interno scavato della metà SENZA: il guscio rimpicciolito di s_in attorno all'asse della sezione,
    con normali verso l'interno e superficie strappata (spostamento a rumore)."""
    verts, faces, edge = [], [], []
    nu = 120
    for i in range(nu + 1):
        t = i / nu
        phi = side * (t ** 1.1) * (math.pi / 2 - 0.12)
        for j in range(NV):
            th = 2 * math.pi * j / NV - math.pi / 2
            p = shell_point(phi, th)
            q = Vector((p.x * 0.93, CY + (p.y - CY) * s_in, CZ + (p.z - CZ) * s_in))
            # strappo: piccoli grumi di mollica rimasti attaccati alla crosta
            nn = (noise.fractal(q * 380, 0.6, 2.1, 5) * 0.0016 + noise.noise(q * 70) * 0.0022
                  + abs(noise.noise(q * 160 + Vector((7, 0, 0)))) * -0.0018)
            nn *= min(1.0, abs(q.x) / 0.006)   # l'ingresso combacia con l'anello del taglio
            rr = Vector((0, q.y - CY, q.z - CZ))
            if rr.length > 1e-6:
                q += rr.normalized() * nn
            verts.append(tuple(q))
            edge.append(0.0)
    for i in range(nu):
        for j in range(NV):
            a, b = i * NV + j, i * NV + (j + 1) % NV
            c, d = a + NV, b + NV
            faces.append((a, c, d, b) if side > 0 else (a, b, d, c))
    tip = len(verts)
    pe = shell_point(side * (math.pi / 2 - 0.12), 0)
    verts.append((pe.x * 0.93, CY, CZ))
    edge.append(0.0)
    for j in range(NV):
        a, b = nu * NV + j, nu * NV + (j + 1) % NV
        faces.append((a, tip, b) if side > 0 else (a, b, tip))
    return mesh_obj(name, verts, faces, mat, attrs={'edge': edge})


S_IN = 0.80  # SENZA: resta ~1 cm tra crosta e un velo di mollica

half_L = [shell_half(-1, 'crosta_L', M_CRUST), cut_face(-1, 0.0, 'taglio_L', M_CRUMB)]
half_R = [shell_half(+1, 'crosta_R', M_CRUST), cut_face(+1, S_IN, 'taglio_R', M_CRUMB, depth=False),
          cavity(+1, S_IN, 'scavo_R', M_TORN)]


def group(name, objs):
    e = bpy.data.objects.new(name, None)
    col.objects.link(e)
    for o in objs:
        o.parent = e
    return e


GL = group('meta_CON', half_L)
GR = group('meta_SENZA', half_R)
ROOT = group('panino', [GL, GR])

# ------------------------------------------------------------------ piano d'appoggio (solo ombra) e luci
bpy.ops.mesh.primitive_plane_add(size=3.0, location=(0, 0, 0))
floor = bpy.context.active_object
floor.is_shadow_catcher = True


def area(name, loc, size, color, power, sy=None, target=(0, 0, 0.04)):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.shape = 'RECTANGLE'
    ld.size = size
    ld.size_y = sy or size
    ld.color = color
    ld.energy = power
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    col.objects.link(lo)
    d = Vector(target) - Vector(loc)
    lo.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return lo


area('key', (-0.30, -0.70, 0.62), 0.8, (1.0, 0.94, 0.86), 16)          # softbox alto a sinistra, davanti
area('rim', (0.55, 0.70, 0.30), 0.5, (1.0, 0.90, 0.78), 22, sy=1.0)    # controluce: filo dorato sulla crosta
area('fill', (0.45, -0.6, 0.22), 1.2, (0.94, 0.96, 1.0), 3.0)             # riempimento freddo, frontale
area('top', (-0.1, 0.15, 1.1), 1.0, (1, 1, 1), 4)                        # cielo morbido

world = bpy.data.worlds.new('w')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.55, 0.52, 0.5, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.25

cam_d = bpy.data.cameras.new('cam')
cam_d.lens = 60
cam_d.sensor_width = 36
cam_d.dof.use_dof = True
cam_d.dof.aperture_fstop = 11.0
cam = bpy.data.objects.new('cam', cam_d)
col.objects.link(cam)
scene.camera = cam

# ------------------------------------------------------------------ animazione (72 fotogrammi)
# 1-20 il filone intero ruota · 20-26 il taglio separa le metà · 26-54 le metà si aprono a libro
# (CON a sinistra, SENZA a destra) · 54-72 la camera si avvicina alle due sezioni
CUT, OPEN, WIDE, N = 20, 26, 54, 72


def ease(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def look(cam_loc, target):
    cam.location = cam_loc
    d = Vector(target) - Vector(cam_loc)
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


def pose(f):
    # rotazione del filone intero: da tre quarti a profilo frontale
    if f <= CUT:
        t = ease((f - 1) / (CUT - 1))
        yaw = math.radians(-38 + 38 * t)
        gap, open_a = 0.0, 0.0
    elif f <= OPEN:
        t = ease((f - CUT) / (OPEN - CUT))
        yaw, gap, open_a = 0.0, 0.018 * t, 0.0
    elif f <= WIDE:
        t = ease((f - OPEN) / (WIDE - OPEN))
        yaw, gap, open_a = 0.0, 0.018 + 0.042 * t, math.radians(58) * t
    else:
        yaw, gap, open_a = 0.0, 0.060, math.radians(58)
    ROOT.rotation_euler = (0, 0, yaw)
    # ogni metà ruota attorno al proprio asse verticale per mostrare la sezione
    GL.location = (-gap, 0, 0)
    GR.location = (gap, 0, 0)
    GL.rotation_euler = (0, 0, -open_a)
    GR.rotation_euler = (0, 0, open_a)
    # camera: dall'alto a tre quarti, poi si avvicina alle sezioni
    z = 1.0 if f <= WIDE else 1 - ease((f - WIDE) / (N - WIDE))
    cd = 0.62 - 0.17 * (1 - z)
    el = math.radians(20 - 6 * (1 - z))
    look((0, -cd * math.cos(el), 0.035 + cd * math.sin(el)), (0, 0, 0.036))
    cam_d.dof.focus_distance = cd - 0.03


# ------------------------------------------------------------------ render
rw, rh = (int(v) for v in args.res.split('x'))
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = args.samples
scene.cycles.use_adaptive_sampling = True
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 8
scene.render.threads_mode = 'FIXED'
scene.render.threads = args.threads
scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y = rw, rh
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'Standard'
scene.view_settings.look = 'None'
scene.view_settings.exposure = -1.25
os.makedirs(args.out, exist_ok=True)
if args.blend:
    pose(args.still or 1)
    bpy.ops.wm.save_as_mainfile(filepath=args.blend)

frames = [args.still] if args.still else range(int(args.frames.split('-')[0]), int(args.frames.split('-')[1]) + 1)
for f in frames:
    pose(f)
    scene.render.filepath = os.path.join(args.out, 'f_%04d.png' % f)
    bpy.ops.render.render(write_still=True)
    print('frame', f, flush=True)
