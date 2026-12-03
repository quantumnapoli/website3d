# Genera sites/aestetica/dettagli.js (testi delle schede ufficiali) e ottimizza i loghi dei marchi in media/marchi/.
import json, os, re, sys, hashlib
from PIL import Image, ImageChops
base, site = sys.argv[1], sys.argv[2]
d = json.load(open(f'{base}/details.json'))
raw = f'{base}/braw'; dest = f'{site}/media/marchi'; os.makedirs(dest, exist_ok=True)
def fname(u): return re.sub(r'[^A-Za-z0-9._-]', '_', u.split('/uploads/')[-1])
def clean(src, out, box=(480, 300)):
    im = Image.open(src).convert('RGBA'); im.thumbnail((960, 600), Image.LANCZOS); px = im.load(); w, h = im.size
    corners = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
    if sum(1 for c in corners if c[3] > 200 and min(c[:3]) > 225) >= 3:
        r, g, b, a = im.split()
        keep = ImageChops.darker(ImageChops.darker(r, g), b).point(lambda v: 0 if v > 232 else 255)
        im.putalpha(ImageChops.multiply(a, keep))
    bb = im.getchannel('A').point(lambda a: 255 if a > 16 else 0).getbbox()
    if bb: im = im.crop(bb)
    im.thumbnail(box, Image.LANCZOS); im.save(out, 'WEBP', quality=84, method=4)
done = {}; missing = 0
out = {}
for slug, v in d.items():
    brands = []
    for b in v['brands']:
        logo = None
        if b['img']:
            src = f"{raw}/{fname(b['img'])}"
            if os.path.exists(src):
                if b['img'] not in done:
                    name = hashlib.md5(b['img'].encode()).hexdigest()[:10] + '.webp'
                    try: clean(src, f'{dest}/{name}'); done[b['img']] = f'media/marchi/{name}'
                    except Exception as e: print('ERR', src, e); done[b['img']] = None
                logo = done[b['img']]
            else: missing += 1
        brands.append({'name': b['name'], 'company': b['company'], 'logo': logo})
    out[slug] = {k: v[k] for k in ('tel', 'web', 'social', 'years', 'story', 'city', 'addr')} | {'brands': brands}
js = "// Dettagli degli espositori 2026, ripresi dalle schede ufficiali su aestetica.it (storia, marchi, contatti, sede).\nwindow.AESTETICA_DETTAGLI = " + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ";\n"
open(f'{site}/dettagli.js', 'w').write(js)
print('marchi ottimizzati', len(done), 'mancanti', missing, 'kB', len(js) // 1024)
