"""Salvagente gonfiabile a spicchi, sospeso davanti a una parete."""
from comune import *

s = pulita(trasparente=True)
cielo('#fff4ea', .42)
R, r, nu, nv = 1.0, .43, 720, 160
u = np.linspace(0, 2 * np.pi, nu, endpoint=False)
v = np.linspace(0, 2 * np.pi, nv, endpoint=False)
U, V = np.meshgrid(u, v, indexing='ij')
# v = 0 fuori, pi dentro: cucitura sui due equatori e grinze che muoiono allontanandosi
dentro = np.exp(-((V - np.pi) / .62) ** 2)
fuori = np.exp(-(np.minimum(V, 2 * np.pi - V) / .42) ** 2)
rng = np.random.default_rng(4)
def onda(base, k):
    return sum(a * np.cos(n * U + f) for n, a, f in zip(base + rng.integers(-9, 9, 7), rng.uniform(.4, 1, 7), rng.uniform(0, 6.3, 7))) / k
g = dentro * onda(46, 3.2) * .017 + fuori * onda(64, 3.4) * .009
spicchio = (U / (2 * np.pi) * 8) % 1
giunta = np.exp(-(np.minimum(spicchio, 1 - spicchio) / .012) ** 2)
g -= giunta * .012
g += .03 * np.exp(-((V - np.pi) / .035) ** 2) + .035 * np.exp(-(np.minimum(V, 2 * np.pi - V) / .035) ** 2)
rr = r + g
P = np.stack([(R + rr * np.cos(V)) * np.cos(U), (R + rr * np.cos(V)) * np.sin(U), rr * .96 * np.sin(V)], -1)
m, a, p = materia('vinile', '#ffffff', .16, lacca=.8, lacca_ruvida=.05, pelle=.12, pelle_scala=.08)
n = a.nodes
uvn = n.new('ShaderNodeUVMap'); sep = n.new('ShaderNodeSeparateXYZ'); mol = n.new('ShaderNodeMath'); mol.operation = 'MULTIPLY'; mol.inputs[1].default_value = 4
fr = n.new('ShaderNodeMath'); fr.operation = 'FRACT'; mag = n.new('ShaderNodeMath'); mag.operation = 'GREATER_THAN'; mag.inputs[1].default_value = .5
mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'
mix.inputs[6].default_value = lin('#fffaf2'); mix.inputs[7].default_value = lin('#0d49f2')
L = a.links.new
L(uvn.outputs[0], sep.inputs[0]); L(sep.outputs[0], mol.inputs[0]); L(mol.outputs[0], fr.inputs[0]); L(fr.outputs[0], mag.inputs[0]); L(mag.outputs[0], mix.inputs[0]); L(mix.outputs[2], p.inputs['Base Color'])
vv, f = reticolo(P, True, True)
uv = np.stack([U / (2 * np.pi), V / (2 * np.pi)], -1).reshape(-1, 2)
o = solido('salvagente', vv, f, m, uv=uv)
vm, _, _ = materia('valvola', '#fffaf2', .25, lacca=.6)
c = cilindro('valvola', .055, .12, vm, (0, 0, 0), smusso=.012)
A = math.radians(70); B = math.radians(52)
c.location = ((R + r * math.cos(B)) * math.cos(A), (R + r * math.cos(B)) * math.sin(A), r * math.sin(B))
c.rotation_euler = Vector((math.cos(B) * math.cos(A), math.cos(B) * math.sin(A), math.sin(B))).to_track_quat('Z', 'Y').to_euler()
perno = bpy.data.objects.new('perno', None); bpy.context.collection.objects.link(perno)
for x in (o, c): x.parent = perno
perno.rotation_euler = (math.radians(58), math.radians(-24), math.radians(14))
parete_ombra((0, 1.75, 0))
pannello((-3.4, -3.2, 4.2), (0, 0, 0), 2.6, 270, '#fff3e2')
pannello((3.8, -2.4, -.6), (0, 0, 0), 1.6, 45, '#ffd8cc', 3)
pannello((.4, -4.2, 3.2), (0, 0, .2), .5, 60, '#ffffff', 2.4)
occhio((0, -8, .1), (0, 0, .12), 57)
scatta('tuffo')
