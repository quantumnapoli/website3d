# Illuminazione globale precalcolata: irradianza (cielo + rimbalzi) sui vertici statici e panorami di riflessione.
import sys, os, json, math, numpy as np, time; sys.path.insert(0, os.path.dirname(__file__))
from comune import *; import bpy
from mathutils import Vector
out, what, spp = sys.argv[1], sys.argv[2], int(sys.argv[3]); SRC = os.path.dirname(out.rstrip('/')) + '/out/'
import cv2
def load_all():
    S = []
    if what == 'citta': return citta(S)
    d = np.load(out + '/street.npz'); names = sorted({k[:-2] for k in d.files}); alb = dict(glass=0, metal=.6)
    for m in names: S.append(dict(name='street:' + m, P=d[m + '_P'], N=d[m + '_N'], T=d[m + '_T'], C=d[m + '_C'] * (np.array([.055, .056, .060]) if m == 'road' else 1), kind=m))
    d = np.load(out + '/props.npz'); S.append(dict(name='cloth', P=d['cloth_P'], N=d['cloth_N'], T=d['cloth_T'], C=d['cloth_C'], kind='cloth'))
    cache = {}
    for i, q in enumerate(placement(out)):
        if q['mesh'] not in cache: cache[q['mesh']] = glb(SRC + q['mesh'] + '.glb')
        j, M, img = cache[q['mesh']]
        for k, m in enumerate(M):
            v = 'vetr' in (m['name'] + m['mat'].get('name', '')); C = np.full((len(m['P']), 3), .02)
            if not v: t = cv2.imdecode(np.frombuffer(img[j['textures'][m['mat']['pbrMetallicRoughness']['baseColorTexture']['index']]['source']], np.uint8), 1)[..., ::-1] / 255.; h, w = t.shape[:2]; c = t[np.clip((m['U'][:, 1] * h).astype(int), 0, h - 1), np.clip((m['U'][:, 0] * w).astype(int), 0, w - 1)]; C = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4) * np.array(q['tint'])
            S.append(dict(name=f'inst{i}:{k}', P=m['P'] @ q['R'].T + q['t'], N=m['N'] @ q['R'].T, T=m['T'], C=C, kind='glass' if v else 'prop'))
    return citta(S)
def citta(S):
    d = np.load(out + '/city.npz')
    for m in ('city', 'foliage'): S.append(dict(name=m, P=d[m + '_P'], N=d[m + '_N'], T=d[m + '_T'], C=d[m + '_C'], kind=m))
    return S
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; S = load_all(); GL = [s for s in S if s['kind'] == 'glass' and s['name'].startswith('inst')]; S = [s for s in S if s not in GL]; SOLO = what[5:].split(',') if what[:5] == 'solo:' else []      # solo:street:trim,cloth  -> ricalcola soltanto quelle parti
if SOLO: S = [s for s in S if s['name'] in SOLO] + [s for s in S if s['name'] not in SOLO]; print([s['name'] for s in S[:len(SOLO)]], flush=True)
kinds = sorted({s['kind'] for s in S}); off = np.cumsum([0] + [len(s['P']) for s in S]); P = np.concatenate([s['P'] for s in S]).astype(np.float32); N = np.concatenate([s['N'] for s in S]).astype(np.float32); C = np.concatenate([s['C'] for s in S]).astype(np.float32); T = np.concatenate([s['T'] + o for s, o in zip(S, off)]).astype(np.int32); K = np.concatenate([np.full(len(s['T']), kinds.index(s['kind'])) for s in S]).astype(np.int32)
def crea(nome, P, N, C, T, K):
    me = bpy.data.meshes.new(nome); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.ravel()); me.loops.add(T.size); me.loops.foreach_set('vertex_index', T.ravel()); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start', np.arange(0, T.size, 3, dtype=np.int32)); me.polygons.foreach_set('material_index', K); me.update(calc_edges=True); me.normals_split_custom_set_from_vertices(N)
    a = me.color_attributes.new('tint', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([np.clip(C, 0, .92), np.ones((len(C), 1), np.float32)], 1).ravel()); return me
MAT = []
for k in kinds:
    m = bpy.data.materials.new(k); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; v = m.node_tree.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'tint'; m.node_tree.links.new(v.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = {'glass': .04, 'road': .22, 'metal': .45, 'prop': .45}.get(k, .85); b.inputs['Specular IOR Level'].default_value = .5 if k in ('glass', 'road', 'metal', 'prop') else .25
    if k == 'glass': m.node_tree.links.remove(b.inputs['Base Color'].links[0]); b.inputs['Base Color'].default_value = (.012, .014, .016, 1)
    if k == 'plaster': g = m.node_tree.nodes.new('ShaderNodeHueSaturation'); g.inputs['Value'].default_value = .92; m.node_tree.links.new(v.outputs[0], g.inputs['Color']); m.node_tree.links.new(g.outputs[0], b.inputs['Base Color'])
    MAT.append(m)
def oggetto(me): o = bpy.data.objects.new(me.name, me); [me.materials.append(m) for m in MAT]; sc.collection.objects.link(o); return o
nb = off[len(SOLO)] if SOLO else len(P); f = (T[:, 0] < nb); me = crea('w', P[:nb], N[:nb], C[:nb], T[f], K[f]); o = oggetto(me)
if SOLO: oggetto(crea('resto', P[nb:], N[nb:], C[nb:], T[~f] - nb, K[~f]))
bpy.context.view_layer.objects.active = o; o.select_set(True)
sky = np.load(out + '/sky.npy').astype(np.float32); H, W = sky.shape[:2]; sky = np.roll(sky, -W // 4, 1); im = bpy.data.images.new('sky', W, H, float_buffer=True, is_data=True); im.pixels.foreach_set(np.concatenate([sky[::-1], np.ones((H, W, 1), np.float32)], -1).ravel()); im.update(); im.pack()
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = im; nt.links.new(e.outputs[0], nt.nodes['Background'].inputs[0]); BG = nt.nodes['Background'].inputs[1]
l = bpy.data.lights.new('s', 'SUN'); l.energy = float(SUN_COL.max() * math.pi); l.color = (SUN_COL / SUN_COL.max()).tolist(); l.angle = .0093; so = bpy.data.objects.new('s', l); so.rotation_euler = Vector(SUN).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(so)
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.samples = spp; cy.use_adaptive_sampling = False; cy.max_bounces = 6; cy.diffuse_bounces = 5; cy.glossy_bounces = 2; cy.caustics_reflective = False; cy.sample_clamp_indirect = 12; sc.view_settings.view_transform = 'Raw'; sc.render.use_persistent_data = True
def salva():
    if what == 'citta' or SOLO: v = dict(np.load(out + '/gi.npz')); t = tot.copy(); t[:] = parti['cielo'] * SKY_K + parti['sole']; v.update({s['name'].replace(':', '__'): t[off[i]:off[i + 1]] for i, s in enumerate(S[:len(SOLO) or None])}); return np.savez(out + '/gi.npz', **v)
    t = np.load(out + '/gi_cielo.npy') * SKY_K + np.load(out + '/gi_sole.npy'); np.savez(out + '/gi.npz', **{s['name'].replace(':', '__'): t[off[i]:off[i + 1]] for i, s in enumerate(S)})
if what == 'unisci': salva()
elif what in ('gi', 'citta') or SOLO:
    parti = {}; a = me.color_attributes.new('gi', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = a; me.color_attributes.render_color_index = list(me.color_attributes).index(a) if hasattr(me.color_attributes, 'render_color_index') else 0; tot = 0; sc.render.bake.target = 'VERTEX_COLORS'
    for ps, filt, bg, en in (('cielo', {'DIRECT', 'INDIRECT'}, 1., 0.), ('sole', {'INDIRECT'}, 0., l.energy)):
        BG.default_value = bg; l.energy = en if en else 0.0; so.hide_render = en == 0; t = time.time(); print(bpy.ops.object.bake(type='DIFFUSE', pass_filter=filt, target='VERTEX_COLORS', use_clear=True)); a = me.color_attributes['gi']; q = np.zeros(nb * 4, np.float32); a.data.foreach_get('color', q); q = q.reshape(-1, 4)[:, :3]; print(ps, round(time.time() - t, 1), 's  media', q.mean(0), 'max', q.max(), flush=True); tot = tot + q; parti[ps] = q; what == 'gi' and np.save(out + f'/gi_{ps}.npy', q)
    salva()
else:
    BG.default_value = SKY_K; ys = np.arange(-6, 151, 12.); pr = json.load(open(out + '/profile.json')); cam = bpy.data.cameras.new('c'); cam.type = 'PANO'; (cam if hasattr(cam, 'panorama_type') else cam.cycles).panorama_type = 'EQUIRECTANGULAR'; cam.clip_end = 40000; co = bpy.data.objects.new('c', cam); co.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(co); sc.camera = co; cy.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 512, 256; sc.render.image_settings.file_format = 'OPEN_EXR'; pi = int(what[5:].split('/')[0]); pn = int(what[5:].split('/')[1])
    for i, y in list(enumerate(ys))[pi::pn]:
        co.location = (.2, y, float(np.interp(y, pr['y'], pr['z'])) + 1.5); sc.render.filepath = out + f'/probe_{i}.exr'; bpy.ops.render.render(write_still=True); r = bpy.data.images.load(out + f'/probe_{i}.exr', check_existing=False); np.save(out + f'/probe_{i}.npy', np.array(r.pixels[:], np.float32).reshape(256, 512, 4)[::-1, :, :3])
