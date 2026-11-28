# PNG RGBA (render Cycles) -> WebP con alpha per il sito, ritagliati sull'area utile comune a tutti i frame.
# python3 encode_seq.py <render_dir> <site_seq_dir> [quality]
import sys, os, json, glob
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
q = int(sys.argv[3]) if len(sys.argv) > 3 else 80
files = sorted(glob.glob(os.path.join(src, 'f_*.png')))
W, H = Image.open(files[0]).size
# mobile: riquadro centrale (il panino resta nel 62% centrale) ridotto a 720 px di larghezza
MC = (300, 0, 1300, 900)
MW = 720
MH = round(900 * MW / 1000)


def bbox_union(ims):
    box = None
    for im in ims:
        b = im.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox()
        if not b:
            continue
        box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    return box


def pad(b, w, h, p=4):
    return (max(0, b[0] - p), max(0, b[1] - p), min(w, b[2] + p), min(h, b[3] + p))


ims = [Image.open(f).convert('RGBA') for f in files]
import numpy as np
fx = np.clip(np.minimum(np.arange(MW), MW - 1 - np.arange(MW)) / 60.0, 0, 1)
FADE = Image.fromarray((np.tile(fx, (MH, 1)) * 255).astype('uint8'), 'L')


def mob(im):
    m = im.crop(MC).resize((MW, MH), Image.LANCZOS)
    a = Image.fromarray((np.asarray(m.getchannel('A'), dtype=np.float32) * np.asarray(FADE, dtype=np.float32) / 255).astype('uint8'), 'L')
    m.putalpha(a)
    return m


mims = [mob(im) for im in ims]
bd = pad(bbox_union(ims), W, H)
bm = pad(bbox_union(mims), MW, MH)
meta = {'d': {'W': W, 'H': H, 'x': bd[0], 'y': bd[1], 'w': bd[2] - bd[0], 'h': bd[3] - bd[1]},
        'm': {'W': MW, 'H': MH, 'x': bm[0], 'y': bm[1], 'w': bm[2] - bm[0], 'h': bm[3] - bm[1]}}
for k in 'dm':
    os.makedirs(os.path.join(dst, k), exist_ok=True)
tot = {'d': 0, 'm': 0}
for f, im, mi in zip(files, ims, mims):
    n = int(os.path.basename(f)[2:6])
    for k, img, b in (('d', im, bd), ('m', mi, bm)):
        p = os.path.join(dst, k, 'f%03d.webp' % n)
        img.crop(b).save(p, 'WEBP', quality=q, method=6, alpha_quality=80)
        tot[k] += os.path.getsize(p)
meta['n'] = len(files)
print(json.dumps(meta))
print('MB desktop %.2f  mobile %.2f' % (tot['d'] / 1e6, tot['m'] / 1e6))
