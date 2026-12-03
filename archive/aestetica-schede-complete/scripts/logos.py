# Sceglie il logo principale di ogni espositore, lo scarica e lo ottimizza (sfondo bianco -> trasparente, ritaglio, webp).
import json, re, sys, os, subprocess, time, unicodedata
from PIL import Image, ImageChops
base, dest = sys.argv[1], sys.argv[2]
ex = json.load(open(f'{base}/ex26.json'))
os.makedirs(f'{base}/raw', exist_ok=True); os.makedirs(dest, exist_ok=True)

def norm(t):
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]', '', t)

STOP = {'srl', 'srls', 'spa', 'group', 'italia', 'beauty', 'academy', 'nails', 'cosmetici', 'cosmetics', 'the', 'di', 'e'}
def score(e, url):
    fn = norm(url.split('/')[-1].rsplit('.', 1)[0])
    words = [norm(w) for w in re.split(r'[\s&–\-.,()]+', e['name']) if len(norm(w)) > 2 and norm(w) not in STOP]
    s = sum(3 for w in words if w and w[:6] in fn)
    if 'logo' in fn: s += 1
    return s

def clean(src, out):
    im = Image.open(src).convert('RGBA')
    # sfondo quasi bianco -> trasparente
    px = im.load(); w, h = im.size
    corners = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
    light_bg = sum(1 for c in corners if c[3] > 200 and min(c[:3]) > 225) >= 3
    if light_bg:
        data = [(r, g, b, 0) if (r > 232 and g > 232 and b > 232) else (r, g, b, a) for (r, g, b, a) in im.getdata()]
        im.putdata(data)
    bbox = im.getchannel('A').point(lambda a: 255 if a > 16 else 0).getbbox()
    if bbox: im = im.crop(bbox)
    im.thumbnail((360, 180), Image.LANCZOS)
    a = im.getchannel('A'); cov = sum(1 for v in a.getdata() if v > 128) / (im.width * im.height)
    im.save(out, 'WEBP', quality=86, method=6)
    return cov, im.size

res = []
for e in ex:
    slug = re.sub(r'[^a-z0-9-]', '', e['slug'])
    if not e['imgs']:
        res.append({**e, 'logo': None}); continue
    best = sorted(e['imgs'], key=lambda u: -score(e, u))[0]
    # chiede la versione 768 se c'è, altrimenti l'originale
    raw = f"{base}/raw/{slug}{os.path.splitext(best)[1].split('?')[0] or '.png'}"
    if not os.path.exists(raw):
        subprocess.run(['curl', '-sL', '-m', '30', '-A', 'Mozilla/5.0', '-o', raw, best]); time.sleep(2)
        if b'<html' in open(raw,'rb').read(200).lower() or b'<!doctype' in open(raw,'rb').read(200).lower():
            os.remove(raw); print('BLOCCATO, mi fermo a', e['name'], flush=True); break
    try:
        cov, size = clean(raw, f'{dest}/{slug}.webp')
        res.append({**e, 'logo': f'media/espositori/{slug}.webp', 'logo_src': best, 'size': size, 'boxed': cov > 0.8})
    except Exception as err:
        print('ERR', e['name'], err); res.append({**e, 'logo': None})
json.dump(res, open(f'{base}/ex26_logos.json', 'w'), ensure_ascii=False, indent=1)
print(len(res), 'logos:', sum(1 for r in res if r['logo']))
