# Estrae dalle schede espositore ufficiali: contatti, edizioni, storia, marchi, sede.
import re, json, html, sys, os
base = sys.argv[1]
ex = json.load(open(f'{base}/ex26.json'))
def txt(t): return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', t))).strip()
out = {}
for e in ex:
    s = open(f"{base}/pages/{e['slug']}.html", encoding='utf-8', errors='ignore').read()
    s = re.sub(r'<script.*?</script>|<style.*?</style>', '', s, flags=re.S)
    h1 = s.find('<h1'); j = s.find('<footer'); b = s[h1:j]
    head = b[:b.find('jet-breadcrumbs')] if 'jet-breadcrumbs' in b else b[:3000]
    tel = re.search(r'href="tel:([^"]+)"', head)
    links = re.findall(r'<a [^>]*href="(https?://[^"]+)"[^>]*>(.*?)</a>', head, flags=re.S)
    web = next((u for u, t in links if 'SITO' in txt(t).upper()), None)
    social = {}
    for u in re.findall(r'href="(https?://(?:www\.)?(?:facebook|instagram|tiktok|linkedin|youtube)\.com/[^"]+)"', b):
        if 'aestetica' in u.lower(): continue
        k = re.search(r'(facebook|instagram|tiktok|linkedin|youtube)', u).group(1); social.setdefault(k, u)
    yrs = re.search(r'Partecipazione Aestetica:.*?</div>', b, flags=re.S)
    years = re.findall(r'\b(20\d\d)\b', yrs.group(0)) if yrs else []
    story = ''
    m = re.search(r'<h2[^>]*>\s*La storia di.*?</h2>(.*?)(?:<h2[^>]*>\s*I marchi di|<h2[^>]*>\s*Dove si trova)', b, flags=re.S)
    if m:
        ps = [txt(p) for p in re.findall(r'<p[^>]*>(.*?)</p>', m.group(1), flags=re.S)]
        ps = [p for p in ps if p]
        if not ps:
            t = txt(m.group(1)); ps = [t] if t else []
        story = ps
    brands = []
    m = re.search(r'<h2[^>]*>\s*I marchi di.*?</h2>(.*?)(?:<h2[^>]*>\s*Dove si trova|$)', b, flags=re.S)
    if m:
        for blk in re.split(r'data-widget_type="image.default"', m.group(1))[1:]:
            img = re.search(r'<img[^>]+src="([^"]+)"', blk)
            nm = re.search(r'<h2[^>]*>(.*?)</h2>', blk, flags=re.S)
            co = re.search(r'<h4[^>]*>(.*?)</h4>', blk, flags=re.S)
            brands.append({'name': txt(nm.group(1)) if nm else '', 'company': txt(co.group(1)) if co else '', 'img': img.group(1) if img else None})
    city = addr = None
    m = re.search(r'<h2[^>]*>\s*Dove si trova.*?</h2>(.*?)(?:<iframe|</section>)', b, flags=re.S)
    if m:
        items = [txt(x) for x in re.findall(r'<li[^>]*>(.*?)</li>', m.group(1), flags=re.S)]
        items = [x for x in items if x]
        if items: city = items[0]
        if len(items) > 1: addr = items[1]
    out[e['slug']] = {'tel': tel.group(1).strip() if tel else None, 'web': web, 'social': social, 'years': years,
                      'story': story, 'brands': brands, 'city': city, 'addr': addr}
json.dump(out, open(f'{base}/details.json', 'w'), ensure_ascii=False, indent=1)
from collections import Counter
print(len(out), 'story', sum(1 for v in out.values() if v['story']), 'brands', sum(len(v['brands']) for v in out.values()),
      'tel', sum(1 for v in out.values() if v['tel']), 'web', sum(1 for v in out.values() if v['web']),
      'addr', sum(1 for v in out.values() if v['addr']), 'social', sum(1 for v in out.values() if v['social']))
print(json.dumps(out['lakshmi'], ensure_ascii=False)[:800])
