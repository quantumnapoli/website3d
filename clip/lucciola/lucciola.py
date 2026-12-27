# LUCCIOLA: campo di lampade a fungo che si accende a onda. 5 secondi, piano sequenza.
# uso: python -I lucciola.py <cartella con comune.py> <cartella lavoro> <uscita> <LxA> <campioni> <fotogrammi>
import sys; KIT, B, usc, dim, camp, quali = sys.argv[1:7]; sys.path.append(KIT)
from comune import *
import glob
sc = scena(); FR = []; ORI = (0, 0, 0)
C = dict(fondo=('#00545c', '#ff8db4'), stelo=('#007a80', '#d9002f'), scritta=('#00a39b', '#c10029'), vetro=('#0b8f92', '#ffe9b0'))
def onda(m, dove, morb):
    v = m.val(-1); FR.append(v); return m.liscio(m.op('SUBTRACT', v.outputs[0], m.dist(dove, ORI)), -morb, morb)
def due(nome, dove, morb=.05):
    m = N(nome); k = onda(m, dove(m), morb); return m, k, m.mix(k, lin(C[nome][0]), lin(C[nome][1]))
m, k, c = due('fondo', N.pos, .05); MF = m.tinta(c, .85, m.op('ADD', .10, m.op('MULTIPLY', k, .34)))
m, k, c = due('stelo', N.posogg, .3); MS = m.tinta(c, .16, m.op('MULTIPLY', k, .10), .6)
m, k, c = due('scritta', N.pos, .06); ML = m.tinta(c, .3, m.op('ADD', .25, m.op('MULTIPLY', k, .25)), .4)
# vetro opalino: piu' chiaro in basso, dove sta la lampadina
m, k, c = due('vetro', N.posogg, .3); z = m.xyz(m.coord())['Z']; g = m.liscio(z, 1.05, 2.05); cc = m.mix(g, lin('#fff3cc'), lin('#ffc24a')); cc = m.mix(k, lin(C['vetro'][0]), cc); MV = m.tinta(cc, .14, m.op('ADD', .04, m.op('MULTIPLY', k, m.liscio(z, 1.05, 2.05, 1.25, .72))), 1)
fondale(MF)
# lampada
st = curva([(.02, 0), (.62, 0), (.70, .05), (.66, .12), (.44, .20), (.25, .36), (.19, .60), (.21, .86), (.30, 1.06), (.34, 1.14)], 8)
al = curva([(.30, 1.16), (.82, 1.05), (1.08, 1.08), (1.13, 1.20), (1.05, 1.48), (.83, 1.78), (.48, 1.97), (.16, 2.03), (.004, 2.035)], 10)
S0 = riv('stelo', st, MS); V0 = riv('vetro', al, MV); LAM = []
def lampada(x, y, sc_, i):
    p = bpy.data.objects.new('lamp', None); sc.collection.objects.link(p); p.location = (x, y, 0); os_ = []
    for o0 in (S0, V0): o = o0 if i == 0 else bpy.data.objects.new(o0.name, o0.data); (i and sc.collection.objects.link(o)); o.parent = p; os_.append(o)
    LAM.append((p, x, y, sc_, math.hypot(x, y), i))
lampada(0, 0, 1.28, 0); rng = np.random.default_rng(5); i = 1
for j, y in enumerate((-2.5, .35, 1.6, 6.2, 8.2, 10.4)):
    for q in range(-7, 8):
        x = (q + (.5 if j % 2 else 0)) * 2.5 + rng.uniform(-.25, .25); yy = y + rng.uniform(-.25, .25)
        if y < 0 and abs(x) < 4.2: continue
        if 0 < y < 3 and abs(x) < 2.2: continue
        if abs(x) > 5 + (yy + 13) * .28: continue
        lampada(x, yy, rng.uniform(.55, .95) * (.85 if y < 0 else 1), i); i += 1
print('lampade', i)
L, KL = scritta('lucciola', glob.glob(B + '/font/titolo.*')[0], ML, corpo=3, largo=9.6, legata=True, estr=.16, smusso=.05)
A1 = area((-6, -7, 10), (0, 1, 1), 4, 4, 1100); A2 = area((8, 3, 6), (0, 1, 1), 1.5, 7, 500, (.6, .95, 1)); BG = mondo(.3); cam = camera(50); resa(dim, camp)
CL = 1.9
def posa(s):
    r = mix(-.4, 24, c01(CL, 3.25, s) ** 1.7) if s > CL else -1
    for v in FR: v.outputs[0].default_value = r
    luce = ss(CL, 2.9, s); A1.data.energy = mix(1000, 1500, luce); BG.inputs[1].default_value = mix(.22, .38, luce)
    for p, x, y, k, d, i in LAM:
        t0 = -.25 + .035 * d + .02 * (i % 5); cr = 1 if i == 0 else rimb(t0, t0 + .55, s, 2.2)
        ta = CL + 1.35 * (max(0, d + .4) / 24.4) ** (1 / 1.7)                     # quando l'onda la raggiunge
        bo = molla(s - ta, 2.2, 4.5) + (.9 * molla(s - CL + .04, 3, 7) if i == 0 else 0); w = .045 * math.sin(s * 2 + i * 1.3)
        p.scale = (k * cr * (1 - .10 * bo), k * cr * (1 - .10 * bo), max(.001, k * cr * (1 + .20 * bo))); p.rotation_euler = (w + .10 * molla(s - ta, 1.6, 3.5), w * .7 + .10 * molla(s - ta, 1.6, 3.5) * (1 if x > 0 else -1), 0)
    for i, (o, hx) in enumerate(L):
        e = rimb(-.1 + i * .05, .55 + i * .05, s); d = math.hypot(hx, 2.7, 3); ta = CL + 1.35 * (d / 24.4) ** (1 / 1.7)
        o.location = (hx, 2.7 - i * .012, mix(-3.4, 2.42, e) + .30 * max(0, math.sin(math.pi * c01(ta, ta + .45, s))))
    # parte vicinissima al vetro, si alza e scopre il campo
    e = fuori(-.12, 1.25, s, 3); q = ss(CL + .1, 4.6, s); pos = Vector((1.9, -4.6, 1.9)).lerp(Vector((0, -12.4, 3.5)), e).lerp(Vector((-.5, -13.0, 4.7)), q); mira = Vector((-.7, 0, 1.75)).lerp(Vector((0, 1.5, 2.72)), e).lerp(Vector((0, 1.5, 2.62)), q); guarda(cam, pos, mira)
gira(posa, usc, quali)
