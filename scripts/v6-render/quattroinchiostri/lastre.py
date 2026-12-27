# Dalle foto alle quattro lastre: separazione in ciano, magenta, giallo e nero (modello a retino, luce lineare).
# Uso: python3 -I lastre.py <cartella foto> <cartella uscita> <ttf>
import sys, numpy as np
from PIL import Image, ImageFilter, ImageDraw, ImageFont
Image.MAX_IMAGE_PIXELS = None
F, U, TTF = sys.argv[1:4]
T = np.array([[0.0, .38, .78], [.80, .0, .20], [1.0, .84, .0], [.012, .012, .012]])  # trasmittanza lineare dei quattro inchiostri
lin = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.clip(v, 1e-9, None) ** (1 / 2.4) - .055)

def separa(im, nero=.9):
    s = np.asarray(im.convert('RGB'), float) / 255
    R = lin(s); k = np.clip((1 - s.max(2) - .12) / .88, 0, 1) ** 1.25 * nero
    a = [np.zeros(k.shape) for _ in range(3)]; fk = 1 - k * (1 - T[3, 0])
    for _ in range(14):
        for i in range(3):  # ogni inchiostro risponde del proprio canale
            altri = fk.copy()
            for j in range(3):
                if j != i: altri *= 1 - a[j] * (1 - T[j, i])
            a[i] = np.clip((1 - R[..., i] / np.maximum(altri, 1e-4)) / (1 - T[i, i]), 0, 1)
    return a + [k]

def stampa(l):
    o = np.ones(l[0].shape + (3,))
    for i in range(4): o *= 1 - l[i][..., None] * (1 - T[i])
    return Image.fromarray((np.clip(srgb(o), 0, 1) * 255).astype('uint8'))

def salva(l, nome, q=82):
    for n, p in zip('cmyk', l): Image.fromarray((np.clip(p, 0, 1) * 255).round().astype('uint8')).save(f'{U}/{nome}-{n}.webp', quality=q, method=6)

# ara in volo
a = Image.open(f'{F}/ara/ara.jpg').convert('RGB'); u = a.width / 900
def pulita(im):  # il fondo bianco dello studio resta carta: nessun punto
    s = np.asarray(im, float) / 255; m = s.min(2); f = np.clip((.985 - m) / .05, 0, 1)[..., None]
    return Image.fromarray(((1 - (1 - s) * f) * 255).round().astype('uint8'))
v = pulita(a.crop((int(55 * u), int(45 * u), int(815 * u), int(590 * u))).resize((1800, int(1800 * 545 / 760)), Image.LANCZOS))
l = separa(v); salva(l, 'ara'); stampa(l).save(f'{U}/ara-prova.png'); print('ara', v.size)
t = pulita(a.crop((int(372 * u), int(158 * u), int(692 * u), int(398 * u))).resize((1500, 1125), Image.LANCZOS))
l = separa(t); salva(l, 'testa'); stampa(l).save(f'{U}/testa-prova.png'); print('testa', t.size)

# manifesto: camaleonte con lo sfondo prolungato verso l'alto e il testo nella lastra del nero
c = Image.open(f'{F}/cam/cam.jpg').convert('RGB'); x0, x1, su = 1250, 3631, 560
p = c.crop((x0, 0, x1, c.height)); H = c.height + su
su_im = p.crop((0, 0, p.width, su)).transpose(Image.FLIP_TOP_BOTTOM).filter(ImageFilter.GaussianBlur(60))
g = Image.new('RGB', (p.width, H)); g.paste(p, (0, su)); g.paste(su_im, (0, 0))
sf = g.filter(ImageFilter.GaussianBlur(60)); m = Image.linear_gradient('L').resize((p.width, 240)).transpose(Image.FLIP_TOP_BOTTOM); g.paste(sf.crop((0, su, p.width, su + 240)), (0, su), m)
g = g.resize((1300, round(1300 * H / p.width)), Image.LANCZOS); W, H = g.size
l = separa(g); stampa(l).save(f'{U}/camaleonte-foto.png')
tx = Image.new('L', (W, H), 0); d = ImageDraw.Draw(tx)
def font(px, w):
    f = ImageFont.truetype(TTF, px)
    try: f.set_variation_by_axes([w, 100] if len(f.get_variation_axes()) > 1 else [w])
    except OSError: pass
    return f
d.text((62, 40), 'Cambiare', font=font(212, 600), fill=255); d.text((62, 238), 'colore', font=font(212, 600), fill=255)
d.text((820, 292), 'Mostra di fotografia\nnaturalistica\nSala civica, ingresso libero', font=font(33, 500), fill=255, spacing=9)
k = np.asarray(tx, float) / 255; l = [np.where(k > 0, q * (1 - k), q) if i < 3 else np.maximum(q, k) for i, q in enumerate(l)]
salva(l, 'manifesto'); stampa(l).save(f'{U}/manifesto-prova.png'); print('manifesto', W, H)

# strada
w = Image.open(f'{F}/muro/muro.jpg').convert('RGB').resize((2400, 1600), Image.LANCZOS); w.save(f'{U}/muro.webp', quality=74, method=6)
