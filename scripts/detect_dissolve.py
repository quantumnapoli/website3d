"""Rileva dissolvenze (crossfade) in un video: usato da scripts/check-video.sh.

Uso: python3 scripts/detect_dissolve.py <video.mp4> [finestra_s]

Idea: in una dissolvenza il fotogramma centrale è quasi la media dei due estremi
(mid ≈ (a+b)/2), mentre in un movimento di camera continuo non lo è (la media dei
due estremi sarebbe un'immagine "doppia"). Si confronta quindi, su una finestra
scorrevole, l'errore della media con la differenza tra gli estremi.
Stampa i tempi sospetti (s), separati da spazio; niente se il video è pulito.
"""
import subprocess
import sys

import numpy as np

video = sys.argv[1]
win = float(sys.argv[2]) if len(sys.argv) > 2 else 0.8
FPS, W, H = 10, 96, 54

raw = subprocess.run(
    ['ffmpeg', '-loglevel', 'error', '-i', video, '-an', '-vf', f'fps={FPS},scale={W}:{H},format=gray',
     '-f', 'rawvideo', '-'],
    capture_output=True, check=True).stdout
f = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
k = max(2, int(round(win * FPS / 2)))
hits = []
for i in range(k, len(f) - k):
    a, m, b = f[i - k], f[i], f[i + k]
    span = np.abs(a - b).mean()            # quanto cambia l'immagine nella finestra
    if span < 18:                          # cambia poco: nessuna transizione da verificare
        continue
    blend = np.abs(m - (a + b) / 2).mean()  # errore della "media dei due estremi"
    if blend / span < 0.22:
        hits.append(i / FPS)

# raggruppa i tempi vicini in un solo evento
events, last = [], -10
for t in hits:
    if t - last > 1.0:
        events.append(t)
    last = t
print(' '.join(f'{t:.1f}' for t in events))
