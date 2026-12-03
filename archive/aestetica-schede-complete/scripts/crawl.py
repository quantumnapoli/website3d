# Scarica le schede espositori 2026 di aestetica.it: padiglione, stand, logo, categorie.
import json, re, sys, time, html, subprocess, os
base = sys.argv[1]
items = json.load(open(f'{base}/l26.json'))
# immagini comuni a tutte le schede (header, sponsor laterali): da escludere
COMMON = {'logoaestetica.png', 'cropped-cropped-logoaestetica.png', 'Copia-di-medika_logo_vector.png', 'InMode-Allure_BLACK-01.png',
          'Treatwell-Logo-Blue-copia.png', 'Telematica-Italia-2.png', 'astryalogo.png', 'logo.png', 'grano.png', 'favicon-1.png'}
out = []
os.makedirs(f'{base}/pages', exist_ok=True)
for it in items:
    slug = it['slug']
    f = f'{base}/pages/{slug}.html'
    if not os.path.exists(f):
        subprocess.run(['curl', '-sL', '-m', '30', '-A', 'Mozilla/5.0', '-o', f, it['link']])
        time.sleep(0.3)
    s = open(f, encoding='utf-8', errors='ignore').read()
    s2 = re.sub(r'<script.*?</script>|<style.*?</style>', '', s, flags=re.S)
    pad = re.search(r'Padiglione\s*:?\s*</?[^>]*>?\s*([0-9A-Za-z]+)', s2)
    pad = re.search(r'Padiglione\s*:?\s*([0-9]+[A-Za-z]?)', re.sub(r'<[^>]+>', ' ', s2))
    st = re.search(r'Stand\s*:?\s*([0-9A-Za-z/\-]+)', re.sub(r'<[^>]+>', ' ', s2))
    imgs = re.findall(r'(?:src|data-src)="(https://aestetica\.it/wp-content/uploads/[^"]+)"', s2)
    cand = []
    for u in imgs:
        n = u.split('/')[-1]
        base_n = re.sub(r'-\d+x\d+(?=\.\w+$)', '', n)
        if n in COMMON or base_n in COMMON: continue
        if u not in cand: cand.append(u)
    out.append({'name': html.unescape(it['title']['rendered']).strip(), 'slug': slug, 'link': it['link'],
                'pad': pad.group(1) if pad else None, 'stand': st.group(1) if st else None, 'imgs': cand})
    print(out[-1]['name'], out[-1]['pad'], out[-1]['stand'], [c.split('/')[-1] for c in cand][:4], flush=True)
json.dump(out, open(f'{base}/ex26.json', 'w'), ensure_ascii=False, indent=1)
