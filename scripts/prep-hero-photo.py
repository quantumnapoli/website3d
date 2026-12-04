# Prepara una foto per una hero "foto che diventa particelle": crop, bianco e nero graduato, sfondo abbassato,
# mappa di luminanza con sagoma (rembg u2net_human_seg; serve un venv con rembg[cpu]).
# Uso: prep-hero-photo.py <sorgente> <outdir> <crop x0,y0,x1,y1 in frazioni> [livello sfondo] [inizio sfumatura in basso] [rettangoli da cancellare]
import sys
from PIL import Image, ImageOps, ImageFilter, ImageEnhance
from rembg import remove, new_session
src, outdir, crop = sys.argv[1], sys.argv[2], [float(v) for v in sys.argv[3].split(',')]
bg_level = float(sys.argv[4]) if len(sys.argv) > 4 else 0.22
im = Image.open(src); im = ImageOps.exif_transpose(im).convert('RGB')
W, H = im.size
im = im.crop((int(crop[0]*W), int(crop[1]*H), int(crop[2]*W), int(crop[3]*H)))
if im.width > 2400: im = im.resize((2400, round(2400*im.height/im.width)), Image.LANCZOS)
sess = new_session('u2net_human_seg')
mask = remove(im, session=sess, only_mask=True).convert('L')
mask = mask.filter(ImageFilter.GaussianBlur(1.2))
g = ImageOps.grayscale(im)
g = ImageOps.autocontrast(g, cutoff=(1, 0.5))
g = ImageEnhance.Contrast(g).enhance(1.18)
# sfondo abbassato e sfocato: la figura si stacca dal nero
bg = g.point(lambda v: int(v * bg_level))
# maschera morbida per la foto (la sagoma dura resta per le particelle)
soft = mask.point(lambda v: 255 if v > 150 else 0).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(2.5))
# sotto la vita la figura sfuma nel nero: niente taglio netto
fade = Image.linear_gradient('L').resize(im.size)  # 0 in alto, 255 in basso
fy = float(sys.argv[5]) if len(sys.argv) > 5 else 0.78
fade = fade.point(lambda v: 255 if v / 255 < fy else max(0, int(255 * (1 - (v / 255 - fy) / (1 - fy)))))
from PIL import ImageChops
soft = ImageChops.multiply(soft, fade); mask = ImageChops.multiply(mask, fade)
# cancella zone indicate (es. un faro sopra la testa): rettangoli in frazioni x0,y0,x1,y1;...
if len(sys.argv) > 6:
    from PIL import ImageDraw
    for r in sys.argv[6].split(';'):
        x0, y0, x1, y1 = [float(v) for v in r.split(',')]
        box = (int(x0 * im.width), int(y0 * im.height), int(x1 * im.width), int(y1 * im.height))
        for mm in (mask, soft): ImageDraw.Draw(mm).rectangle(box, fill=0)
out = Image.composite(g, bg, soft)
rgb = Image.merge('RGB', (out, out, out))
import os
name = os.environ.get('PREFIX', 'guetta')
rgb.save(f'{outdir}/{name}.jpg', quality=84, optimize=True, progressive=True)
# sagoma sola (per il livello davanti alla scritta): stessa immagine, alfa = maschera morbida
fig = rgb.copy(); fig.putalpha(soft)
fig.save(f'{outdir}/{name}-fig.webp', quality=82, method=6)
# mappa di luminanza piccola: R = luce della figura, A = sagoma
# PNG grigio + alfa: 560 px per il desktop, 440 per il ritaglio mobile bastano al campionamento
sw = 560 if out.width >= out.height * 1.3 else 440; sh = round(sw * out.height / out.width)
lum = g.resize((sw, sh), Image.LANCZOS); m = mask.resize((sw, sh), Image.LANCZOS)
Image.merge('LA', (lum, m)).save(f'{outdir}/{name}-lum.png', optimize=True)
print(out.size, (sw, sh))
