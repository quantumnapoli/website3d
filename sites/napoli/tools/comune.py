# Costanti condivise da tutti gli strumenti della strada di Napoli (Blender: x destra, y avanti/discesa, z su).
import numpy as np, math
SUN_AZ, SUN_EL = 27.0, 15.0
_a, _e = math.radians(SUN_AZ), math.radians(SUN_EL)
SUN = np.array([math.sin(_a) * math.cos(_e), math.cos(_a) * math.cos(_e), math.sin(_e)])
SUN_COL = np.array([1.0, .755, .50]) * 9.2       # irradianza/pi del sole (bianco pieno al sole = albedo * questo)
SEA = -78.0
HALF, WALK, XF = 4.0, 2.6, 6.6                     # mezza carreggiata, marciapiede, filo delle facciate
SKY_K = 2.2                                       # guadagno del cielo rispetto alla mappa HDR normalizzata

def _h(ix, iy, seed):
    n = (ix * 374761393 + iy * 668265263 + seed * 2147483647) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; n = ((n ^ (n >> 16)) * 2246822519) & 0xffffffff
    return n ^ (n >> 15)
def perlin(x, y, seed=0):
    x = np.asarray(x, np.float64); y = np.asarray(y, np.float64); ix = np.floor(x).astype(np.int64); iy = np.floor(y).astype(np.int64); fx = x - ix; fy = y - iy
    u = fx * fx * fx * (fx * (fx * 6 - 15) + 10); v = fy * fy * fy * (fy * (fy * 6 - 15) + 10); r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            a = _h(ix + dx, iy + dy, seed) / 4294967296.0 * 2 * np.pi
            r = r + (np.cos(a) * (fx - dx) + np.sin(a) * (fy - dy)) * (u if dx else 1 - u) * (v if dy else 1 - v)
    return r * 1.42
def fbm(x, y, o=6, seed=0, g=.5, l=2.03):
    r = 0; a = 1; t = 0
    for i in range(o): r = r + a * perlin(x, y, seed + i * 17); t += a; a *= g; x = x * l + 11.3; y = y * l - 7.7
    return r / t
def ridged(x, y, o=6, seed=0, g=.5, l=2.07):
    r = 0; a = 1; t = 0; w = 1
    for i in range(o):
        s = (1 - np.abs(perlin(x, y, seed + i * 31))) ** 2; r = r + a * s * w; w = np.clip(s * 1.6, 0, 1); t += a; a *= g; x = x * l + 3.1; y = y * l + 5.3
    return r / t
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def to_srgb(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def rgbe(c):
    m = np.maximum(c.max(-1), 1e-9); e = np.ceil(np.log2(m)); s = np.where(m > 1e-8, 255.0 / np.exp2(e), 0)
    return np.concatenate([np.clip(np.round(c * s[..., None]), 0, 255), np.where(m > 1e-8, e + 128, 0)[..., None]], -1).astype(np.uint8)

def glb(path):
    """Legge un GLB (mesh triangolari) in array numpy, in coordinate Blender (z su)."""
    import struct, json, io
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin_ = b[28 + n:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride')
        if st and st != c * np.dtype(t).itemsize: return np.stack([np.frombuffer(bin_, t, c, o + st * k) for k in range(a['count'])])
        return np.frombuffer(bin_, t, a['count'] * c, o).reshape(a['count'], c)
    img = []
    for im in j.get('images', []): v = j['bufferViews'][im['bufferView']]; img.append(bin_[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])
    M = []
    for nd in j['nodes']:
        if 'mesh' not in nd: continue
        for p in j['meshes'][nd['mesh']]['primitives']:
            at = p['attributes']; P = acc(at['POSITION']).astype(float); N = acc(at['NORMAL']).astype(float); o = dict(name=nd.get('name', ''), P=np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1), N=np.stack([N[:, 0], -N[:, 2], N[:, 1]], 1), T=acc(p['indices']).reshape(-1, 3).astype(np.int64), mat=j['materials'][p['material']] if 'material' in p else {})
            if 'TEXCOORD_0' in at: o['U'] = acc(at['TEXCOORD_0']).astype(float)
            if 'JOINTS_0' in at: o['J'] = acc(at['JOINTS_0']); o['W'] = acc(at['WEIGHTS_0']).astype(float); o['skin'] = j['skins'][0]; o['ibm'] = acc(j['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4)
            M.append(o)
    return j, M, img
def rotz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.]])
def placement(build):
    """Matrice (R, t) di ogni oggetto statico importato: veicoli inclinati con la strada, persone sui gradini."""
    import json; pr = json.load(open(build + '/profile.json')); zr = lambda y: float(np.interp(y, pr['y'], pr['z'])); info = json.load(open(build + '/street.json')); L = []
    def car(n, x, y, up=False, tint=(1, 1, 1), sink=.012):
        sl = (zr(y + 1.2) - zr(y - 1.2)) / 2.4; a = np.arctan(sl); Rx = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); cam = .055 * (1 - (x / 4) ** 2); rl = np.arctan(.055 * 2 * x / 16); Ry = np.array([[np.cos(rl), 0, np.sin(rl)], [0, 1, 0], [-np.sin(rl), 0, np.cos(rl)]])
        L.append(dict(kind='car', mesh=n, R=Rx @ Ry @ rotz((np.pi if up else 0) + (.013 if x < 0 else -.02)), t=np.array([x, y, zr(y) + cam - sink]), tint=tint))
    # senso unico in discesa: parcheggiano quasi tutte nello stesso verso
    car('sedan', -2.98, 19.5); car('hatch', 2.95, 47.5, True); car('bus', -2.82, 77.5); car('hatch', -3.02, 108, False, (.95, .42, .30)); car('sedan', 2.98, 118, False, (.62, .80, .82)); car('bus', 2.9, 146); car('sedan', -2.98, 139, False, (.86, .30, .24))
    st = {round(s['y0'], 1): s for s in info['steps'] if s['side'] < 0 and s['seduta']}
    def sit(n, y0, i, da, seat, back, yaw=0.):
        s = st[min(st, key=lambda k: abs(k - y0))]; c = np.array(s['w'][0]); D = -XF + s['D']; x = D + .30 * (i - 1) + .10 + back; L.append(dict(kind='person', mesh=n, R=rotz(-np.pi / 2 + yaw), t=np.array([x, c[1] + da, c[2] - s['rise'] * i - seat - .015]), tint=(1, 1, 1)))
    sit('man', 29., 1, .37, .4413, .354, .10); sit('woman', 29., 1, -.38, .3871, .267, -.12); sit('youth', 53., 1, .22, .4456, .348, -.05); return L
