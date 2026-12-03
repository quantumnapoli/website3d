# Scarica lentamente (Cloudflare) le immagini dei marchi e le foto della homepage; riprende da dove si è fermato.
import json, os, re, subprocess, time, sys
base = 'aest'; raw = f'{base}/braw'; os.makedirs(raw, exist_ok=True)
d = json.load(open(f'{base}/details.json'))
urls = []
for v in d.values():
    for b in v['brands']:
        if b['img'] and b['img'] not in urls: urls.append(b['img'])
U = 'https://aestetica.it/wp-content/uploads/'
for p in ['2026/01/MAR_7999-scaled.jpg', '2026/01/MAR_7347-709x1024.jpg', '2026/01/MAR_7998-scaled.jpg', '2026/01/MAR_8117-711x1024.jpg',
          '2025/03/aestetica-milano-beauty-matching-scaled.jpg', '2025/03/aestetica-milano-beauty-matching-scuola-militare-teulie.png',
          '2025/07/cofidis.png', '2025/07/CASARTIGIANI-LOGO-COLORE-1024x326.jpg', '2025/06/lotus.jpg', '2025/06/mbw.jpg',
          '2025/02/PARTNER2.png', '2025/02/2.png', '2025/02/5.png', '2025/02/3.png']:
    urls.append(U + p)
def fname(u): return re.sub(r'[^A-Za-z0-9._-]', '_', u.split('/uploads/')[-1])
todo = [u for u in urls if not os.path.exists(f'{raw}/{fname(u)}')]
print(len(urls), 'totali,', len(todo), 'da scaricare', flush=True)
for u in todo:
    f = f'{raw}/{fname(u)}'
    subprocess.run(['curl', '-sL', '-m', '40', '-A', 'Mozilla/5.0', '-o', f, u]); time.sleep(2.2)
    h = open(f, 'rb').read(300).lower() if os.path.exists(f) else b''
    if b'<html' in h or b'<!doctype' in h or not h:
        if os.path.exists(f): os.remove(f)
        print('BLOCCATO', u, flush=True); sys.exit(3)
print('FINE', flush=True)
