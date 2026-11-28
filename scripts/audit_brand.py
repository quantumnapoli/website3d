#!/usr/bin/env python3
"""Audit di un sito ufficiale: identità visiva e contenuti verificabili.

Uso: python3 -I scripts/audit_brand.py <slug> <url> [pagine extra...]
Output: raw/<slug>/audit.json, raw/<slug>/audit.md, raw/<slug>/ref/* (logo e foto ufficiali, solo riferimento)
raw/ è in .gitignore: il materiale ufficiale non viene pubblicato.
"""
import json, re, sys, os, collections, hashlib
from urllib.parse import urljoin, urlparse
import requests
from bs4 import BeautifulSoup

UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36',
      'Accept-Language': 'it-IT,it;q=0.9,en;q=0.6'}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HEX = re.compile(r'#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b')
RGB = re.compile(r'rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)')
SOCIAL = ('instagram.com', 'facebook.com', 'tiktok.com', 'youtube.com', 'linkedin.com', 'x.com', 'twitter.com', 'tripadvisor', 'deliveroo', 'glovo', 'justeat', 'ubereats')


import time
SESSION = requests.Session()


def get(url, **kw):
    if url.startswith('//'):
        url = 'https:' + url
    if url.startswith('http://'):
        url = 'https://' + url[7:]
    for attempt in range(3):
        try:
            r = SESSION.get(url, headers=UA, timeout=25, **kw)
            time.sleep(0.4)
            return r
        except Exception as e:
            err = e
            time.sleep(2 + attempt * 3)
    print('  ! fetch fail', url, str(err)[:120])
    return None


def norm_hex(h):
    h = h.lower()
    if len(h) == 4:
        h = '#' + ''.join(c * 2 for c in h[1:])
    return h


def main():
    slug, url = sys.argv[1], sys.argv[2]
    extra = sys.argv[3:]
    out = os.path.join(ROOT, 'raw', slug)
    refd = os.path.join(out, 'ref')
    os.makedirs(refd, exist_ok=True)
    pages = [url] + [urljoin(url, p) for p in extra]
    data = {'slug': slug, 'url': url, 'pages': [], 'title': '', 'description': '', 'og_image': '',
            'fonts': collections.Counter(), 'google_fonts': set(), 'font_files': set(), 'colors': collections.Counter(),
            'logos': [], 'images': [], 'socials': set(), 'nav': [], 'headings': [], 'texts': [], 'platform': '', 'links': set()}
    css_seen = set()
    for i, p in enumerate(pages):
        r = get(p)
        if not r or r.status_code >= 400:
            data['pages'].append({'url': p, 'status': r.status_code if r else None})
            continue
        data['pages'].append({'url': r.url, 'status': r.status_code})
        html = r.text
        soup = BeautifulSoup(html, 'lxml')
        if i == 0:
            data['title'] = (soup.title.string or '').strip() if soup.title else ''
            m = soup.find('meta', attrs={'name': 'description'}) or soup.find('meta', attrs={'property': 'og:description'})
            data['description'] = m.get('content', '').strip() if m else ''
            og = soup.find('meta', attrs={'property': 'og:image'})
            data['og_image'] = og.get('content', '') if og else ''
            gen = soup.find('meta', attrs={'name': 'generator'})
            plat = gen.get('content', '') if gen else ''
            for k in ('wp-content', 'wix', 'shopify', 'squarespace', 'webflow', 'framer'):
                if k in html.lower():
                    plat = plat or k
            data['platform'] = plat
            for a in soup.select('nav a, header a'):
                t = a.get_text(' ', strip=True)
                if t and len(t) < 40:
                    data['nav'].append({'text': t, 'href': urljoin(r.url, a.get('href', ''))})
        for h in soup.find_all(['h1', 'h2', 'h3']):
            t = h.get_text(' ', strip=True)
            if t and t not in data['headings']:
                data['headings'].append(t)
        for el in soup.find_all(['p', 'li']):
            t = el.get_text(' ', strip=True)
            if 25 < len(t) < 600 and t not in data['texts']:
                data['texts'].append(t)
        for a in soup.find_all('a', href=True):
            href = a['href']
            if any(s in href for s in SOCIAL):
                data['socials'].add(href.split('?')[0])
            full = urljoin(r.url, href)
            if urlparse(full).netloc == urlparse(r.url).netloc:
                data['links'].add(full.split('#')[0])
        # logo
        for img in soup.find_all('img'):
            src = img.get('src') or img.get('data-src') or img.get('data-lazy-src') or ''
            srcset = img.get('srcset') or img.get('data-srcset') or ''
            if srcset:
                cands = [s.strip().split(' ')[0] for s in srcset.split(',') if s.strip()]
                if cands:
                    src = cands[-1]
            if not src or src.startswith('data:'):
                continue
            full = urljoin(r.url, src)
            meta = ' '.join([img.get('alt', ''), ' '.join(img.get('class', [])), img.get('id', ''), src]).lower()
            item = {'src': full, 'alt': img.get('alt', '')}
            if 'logo' in meta:
                if full not in [l['src'] for l in data['logos']]:
                    data['logos'].append(item)
            elif full not in [x['src'] for x in data['images']]:
                data['images'].append(item)
        for svg in soup.find_all('svg'):
            meta = ' '.join(svg.get('class', []) + [svg.get('id', '') or '', svg.get('aria-label', '') or '']).lower()
            if 'logo' in meta or (svg.parent and 'logo' in ' '.join(svg.parent.get('class', [])).lower()):
                fn = os.path.join(refd, f'logo-inline-{len(data["logos"])}.svg')
                open(fn, 'w').write(str(svg))
                data['logos'].append({'src': 'inline-svg', 'file': fn})
        # background images inline
        for m in re.finditer(r'url\((["\']?)([^)"\']+\.(?:jpe?g|png|webp|avif))\1\)', html, re.I):
            full = urljoin(r.url, m.group(2))
            if full not in [x['src'] for x in data['images']]:
                data['images'].append({'src': full, 'alt': '(background)'})
        # css
        css_texts = [s.get_text() for s in soup.find_all('style')]
        for l in soup.find_all('link', rel=True):
            rel = ' '.join(l.get('rel'))
            href = l.get('href', '')
            if 'fonts.googleapis' in href:
                data['google_fonts'].add(href)
            if 'stylesheet' in rel and href and href not in css_seen and len(css_seen) < 25:
                css_seen.add(href)
                cr = get(urljoin(r.url, href))
                if cr and cr.ok:
                    css_texts.append(cr.text)
        for t in [html] + css_texts:
            for f in re.findall(r'font-family\s*:\s*([^;}{]+)', t):
                f = f.strip().strip('"\'').split(',')[0].strip().strip('"\'')
                if f and not f.startswith('var(') and 'inherit' not in f and len(f) < 50:
                    data['fonts'][f] += 1
            for ff in re.findall(r'url\(([^)]+\.(?:woff2?|ttf|otf))', t):
                data['font_files'].add(ff.strip('"\'').split('/')[-1])
            for m in re.findall(r'fonts\.googleapis\.com/css2?\?family=([^"\'&)]+)', t):
                data['google_fonts'].add(m)
            for h in HEX.findall(t):
                data['colors'][norm_hex(h)] += 1
            for m in RGB.findall(t):
                data['colors']['#%02x%02x%02x' % tuple(int(x) for x in m)] += 1
    # download logo + immagini principali (riferimento, non pubblicate)
    downloaded = []
    def dl(src, prefix):
        if src == 'inline-svg':
            return None
        rr = get(src)
        if not rr or not rr.ok or len(rr.content) < 1500:
            return None
        ext = os.path.splitext(urlparse(src).path)[1][:5] or '.jpg'
        fn = os.path.join(refd, f'{prefix}-{hashlib.md5(src.encode()).hexdigest()[:8]}{ext}')
        open(fn, 'wb').write(rr.content)
        return fn
    for l in data['logos'][:6]:
        f = dl(l['src'], 'logo')
        if f:
            l['file'] = f
    if data['og_image']:
        dl(urljoin(url, data['og_image']), 'og')
    n = 0
    for im in data['images']:
        if n >= 24:
            break
        if re.search(r'(icon|sprite|pixel|placeholder|spinner|flag|payment|1x1)', im['src'], re.I):
            continue
        f = dl(im['src'], 'img')
        if f:
            im['file'] = f
            n += 1
    res = dict(data)
    res['fonts'] = data['fonts'].most_common(15)
    res['colors'] = [c for c in data['colors'].most_common(30)]
    for k in ('google_fonts', 'font_files', 'socials', 'links'):
        res[k] = sorted(data[k])
    res['texts'] = data['texts'][:60]
    json.dump(res, open(os.path.join(out, 'audit.json'), 'w'), indent=2, ensure_ascii=False)
    # sommario leggibile
    md = [f"# Audit {slug}", f"URL: {url}", f"Pagine: {res['pages']}", f"Titolo: {res['title']}", f"Descrizione: {res['description']}",
          f"Piattaforma: {res['platform']}", f"Font (freq): {res['fonts'][:10]}", f"Google Fonts: {res['google_fonts'][:6]}",
          f"File font: {res['font_files'][:10]}", f"Colori (freq): {res['colors'][:16]}",
          f"Loghi: {[l.get('file', l['src']) for l in res['logos']]}", f"Social: {res['socials']}",
          f"Nav: {[n['text'] for n in res['nav']][:20]}", "Headings:", *[f"- {h}" for h in res['headings'][:40]],
          "Testi:", *[f"- {t[:300]}" for t in res['texts'][:30]],
          f"Immagini scaricate: {sum(1 for i in res['images'] if i.get('file'))}/{len(res['images'])}",
          f"Link interni: {res['links'][:40]}"]
    open(os.path.join(out, 'audit.md'), 'w').write('\n'.join(md))
    print('\n'.join(md[:12]))


if __name__ == '__main__':
    main()
