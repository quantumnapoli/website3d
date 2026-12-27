# Impacchetta la scena per il browser: attributi quantizzati, codifica delta, gzip; texture in webp.
# Coordinate three.js: (x, z, -y). Formato: scene.json descrive ogni colonna dentro geo/<gruppo>.bin (gzip).
import sys, os, math, json, gzip, io, numpy as np; sys.path.insert(0, os.path.dirname(__file__))
from comune import *; import cv2; from PIL import Image; from concurrent.futures import ThreadPoolExecutor
out, dst = sys.argv[1], sys.argv[2]; only = sys.argv[3] if len(sys.argv) > 3 else 'all'; SRC = os.path.dirname(out.rstrip('/')) + '/out/'; os.makedirs(dst + '/geo', exist_ok=True); os.makedirs(dst + '/img', exist_ok=True)
MID = {n: i for i, n in enumerate(['plaster', 'trim', 'woodpaint', 'wood', 'glass', 'metal', 'concrete', 'roof', 'terracotta', 'leaf', 'curtain', 'iron', 'cable', 'road', 'soil', 'room', 'city', 'foliage', 'grip', 'ply', 'cast', 'wheel', 'bolt', 'cloth', 'bird'])}
three = lambda A: np.stack([A[:, 0], A[:, 2], -A[:, 1]], 1)
def oct16(n):
    n = n / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-9); o = n[:, :2].copy(); f = n[:, 2] < 0; s = np.where(o >= 0, 1., -1.); w = (1 - np.abs(o[:, ::-1])) * s; o[f] = w[f]; return np.round(o * 32767).astype(np.int16).view(np.uint16)
def q16(a, lo, hi): return np.clip(np.round((a - lo) / np.maximum(hi - lo, 1e-9) * 65535), 0, 65535).astype(np.uint16)
class Blob:
    def __init__(s): s.b = io.BytesIO(); s.n = 0
    def col(s, a):    # colonna: delta modulare e byte separati (hi, lo): si comprime molto meglio
        a = np.ascontiguousarray(a); d = np.diff(a, prepend=a.dtype.type(0)).astype(a.dtype) if len(a) else a; o = s.n
        raw = d.tobytes() if a.dtype == np.uint8 else ((d >> 8).astype(np.uint8).tobytes() + (d & 255).astype(np.uint8).tobytes() if a.dtype == np.uint16 else b''.join(((d >> k) & 255).astype(np.uint8).tobytes() for k in (16, 8, 0))); s.b.write(raw); s.n += len(raw); return o
    def cols(s, A): return [s.col(A[:, i]) for i in range(A.shape[1])]
    def save(s, p): d = gzip.compress(s.b.getvalue(), 9, mtime=0); open(p, 'wb').write(d); print(f'{os.path.basename(p):14s} {s.n / 1e6:7.2f} MB -> {len(d) / 1e6:6.2f} MB')
def order(T, nv):   # vertici in ordine di primo uso: delta piccoli sugli indici
    u, first = np.unique(T.ravel(), return_index=True); o = u[np.argsort(first)]; r = np.full(nv, -1, np.int64); r[o] = np.arange(len(o)); return o, r[T]
def put(bl, P, N, T, U=None, C=None, A=None, M=None, G=None, J=None, W=None, extra=None):
    o, T = order(T, len(P)); lo, hi = P[o].min(0), P[o].max(0); e = dict(nv=len(o), ni=int(T.size), lo=lo.round(5).tolist(), hi=hi.round(5).tolist()); lo, hi = np.array(e['lo']), np.array(e['hi']); a = np.zeros(len(P)) if A is None else A
    e['pos'] = bl.cols(np.concatenate([q16(P[o], lo, hi), q16(a[o], 0, 16)[:, None]], 1)); e['nrm'] = bl.cols(oct16(N[o]))
    if U is not None: ul, uh = U[o].min(0), U[o].max(0) + 1e-6; e['uvlo'], e['uvhi'] = ul.tolist(), uh.tolist(); e['uv'] = bl.cols(q16(U[o], ul, uh))
    if C is not None: e['col'] = bl.cols(np.concatenate([np.clip(np.sqrt(np.clip(C[o] / 1.1, 0, 1)) * 255 + .5, 0, 255).astype(np.uint8), (np.zeros(len(o)) if M is None else M[o])[:, None].astype(np.uint8)], 1))
    if G is not None: e['gi'] = bl.cols(gi16(G[o]))
    if J is not None: e['ji'] = bl.cols(J[o].astype(np.uint8)); w = np.round(W[o] * 255); w[:, 0] += 255 - w.sum(1); e['jw'] = bl.cols(np.clip(w, 0, 255).astype(np.uint8))
    if extra is not None: e['ao'] = bl.cols(q16(extra[o], 0, 1)[:, None])
    e['idx'] = bl.col(T.astype(np.uint32).ravel()); return e, o
def gi16(g): return np.clip(np.sqrt(np.clip(g, 0, 8) / 8) * 65535 + .5, 0, 65535).astype(np.uint16)
FIN = 215   # fin dove si passa guidando: qui la luce va curata come davanti alla ripresa
def coperti(d, m, dist=.16):   # vertici con un altro pezzo appoggiato sopra (davanzali, architravi, soglie): un raggio corto lungo la normale lo incontra subito
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    if not hasattr(coperti, 'b'):
        V, F, o = [], [], 0
        for k in ('trim', 'concrete', 'woodpaint', 'metal', 'plaster'): p, q = d[k + '_P'], d[k + '_T']; c = p[q].mean(1); V.append(p); F.append(q[(c[:, 1] < FIN) & (np.abs(c[:, 0]) < 9)] + o); o += len(p)
        coperti.b = BVHTree.FromPolygons(np.concatenate(V).tolist(), np.concatenate(F).tolist())
    P, N = d[m + '_P'], d[m + '_N']; r = np.zeros(len(P), bool)
    for i in np.flatnonzero((P[:, 1] < FIN) & (np.abs(P[:, 0]) < 8.2)): n = Vector(N[i]); u = n.orthogonal().normalized() * .028; v = n.cross(u); o = Vector(P[i]) + n * .0015; r[i] = sum(coperti.b.ray_cast(o + u * math.cos(k) + v * math.sin(k), n, dist)[0] is not None for k in np.arange(8) * math.pi / 4 + .2) >= 3   # otto raggi in cerchio: prende anche i vertici esattamente sul bordo
    return r
def smooth_gi(P, N, T, g, it=3, soglia=.45, cop=None):   # media sui vicini con normale simile: toglie la grana del bake senza sciogliere le ombre di contatto
    from scipy.sparse import coo_matrix; from scipy.spatial import cKDTree
    k = np.round(np.concatenate([P * 2000, N * 6], 1)).astype(np.int64); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.ravel(); n = inv.max() + 1; c = np.bincount(inv, minlength=n); G = np.stack([np.bincount(inv, g[:, i], n) / c for i in range(3)], 1); Nm = np.stack([np.bincount(inv, N[:, i], n) / c for i in range(3)], 1); Pm = np.stack([np.bincount(inv, P[:, i], n) / c for i in range(3)], 1)
    E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); E = inv[E]; E = np.concatenate([E, E[:, ::-1]]); l = np.linalg.norm(Pm[E[:, 0]] - Pm[E[:, 1]], axis=1); w = np.clip((Nm[E[:, 0]] * Nm[E[:, 1]]).sum(1), 0, 1) ** 8 * np.exp(-(l / .30) ** 2); F, wf = E, np.clip((Nm[E[:, 0]] * Nm[E[:, 1]]).sum(1), 0, 1) ** 8 / (l + .03); E, w = E[w > .01], w[w > .01]
    # F e wf: tutti gli spigoli, anche i lunghi, per il riempimento. Vertici sepolti sotto cornici, soglie e davanzali: luce zero che annerirebbe il muro visibile accanto. Si riempiono dai vicini, un po' piu' scuri a ogni passo
    buio = G.max(1) < .004
    if cop is not None:
        buio |= np.bincount(inv, cop, n) / c > .5
        for _ in range(3):   # un vertice dieci volte piu' scuro dei vicini e' interrato (sotto il marciapiede, dentro un pezzo), non in ombra
            ok = ~buio; A = coo_matrix((wf * ok[F[:, 1]], (F[:, 0], F[:, 1])), shape=(n, n)).tocsr(); r = np.asarray(A.sum(1)).ravel(); buio |= (r > 1e-4) & (G.max(1) * np.maximum(r, 1e-9) < .10 * (A @ G.max(1)))
    for _ in range(9):
        ok = (~buio).astype(float); A = coo_matrix((wf * ok[F[:, 1]], (F[:, 0], F[:, 1])), shape=(n, n)).tocsr(); r = np.asarray(A.sum(1)).ravel(); q = buio & (r > 1e-4); G[q] = (A @ G)[q] / r[q, None] * .93; buio &= ~q
    if cop is not None:   # chi non ha vicini illuminati (strisce chiuse fra una fascia e un davanzale) prende i punti piu' vicini della facciata con lo stesso orientamento
        v = np.flatnonzero(buio & (np.abs(Pm[:, 0]) < 6.75)); ok = np.flatnonzero(~buio & (G.max(1) > .02))
        if len(v): Q = np.concatenate([Pm, Nm * 3], 1); D, j = cKDTree(Q[ok]).query(Q[v], 6, distance_upper_bound=1.6, workers=-1); m = np.isfinite(D); f = m.any(1); w_ = np.where(m, 1 / (np.where(m, D, 1.) + .05), 0); G[v[f]] = (G[ok[np.where(m, j, 0)]] * w_[..., None]).sum(1)[f] / w_.sum(1)[f, None] * .72
    for _ in range(it):
        L = np.log(G.mean(1) + .01); ww = w * np.exp(-((L[E[:, 0]] - L[E[:, 1]]) / soglia) ** 2); A = coo_matrix((ww, (E[:, 0], E[:, 1])), shape=(n, n)).tocsr(); s = np.asarray(A.sum(1)).ravel(); G = (G + A @ G) / (1 + s)[:, None]
    return G[inv]
def ante(P, N, g, da=128.):   # portoni e porte semplificati (oltre 128 m): le traverse prendono luce solo dagli angoli, nascosti dietro i montanti. Si usa la luce delle parti di anta vicine
    from scipy.spatial import cKDTree
    v = np.flatnonzero((P[:, 1] > da) & (P[:, 1] < FIN) & (np.abs(N[:, 0]) > .9) & (N[:, 0] * P[:, 0] < 0) & (np.abs(P[:, 0]) < 7.4)); L = g[v] @ np.array([.2126, .7152, .0722]); D, j = cKDTree(P[v]).query(P[v], 40, distance_upper_bound=1.1, workers=-1); m = np.isfinite(D); j = np.where(m, j, 0)
    q = np.where(m, L[j], np.nan); r = np.nanpercentile(q, 80, axis=1); b = L < .45 * r; w = (m & (q > .55 * r[:, None])) / (np.where(m, D, 1.) + .05); g = g.copy(); g[v[b]] = ((g[v][j] * w[..., None]).sum(1) / np.maximum(w.sum(1), 1e-9)[:, None])[b] * .92; print('ante: vertici schiariti', int(b.sum()), 'su', len(v)); return g
def muri(P, N, C, g, da=128.):   # muri di tufo semplificati (oltre 128 m): quattro vertici per tratto, tutti sepolti fra marciapiede, copertina e pilastri. Prendono la luce dei muri uguali piu' a monte, sullo stesso lato
    c = np.array([int('c09c5c'[i:i + 2], 16) / 255 for i in (0, 2, 4)]); c = ((c + .055) / 1.055) ** 2.4; k = C[:, :3] / c; f = (k.std(1) < .012) & (k.mean(1) > .8) & (k.mean(1) < 1.1) & (N[:, 0] * P[:, 0] < 0) & (np.abs(np.abs(P[:, 0]) - 6.6) < .02); g = g.copy()
    for s in (-1, 1):
        q = np.flatnonzero(f & (P[:, 0] * s > 0)); r = q[(P[q, 1] < da) & (g[q].max(1) > .05)]; v = q[P[q, 1] > da]; m = np.median(g[r], 0)
        for i in v: z = v[(np.abs(P[v, 1] - P[i, 1]) < .05)]; alto = P[i, 2] > P[z, 2].mean(); g[i] = m * (1.25 if alto else .60)
        print('muri di tufo: vertici corretti', len(v), 'luce', m.round(3))
    return g
def lampadine(P, N, T, A, g, luci, colore=(1., .70, .40)):   # luce delle lampadine nei bassi aperti: diretta con ombra (raggi verso la sfera) piu' un rimbalzo uniforme nella stanza
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    g = g.copy(); b = BVHTree.FromPolygons(P.tolist(), T[A[T[:, 0]] < 1.5].tolist()); rg = np.random.default_rng(3); J = rg.normal(size=(6, 3)); J = J / np.linalg.norm(J, axis=1)[:, None] * .05
    for *L, k in luci:
        L = np.array(L); r = np.linalg.norm(P - L, axis=1)
        for i in np.flatnonzero((r < 3.6) & (np.abs(P[:, 0]) > 6.70)):
            if A[i] > 1.5: g[i] = (7., 5.2, 3.2); continue
            v = 0.; o = Vector(P[i] + N[i] * .004)
            for j in J: q = Vector(L + j) - o; e = q.length; c = max(0., q.normalized() @ Vector(N[i])); v += c / (e * e + .12) * (c > 0 and b.ray_cast(o, q.normalized(), max(e - .06, .01))[0] is None) / 6
            g[i] += k * (.36 * min(v, 3.) + .030) * np.array(colore)
    return g
def media_foglie(P, T, g, k=28):   # ogni foglia e' un quadratino isolato con la sua luce rumorosa: si usa la media delle foglie vicine, senza lampi
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from scipy.spatial import cKDTree
    n = len(P); E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]]]); m, c = connected_components(coo_matrix((np.ones(len(E), np.int8), (E[:, 0], E[:, 1])), shape=(n, n)), directed=False); z = np.bincount(c, minlength=m); med = lambda V: np.stack([np.bincount(c, V[:, q], m) / z for q in range(3)], 1)
    g = np.minimum(g, 1.6); Pc, q = med(P), med(g); f = np.flatnonzero(z == 4); _, i = cKDTree(Pc[f]).query(Pc[f], k, workers=-1); r = q[f]; r = np.minimum(r, np.median(r[i], 1) * 2.5 + .02)[i].mean(1); q[f] = r; s = z[c] == 4; o = g.copy(); o[s] = q[c[s]]; return o
def spento(c, k): l = (c @ np.array([.2126, .7152, .0722]))[:, None]; return l + (c - l) * k      # vernice schiarita dal sole: meno satura del campionario
man_p = dst + '/scene.json'; man = json.load(open(man_p)) if os.path.exists(man_p) else {}
gi = np.load(out + '/gi.npz') if os.path.exists(out + '/gi.npz') else {}
def G_(k, n): return spento(gi[k], .72) if k in gi and k[:4] == 'inst' and len(gi[k]) == n else gi[k] if k in gi and len(gi[k]) == n else np.full((n, 3), .30)
if only in ('all', 'geo'):
    d = np.load(out + '/street.npz'); L = {k: [] for k in 'PNUTCAMG'}; off = 0
    for m in sorted({k[:-2] for k in d.files}):
        P = d[m + '_P']; T = d[m + '_T']; N = d[m + '_N']; g = G_('street__' + m, len(P)); g = (media_foglie(P, T, g) if m == 'leaf' else smooth_gi(P, N, T, g, cop=coperti(d, m) if m in ('plaster', 'trim') else np.zeros(len(P)) if m == 'concrete' else None)) if 'street__' + m in gi else g
        U, C, A = d[m + '_U'], d[m + '_C'], d[m + '_A']
        if m == 'woodpaint': g = ante(P, N, g)
        if m == 'plaster': g = muri(P, N, C, g)
        if m == 'room': g = lampadine(P, N, T, A, smooth_gi(P, N, T, g), np.load(out + '/luci.npy'))
        if m == 'concrete':                                         # gonna sotto il bordo del marciapiede: chiude la fessura sopra lo smusso del cordolo
            for sg in (-1, 1):
                e = np.flatnonzero((np.abs(P[:, 0] - sg * 4.15) < 1e-4) & (N[:, 2] > .9) & (A == 0)); e = e[np.argsort(P[e, 1])]; n, k = len(P), len(e); assert k > 1000, k
                i = np.arange(k - 1); T = np.concatenate([T, np.stack([e[i], e[i + 1], n + i], 1), np.stack([e[i + 1], n + i + 1, n + i], 1)])
                P, N = np.concatenate([P, P[e] - [sg * .004, 0, .07]]), np.concatenate([N, np.tile([-sg * .8, 0, .6], (k, 1))]); U, C, A, g = np.concatenate([U, U[e] + [.07, 0]]), np.concatenate([C, C[e]]), np.concatenate([A, A[e]]), np.concatenate([g, g[e] * .5])
        for k, v in zip('PNUCAMG', (P, N, U, C, A, np.full(len(P), MID[m]), g)): L[k].append(v)
        L['T'].append(T + off); off += len(P)
    D = {k: np.concatenate(v) for k, v in L.items()}; D['C'] = spento(D['C'], .80); D['G'] = spento(D['G'], .72); P3, N3 = three(D['P']), three(D['N']); cy = D['P'][D['T']][:, :, 1].mean(1); mt = D['M'][D['T'][:, 0]]; keep = D['P'][D['T']][:, :, 1].max(1) > -9; edges = [-60, 14, 40, 66, 92, 120, 152, 500]; man['street'] = []; bl = Blob()
    for a, b in zip(edges[:-1], edges[1:]):
        for g, s in (('op', (mt != 4) & (mt != 12)), ('gl', (mt == 4)), ('cv', (mt == 12))):
            s = s & keep & (cy >= a) & (cy < b); T = D['T'][s]; T = T[np.argsort(mt[s], kind='stable')] if g == 'op' else T
            if len(T): e, _ = put(bl, P3, N3, T, D['U'], D['C'], D['A'], D['M'], D['G']); e['k'] = g; man['street'].append(e)
    bl.save(dst + '/geo/street.bin'); bl = Blob(); d = np.load(out + '/city.npz'); man['city'] = []
    for m in ('city', 'foliage'): e, _ = put(bl, three(d[m + '_P']), three(d[m + '_N']), d[m + '_T'], d[m + '_U'], d[m + '_C'], d[m + '_A'], np.full(len(d[m + '_P']), MID[m]), G_(m, len(d[m + '_P']))); man['city'].append(e)
    d = np.load(out + '/props.npz')
    for m, base in (('cloth', None), ('board', None), ('pstand', None), ('pfly', None)):
        M = {'cloth': np.full(len(d['cloth_P']), MID['cloth']), 'board': d['board_M'] + MID['grip'], 'pstand': np.full(len(d['pstand_P']), MID['bird']), 'pfly': np.full(len(d['pfly_P']), MID['bird'])}[m]
        man[m], _ = put(bl, three(d[m + '_P']), three(d[m + '_N']), d[m + '_T'], d[m + '_U'], d[m + '_C'], d[m + '_A'], M, smooth_gi(d['cloth_P'], d['cloth_N'], d['cloth_T'], G_('cloth', len(d['cloth_P'])), 18, 9.) if m == 'cloth' else None)
    # modelli importati: geometria una volta sola, luce propria per ogni esemplare
    man['models'] = {}; man['inst'] = []; ords = {}; tx = []
    for i, q in enumerate(placement(out)):
        if q['mesh'] not in man['models']:
            j, M, img = glb(SRC + q['mesh'] + '.glb'); r = []
            for m in M: v = 'vetr' in (m['name'] + m['mat'].get('name', '')); e, o = put(bl, three(m['P']), three(m['N']), m['T'], m.get('U') if not v else m['P'][:, :2]); e['k'] = 'gl' if v else 'op'; r.append((e, o, len(m['P'])))
            man['models'][q['mesh']] = [e for e, _, _ in r]; ords[q['mesh']] = r; pb = [m['mat'] for m in M if 'pbrMetallicRoughness' in m['mat'] and 'baseColorTexture' in m['mat']['pbrMetallicRoughness']][0]; g = lambda t: img[j['textures'][t['index']]['source']]; tx.append((q['mesh'], g(pb['pbrMetallicRoughness']['baseColorTexture']), g(pb['normalTexture']) if 'normalTexture' in pb else None, g(pb['pbrMetallicRoughness']['metallicRoughnessTexture']) if 'metallicRoughnessTexture' in pb['pbrMetallicRoughness'] else None))
        K = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0.]]); R = K @ q['R'] @ K.T; t = K @ q['t']; m4 = np.eye(4); m4[:3, :3] = R; m4[:3, 3] = t
        g = [bl.cols(gi16(G_(f'inst{i}__{k}', n)[o])) if e['k'] == 'op' else None for k, (e, o, n) in enumerate(ords[q['mesh']])]; man['inst'].append(dict(kind=q['kind'], mesh=q['mesh'], m=m4.T.ravel().round(6).tolist(), tint=list(q['tint']), gi=g))
    j, M, img = glb(SRC + '../glb/rider_rig.glb'); m = [m for m in M if 'J' in m][0]; ao = np.load(out + '/rider_ao.npy') if os.path.exists(out + '/rider_ao.npy') else np.ones(len(m['P'])); man['rider'], _ = put(bl, three(m['P']), three(m['N']), m['T'], m['U'], J=m['J'], W=m['W'], extra=ao); man['skel'] = json.load(open(out + '/skel.json')); g = lambda t: img[j['textures'][t['index']]['source']]; pb = m['mat']; tx.append(('rider', g(pb['pbrMetallicRoughness']['baseColorTexture']), g(pb['normalTexture']), g(pb['pbrMetallicRoughness']['metallicRoughnessTexture']))); bl.save(dst + '/geo/props.bin')
    def tex(a):
        n, *im = a; r = []
        for s, b, sz, q in zip('cnm', im, (2048, 2048 if n in ('rider',) else 1024, 1024), (90, 92, 84)):
            if b is None: continue
            x = Image.open(io.BytesIO(b)).convert('RGB'); x = x.resize((sz, sz), Image.LANCZOS) if x.size[0] != sz else x; x.save(f'{dst}/img/{n}_{s}.webp', quality=q, method=4); r.append((n, s, x.size, os.path.getsize(f'{dst}/img/{n}_{s}.webp') // 1024))
        return r
    with ThreadPoolExecutor(4) as ex: [print(r) for r in ex.map(tex, tx)]
    man['lines'] = json.load(open(out + '/lines.json')); pr = json.load(open(out + '/profile.json')); man['profile'] = dict(y=[pr['y'][0], pr['y'][-1]], z=[round(z, 4) for z in pr['z']])
if only in ('all', 'env'):
    def planes(a): a = a.astype(np.uint8); d = np.diff(a, axis=1, prepend=np.zeros_like(a[:, :1])).astype(np.uint8); return b''.join(d[..., i].tobytes() for i in range(4))
    sky = np.load(out + '/sky.npy')[:560] * SKY_K; b = planes(rgbe(sky)); open(dst + '/geo/sky.bin', 'wb').write(gzip.compress(b, 9, mtime=0)); man['sky'] = dict(w=2048, h=560, full=1024); pb = []; sh = []; i = 0
    el = (.5 - (np.arange(256) + .5) / 256) * np.pi; az = ((np.arange(512) + .5) / 512 - .5) * 2 * np.pi; A, E = np.meshgrid(az, el); dw = np.cos(E) * (2 * np.pi / 512) * (np.pi / 256); x, y, z = np.sin(A) * np.cos(E), np.sin(E), -np.cos(A) * np.cos(E); Yb = np.stack([.282095 + 0 * x, .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)], -1); Al = np.array([1, 2 / 3, 2 / 3, 2 / 3, .25, .25, .25, .25, .25])
    while os.path.exists(out + f'/probe_{i}.npy'): p = np.load(out + f'/probe_{i}.npy'); p = spento(p.reshape(-1, 3), .84).reshape(p.shape); pb.append(planes(rgbe(p))); sh.append((np.einsum('hwc,hwk,hw->kc', p, Yb, dw) * Al[:, None]).round(5).tolist()); i += 1
    if pb: b = b''.join(pb); g = gzip.compress(b, 9, mtime=0); open(dst + '/geo/probes.bin', 'wb').write(g); man['probes'] = dict(n=i, y0=-6, dy=12, w=512, h=256, sh=sh); print('panorami', i, len(g) / 1e6)
    a = np.load(out + '/mount.npy'); k = 1.3; c = a[..., :3] / np.maximum(a[..., 3:], 1e-4); c = to_srgb(c / k); al = a[..., 3:]
    im = np.concatenate([c, al], -1); x = Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA'); x.save(dst + '/img/monte.webp', quality=88, alpha_quality=95, method=4, exact=True); man['mount'] = dict(az=[-50, 40], el=[-2, 14], k=k); print('monte', x.size, os.path.getsize(dst + '/img/monte.webp') // 1024, 'KB')
man['sun'] = dict(dir=[round(float(v), 5) for v in (SUN[0], SUN[2], -SUN[1])], col=SUN_COL.round(4).tolist()); man['sea'] = SEA; json.dump(man, open(man_p, 'w'), separators=(',', ':')); print('scene.json', os.path.getsize(man_p) // 1024, 'KB')
