"""Radio da comodino, fotografata su carta avorio."""
from comune import *

s = pulita(vista='Standard')
cielo('#ffffff', .5)
ca, _, _ = materia('carta', '#efece4', .9); fondale(ca, 2.6, 0, curva=2)
bi, bt, bp = materia('scocca', '#f6f3ec', .32, lacca=.25, lacca_ruvida=.2); sc, _, _ = materia('buio', '#191716', .8); co, _, _ = materia('corallo', '#ff5a3c', .3, lacca=.5); ac, _, _ = materia('acciaio', '#d9d9d9', .18, metallo=1); gr, _, _ = materia('grigio', '#cfcac0', .45)
W, H, P = 2.7, 1.7, .95; y = -P / 2
smussato('scocca', (W, P, H), .2, bi, (0, 0, H / 2 + .12), passi=10)
for x in (-.95, .95): smussato('piede', (.34, .7, .16), .06, sc, (x, 0, .1))
# griglia: stecche arrotondate sopra una vasca scura
gx, gz, gw, gh = -.44, H / 2 + .12, 1.34, 1.2
smussato('vasca', (gw + .02, .04, gh + .02), .018, sc, (gx, y - .003, gz))
for i in range(15):
    z = gz - gh / 2 + gh * (i + .5) / 15; smussato('stecca', (gw - .03, .07, gh / 15 * .56), .02, bi, (gx, y - .02, z), passi=4)
# manopola grande, tacca, manopole piccole
g90 = (math.pi / 2, 0, 0); mx, mz = .76, H / 2 + .4
cilindro('ghiera', .43, .03, gr, (mx, y - .01, mz), g90, .008); cilindro('manopola', .36, .2, co, (mx, y - .1, mz), g90, .035)
an = math.radians(38); smussato('tacca', (.03, .02, .17), .008, bi, (mx + math.sin(an) * .24, y - .204, mz + math.cos(an) * .24), (0, an, 0))
for k in range(25):
    a = math.radians(-130 + 260 * k / 24); l = .055 if k % 6 else .09; smussato('segno', (.008, .006, l), .002, sc, (mx + math.sin(a) * (.47 + l / 2), y - .002, mz + math.cos(a) * (.47 + l / 2)), (0, a, 0), 2)
for x in (.56, .96): cilindro('bottone', .115, .12, bi, (x, y - .05, .52), g90, .02); cilindro('anello', .14, .02, gr, (x, y - .008, .52), g90, .006)
cilindro('spia', .03, .03, co, (.76, y - .012, .3), g90, .01)
# antenna
A, B = Vector((-1.05, .2, H + .1)), Vector((-1.9, .35, 3.62)); d = B - A
cilindro('snodo', .06, .1, ac, A, smusso=.02)
for i, r in enumerate((.026, .02, .014)):
    q0, q1 = A + d * (i / 3), A + d * ((i + 1) / 3); o = cilindro('antenna', r, d.length / 3, ac, (q0 + q1) / 2, smusso=.004, lati=32); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
bpy.ops.mesh.primitive_uv_sphere_add(radius=.045, location=B); bpy.context.object.data.materials.append(ac); bpy.ops.object.shade_smooth()
pannello((-3.6, -3.2, 5), (0, 0, .8), 1.6, 265, '#fff4e6'); pannello((4, -3, 2.4), (0, 0, 1), 2, 50, '#e4ecff')
occhio((2.5, -8.2, 2.6), (-.08, 0, 1.42), 56)
scatta('tono')
