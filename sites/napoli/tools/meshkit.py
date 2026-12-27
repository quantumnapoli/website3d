# Piccolo kit di modellazione (numpy): primitive con smussi, normali e UV metriche.
# Riferimento locale destrorso (a, b, c) = (lungo la facciata, in alto, verso la strada).
import numpy as np

MATS = ['plaster','trim','woodpaint','wood','glass','metal','concrete','roof','terracotta','leaf','curtain','iron','cable','road','soil','room']

def orecchie(q):
    """Triangola un poligono semplice, anche concavo (ear clipping): nessun triangolo sovrapposto, quindi niente auto-ombra nel bake."""
    q = np.asarray(q, float); cr = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); n = len(q); ar = sum(q[i][0] * q[(i + 1) % n][1] - q[(i + 1) % n][0] * q[i][1] for i in range(n)); I = list(range(n)) if ar > 0 else list(range(n))[::-1]; T = []
    while len(I) > 2:
        for k in range(len(I)):
            i, j, l = I[k - 1], I[k], I[(k + 1) % len(I)]; s = cr(q[i], q[j], q[l])
            if s < -1e-12: continue
            if s < 1e-12: I.pop(k); break
            if any(cr(q[i], q[j], q[m]) >= -1e-12 and cr(q[j], q[l], q[m]) >= -1e-12 and cr(q[l], q[i], q[m]) >= -1e-12 for m in I if m not in (i, j, l)): continue
            T.append([i, j, l]); I.pop(k); break
        else: break
    return T
class Builder:
    def __init__(self):
        self.parts = {m: [] for m in MATS}
        self.lod = 0; self.frame(np.zeros(3), np.eye(3))
    def frame(self, o, R):
        self.o = np.asarray(o, float); self.R = np.asarray(R, float)
        self.flip = np.linalg.det(self.R) < 0
    def add(self, mat, P, N, UV, T, tint=(1, 1, 1), aux=0.0):
        P = np.asarray(P, float); N = np.asarray(N, float); T = np.asarray(T, np.int64)
        n = len(P)
        if n == 0: return
        W = P @ self.R + self.o; NW = N @ self.R
        NW /= np.maximum(np.linalg.norm(NW, axis=1, keepdims=True), 1e-9)
        if self.flip: T = T[:, ::-1]
        t = np.broadcast_to(np.asarray(tint, float), (n, 3)); x = np.broadcast_to(np.asarray(aux, float), (n,))
        self.parts[mat].append((W, NW, np.asarray(UV, float), T, t.copy(), x.copy()))
    # --- griglia su un rettangolo: p0 + s*U + t*V
    def grid(self, mat, p0, U, V, nu=1, nv=1, tint=(1,1,1), aux=0.0, uv0=(0,0), rev=False):
        p0, U, V = map(lambda q: np.asarray(q, float), (p0, U, V))
        s = np.linspace(0, 1, nu + 1); t = np.linspace(0, 1, nv + 1)
        S, Tt = np.meshgrid(s, t); S = S.ravel(); Tt = Tt.ravel()
        P = p0 + S[:, None] * U + Tt[:, None] * V
        n = np.cross(U, V); n /= np.linalg.norm(n) + 1e-12
        if rev: n = -n
        UV = np.stack([uv0[0] + S * np.linalg.norm(U), uv0[1] + Tt * np.linalg.norm(V)], 1)
        self.add(mat, P, np.tile(n, (len(P), 1)), UV, gridtris(nu, nv, rev), tint, aux)
    # --- parallelepipedo smussato: le normali delle facce restano piene, lo smusso le raccorda
    def box(self, mat, mn, mx, bev=0.008, seg=(1,1,1), tint=(1,1,1), aux=0.0, skip=()):
        mn = np.asarray(mn, float); mx = np.asarray(mx, float)
        size = mx - mn; b = 0.0 if (bev < .0065 or self.lod) else min(bev, size.min() * .45)
        if self.lod: seg = (1, 1, 1)
        Ps, Ns, Us, Ts = [], [], [], []; k = 0
        for ax in range(3):
            u, v = (ax + 1) % 3, (ax + 2) % 3
            for sg in (0, 1):
                if (ax, sg) in skip: continue
                nu, nv = seg[u], seg[v]
                s = np.linspace(mn[u] + b, mx[u] - b, nu + 1); t = np.linspace(mn[v] + b, mx[v] - b, nv + 1)
                S, TT = np.meshgrid(s, t); S = S.ravel(); TT = TT.ravel()
                P = np.zeros((len(S), 3)); P[:, u] = S; P[:, v] = TT; P[:, ax] = mx[ax] if sg else mn[ax]
                N = np.zeros_like(P); N[:, ax] = 1 if sg else -1
                uv = np.stack([P[:, 0] if ax != 0 else P[:, 2], P[:, 1] if ax != 1 else P[:, 2]], 1)
                Ps.append(P); Ns.append(N); Us.append(uv); Ts.append(gridtris(nu, nv, not sg) + k); k += len(P)
        # smussi lungo i 12 spigoli
        if b > 1e-5:
            for ax in range(3):
                u, v = (ax + 1) % 3, (ax + 2) % 3; n = seg[ax]
                s = np.linspace(mn[ax] + b, mx[ax] - b, n + 1)
                for su in (0, 1):
                    for sv in (0, 1):
                        if (u, su) in skip or (v, sv) in skip: continue
                        A = np.zeros((n + 1, 3)); A[:, ax] = s; Bp = A.copy()
                        A[:, u] = mx[u] if su else mn[u]; A[:, v] = (mx[v] - b) if sv else (mn[v] + b)
                        Bp[:, u] = (mx[u] - b) if su else (mn[u] + b); Bp[:, v] = mx[v] if sv else mn[v]
                        NA = np.zeros_like(A); NA[:, u] = 1 if su else -1
                        NB = np.zeros_like(A); NB[:, v] = 1 if sv else -1
                        P = np.concatenate([A, Bp]); N = np.concatenate([NA, NB])
                        uv = np.stack([P[:, ax], P[:, u] + P[:, v]], 1)
                        i = np.arange(n); T = np.concatenate([np.stack([i, i + n + 1, i + 1], 1), np.stack([i + 1, i + n + 1, i + n + 2], 1)])
                        # orientamento coerente con la normale
                        fn = np.cross(P[T[0, 1]] - P[T[0, 0]], P[T[0, 2]] - P[T[0, 0]])
                        if fn @ (NA[0] + NB[0]) < 0: T = T[:, ::-1]
                        Ps.append(P); Ns.append(N); Us.append(uv); Ts.append(T + k); k += len(P)
            for sx in (0, 1):
                for sy in (0, 1):
                    for sz in (0, 1):
                        if (0, sx) in skip or (1, sy) in skip or (2, sz) in skip: continue
                        sg = np.array([sx, sy, sz]); P = np.zeros((3, 3))
                        for i in range(3):
                            for j in range(3):
                                ext = mx[j] if sg[j] else mn[j]; ins = (mx[j] - b) if sg[j] else (mn[j] + b)
                                P[i, j] = ext if i == j else ins
                        N = np.diag(np.where(sg, 1.0, -1.0)); T = np.array([[0, 1, 2]])
                        fn = np.cross(P[1] - P[0], P[2] - P[0])
                        if fn @ N.sum(0) < 0: T = T[:, ::-1]
                        Ps.append(P); Ns.append(N); Us.append(P[:, :2]); Ts.append(T + k); k += 3
        self.add(mat, np.concatenate(Ps), np.concatenate(Ns), np.concatenate(Us), np.concatenate(Ts), tint, aux)
    # --- tubo lungo un percorso
    def tube(self, mat, path, r, sides=8, tint=(1,1,1), aux=0.0, caps=False):
        path = np.asarray(path, float); n = len(path); r = np.broadcast_to(np.asarray(r, float), (n,))
        tan = np.gradient(path, axis=0); tan /= np.linalg.norm(tan, axis=1, keepdims=True) + 1e-12
        ref = np.array([0, 1, 0.]) if abs(tan[0][1]) < .9 else np.array([1., 0, 0])
        a = np.linspace(0, 2 * np.pi, sides + 1)
        P, N, UV = [], [], []; L = 0
        u = np.cross(ref, tan[0]); u /= np.linalg.norm(u)
        for i in range(n):
            u = u - tan[i] * (u @ tan[i]); u /= np.linalg.norm(u) + 1e-12; v = np.cross(tan[i], u)
            if i: L += np.linalg.norm(path[i] - path[i - 1])
            d = np.cos(a)[:, None] * u + np.sin(a)[:, None] * v
            P.append(path[i] + d * r[i]); N.append(d); UV.append(np.stack([a * r[i], np.full(sides + 1, L)], 1))
        self.add(mat, np.concatenate(P), np.concatenate(N), np.concatenate(UV), gridtris(sides, n - 1), tint, aux)
    # --- solido di rivoluzione attorno all'asse b
    def lathe(self, mat, prof, c=(0,0,0), sides=24, tint=(1,1,1), aux=0.0, smooth=True):
        prof = np.asarray(prof, float); a = np.linspace(0, 2 * np.pi, sides + 1)
        if not smooth:
            prof = np.repeat(prof, 2, axis=0)[1:-1]
        d = np.gradient(prof, axis=0)
        if not smooth:
            for i in range(0, len(prof), 2): d[i] = d[i + 1] = prof[i + 1] - prof[i]
        nr, nz = d[:, 1], -d[:, 0]
        P, N, UV = [], [], []; L = 0
        for i, (r, h) in enumerate(prof):
            if i: L += np.hypot(*(prof[i] - prof[i - 1]))
            P.append(np.stack([r * np.cos(a), np.full_like(a, h), -r * np.sin(a)], 1) + np.asarray(c))
            N.append(np.stack([nr[i] * np.cos(a), np.full_like(a, nz[i]), -nr[i] * np.sin(a)], 1) + 1e-9)
            UV.append(np.stack([a * max(r, .02), np.full_like(a, L)], 1))
        self.add(mat, np.concatenate(P), np.concatenate(N), np.concatenate(UV), gridtris(sides, len(prof) - 1), tint, aux)
    # --- profilo (c, b) estruso lungo a (cornici, davanzali, modanature); chiude le testate
    def extrude(self, mat, prof, a0, a1, seg=1, tint=(1,1,1), aux=0.0, ends=True):
        prof = np.asarray(prof, float); s = np.linspace(a0, a1, seg + 1)
        for i in range(len(prof) - 1):
            p, q = prof[i], prof[i + 1]; d = q - p; L = np.hypot(*d)
            if L < 1e-6: continue
            n = np.array([0, d[0], -d[1]]) / L * -1   # normale uscente per profilo percorso dal basso verso l'alto sul fronte
            P = np.concatenate([np.stack([s, np.full_like(s, p[1]), np.full_like(s, p[0])], 1), np.stack([s, np.full_like(s, q[1]), np.full_like(s, q[0])], 1)])
            N = np.tile(n, (len(P), 1)); UV = np.stack([P[:, 0], P[:, 1] + P[:, 2]], 1)
            T = gridtris(seg, 1)
            fn = np.cross(P[T[0, 1]] - P[T[0, 0]], P[T[0, 2]] - P[T[0, 0]])
            if fn @ n < 0: T = T[:, ::-1]
            self.add(mat, P, N, UV, T, tint, aux)
        if ends:
            for a, sg in ((a0, -1), (a1, 1)):
                P = [[a, p[1], p[0]] for p in prof]; T = orecchie(prof)
                if not T: continue
                P = np.array(P); fn = np.cross(P[T[0][1]] - P[T[0][0]], P[T[0][2]] - P[T[0][0]])
                if fn[0] * sg < 0: T = [t[::-1] for t in T]
                self.add(mat, P, np.tile([sg, 0, 0], (len(P), 1)), P[:, [2, 1]], T, tint, aux)
    # --- parete con aperture rettangolari, tassellata per la GI ai vertici
    def wall(self, mat, a0, a1, b0, b1, c, holes=(), step=.32, tint=(1,1,1), aux=0.0, base=None):
        A = _cuts(a0, a1, [h[0] for h in holes] + [h[1] for h in holes], step)
        Bc = _cuts(b0, b1, [h[2] for h in holes] + [h[3] for h in holes], step)
        S, T = np.meshgrid(A, Bc); P = np.stack([S.ravel(), T.ravel(), np.full(S.size, c)], 1)
        if base is not None:   # piede della parete adattato alla pendenza
            low = P[:, 1] <= b0 + 1e-6; P[low, 1] = base(P[low, 0])
        nu, nv = len(A) - 1, len(Bc) - 1; tri = gridtris(nu, nv).reshape(2, -1, 3)
        ca = (A[:-1] + A[1:]) / 2; cb = (Bc[:-1] + Bc[1:]) / 2; CA, CB = np.meshgrid(ca, cb); keep = np.ones(CA.size, bool)
        for h in holes: keep &= ~((CA.ravel() > h[0]) & (CA.ravel() < h[1]) & (CB.ravel() > h[2]) & (CB.ravel() < h[3]))
        tri = tri[:, keep].reshape(-1, 3)
        self.add(mat, P, np.tile([0, 0, 1.], (len(P), 1)), P[:, :2], tri, tint, aux)

def _cuts(a0, a1, xs, step):
    xs = sorted({round(x, 5) for x in [a0, a1, *xs] if a0 - 1e-6 <= x <= a1 + 1e-6}); out = [xs[0]]
    for p, q in zip(xs[:-1], xs[1:]):
        n = max(1, int(np.ceil((q - p) / step))); out += list(np.linspace(p, q, n + 1)[1:])
    return np.array(out)

def gridtris(nu, nv, rev=False):
    i = np.arange(nu * nv); r = i // nu; k = r * (nu + 1) + i % nu
    a, b, c, d = k, k + 1, k + nu + 1, k + nu + 2
    T = np.concatenate([np.stack([a, b, d], 1), np.stack([a, d, c], 1)])
    return T[:, ::-1] if rev else T
