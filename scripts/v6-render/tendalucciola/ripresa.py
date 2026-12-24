# TENDALUCCIOLA: la ripresa (un solo piano sequenza) letta dal fuori al dentro, in fotogrammi per lo scroll
import cv2, sys, os, numpy as np
from PIL import Image
D, O = sys.argv[1], sys.argv[2]; N = 56
for d in ('g', 'p'): os.makedirs(f'{O}/{d}', exist_ok=True)
lut = np.zeros((1, 256, 3), 'uint8'); x = np.arange(256) / 255
for c, k in enumerate((1.18, 1.34, 1.2)): y = x * k; y = np.where(y > .72, .72 + .28 * (1 - np.exp(-(y - .72) / .28)), y); lut[0, :, c] = np.clip(y * 255, 0, 255)
tot = 0
for i in range(N):
    f = 176 - (176 - 6) * i / (N - 1); a = int(f); a0 = cv2.imread(f'{D}/lav/v/{a:03d}.jpg'); im = cv2.LUT(a0, lut)
    g = cv2.resize(im, (1440, 810), interpolation=cv2.INTER_AREA); Image.fromarray(g[..., ::-1]).save(f'{O}/g/{i:02d}.webp', quality=66, method=6)
    q = im[:, 1920//2 - 580:1920//2 + 580]; q = cv2.resize(q, (860, 801), interpolation=cv2.INTER_AREA); Image.fromarray(q[..., ::-1]).save(f'{O}/p/{i:02d}.webp', quality=62, method=6)
