#!/usr/bin/env python3
"""Legge l'output di scan-voids.mjs e segnala i tratti di scroll quasi vuoti (colore piatto).
Uso: python3 scripts/scan-voids.py <cartella> [soglia-pixel-diversi=0.015] [sheet.jpg]
Una schermata è "vuota" se meno della soglia dei pixel (esclusa la barra di navigazione) differisce dal colore mediano."""
import json, sys
import numpy as np
from PIL import Image

d = sys.argv[1]
thr = float(sys.argv[2]) if len(sys.argv) > 2 else 0.015
sheet = sys.argv[3] if len(sys.argv) > 3 else None
m = json.load(open(f'{d}/meta.json'))
rows = []
for it in m['meta']:
    im = Image.open(f"{d}/{it['file']}").convert('RGB')
    a = np.asarray(im).astype(int)
    h = a.shape[0]
    a = a[int(h * 0.12):, :, :]            # via la nav
    med = np.median(a.reshape(-1, 3), axis=0)
    diff = np.abs(a - med).sum(axis=2)
    frac = float((diff > 36).mean())
    rows.append((it, frac, med.astype(int).tolist()))

print(f"{'vh':>6} {'sezione':<9} {'pixel≠':>7}  colore mediano")
runs, cur = [], None
for it, frac, med in rows:
    empty = frac < thr
    flag = '  <-- VUOTO' if empty else ''
    print(f"{it['vh']:>6} {it['sec']:<9} {frac*100:6.1f}%  {med}{flag}")
    if empty:
        if cur is None:
            cur = [it['vh'], it['vh'], it['sec'], 1]
        else:
            cur[1] = it['vh']; cur[3] += 1
    elif cur is not None:
        runs.append(cur); cur = None
if cur is not None:
    runs.append(cur)
print('\nTratti vuoti (da vh, a vh, sezione, n. frame):')
for r in runs:
    print(f"  {r[0]:>6} → {r[1]:>6}  {r[2]:<9} {r[3]} frame  (~{(r[1]-r[0]+m['step']/m['vh']):.1f} schermate)")
if not runs:
    print('  nessuno')
if sheet:
    ims = [Image.open(f"{d}/{it['file']}").convert('RGB') for it, _, _ in rows]
    w, h = ims[0].size
    k = 6 if w > h else 12
    tw = 220 if w > h else 110
    th = int(tw * h / w)
    cols = k
    rws = (len(ims) + cols - 1) // cols
    S = Image.new('RGB', (cols * tw, rws * th), 'black')
    for j, im in enumerate(ims):
        t = im.resize((tw, th))
        if rows[j][1] < thr:
            t.paste((255, 0, 0), (0, 0, tw, 4))
        S.paste(t, ((j % cols) * tw, (j // cols) * th))
    S.save(sheet, quality=80)
    print('sheet', sheet, S.size)
