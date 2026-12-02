#!/usr/bin/env python3
"""Converte un estratto OpenStreetMap (.osm XML, API 0.6 /map) nell'esterno dello stadio per stadio-maradona.

Uso: python3 scripts/osm-city.py <file.osm> sites/stadio-maradona/media/city.json

Coordinate di uscita: quelle della scena (metri), origine al centro del campo di calcio (way OSM 71450118),
asse x lungo il campo verso sud-sudest (Curva B), asse z = x ruotato di 90° in senso orario visto dall'alto (lato
tribune, verso ovest). L'abbinamento curve/punti cardinali è una stima [S] documentata nel README del sito.
Dati © OpenStreetMap contributors, licenza ODbL.
"""
import sys, json, math, hashlib
import xml.etree.ElementTree as ET

src, out = sys.argv[1], sys.argv[2]
root = ET.parse(src).getroot()
N = {n.get('id'): (float(n.get('lat')), float(n.get('lon'))) for n in root.iter('node')}
NT = {n.get('id'): {t.get('k'): t.get('v') for t in n.iter('tag')} for n in root.iter('node')}
W, WT = {}, {}
for w in root.iter('way'):
    W[w.get('id')] = [nd.get('ref') for nd in w.iter('nd')]
    WT[w.get('id')] = {t.get('k'): t.get('v') for t in w.iter('tag')}

PITCH = '71450118'
lat0 = sum(N[i][0] for i in W[PITCH][:-1]) / (len(W[PITCH]) - 1)
lon0 = sum(N[i][1] for i in W[PITCH][:-1]) / (len(W[PITCH]) - 1)
KX = 111320 * math.cos(math.radians(lat0)); KY = 110574
def en(i):
    la, lo = N[i]; return ((lo - lon0) * KX, (la - lat0) * KY)
# asse lungo del campo: lato più lungo del rettangolo, orientato verso sud
pp = [en(i) for i in W[PITCH][:-1]]
best = max(((pp[k], pp[(k + 1) % len(pp)]) for k in range(len(pp))), key=lambda s: math.dist(*s))
ax = (best[1][0] - best[0][0], best[1][1] - best[0][1]); L = math.hypot(*ax); ax = (ax[0] / L, ax[1] / L)
if ax[1] > 0: ax = (-ax[0], -ax[1])           # punta verso sud
az = (ax[1], -ax[0])                           # rotazione oraria di 90°: ovest
def sc(i):
    e, n = en(i); return (round(e * ax[0] + n * ax[1], 1), round(e * az[0] + n * az[1], 1))
bearing = (math.degrees(math.atan2(ax[0], ax[1])) + 360) % 360

R = 1150  # raggio di ritaglio
def inside(p): return abs(p[0]) < R and abs(p[1]) < R
def flat(pts): return [c for p in pts for c in p]
def h01(s, salt=''):
    return int(hashlib.md5((s + salt).encode()).hexdigest()[:8], 16) / 0xFFFFFFFF

# superellisse della facciata dello stadio della scena (a=94+40.6, b=52+40.6 circa): fuori tutto ciò che vi cade dentro
def in_stadium(p, pad=8):
    a, b, n = 94 + 40.6 + pad, 52 + 40.6 + pad, 2.4
    return (abs(p[0]) / a) ** n + (abs(p[1]) / b) ** n < 1

def area(pts):
    s = 0
    for k in range(len(pts)):
        x1, y1 = pts[k]; x2, y2 = pts[(k + 1) % len(pts)]; s += x1 * y2 - x2 * y1
    return s / 2

def join_rings(ways):
    """unisce le way di un multipoligono in anelli chiusi"""
    segs = [list(W[w]) for w in ways if w in W and all(i in N for i in W[w])]
    rings = []
    while segs:
        cur = segs.pop(0)
        changed = True
        while cur[0] != cur[-1] and changed:
            changed = False
            for k, s in enumerate(segs):
                if s[0] == cur[-1]: cur += s[1:]
                elif s[-1] == cur[-1]: cur += s[::-1][1:]
                elif s[-1] == cur[0]: cur = s + cur[1:]
                elif s[0] == cur[0]: cur = s[::-1] + cur[1:]
                else: continue
                segs.pop(k); changed = True; break
        if cur[0] == cur[-1] and len(cur) > 3: rings.append(cur)
    return rings

# ---------------- edifici: altezza da height / building:levels, altrimenti stima per tipo [S]
def bheight(wid, t, a):
    if 'height' in t:
        try: return float(t['height'].replace('m', '').strip())
        except ValueError: pass
    if 'building:levels' in t:
        try: return float(t['building:levels']) * 3.2 + 1
        except ValueError: pass
    k = t.get('building', 'yes'); r = h01(wid)
    name = t.get('name', '')
    if 'Torre delle Nazioni' in name: return 40
    if k in ('apartments',): return 18 + r * 15
    if k in ('residential', 'house'): return 14 + r * 12
    if k in ('roof', 'carport'): return -4  # tettoia: solo la copertura a 4 m
    if k in ('garages', 'garage', 'shed', 'kiosk', 'service', 'hut'): return 3 + r
    if k in ('church', 'cathedral', 'chapel'): return 15 + r * 6
    if k in ('school', 'kindergarten'): return 12 + r * 6
    if k in ('university', 'office', 'commercial', 'public', 'hotel', 'hospital'): return 16 + r * 10
    if k in ('warehouse', 'industrial', 'manufacture', 'retail', 'supermarket'): return 7 + r * 4
    if k in ('train_station', 'transportation'): return 8
    if k in ('collapsed', 'ruins', 'construction'): return 2
    if k == 'grandstand': return 6
    # building=yes: dipende dall'impronta
    if a < 60: return 3.5 + r * 2
    if a < 250: return 7 + r * 8
    if a < 1500: return 12 + r * 12
    return 10 + r * 10

KIND = {'apartments': 0, 'residential': 0, 'house': 0, 'church': 1, 'cathedral': 1, 'chapel': 1,
        'school': 2, 'university': 2, 'kindergarten': 2, 'office': 3, 'commercial': 3, 'public': 3, 'hotel': 3,
        'warehouse': 4, 'industrial': 4, 'manufacture': 4, 'retail': 4, 'garages': 4, 'roof': 5, 'train_station': 3}
buildings = []
def add_building(key, ring_ids, t):
    pts = [sc(i) for i in ring_ids[:-1] if i in N]
    if len(pts) < 3 or not all(inside(p) for p in pts): return
    c = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
    if in_stadium(c): return
    a = area(pts)
    if a < 0: pts = pts[::-1]
    a = abs(a)
    if a < 8: return
    h = bheight(key, t, a)
    buildings.append([KIND.get(t.get('building', 'yes'), 6), round(h, 1), flat(pts)])

for wid, t in WT.items():
    if 'building' in t and W[wid][0] == W[wid][-1]: add_building(wid, W[wid], t)
for r in root.iter('relation'):
    t = {x.get('k'): x.get('v') for x in r.iter('tag')}
    if 'building' in t and t.get('type') == 'multipolygon':
        outer = [m.get('ref') for m in r.iter('member') if m.get('type') == 'way' and m.get('role') == 'outer']
        for ring in join_rings(outer): add_building('r' + r.get('id') + ring[0], ring, t)

# ---------------- strade (no gallerie), larghezze in metri [S]
WIDTH = {'motorway': 14, 'trunk': 13, 'primary': 13, 'secondary': 11, 'tertiary': 9, 'motorway_link': 7, 'primary_link': 7,
         'secondary_link': 7, 'tertiary_link': 6, 'residential': 7, 'unclassified': 7, 'living_street': 6, 'service': 4.5,
         'pedestrian': 6, 'footway': 2.4, 'cycleway': 2.5, 'path': 2, 'steps': 2.4, 'track': 3}
roads = []
for wid, t in WT.items():
    hw = t.get('highway')
    if hw not in WIDTH or t.get('tunnel') in ('yes', 'building_passage') or t.get('area') == 'yes': continue
    if t.get('layer', '0').startswith('-'): continue
    ids = [i for i in W[wid] if i in N]
    pts = [sc(i) for i in ids]
    if not any(inside(p) for p in pts) or len(pts) < 2: continue
    if all(in_stadium(p, -2) for p in pts): continue
    w = WIDTH[hw]
    try:
        if 'lanes' in t and hw in ('primary', 'secondary', 'tertiary', 'motorway', 'trunk'): w = max(w * 0.6, float(t['lanes']) * 3.3)
    except ValueError: pass
    major = 2 if hw in ('motorway', 'trunk', 'primary', 'secondary') else 1 if hw in ('tertiary', 'residential', 'unclassified', 'motorway_link', 'secondary_link', 'primary_link', 'tertiary_link') else 0
    bridge = 1 if t.get('bridge') == 'yes' or t.get('layer', '0') in ('1', '2') else 0
    oneway = 1 if t.get('oneway') == 'yes' or hw in ('motorway', 'motorway_link') else 0
    roads.append([major, w, bridge, oneway, flat(pts)])

# ---------------- ferrovie in superficie
rails = []
for wid, t in WT.items():
    if t.get('railway') in ('rail', 'light_rail', 'narrow_gauge', 'subway') and t.get('tunnel') != 'yes' and not t.get('layer', '0').startswith('-'):
        if t.get('railway') == 'subway' and t.get('tunnel') is None and t.get('level') is None and t.get('layer') is None:
            pass
        pts = [sc(i) for i in W[wid] if i in N]
        if len(pts) >= 2 and any(inside(p) for p in pts): rails.append(flat(pts))

# ---------------- aree al suolo
def area_kind(t):
    if t.get('leisure') in ('park', 'garden', 'playground', 'dog_park'): return 'park'
    if t.get('landuse') in ('grass', 'meadow', 'farmland', 'village_green', 'recreation_ground', 'orchard', 'allotments') or t.get('natural') in ('scrub', 'grassland', 'heath') or t.get('leisure') == 'recreation_ground': return 'grass'
    if t.get('natural') == 'wood' or t.get('landuse') == 'forest': return 'wood'
    if t.get('leisure') == 'pitch': return 'pitch'
    if t.get('leisure') in ('sports_centre', 'track'): return 'sport'
    if t.get('amenity') in ('parking',) and t.get('parking') not in ('underground', 'multi-storey'): return 'parking'
    if t.get('natural') == 'water' or t.get('leisure') == 'swimming_pool' or t.get('water'): return 'water'
    if (t.get('highway') in ('pedestrian', 'footway') and t.get('area') == 'yes') or t.get('place') == 'square' or t.get('area:highway') == 'pedestrian': return 'plaza'
    if t.get('landuse') == 'railway': return 'railway'
    if t.get('landuse') == 'construction': return 'construction'
    if t.get('leisure') == 'stadium': return 'stadium'
    if t.get('amenity') in ('school', 'university', 'college', 'kindergarten'): return 'campus'
    return None
areas = []
def add_area(kind, ring):
    pts = [sc(i) for i in ring[:-1] if i in N]
    if len(pts) < 3 or not any(inside(p) for p in pts): return
    if kind == 'pitch' and all(in_stadium(p, 2) for p in pts): return
    areas.append([kind, flat(pts)])
for wid, t in WT.items():
    k = area_kind(t)
    if k and W[wid][0] == W[wid][-1]: add_area(k, W[wid])
for r in root.iter('relation'):
    t = {x.get('k'): x.get('v') for x in r.iter('tag')}
    k = area_kind(t)
    if k and t.get('type') == 'multipolygon':
        outer = [m.get('ref') for m in r.iter('member') if m.get('type') == 'way' and m.get('role') == 'outer']
        for ring in join_rings(outer): add_area(k, ring)
# ordine di disegno: grandi prima
ORDER = {'campus': 0, 'stadium': 1, 'construction': 1, 'railway': 1, 'grass': 2, 'park': 2, 'wood': 3, 'sport': 3, 'parking': 4, 'plaza': 4, 'pitch': 5, 'water': 6}
areas.sort(key=lambda a: ORDER[a[0]])

# ---------------- alberi: nodi natural=tree e filari tree_row (un albero ogni 9 m) [posizione dei filari V, passo S]
trees = []
for i, t in NT.items():
    if t.get('natural') == 'tree':
        p = sc(i)
        if inside(p) and not in_stadium(p, 0): trees += p
for wid, t in WT.items():
    if t.get('natural') == 'tree_row':
        pts = [sc(i) for i in W[wid] if i in N]
        for k in range(len(pts) - 1):
            (x1, z1), (x2, z2) = pts[k], pts[k + 1]
            d = math.hypot(x2 - x1, z2 - z1); n = max(1, int(d / 9))
            for j in range(n):
                p = (round(x1 + (x2 - x1) * j / n, 1), round(z1 + (z2 - z1) * j / n, 1))
                if inside(p) and not in_stadium(p, 0): trees += p

# ---------------- luoghi con nome (etichette)
labels = []
WANT = {'Mostra d\'Oltremare': None}
def add_label(name, p, kind):
    if inside(p): labels.append([name, p[0], p[1], kind])
for i, t in NT.items():
    if t.get('railway') == 'station' and t.get('name'): add_label(t['name'], sc(i), 'station')
    if t.get('historic') == 'monument' and t.get('name'): add_label(t['name'], sc(i), 'monument')
def centroid(ids):
    pts = [sc(i) for i in ids if i in N]; return (round(sum(p[0] for p in pts) / len(pts), 1), round(sum(p[1] for p in pts) / len(pts), 1))
for wid, t in WT.items():
    nm = t.get('name', '')
    if nm in ('Torre delle Nazioni', 'Arena Flegrea', 'Teatro Mediterraneo', 'Palacongressi Mostra d\'Oltremare', 'Antico Gasometro di Fuorigrotta', 'Politecnico', 'RAI - Centro Produzione di Napoli', 'Piazzale Vincenzo Tecchio', 'Teatro Troisi', 'Colonnato Nord'):
        if nm == 'Piazzale Vincenzo Tecchio' and t.get('highway') != 'pedestrian': continue
        add_label(nm, centroid(W[wid]), 'place')
# dedup per nome
seen = set(); labels = [l for l in labels if not (l[0] in seen or seen.add(l[0]))]

# Mostra d'Oltremare: area del parco più grande (relazione 3020755)
data = {
    'meta': {
        'source': 'OpenStreetMap, API 0.6 /map, bbox 14.1845,40.8215,14.2020,40.8345',
        'license': 'ODbL — © OpenStreetMap contributors',
        'origin': [round(lat0, 7), round(lon0, 7)], 'xBearingDeg': round(bearing, 2),
        'note': 'x verso Curva B (sud-sudest), z verso il lato tribune (ovest-sudovest). Altezze degli edifici stimate [S] salvo tag height/levels.',
    },
    'b': buildings, 'r': roads, 'rail': rails, 'a': areas, 't': trees, 'l': labels,
}
with open(out, 'w') as f: json.dump(data, f, separators=(',', ':'))
print('edifici', len(buildings), 'strade', len(roads), 'binari', len(rails), 'aree', len(areas), 'alberi', len(trees) // 2, 'etichette', len(labels), 'bearing x', round(bearing, 1))
