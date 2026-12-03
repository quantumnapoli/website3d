# Genera sites/aestetica/data.js dal catalogo ufficiale 2026 (ex26_logos.json) e copia i loghi.
import json, sys, os, shutil, re
from PIL import Image
base, site = sys.argv[1], sys.argv[2]
ex = json.load(open(f'{base}/ex26_logos.json'))
PADS = {'1', '2', '3', '3B'}
out = []
for e in ex:
    pad, stand = (e.get('pad') or '').upper(), e.get('stand') or ''
    if pad not in PADS and stand.upper() in PADS:  # campi invertiti nella scheda
        pad, stand = stand.upper(), pad
    logo = None
    if e.get('logo'):
        src = f"{base}/logos/{os.path.basename(e['logo'])}"
        if os.path.exists(src):
            shutil.copy(src, f"{site}/media/espositori/{os.path.basename(src)}")
            logo = e['logo']
            im = Image.open(src).convert('RGBA'); a = im.getchannel('A')
            e['boxed'] = sum(1 for v in a.getdata() if v > 128) / (im.width * im.height) > 0.8
    name = re.sub(r'\s+', ' ', e['name']).strip()
    if name.lower().startswith('flama'):  # nella scheda il primo file è una foto: si usa il logo ufficiale
        logo, e['boxed'] = 'media/partner/flama-beauty-tek.webp', False
        stale = f"{site}/media/espositori/{os.path.basename(e.get('logo') or '')}"
        if os.path.isfile(stale): os.remove(stale)
    out.append({'name': name, 'pad': pad or None, 'stand': stand or None, 'link': e['link'], 'logo': logo,
                'boxed': bool(e.get('boxed'))})
out.sort(key=lambda r: r['name'].lower())
js = """// Dati della homepage, generati dal catalogo espositori ufficiale 2026 (aestetica.it/catalogo-espositori-2026).
// Loghi: media/espositori/ (dalle schede ufficiali); sponsor e partner: media/partner/.
(function () {
  const exhibitors = %s;

  // orbita di sponsor e partner: anello interno = sponsor, anello esterno = partner e collaborazioni
  const orbit = [
    { ring: 'inner', tier: 'Gold sponsor', name: 'SumUp', logo: 'media/partner/sumup.webp' },
    { ring: 'inner', tier: 'Silver sponsor', name: 'Flama Beauty Tek', logo: 'media/partner/flama-beauty-tek.webp' },
    { ring: 'inner', tier: 'Gold sponsor · Milano', name: 'Cofidis', logo: 'media/partner/cofidis.webp', dark: true },
    { ring: 'outer', tier: 'Partner tecnico', name: 'Brand Salad Studio', logo: 'media/partner/brand-salad-studio.webp' },
    { ring: 'outer', tier: 'Partner tecnico', name: 'TicketOne', logo: 'media/partner/ticketone.webp' },
    { ring: 'outer', tier: 'Partner tecnico', name: 'Radio Marte', logo: 'media/partner/radio-marte.webp' },
    { ring: 'outer', tier: 'In collaborazione con', name: 'MAECI · ITA · Opportunitaly', logo: 'media/partner/maeci-ita-opportunitaly.webp', wide: true },
    { ring: 'outer', tier: 'Partner tecnico', name: 'NapoliToday', logo: 'media/partner/napolitoday.webp' },
    { ring: 'outer', tier: 'Partner tecnico', name: 'Exelius Company', logo: 'media/partner/exelius-company.webp' },
    { ring: 'outer', tier: 'Partner tecnico · Milano', name: 'Casartigiani', logo: 'media/partner/casartigiani.webp' },
    { ring: 'outer', tier: 'Partner tecnico', name: 'Mabella', logo: 'media/partner/mabella.webp' },
    { ring: 'outer', tier: 'Dal 2027, al fianco di', name: 'BolognaFiere Cosmoprof', logo: 'media/partner/cosmoprof.webp' },
    { ring: 'outer', tier: 'Partner tecnico · Milano', name: 'Lotus', logo: 'media/partner/lotus.webp' },
    { ring: 'outer', tier: 'Partner tecnico · Milano', name: 'Milano Beauty Week', logo: 'media/partner/mbw.webp' },
    { ring: 'outer', tier: 'Partner tecnico · Milano', name: 'MilanoToday', logo: 'media/partner/milanotoday.webp' },
    { ring: 'outer', tier: 'Partner tecnico · Milano', name: 'Olfactory Industry', logo: 'media/partner/olfactory-industry.webp' },
  ];

  window.AESTETICA = { exhibitors, orbit };
})();
""" % json.dumps(out, ensure_ascii=False, indent=0).replace('\n', '\n    ')
open(f'{site}/data.js', 'w').write(js)
print(len(out), 'espositori,', sum(1 for r in out if r['logo']), 'con logo')
from collections import Counter
print(Counter(r['pad'] for r in out))
