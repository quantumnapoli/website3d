#!/usr/bin/env python3
"""Unisce gli screenshot di una cartella in un contact sheet. Uso: python3 scripts/contact_sheet.py <dir> <out.jpg> [colonne] [larghezza_cella] [filtro]"""
import sys, glob, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 4
cw = int(sys.argv[4]) if len(sys.argv) > 4 else 480
flt = sys.argv[5] if len(sys.argv) > 5 else ''
files = sorted(f for f in glob.glob(os.path.join(d, '*.png')) if flt in os.path.basename(f))
ims = [Image.open(f).convert('RGB') for f in files]
ch = int(cw * ims[0].height / ims[0].width)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (cols * cw, rows * (ch + 18)), (30, 30, 30))
dr = ImageDraw.Draw(sheet)
for i, (f, im) in enumerate(zip(files, ims)):
    x, y = (i % cols) * cw, (i // cols) * (ch + 18)
    sheet.paste(im.resize((cw, ch)), (x, y + 18))
    dr.text((x + 4, y + 3), os.path.basename(f)[:60], fill=(255, 255, 0))
sheet.save(out, quality=80)
print(out, sheet.size, len(ims))
