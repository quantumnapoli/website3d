# Poltrona girevole a canne imbottite, costruita via codice. Fronte verso -Y, base a z=0.
import bpy, math, numpy as np
def liscia(o): o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool)); return o
def rivoluzione(sc, nome, prof, m, padre, n=128):
    """prof: lista (raggio, z) dal basso all'alto; chiusa sull'asse"""
    v = [(r * math.cos(a), r * math.sin(a), z) for r, z in prof for a in [k / n * math.tau for k in range(n)]]
    f = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(prof) - 1) for k in range(n)] + [tuple(reversed(range(n))), tuple((len(prof) - 1) * n + k for k in range(n))]
    me = bpy.data.meshes.new(nome); me.from_pydata(v, [], f); me.materials.append(m); o = bpy.data.objects.new(nome, me); sc.collection.objects.link(o); o.parent = padre; return liscia(o)
def crea(sc, tela, metallo):
    P = bpy.data.objects.new('poltrona', None); sc.collection.objects.link(P); CAN = []
    # piede: disco e collo di metallo
    q = [(.02, 0)] + [(1.02 - .05 + .05 * math.cos(a), .05 + .05 * math.sin(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, 10)] + [(.16, .13), (.13, .16), (.13, .42), (.02, .42)]
    rivoluzione(sc, 'piede', q, metallo, P)
    # corpo basso, morbido
    def cuscino(R, z0, z1, e, bomb=0, n=44):
        c = (z0 + z1) / 2; h = (z1 - z0) / 2; out = []
        for t in np.linspace(-math.pi / 2, math.pi / 2, n):
            r = R * max(0, math.cos(t)) ** e; z = c + h * math.copysign(abs(math.sin(t)) ** e, t); out.append((max(.003, r), z + (bomb * (1 - (r / R) ** 2) if t > 0 else 0)))
        return out
    rivoluzione(sc, 'corpo', cuscino(1.62, .34, 1.02, .34), tela, P)
    S = rivoluzione(sc, 'seduta', cuscino(1.34, .86, 1.52, .42, .10), tela, P); S.location.y = -.22; S.scale = (1, 1.06, 1)
    # cordino della seduta
    bpy.ops.mesh.primitive_torus_add(major_radius=1.335, minor_radius=.026, major_segments=160, minor_segments=12, location=(0, -.22, 1.40)); t = bpy.context.object; t.scale = (.985, 1.045, 1); t.parent = P; t.data.materials.append(tela); liscia(t)
    # canne: capsule panciute su una U, piu' alte dietro
    N = 17; AP = math.radians(128)
    for i in range(N):
        a = -AP + 2 * AP * i / (N - 1); w = .5 + .5 * math.cos(a * .9); hz = 1.05 + 1.22 * w ** 1.5; R = 1.56; r = .245 + .0 * w; na, nz = 48, 72; v = []; z0 = .30
        for j in range(nz + 1):
            u = .5 - .5 * math.cos(math.pi * j / nz); z = z0 + hz * u; cap = .24
            k = 1.0
            if z - z0 < cap: k = math.sqrt(max(0, 1 - (1 - (z - z0) / cap) ** 2))
            if z0 + hz - z < cap * 1.25: k = math.sqrt(max(0, 1 - (1 - (z0 + hz - z) / (cap * 1.25)) ** 2))
            k = max(k, .004); pan = 1 + .10 * math.sin(math.pi * u) ; lean = .30 * u * u * w + .05 * u
            for n in range(na):
                th = n / na * math.tau; ct, st = math.cos(th), math.sin(th); lar = r * 1.16 * k * abs(ct) ** .86 * math.copysign(1, ct); sp = r * 1.34 * k * pan * abs(st) ** .86 * math.copysign(1, st)
                v.append((lar, sp + lean, z - z0))
        f = [(j * na + n, j * na + (n + 1) % na, (j + 1) * na + (n + 1) % na, (j + 1) * na + n) for j in range(nz) for n in range(na)] + [tuple(reversed(range(na))), tuple(nz * na + n for n in range(na))]
        me = bpy.data.meshes.new('canna'); me.from_pydata(v, [], f); me.materials.append(tela); o = bpy.data.objects.new('canna', me); sc.collection.objects.link(o); o.parent = P
        o.location = (R * math.sin(a), R * math.cos(a) * 1.02, z0); o.rotation_euler = (0, 0, -a); liscia(o); CAN.append((o, a))
    return P, S, CAN
