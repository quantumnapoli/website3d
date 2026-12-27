#!/usr/bin/env python3
"""Porta le foto originali di raw/<slug>/ in sites/<slug>/media/ in webp, per schermo grande e telefono.
Uso: python3 scripts/foto.py <slug> [nome ...]      (senza nomi: tutte le immagini di raw/<slug>/)
Scrive <nome>.webp (lato lungo 2200, max ~420 KB) e <nome>-p.webp (lato lungo 1200, max ~160 KB).
Le coppie allineate restano allineate: nessun ritaglio, stessa scala."""
import sys, io, pathlib
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
root = pathlib.Path(__file__).resolve().parent.parent
slug, nomi = sys.argv[1], sys.argv[2:]
src = root / 'raw' / slug; out = root / 'sites' / slug / 'media'; out.mkdir(parents=True, exist_ok=True)
files = [f for f in sorted(src.iterdir()) if f.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp') and (not nomi or f.stem in nomi)]
def salva(im, dest, lato, tetto):
    s = min(1, lato / max(im.size)); r = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS) if s < 1 else im
    for q in (86, 80, 74, 68, 60, 52, 44):
        b = io.BytesIO(); r.save(b, 'WEBP', quality=q, method=5)
        if b.tell() <= tetto * 1024: break
    dest.write_bytes(b.getvalue()); return f'{dest.name} {r.width}x{r.height} q{q} {b.tell() // 1024}KB'
def fai(f):
    im = Image.open(f); im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') and 'A' in im.convert('RGBA').getbands() and im.mode != 'RGB' else 'RGB')
    return salva(im, out / f'{f.stem}.webp', 2200, 420) + '  |  ' + salva(im, out / f'{f.stem}-p.webp', 1200, 160)
with ThreadPoolExecutor(4) as ex:
    for r in ex.map(fai, files): print(r)
