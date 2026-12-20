# CALIBRO — LAUDI esploso: 30 secondi in piano sequenza, Cycles.
# Si esegue DOPO laudi.py nello stesso interprete (per RenderBoy i due file si concatenano: cat laudi.py laudi_esploso.py).
# Riusa la scena di laudi.py (orologio, materiali, luci, mondo) e sostituisce animazione e camera:
#   0–4 s   l'orologio intero, la camera gira dal fianco della corona verso il quadrante
#   4–9 s   esplosione assiale a cascata: vetro, lunetta, lancette, indici, quadrante si separano; fondello giù, corona fuori
#   9–19 s  la camera gira attorno alla colonna dei componenti (sotto, poi quasi a picco); gli strati ruotano,
#           le lancette corrono, gli indici si allargano in un anello che rivoluziona, il vetro si ribalta
#   19–25 s i pezzi tornano al loro posto nell'ordine inverso
#   25–30 s orologio ricomposto, carrellata lenta fino al quadrante, lancetta dei secondi che scatta
# Nessun taglio: un'unica ripresa continua.

FPS, N = 30, 900
scene.frame_start, scene.frame_end = 1, N
scene.render.fps = FPS


def sstep(x):
    x = max(0.0, min(1.0, x))
    return x * x * x * (x * (6 * x - 15) + 10)


def T(v):
    return Matrix.Translation(Vector(v))


def Rz(a):
    return Matrix.Rotation(a, 4, 'Z')


def Rx(a):
    return Matrix.Rotation(a, 4, 'X')


def Ry(a):
    return Matrix.Rotation(a, 4, 'Y')


# ---------- indici: da un'unica mesh a 12 pezzi separati, così possono volare ognuno per conto suo ----------
for nm in ('Indici', 'Indici luminova'):
    ob = bpy.data.objects.get(nm)
    if ob:
        bpy.data.objects.remove(ob, do_unlink=True)

ricevono = bpy.data.collections.get('Riceve controluce')
indici = []
for i in range(12):
    a = i / 12 * TAU
    offs = (-0.09, 0.09) if i == 0 else (0,)
    ln = L * (1.0 if i % 3 == 0 else 0.8)
    c = polar(r0 - ln / 2, a, DIAL_Z + 0.025)
    bm_s, bm_l = bmesh.new(), bmesh.new()
    for o in offs:
        base = Matrix.Translation(c) @ Matrix.Rotation(-a, 4, 'Z') @ Matrix.Translation((o, 0, 0))
        box_into(bm_s, (W if not o else W * 0.75, ln, 0.05), base)
        box_into(bm_l, ((W if not o else W * 0.75) * 0.62, ln * 0.86, 0.054), base)
    s = own(obj_from_bm(f'Indice {i}', bm_s, M['steel'], smooth=False))
    l_ = obj_from_bm(f'Indice {i} luminova', bm_l, M['lume'], smooth=False)
    l_.parent = s
    for o in (s, l_):
        if ricevono:
            ricevono.objects.link(o)
    indici.append((s, a, Vector(c)))

# ---------- tempi dell'esplosione ----------
def w_of(f, s):
    """peso dell'esplosione 0..1 con cascata: s=0 parte per primo e rientra per ultimo"""
    out = sstep((f - (120 + 70 * s)) / 85)
    back = sstep((f - (565 + 70 * (1 - s))) / 105)
    return out - back


def g_of(f):
    """avanzamento delle rotazioni durante la sospensione: finisce quando i pezzi sono a posto"""
    return sstep((f - 150) / (735 - 150))


rest = {}
for o in root.children_recursive:
    if o.parent == root:
        rest[o.name] = o.matrix_basis.copy()
sec = bpy.data.objects['Lancetta secondi']
sec.animation_data_clear()
rest[sec.name] = Matrix.Identity(4)

# ricetta per pezzo: (cascata, funzione che dà la matrice dato f, w, g)
ricette = {}


def axial(name, s, dz, spin=0.0, flip=None, pivot=(0, 0, 0), dx=(0, 0, 0)):
    """sale/scende lungo l'asse, eventuale rotazione attorno all'asse e ribaltamento attorno a un asse orizzontale"""
    def m(f, w, g, R0):
        rot = Rz(spin * g)
        if flip:
            ax, turns = flip
            rot = rot @ Matrix.Rotation(turns * TAU * g, 4, ax)
        p = Vector(pivot)
        off = Vector((dx[0] * w, dx[1] * w, dz * w + dx[2] * w))
        return T(off) @ T(p) @ rot @ T(-p) @ R0
    ricette[name] = (s, m)


# vetro: sale più di tutti e si ribalta una volta, mostrando la bombatura
axial('Vetro', 0.0, 5.5, flip=('X', 1), pivot=(0, 0, 0.66))
# lunetta e i suoi dettagli: salgono insieme e girano come una ghiera
for nm in ('Lunetta', 'Zigrinatura', 'Scala lunetta', 'Triangolo 12', 'Perla luminova'):
    axial(nm, 0.12, 4.9, spin=TAU)
axial('Rehaut', 0.3, 1.5, spin=-TAU * 0.5)
# quadrante e minuteria: ruotano al contrario della lunetta
axial('Quadrante', 0.4, 1.05, spin=-TAU)
axial('Minuteria', 0.4, 1.05, spin=-TAU)
axial('Perno', 0.25, 2.2)
# lancette: ognuna sul suo piano, corrono come in un time-lapse e tornano alle 10:10
hour_r, min_r = rest['Lancetta ore'], rest['Lancetta minuti']
for nm, dz, turns in (('Lancetta ore', 2.55, 1), ('Lancetta ore luminova', 2.55, 1),
                      ('Lancetta minuti', 3.05, 3), ('Lancetta minuti luminova', 3.05, 3)):
    axial(nm, 0.18 if 'ore' in nm else 0.15, dz, spin=-TAU * turns)


def sec_m(f, w, g, R0):
    t = (f - 1) / FPS
    tick = -((30 + math.floor(t * 8) / 8) / 60 * TAU)  # 4 Hz come un automatico
    return T((0, 0, 3.55 * w)) @ Rz(tick - TAU * 2 * g)


ricette['Lancetta secondi'] = (0.08, sec_m)
# fondello: scende e ruota su se stesso mostrando gli anelli
axial('Fondello', 0.35, -2.6, flip=('Y', 1), pivot=(0, 0, -0.64))
# corona: esce di lato e gira sul suo asse
axial('Corona', 0.5, 0.0, dx=(2.6, 0, 0), flip=('X', 2), pivot=(R + 0.16, 0, -0.05))
axial('Tubo corona', 0.5, 0.0, dx=(1.3, 0, 0))
# spallette, anse e cinturino si aprono lateralmente
for o in root.children:
    if o.name.startswith('Spalletta'):
        axial(o.name, 0.6, 0.0, dx=(1.0, 0, 0))
    elif o.name.startswith('Ansa'):
        bb = [o.matrix_basis @ Vector(c) for c in o.bound_box]
        cx = sum(v.x for v in bb) / 8
        cy = sum(v.y for v in bb) / 8
        axial(o.name, 0.55, -0.4, dx=(0.9 * (1 if cx > 0 else -1), 1.6 * (1 if cy > 0 else -1), 0))
    elif o.name.startswith('Cinturino'):
        bb = [Vector(c) for c in o.bound_box]
        sy = 1 if sum(v.y for v in bb) > 0 else -1

        def strap(f, w, g, R0, sy=sy):
            # si apre come un'ala: si allontana e ruota attorno all'asse della barretta
            p = Vector((0, sy * 2.4, 0))
            return T((0, sy * 3.0 * w, -0.8 * w)) @ T(p) @ Rx(sy * math.radians(48) * w) @ T(-p) @ R0
        ricette[o.name] = (0.7, strap)


# indici: escono a raggiera, si alzano a onda e l'anello intero rivoluziona; ognuno ruota sul suo asse radiale
def idx_m(a, c):
    def m(f, w, g, R0):
        theta = TAU * g
        radial = Vector((math.sin(a), math.cos(a), 0))
        lift = 0.55 + 0.35 * math.sin(a * 2 + g * TAU * 2)
        off = Rz(-theta).to_3x3() @ (radial * 3.1 * w) + Vector((0, 0, lift * w))
        tumble = Matrix.Rotation(TAU * g * (1 if int(a * 12 / TAU) % 2 else -1), 4, radial)
        return T(off) @ Rz(-theta) @ T(c) @ tumble @ T(-c) @ R0
    return m


for k, (s_ob, a, c) in enumerate(indici):
    rest[s_ob.name] = s_ob.matrix_basis.copy()
    ricette[s_ob.name] = (0.45 + 0.02 * k, idx_m(a, c))

# ---------- chiavi per fotogramma ----------
for name, (s, fn) in ricette.items():
    ob = bpy.data.objects.get(name)
    if ob is None:
        continue
    ob.animation_data_clear()
    R0 = rest[name]
    for f in range(1, N + 1):
        ob.matrix_basis = fn(f, w_of(f, s), g_of(f), R0)
        ob.rotation_euler = ob.matrix_basis.to_euler('XYZ', ob.rotation_euler)
        ob.keyframe_insert('location', frame=f)
        ob.keyframe_insert('rotation_euler', frame=f)

# ---------- camera: perno orbitale con chiavi morbide (un'unica ripresa) ----------
cam.animation_data_clear()
cam.constraints.clear()
target.animation_data_clear()
cam.parent = target
cam.matrix_parent_inverse = Matrix.Identity(4)
cam.rotation_euler = (0, 0, 0)
tc = cam.constraints.new('TRACK_TO')
tc.target = target
tc.track_axis = 'TRACK_NEGATIVE_Z'
tc.up_axis = 'UP_Y'
# fotogramma: azimut°, elevazione°, distanza, focale, quota della mira, diaframma
KEYS = [
    (1, 72, 12, 24.0, 85, -0.3, 2.8),
    (120, 22, 36, 20.0, 85, -0.3, 2.8),
    (195, -5, 32, 31.0, 70, 1.3, 5.0),
    (270, -40, 26, 40.0, 55, 2.3, 7.0),
    (400, -165, -14, 27.0, 45, 1.9, 8.0),
    (500, -265, 68, 29.0, 45, 2.2, 8.0),
    (575, -330, 40, 36.0, 55, 2.0, 7.0),
    (660, -336, 38, 29.0, 70, 0.8, 5.0),
    (750, -340, 36, 21.0, 85, -0.3, 2.8),
    (900, -352, 54, 17.0, 85, -0.3, 2.8),
]
target.rotation_mode = 'XYZ'
for f, az, el, d, lens, tz, fs in KEYS:
    target.location = (0, 0, tz)
    target.rotation_euler = (-math.radians(el), 0, math.radians(az))
    cam.location = (0, -d, 0)
    cd.lens = lens
    cd.dof.aperture_fstop = fs
    target.keyframe_insert('location', frame=f)
    target.keyframe_insert('rotation_euler', frame=f)
    cam.keyframe_insert('location', frame=f)
    cd.keyframe_insert('lens', frame=f)
    cd.dof.keyframe_insert('aperture_fstop', frame=f)

# scia di movimento: i pezzi in rotazione lasciano una traccia morbida
scene.render.use_motion_blur = True
scene.render.motion_blur_shutter = 0.5
