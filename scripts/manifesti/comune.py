"""Attrezzi comuni per le immagini dei manifesti: scene costruite solo in codice, luce calcolata da Cycles.

Uso:  python <scena>.py <cartella d'uscita> [larghezza] [campioni]
Serve il modulo bpy (pip install bpy). Nessuna immagine di partenza, nessun servizio esterno.
"""
import bpy, bmesh, math, sys, time
import numpy as np
from mathutils import Vector, Matrix, noise

USCITA = sys.argv[1] if len(sys.argv) > 1 else '.'
LARGO = int(sys.argv[2]) if len(sys.argv) > 2 else 360
CAMPIONI = int(sys.argv[3]) if len(sys.argv) > 3 else 48
ALTO = LARGO * 5 // 4


def lin(h, k=1.0):
    """colore esadecimale -> lineare"""
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(k * (x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (1,)


def pulita(trasparente=False, vista='Standard', esposizione=0.0, contrasto='None', misura=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = CAMPIONI
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = .012
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.max_bounces = 12
    s.cycles.transparent_max_bounces = 12
    s.cycles.sample_clamp_indirect = 8
    w, h = misura or (LARGO, ALTO)
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.film_transparent = trasparente
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA' if trasparente else 'RGB'
    s.view_settings.view_transform = vista
    s.view_settings.look = contrasto
    s.view_settings.exposure = esposizione
    mondo = bpy.data.worlds.new('mondo')
    s.world = mondo
    mondo.use_nodes = True
    return s


def cielo(colore, forza=1.0):
    n = bpy.context.scene.world.node_tree
    b = n.nodes.get('Background') or n.nodes.new('ShaderNodeBackground')
    o = n.nodes.get('World Output') or n.nodes.new('ShaderNodeOutputWorld')
    n.links.new(b.outputs[0], o.inputs[0])
    b.inputs[0].default_value = lin(colore) if isinstance(colore, str) else colore
    b.inputs[1].default_value = forza
    return n, b


def scatta(nome):
    s = bpy.context.scene
    s.render.filepath = f'{USCITA}/{nome}.png'
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print('FATTO', nome, round(time.time() - t, 1), 's', flush=True)


def occhio(da, verso, mm=50, fuoco=None, f=2.8, sposta=(0, 0)):
    c = bpy.data.cameras.new('occhio')
    c.lens = mm
    c.sensor_fit = 'VERTICAL'
    c.sensor_height = 30
    c.shift_x, c.shift_y = sposta
    o = bpy.data.objects.new('occhio', c)
    bpy.context.collection.objects.link(o)
    o.location = da
    o.rotation_euler = (Vector(verso) - Vector(da)).to_track_quat('-Z', 'Y').to_euler()
    if fuoco is not None:
        c.dof.use_dof = True
        c.dof.focus_distance = (Vector(fuoco) - Vector(da)).length
        c.dof.aperture_fstop = f
    bpy.context.scene.camera = o
    return o


def pannello(da, verso, lato, forza, colore='#ffffff', alto=None):
    l = bpy.data.lights.new('pannello', 'AREA')
    l.shape = 'RECTANGLE'
    l.size, l.size_y = lato, alto or lato
    l.energy = forza
    l.color = lin(colore)[:3]
    o = bpy.data.objects.new('pannello', l)
    bpy.context.collection.objects.link(o)
    o.location = da
    o.rotation_euler = (Vector(verso) - Vector(da)).to_track_quat('-Z', 'Y').to_euler()
    return o


def sole(direzione, forza, colore='#ffffff', apertura=.5):
    l = bpy.data.lights.new('sole', 'SUN')
    l.energy, l.angle = forza, math.radians(apertura)
    l.color = lin(colore)[:3]
    o = bpy.data.objects.new('sole', l)
    bpy.context.collection.objects.link(o)
    o.rotation_euler = Vector(direzione).to_track_quat('-Z', 'Y').to_euler()
    return o


def materia(nome, colore='#cccccc', ruvido=.5, **altro):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = lin(colore) if isinstance(colore, str) else colore
    p.inputs['Roughness'].default_value = ruvido
    chiavi = dict(metallo='Metallic', vetro='Transmission Weight', ior='IOR', lacca='Coat Weight', lacca_ruvida='Coat Roughness',
                  pelle='Subsurface Weight', pelle_scala='Subsurface Scale', luce='Emission Strength', velluto='Sheen Weight', alfa='Alpha')
    for k, v in altro.items():
        if k == 'luce_colore':
            p.inputs['Emission Color'].default_value = lin(v)
        elif k == 'pelle_raggio':
            p.inputs['Subsurface Radius'].default_value = v
        else:
            p.inputs[chiavi[k]].default_value = v
    return m, m.node_tree, p


def rilievo(albero, p, scala=40, forza=.2, tipo='rumore', distanza=.02, dettaglio=4, coordinate='Object'):
    """grana in rilievo sulla superficie"""
    n = albero.nodes
    t = n.new('ShaderNodeTexCoord')
    r = n.new('ShaderNodeTexNoise' if tipo == 'rumore' else 'ShaderNodeTexVoronoi')
    r.inputs['Scale'].default_value = scala
    if tipo == 'rumore':
        r.inputs['Detail'].default_value = dettaglio
    b = n.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = forza
    b.inputs['Distance'].default_value = distanza
    albero.links.new(t.outputs[coordinate], r.inputs['Vector'])
    albero.links.new(r.outputs[0], b.inputs['Height'])
    albero.links.new(b.outputs[0], p.inputs['Normal'])
    return r, b


def solido(nome, v, f, mat=None, liscio=True, uv=None):
    """maglia da vertici e facce numpy"""
    me = bpy.data.meshes.new(nome)
    me.from_pydata([tuple(map(float, a)) for a in v], [], [tuple(map(int, a)) for a in f])
    me.update()
    if uv is not None:
        l = me.uv_layers.new(name='uv')
        vi = np.empty(len(me.loops), dtype=np.int32)
        me.loops.foreach_get('vertex_index', vi)
        l.data.foreach_set('uv', np.asarray(uv, dtype=np.float32)[vi].ravel())
    if liscio:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new(nome, me)
    bpy.context.collection.objects.link(o)
    if mat:
        me.materials.append(mat)
    return o


def reticolo(P, chiuso_u=False, chiuso_v=False):
    """facce per una griglia nu x nv di punti"""
    nu, nv = P.shape[:2]
    F = []
    for i in range(nu if chiuso_u else nu - 1):
        for j in range(nv if chiuso_v else nv - 1):
            a, b = (i + 1) % nu, (j + 1) % nv
            F.append((i * nv + j, a * nv + j, a * nv + b, i * nv + b))
    return P.reshape(-1, 3), F


def tornito(nome, profilo, mat, giri=128, passi=10):
    """solido di rotazione da un profilo (raggio, quota) ammorbidito"""
    p = np.array(profilo, float)
    # curva di Catmull-Rom sui punti del profilo
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    c = []
    for i in range(1, len(q) - 2):
        a, b, d, e = q[i - 1:i + 3]
        for t in np.linspace(0, 1, passi, endpoint=False):
            c.append(.5 * ((2 * b) + (-a + d) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (-a + 3 * b - 3 * d + e) * t ** 3))
    c.append(p[-1])
    c = np.array(c)
    c[:, 0] = np.maximum(c[:, 0], 0)
    g = np.linspace(0, 2 * np.pi, giri, endpoint=False)
    P = np.stack([np.outer(np.cos(g), c[:, 0]), np.outer(np.sin(g), c[:, 0]), np.tile(c[:, 1], (giri, 1))], -1)
    v, f = reticolo(P, chiuso_u=True)
    return solido(nome, v, f, mat)


def smussato(nome, lati, raggio, mat, luogo=(0, 0, 0), giro=(0, 0, 0), passi=6):
    bpy.ops.mesh.primitive_cube_add(size=1, location=luogo, rotation=giro)
    o = bpy.context.object
    o.name = nome
    o.scale = lati
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new('smusso', 'BEVEL')
    b.width, b.segments = raggio, passi
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    w = o.modifiers.new('normali', 'WEIGHTED_NORMAL')
    w.keep_sharp = True
    return o


def cilindro(nome, r, h, mat, luogo=(0, 0, 0), giro=(0, 0, 0), smusso=.02, lati=96):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=lati, location=luogo, rotation=giro)
    o = bpy.context.object
    o.name = nome
    b = o.modifiers.new('smusso', 'BEVEL')
    b.width, b.segments, b.limit_method, b.angle_limit = smusso, 5, 'ANGLE', math.radians(50)
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    w = o.modifiers.new('normali', 'WEIGHTED_NORMAL')
    w.keep_sharp = True
    return o


def fondale(mat, y=3, z=0, largo=40, curva=1.5):
    """piano che sale in parete con una curva morbida"""
    pr = [(-20, z)]
    pr += [(y - curva + curva * math.sin(a), z + curva - curva * math.cos(a)) for a in np.linspace(0, math.pi / 2, 24)]
    pr += [(y, z + 30)]
    P = np.array([[(x, a, b) for a, b in pr] for x in (-largo / 2, largo / 2)])
    v, f = reticolo(P)
    return solido('fondale', v, f, mat)


def parete_ombra(luogo, giro=(math.pi / 2, 0, 0), lato=60):
    """parete invisibile che raccoglie solo l'ombra"""
    bpy.ops.mesh.primitive_plane_add(size=lato, location=luogo, rotation=giro)
    o = bpy.context.object
    o.is_shadow_catcher = True
    return o
