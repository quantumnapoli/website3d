"""Una sfera a specchio dimenticata nel deserto."""
from comune import *

s = pulita(vista='AgX', contrasto='AgX - Medium High Contrast', esposizione=.25, misura=(LARGO, int(LARGO * .62)))
n, bg = cielo('#ffffff', 1); N = n.nodes; L = n.links.new
tc = N.new('ShaderNodeTexCoord'); se = N.new('ShaderNodeSeparateXYZ'); ra = N.new('ShaderNodeValToRGB'); L(tc.outputs['Generated'], se.inputs[0]); mr = N.new('ShaderNodeMapRange'); mr.inputs[2].default_value = .6; L(se.outputs[2], mr.inputs[0]); L(mr.outputs[0], ra.inputs[0]); L(ra.outputs[0], bg.inputs[0])
c = ra.color_ramp; c.elements[0].color = lin('#ffd3ae', .95); c.elements[1].color = lin('#2f6fb4', .6)
for x, h, f in ((.16, '#f7c9bd', .85), (.4, '#a9c2dc', .75)): e = c.elements.new(x); e.color = lin(h, f)
A, B = 520, 640; x = np.linspace(-26, 26, A); y = np.concatenate([np.linspace(-9, 14, B * 2 // 3), np.linspace(14.1, 90, B - B * 2 // 3)]); X, Y = np.meshgrid(x, y, indexing='ij')
def rum(px, py, sd):
    g = np.random.default_rng(sd).random((128, 128)); xi, yi = np.floor(px).astype(int), np.floor(py).astype(int); fx, fy = px - xi, py - yi; fx, fy = fx ** 3 * (6 * fx * fx - 15 * fx + 10), fy ** 3 * (6 * fy * fy - 15 * fy + 10); q = lambda i, j: g[i % 128, j % 128]
    return (q(xi, yi) * (1 - fx) + q(xi + 1, yi) * fx) * (1 - fy) + (q(xi, yi + 1) * (1 - fx) + q(xi + 1, yi + 1) * fx) * fy
def duna(X, Y, lun, alt, sd, an):
    ca, sa = math.cos(an), math.sin(an); u = (X * ca + Y * sa) / lun + 1.5 * rum(X / lun * .55 + 9, Y / lun * .4, sd) + .3 * rum(X / lun * 1.7, Y / lun * 1.4, sd + 1); t = u % 1; k = .68
    h = np.where(t < k, (t / k) ** 1.5 * (1 - .12 * (t / k) ** 6), 1 - ((t - k) / (1 - k)) ** .8 * .97 - .12 * np.maximum(0, 1 - (t - k) / .02)); return h * alt * (.35 + .9 * rum(X / lun * .5 + 40, Y / lun * .5, sd + 2))
H = duna(X, Y, 13, 3.4, 3, .5) + duna(X, Y, 27, 5.5, 11, -.35) * np.clip((Y - 9) / 26, 0, 1.4)
gx, gy = 1.9, 3.4; i, j = np.abs(x - gx).argmin(), np.abs(y - gy).argmin()
sa, st, sp = materia('sabbia', '#d9905a', .92); q = st.nodes; tx = q.new('ShaderNodeTexCoord'); wa = q.new('ShaderNodeTexWave'); wa.inputs['Scale'].default_value = 1.7; wa.inputs['Distortion'].default_value = 5; wa.inputs['Detail'].default_value = 3; wa.inputs['Detail Scale'].default_value = .5; bu = q.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .5; bu.inputs['Distance'].default_value = .035; b2 = q.new('ShaderNodeBump'); b2.inputs['Strength'].default_value = .35; b2.inputs['Distance'].default_value = .012; no = q.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 60; no.inputs['Detail'].default_value = 6
l = st.links.new; l(tx.outputs['Object'], wa.inputs['Vector']); l(tx.outputs['Object'], no.inputs['Vector']); l(wa.outputs['Fac'], bu.inputs['Height']); l(no.outputs[0], b2.inputs['Height']); l(bu.outputs[0], b2.inputs['Normal']); l(b2.outputs[0], sp.inputs['Normal'])
a, f = reticolo(np.stack([X, Y, H], -1)); solido('dune', a, f, sa)
cr, _, _ = materia('specchio', '#ffffff', .015, metallo=1); bpy.ops.mesh.primitive_uv_sphere_add(radius=1.35, segments=128, ring_count=64, location=(gx, gy, H[i, j] + .95)); bpy.context.object.data.materials.append(cr); bpy.ops.object.shade_smooth()
sole((.86, .42, -.33), 5.4, '#ffc58c', .6)
zc = H[np.abs(x).argmin(), 0] + 3.1
occhio((-1.4, -9.5, max(zc, 4.4)), (.5, 6, H[i, j] + 1.6), 34)
scatta('dune')
