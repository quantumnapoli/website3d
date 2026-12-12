# PNG RGBA (render Cycles del logo 3D) -> WebP con alpha per la hero, ritagliati sull'area utile comune.
# python3 encode_logo.py <render_dir> <site_dir/media/logo3d> [quality]
# Scrive d/fNNN.webp (desktop, larghezza piena del ritaglio), m/fNNN.webp (mobile, 760 px), poster.webp
# (fotogramma di riposo, per il fallback) e stampa le misure da copiare in main.js (LOGO3D).
import sys, os, json, glob
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
q = int(sys.argv[3]) if len(sys.argv) > 3 else 82
REST = int(os.environ.get('REST', '17'))
files = sorted(glob.glob(os.path.join(src, 'f_*.png')))
ims = [Image.open(f).convert('RGBA') for f in files]
W, H = ims[0].size

box = None
for im in ims:
    b = im.getchannel('A').point(lambda v: 255 if v > 4 else 0).getbbox()
    if b:
        box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
p = 6
box = (max(0, box[0] - p), max(0, box[1] - p), min(W, box[2] + p), min(H, box[3] + p))
cw, ch = box[2] - box[0], box[3] - box[1]
MW = 760
mh = round(ch * MW / cw)
for k in 'dm':
    os.makedirs(os.path.join(dst, k), exist_ok=True)
tot = {'d': 0, 'm': 0}
for f, im in zip(files, ims):
    n = int(os.path.basename(f)[2:6])
    c = im.crop(box)
    for k, img in (('d', c), ('m', c.resize((MW, mh), Image.LANCZOS))):
        pth = os.path.join(dst, k, 'f%03d.webp' % n)
        img.save(pth, 'WEBP', quality=q, method=6, alpha_quality=90)
        tot[k] += os.path.getsize(pth)
    if n == REST:
        PW = 1160
        c.resize((PW, round(ch * PW / cw)), Image.LANCZOS).save(
            os.path.join(dst, 'poster.webp'), 'WEBP', quality=86, method=6, alpha_quality=90)
print(json.dumps({'n': len(files), 'rest': REST, 'd': {'w': cw, 'h': ch}, 'm': {'w': MW, 'h': mh}}))
print('MB desktop %.2f  mobile %.2f' % (tot['d'] / 1e6, tot['m'] / 1e6))
