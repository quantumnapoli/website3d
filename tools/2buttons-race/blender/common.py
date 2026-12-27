"""Funzioni comuni agli script Blender della gara (bpy 5.x, senza interfaccia)."""
import bpy, math, os
from mathutils import Vector, Matrix, Euler


def reset(samples=48):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    w = bpy.data.worlds.new('W'); s.world = w
    return s


def world(color, strength=1.0):
    w = bpy.context.scene.world
    w.use_nodes = True
    bg = next((n for n in w.node_tree.nodes if n.type == 'BACKGROUND'), None) or w.node_tree.nodes.new('ShaderNodeBackground')
    bg.inputs[0].default_value = (*color, 1); bg.inputs[1].default_value = strength
    out = next((n for n in w.node_tree.nodes if n.type == 'OUTPUT_WORLD'), None) or w.node_tree.nodes.new('ShaderNodeOutputWorld')
    w.node_tree.links.new(bg.outputs[0], out.inputs[0])


def mat(name, color, rough=0.7, metal=0.0, emit=None, power=0.0):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = power
    m.use_backface_culling = False
    return m


class Builder:
    """Accumula facce con materiale e produce un'unica mesh."""
    def __init__(self): self.v, self.f, self.m, self.mats = [], [], [], []

    def slot(self, m):
        if m not in self.mats: self.mats.append(m)
        return self.mats.index(m)

    def poly(self, pts, m):
        i = len(self.v); self.v += [tuple(p) for p in pts]
        self.f.append(tuple(range(i, i + len(pts)))); self.m.append(self.slot(m))

    def grid(self, a, u, v, m, step=1.0):
        """Rettangolo a + u·s + v·t suddiviso a passo `step`: serve per la luce cotta nei vertici."""
        a, u, v = Vector(a), Vector(u), Vector(v)
        nu, nv = max(1, round(u.length / step)), max(1, round(v.length / step))
        base = len(self.v)
        for j in range(nv + 1):
            for i in range(nu + 1): self.v.append(tuple(a + u * (i / nu) + v * (j / nv)))
        s = self.slot(m)
        for j in range(nv):
            for i in range(nu):
                k = base + j * (nu + 1) + i
                self.f.append((k, k + 1, k + nu + 2, k + nu + 1)); self.m.append(s)

    def box(self, lo, hi, m, step=99, skip=''):
        x0, y0, z0 = lo; x1, y1, z1 = hi
        X, Y, Z = (x1 - x0, 0, 0), (0, y1 - y0, 0), (0, 0, z1 - z0)
        nX, nY = (x0 - x1, 0, 0), (0, y0 - y1, 0)
        if 'f' not in skip: self.grid((x0, y0, z0), X, Z, m, step)      # fronte (-y)
        if 'b' not in skip: self.grid((x1, y1, z0), nX, Z, m, step)
        if 'l' not in skip: self.grid((x0, y1, z0), nY, Z, m, step)
        if 'r' not in skip: self.grid((x1, y0, z0), Y, Z, m, step)
        if 't' not in skip: self.grid((x0, y0, z1), X, Y, m, step)
        if 'd' not in skip: self.grid((x0, y1, z0), X, nY, m, step)

    def tube(self, a, b, r, m, n=6, step=99):
        a, b = Vector(a), Vector(b); d = b - a
        q = d.to_track_quat('Z', 'Y'); k = max(1, round(d.length / step)); base = len(self.v); s = self.slot(m)
        for j in range(k + 1):
            for i in range(n):
                t = i / n * math.tau
                self.v.append(tuple(a + d * (j / k) + q @ Vector((math.cos(t) * r, math.sin(t) * r, 0))))
        for j in range(k):
            for i in range(n):
                p = base + j * n
                self.f.append((p + i, p + (i + 1) % n, p + n + (i + 1) % n, p + n + i)); self.m.append(s)

    def truss(self, a, b, w, h, m, r=0.05, r2=0.03, bay=1.2):
        """Traliccio a sezione rettangolare da a a b (w lungo l'asse laterale, h lungo quello verticale)."""
        a, b = Vector(a), Vector(b); d = (b - a); L = d.length; d.normalize()
        up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((0, 1, 0))
        s = d.cross(up).normalized(); u = s.cross(d).normalized()
        c = [s * w / 2 + u * h / 2, -s * w / 2 + u * h / 2, -s * w / 2 - u * h / 2, s * w / 2 - u * h / 2]
        for k in c: self.tube(a + k, b + k, r, m, 5, 2.5)
        n = max(1, round(L / bay))
        for i in range(n):
            p, q = a + d * (L * i / n), a + d * (L * (i + 1) / n)
            for j in range(4):
                k0, k1 = c[j], c[(j + 1) % 4]
                self.tube(p + (k0 if i % 2 else k1), q + (k1 if i % 2 else k0), r2, m, 4)

    def build(self, name, smooth=False):
        me = bpy.data.meshes.new(name); me.from_pydata(self.v, [], self.f)
        for m in self.mats: me.materials.append(m)
        me.polygons.foreach_set('material_index', self.m)
        if smooth: me.polygons.foreach_set('use_smooth', [True] * len(self.f))
        me.update()
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        return o


def area(loc, size, power, color=(1, .93, .82), rot=(0, 0, 0), size_y=None):
    l = bpy.data.lights.new('L', 'AREA'); l.energy = power; l.color = color; l.size = size
    if size_y: l.shape = 'RECTANGLE'; l.size_y = size_y
    o = bpy.data.objects.new('L', l); o.location = loc; o.rotation_euler = rot
    bpy.context.scene.collection.objects.link(o); return o


def bake_vertex(o, scale=1.0, ao_dist=4.0):
    """Cuoce nei vertici la luce delle lampade (RGB) e l'occlusione ambientale (A): attributo COLOR_0 del glb."""
    import numpy as np
    s = bpy.context.scene
    me = o.data
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    s.render.bake.target = 'VERTEX_COLORS'
    out = {}
    for key, kind, flt in (('L', 'DIFFUSE', {'DIRECT', 'INDIRECT'}), ('A', 'AO', set())):
        a = me.color_attributes.new(key, 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = a
        if kind == 'AO':
            s.world.light_settings.distance = ao_dist
            bpy.ops.object.bake(type='AO')
        else: bpy.ops.object.bake(type='DIFFUSE', pass_filter=flt)
        buf = np.zeros(len(a.data) * 4, np.float32); me.color_attributes[key].data.foreach_get('color', buf); out[key] = buf.reshape(-1, 4)
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    c = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    rgb = np.clip(out['L'][:, :3] * scale, 0, 1) ** (1 / 2)        # radice: più precisione nelle ombre
    c.data.foreach_set('color', np.concatenate([rgb, out['A'][:, :1]], 1).astype(np.float32).ravel())
    me.color_attributes.active_color = c
    print(o.name, 'verts', len(me.vertices), 'light max', out['L'].max(), 'media', out['L'].mean(), 'ao', out['A'][:, 0].mean(), flush=True)


def export(objs, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False,
                              export_texcoords=False, export_materials='EXPORT', export_lights=False, export_cameras=False)
    print(path, os.path.getsize(path) // 1024, 'KB', flush=True)
