"""Arance intere e una mezza arancia, con foglie."""
from comune import *

s = pulita(trasparente=True)
cielo('#dfe8ff', .5)
def buccia():
    m, t, p = materia('buccia', '#ff7a00', .33, lacca=.35, lacca_ruvida=.22, pelle=.35, pelle_scala=.06, pelle_raggio=(1, .35, .08))
    n = t.nodes; tc = n.new('ShaderNodeTexCoord'); vo = n.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 34; vo.inputs['Randomness'].default_value = .85
    ra = n.new('ShaderNodeMapRange'); ra.inputs[1].default_value = 0; ra.inputs[2].default_value = .38; ra.interpolation_type = 'SMOOTHSTEP'
    b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .42; b.inputs['Distance'].default_value = .02
    no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.2; no.inputs['Detail'].default_value = 5
    mi = n.new('ShaderNodeMix'); mi.data_type = 'RGBA'; mi.inputs[6].default_value = lin('#ff8a08'); mi.inputs[7].default_value = lin('#f25c00')
    L = t.links.new; L(tc.outputs['Object'], vo.inputs['Vector']); L(vo.outputs[0], ra.inputs[0]); L(ra.outputs[0], b.inputs['Height']); L(b.outputs[0], p.inputs['Normal']); L(tc.outputs['Object'], no.inputs['Vector']); L(no.outputs[0], mi.inputs[0]); L(mi.outputs[2], p.inputs['Base Color'])
    return m
bu = buccia(); ve, _, _ = materia('picciolo', '#5b6b1e', .7)
fm, ft, fp = materia('foglia', '#0f6b2c', .28, lacca=.4); fp.inputs['Transmission Weight'].default_value = 0
def sfera(r, luogo, giro, taglio=False):
    nu, nv = 256, 160; u = np.linspace(0, 2 * np.pi, nu, endpoint=False); v = np.linspace(0, np.pi / 2 if taglio else np.pi, nv)
    U, W = np.meshgrid(u, v, indexing='ij'); k = 1 - .05 * np.cos(W) ** 2 - .045 * np.exp(-(W / .2) ** 2) - .02 * np.exp(-((np.pi - W) / .2) ** 2)
    k = k + .006 * np.cos(5 * U + 1) * np.sin(W)
    P = np.stack([r * k * np.sin(W) * np.cos(U), r * k * np.sin(W) * np.sin(U), r * k * np.cos(W)], -1); a, f = reticolo(P, True)
    o = solido('arancia', a, f, bu); o.location = luogo; o.rotation_euler = giro
    return o
def foglia(base, giro, l=.95, w=.34):
    P = np.zeros((40, 17, 3))
    for i, t in enumerate(np.linspace(0, 1, 40)):
        q = w * math.sin(math.pi * t ** .8) ** .8 * (1 - .25 * t)
        for j, h in enumerate(np.linspace(-1, 1, 17)):
            P[i, j] = (t * l, h * q, .16 * abs(h) * q * 2 - .42 * t * t * l + .02 * math.sin(26 * t + abs(h) * 5) * abs(h))
    a, f = reticolo(P); o = solido('foglia', a, f, fm); so = o.modifiers.new('sp', 'SOLIDIFY'); so.thickness = .012; o.location = base; o.rotation_euler = giro; return o
def picciolo(o, r):
    c = cilindro('picciolo', .045, .16, ve, (0, 0, r * .93), smusso=.015); c.parent = o
sfera(1, (-.82, .35, 0), (math.radians(50), math.radians(-28), .4)); 
a2 = sfera(.96, (.95, .75, -.02), (math.radians(18), math.radians(20), 1.2)); picciolo(a2, .96)
a3 = sfera(.97, (.12, .62, 1.52), (math.radians(28), math.radians(-14), 2.2)); picciolo(a3, .97)
for g, lu in (((.1, -.1, -2.6), 1.15), ((.2, .25, -.5), 1.3)):
    f = foglia((0, 0, .95), g, lu); f.parent = a3
# mezza arancia: faccia dipinta a spicchi
N = 1400; y, x = np.mgrid[-1:1:N * 1j, -1:1:N * 1j]; ra = np.hypot(x, y); an = np.arctan2(y, x)
S = 11; rng = np.random.default_rng(3); cen = np.sort((np.arange(S) + rng.uniform(-.13, .13, S)) / S * 2 * np.pi - np.pi)
di = np.stack([np.abs((an - c + np.pi) % (2 * np.pi) - np.pi) for c in cen]); io = di.argmin(0); d2 = np.sort(di, 0); mur = (d2[1] - d2[0]) / 2 * ra
def rum(px, py, s):
    g = np.random.default_rng(s).random((256, 256)); xi, yi = np.floor(px).astype(int), np.floor(py).astype(int); fx, fy = px - xi, py - yi; fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    q = lambda i, j: g[(i) % 256, (j) % 256]
    return (q(xi, yi) * (1 - fx) + q(xi + 1, yi) * fx) * (1 - fy) + (q(xi, yi + 1) * (1 - fx) + q(xi + 1, yi + 1) * fx) * fy
ves = rum(an * 26 + rum(ra * 9, an * 5, 1) * 3, ra * 7 + io * 17, 2) * .6 + rum(an * 60, ra * 15 + io * 9, 5) * .4
ss = lambda a, b, t: np.clip((t - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((t - a) / (b - a), 0, 1))
polpa = ss(.012, .03, mur) * ss(.09, .15, ra) * (1 - ss(.875, .9, ra + .012 * np.sin(an * 7)))
col = lambda h: np.array(lin(h)[:3])
im = col('#fff0cf') * np.ones((N, N, 3)); po = col('#ff8a12')[None, None] * (1 - ves[..., None]) + col('#ffb43a')[None, None] * ves[..., None]; po = po * (.86 + .3 * ss(.1, .9, ra))[..., None]
im = im * (1 - polpa[..., None]) + po * polpa[..., None]; sc = ss(.955, .972, ra)[..., None]; im = im * (1 - sc) + col('#ff7a00') * sc
img = bpy.data.images.new('fetta', N, N, float_buffer=True); img.colorspace_settings.name = 'Linear Rec.709'; img.pixels.foreach_set(np.dstack([im, np.ones((N, N))]).astype(np.float32).ravel())
bm_ = bpy.data.images.new('altezza', N, N, float_buffer=True); bm_.colorspace_settings.name = 'Non-Color'; h = polpa * (.55 + .5 * ves); bm_.pixels.foreach_set(np.dstack([h, h, h, np.ones((N, N))]).astype(np.float32).ravel())
me, mt, mp = materia('polpa', '#ffffff', .16, pelle=.5, pelle_scala=.06, pelle_raggio=(1, .45, .1), lacca=.6, lacca_ruvida=.1)
n = mt.nodes; t1 = n.new('ShaderNodeTexImage'); t1.image = img; t2 = n.new('ShaderNodeTexImage'); t2.image = bm_; bb = n.new('ShaderNodeBump'); bb.inputs['Strength'].default_value = .5; bb.inputs['Distance'].default_value = .03
mt.links.new(t1.outputs[0], mp.inputs['Base Color']); mt.links.new(t2.outputs[0], bb.inputs['Height']); mt.links.new(bb.outputs[0], mp.inputs['Normal'])
h1 = sfera(1, (.3, -.78, .02), (0, 0, 0), True); h1.rotation_euler = (math.radians(-104), math.radians(10), math.radians(6))
g = np.linspace(0, 2 * np.pi, 256, endpoint=False); q = np.linspace(0, 1, 40); D = np.stack([np.outer(np.cos(g), q), np.outer(np.sin(g), q), np.zeros((256, 40))], -1); D[..., 2] = -.004
a, f = reticolo(D, True); di_ = solido('faccia', a, [x[::-1] for x in f], me, uv=(a[:, :2] / 2 + .5)); di_.parent = h1
parete_ombra((0, 0, -1.0), (0, 0, 0)); parete_ombra((0, 6, 0))
pannello((-4, -3, 5.5), (0, 0, .3), 1.5, 900, '#fff2dc'); pannello((4.6, -1, 2.2), (0, 0, .4), 2, 160, '#cfe0ff')
occhio((0, -10, 1.6), (0, 0, .62), 62)
scatta('agrumi')
