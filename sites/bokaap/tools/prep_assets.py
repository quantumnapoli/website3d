# Prepara auto, minibus e persone: scala reale, fronte verso +Y, vetri per i finestrini, seduta rimossa.
import bpy, bmesh, sys, math, numpy as np, json
from mathutils import Matrix, Vector
kind, src, dst, size, ntri, yaw = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4]), int(sys.argv[5]), float(sys.argv[6])
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
o = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]; bpy.context.view_layer.objects.active = o; o.select_set(True)
if o.parent: bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); me = o.data
me.transform(Matrix.Rotation(math.radians(yaw), 4, 'Z'))
def co():
    a = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', a); return a.reshape(-1, 3)
P = co(); ext = P.max(0) - P.min(0); s = size / (ext[1] if kind == 'car' else ext[2]); c = (P.max(0) + P.min(0)) / 2
me.transform(Matrix.Scale(s, 4) @ Matrix.Translation((-c[0], -c[1], -P[:, 2].min()))); info = {}
if len(me.polygons) > ntri * 1.05:
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(me); bm.free()
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = ntri / len(me.polygons); bpy.ops.object.modifier_apply(modifier='d'); me = o.data
if kind == 'car' and '--glass' in sys.argv:
    # vetri: guscio convesso dell'abitacolo rimagliato fitto; dove sotto c'e' lamiera affonda di 1 cm,
    # nelle aperture e' una membrana tesa fra i bordi (interpolazione armonica)
    from mathutils.bvhtree import BVHTree
    P = co(); h = P[:, 2].max(); belt = h * float(sys.argv[sys.argv.index('--glass') + 1]); g = P[P[:, 2] > belt]; lim = np.percentile(np.abs(g[g[:, 2] > h * .8][:, 0]), 99) * 1.16
    g = g[np.abs(g[:, 0]) < lim]; bm = bmesh.new(); [bm.verts.new(v) for v in g[:: max(1, len(g) // 6000)]]; bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); gm = bpy.data.meshes.new('vetri'); bm.to_mesh(gm); bm.free()
    go = bpy.data.objects.new('vetri', gm); bpy.context.scene.collection.objects.link(go); bpy.context.view_layer.objects.active = go; hull = BVHTree.FromPolygons([v.co[:] for v in gm.vertices], [p.vertices[:] for p in gm.polygons])
    m = go.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .016; bpy.ops.object.modifier_apply(modifier='r'); gm = go.data; body = BVHTree.FromPolygons([v.co[:] for v in me.vertices], [p.vertices[:] for p in me.polygons]); n = len(gm.vertices)
    D = np.zeros(n); fix = np.zeros(n, bool); X = np.zeros((n, 3)); NN = np.zeros((n, 3))
    for i, v in enumerate(gm.vertices):
        loc, nr, _, _ = hull.find_nearest(v.co); nr = nr.normalized(); X[i] = loc; NN[i] = nr; hit = body.ray_cast(loc + nr * .02, -nr, .30)
        if hit[0] is not None and hit[3] < .26 and hit[1].dot(nr) > .1: D[i] = hit[3] - .02 + .012; fix[i] = True
        elif loc.z < belt + .02 or abs(nr.z) > .9: D[i] = .05; fix[i] = True
    E = np.array([e.vertices[:] for e in gm.edges])
    deg = np.bincount(E.ravel(), minlength=n)
    NS = NN.copy()
    for _ in range(4): acc = np.zeros_like(NS); np.add.at(acc, E[:, 0], NS[E[:, 1]]); np.add.at(acc, E[:, 1], NS[E[:, 0]]); NS = acc / np.linalg.norm(acc, axis=1, keepdims=True)
    D[~fix] = .02
    for _ in range(2500): acc = np.bincount(E[:, 0], D[E[:, 1]], n) + np.bincount(E[:, 1], D[E[:, 0]], n); D = np.where(fix, D, acc / np.maximum(deg, 1))
    X -= NS * D[:, None]; gm.vertices.foreach_set('co', X.ravel()); bm = bmesh.new(); bm.from_mesh(gm); bm.verts.ensure_lookup_table(); near = ~fix
    for _ in range(2): k = near.copy(); k[E[:, 0]] |= near[E[:, 1]]; k[E[:, 1]] |= near[E[:, 0]]; near = k
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.where(~near)[0]], context='VERTS'); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(gm); bm.free()
    for p in gm.polygons: p.use_smooth = True
    gm.materials.clear(); gm.materials.append(bpy.data.materials.new('vetro')); print('vetri', len(gm.polygons), 'aperture', int((~fix).sum()))
if kind == 'person':
    # trova e rimuove il cubo grigio della seduta: facce piane, allineate, sotto la seduta, colore neutro
    im = [i for i in bpy.data.images if 'Color' in i.name][0]; W, H = im.size; px = np.array(im.pixels[:], dtype=np.float32).reshape(H, W, 4)[..., :3]; uv = me.uv_layers[0].data; n = len(me.polygons)
    N = np.zeros(n * 3); me.polygons.foreach_get('normal', N); N = N.reshape(-1, 3); C = np.zeros(n * 3); me.polygons.foreach_get('center', C); C = C.reshape(-1, 3); A = np.zeros(n); me.polygons.foreach_get('area', A)
    U = np.zeros(len(uv) * 2); uv.foreach_get('uv', U); U = U.reshape(-1, 3, 2).mean(1); col = px[np.clip((U[:, 1] * H).astype(int), 0, H - 1), np.clip((U[:, 0] * W).astype(int), 0, W - 1)]
    sat = col.max(1) - col.min(1); lum = col.mean(1); gray = (sat < .10) & (lum > .12) & (lum < .62) & (C[:, 2] < size * .47); hor = np.abs(N[:, 2]) < .12; back = gray & hor & (C[:, 0] * 0 == 0)
    ang = np.degrees(np.arctan2(N[:, 1], N[:, 0])) % 90; hist, e = np.histogram(ang[back], 90, (0, 90), weights=A[back]); a0 = e[(np.convolve(np.r_[hist[-2:], hist, hist[:2]], np.ones(5), 'valid')).argmax()] + .5
    al = np.minimum(np.abs(ang - a0), 90 - np.abs(ang - a0)) < 7; fl = np.abs(N[:, 2]) > .985; cube = gray & ((hor & al) | (fl & ((C[:, 2] < .03) | (C[:, 2] > size * .25))))
    R = np.array([[math.cos(math.radians(a0)), math.sin(math.radians(a0))], [-math.sin(math.radians(a0)), math.cos(math.radians(a0))]]); q = C[:, :2] @ R.T
    nq = N[:, :2] @ R.T; pl = []                                   # piani verticali del cubo: picco dell'area per ciascuna direzione
    for ax in (0, 1):
        for sg in (-1, 1):
            f = gray & (nq[:, ax] * sg > .97) & (np.abs(N[:, 2]) < .12); hh, ee = np.histogram(q[f, ax], 200, weights=A[f]); hh = np.convolve(hh, np.ones(3), 'same'); pl.append((ax, sg, ee[hh.argmax()] + (ee[1] - ee[0]) / 2))
    f = gray & (N[:, 2] > .97) & (C[:, 2] > size * .25); hh, ee = np.histogram(C[f, 2], 120, weights=A[f]); top = ee[np.convolve(hh, np.ones(3), 'same').argmax()] + .004
    lo = np.array([min(p[2] for p in pl if p[0] == i) for i in (0, 1)]); hi = np.array([max(p[2] for p in pl if p[0] == i) for i in (0, 1)])
    dist = np.stack([np.abs(q[:, 0] - lo[0]), np.abs(q[:, 0] - hi[0]), np.abs(q[:, 1] - lo[1]), np.abs(q[:, 1] - hi[1]), np.abs(C[:, 2] - top), np.abs(C[:, 2])], 1)
    nal = np.stack([-nq[:, 0], nq[:, 0], -nq[:, 1], nq[:, 1], N[:, 2], -N[:, 2]], 1); inb = np.all((q > lo - .03) & (q < hi + .03), 1) & (C[:, 2] < top + .03)
    rm = inb & (sat < .14) & (((dist < .016) & (nal > .9)).any(1) | ((dist < .028).sum(1) >= 2) | ((C[:, 2] < .02) & (sat < .12) & (N[:, 2] < -.5) & np.all((q > lo + .02) & (q < hi - .02), 1)))
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in np.where(rm)[0]], context='FACES')
    # isole minuscole rimaste dal cubo: connettivita' per posizione (le cuciture UV sdoppiano i vertici)
    from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    bm.verts.ensure_lookup_table(); bm.verts.index_update(); bm.faces.ensure_lookup_table(); V = np.array([v.co[:] for v in bm.verts]); pr = cKDTree(V).query_pairs(1e-4, output_type='ndarray'); ed = np.array([[e.verts[0].index, e.verts[1].index] for e in bm.edges]); al = np.vstack([ed, pr]) if len(pr) else ed
    _, lab = connected_components(coo_matrix((np.ones(len(al)), (al[:, 0], al[:, 1])), shape=(len(V), len(V))), directed=False); fl = np.array([lab[f.verts[0].index] for f in bm.faces]); cnt = np.bincount(fl); fz = np.array([f.calc_center_median().z for f in bm.faces])
    print('isole', sorted(cnt[cnt > 0])[-6:]); kill = [bm.faces[i] for i in np.where((cnt[fl] < cnt.max() * .02) & (fz < size * .5))[0]]
    bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(me); bm.free(); info = dict(seat=float(top), yaw=float(a0), lo=lo.tolist(), hi=hi.tolist(), removed=int(rm.sum()), islands=len(kill)); print(info)
for i in bpy.data.images:
    t = 2048 if ('Color' in i.name or (i.colorspace_settings.name == 'sRGB')) else 1024
    if i.size[0] > t: i.scale(t, t)
bpy.ops.object.select_all(action='SELECT'); P = co(); print(dst, 'tri', len(me.polygons), 'bbox', P.min(0).round(3), P.max(0).round(3))
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=88); json.dump(info, open(dst + '.json', 'w'))
