# Brina sul vetro: felci di ghiaccio calcolate. R = rilievo, G = spessore (chi si scioglie prima), B = grana. Uso: python3 -I brina.py <uscita.webp>
import sys, cv2, numpy as np
from PIL import Image
W, H, A = 2048, 1280, 2; rng = np.random.default_rng(21); R = np.zeros((H * A, W * A), np.float32); occ = np.zeros((H // 4, W // 4), np.int32)
def felce(x, y, a, lung, liv, seme, curva):
    passi = max(3, int(lung / 7)); px, py = x, y
    for i in range(passi):
        t = i / passi; a += curva * 7 / 100 + rng.normal(0, .02); nx, ny = px + np.cos(a) * 7, py + np.sin(a) * 7
        if not (-40 < nx < W + 40 and -40 < ny < H + 40): return
        cx, cy = int(np.clip(nx / 4, 0, W // 4 - 1)), int(np.clip(ny / 4, 0, H // 4 - 1)); o = occ[cy, cx]
        if o and o != seme and liv < 3: return
        if liv < 2: cv2.circle(occ, (cx, cy), 2, seme, -1)
        forza = (1, .8, .62, .5)[liv] * (1 - .55 * t); sp = max(1, int((7, 4, 2.4, 1.4)[liv] * (1 - .7 * t) * A / 2 + .5))
        cv2.line(R, (int(px * A), int(py * A)), (int(nx * A), int(ny * A)), float(forza), sp, cv2.LINE_AA); px, py = nx, ny
        if liv < 3 and i % (2 if liv == 0 else 2) == 0 and i:
            for lato in (-1, 1):
                l2 = lung * (.5, .42, .36)[liv] * (1 - t) ** .75 * rng.uniform(.7, 1.1)
                if l2 > 12: felce(px, py, a + lato * rng.uniform(.75, 1.02), l2, liv + 1, seme, -lato * .35)
semi = [(rng.uniform(0, W), H + 5, -np.pi / 2 + rng.normal(0, .35)) for _ in range(9)] + [(rng.uniform(0, W), -5, np.pi / 2 + rng.normal(0, .35)) for _ in range(8)] + [(-5, rng.uniform(0, H), rng.normal(0, .35)) for _ in range(5)] + [(W + 5, rng.uniform(0, H), np.pi + rng.normal(0, .35)) for _ in range(5)] + [(rng.uniform(0, W), rng.uniform(0, H), rng.uniform(0, 6.28)) for _ in range(64)]
for n, (x, y, a) in enumerate(semi): felce(x, y, a, rng.uniform(380, 720), 0, n + 1, rng.normal(0, .3))
R = cv2.resize(R, (W, H), interpolation=cv2.INTER_AREA); velo = cv2.GaussianBlur(R, (0, 0), 14); velo /= velo.max()
def nuvola(s): return cv2.resize(rng.random((max(2, H // s), max(2, W // s))).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
n = .5 * nuvola(260) + .3 * nuvola(110) + .2 * nuvola(40); grana = .5 * nuvola(3) + .5 * nuvola(9)
ril = np.clip(R * .8 + velo * .22 + grana * .1, 0, 1); sp = np.clip(.42 * n + .33 * cv2.GaussianBlur(R, (0, 0), 3) + .35 * velo, 0, 1); sp = (sp - sp.min()) / (sp.max() - sp.min())
Image.fromarray((np.dstack([ril, sp, grana]) * 255).astype(np.uint8)).save(sys.argv[1], quality=58, method=6)
