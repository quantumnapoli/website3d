# Unisce render + interfaccia: clip orizzontale e clip verticale con la scheda.
# uso: monta.py <render> <ui> <prefisso> <colori.json>   colori: [[secondi, "#forte", "#tenue"], ...]
import sys, subprocess, json, numpy as np
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFilter
rd, ui, pre, cj = sys.argv[1:5]
W, H = 1920, 1080; CW = 1032; CH = CW * 9 // 16; VX = (1080 - CW) // 2; VY = (1920 - CH) // 2 - 38; SS = 3
mk = Image.new('L', (CW * SS, CH * SS), 0); ImageDraw.Draw(mk).rounded_rectangle((0, 0, CW * SS - 1, CH * SS - 1), 26 * SS, fill=255); mk = mk.resize((CW, CH), Image.LANCZOS)
om = Image.new('L', (1080, 1920), 0); om.paste(mk.point(lambda v: int(v * .42)), (VX, VY + 34)); om = om.filter(ImageFilter.GaussianBlur(38))
yy, xx = np.mgrid[0:1920:8, 0:1080:8].astype('f')
hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], 'f')
TP = [(t, hx(a), hx(b)) for t, a, b in json.load(open(cj))]


def sfondo(s):
    a, b = TP[0][1], TP[0][2]
    for t, a2, b2 in TP[1:]:
        k = min(1, max(0, (s - t) / .7)); k = k * k * (3 - 2 * k); a = a + (a2 - a) * k; b = b + (b2 - b) * k
    im = np.ones(yy.shape + (3,), 'f') * np.array((250, 247, 245), 'f')
    for (x, y, r), c in (((60, 120, 900), a), ((1080, 1840, 950), a), ((1000, 300, 620), b), ((0, 1500, 640), b)):
        w = np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (2 * (r * .42) ** 2))[..., None] * .82; im = im * (1 - w) + c * w
    return Image.fromarray(im.clip(0, 255).astype('uint8')).resize((1080, 1920), Image.BICUBIC)


def fai(f):
    a = Image.open(f'{rd}/{f:04d}.png').convert('RGB').resize((W, H), Image.LANCZOS); u = Image.open(f'{ui}/{f:04d}.png').convert('RGBA').resize((W, H), Image.LANCZOS); a.paste(u, (0, 0), u)
    a = Image.fromarray((np.asarray(a, 'f') + np.random.default_rng(f).normal(0, 1.6, (H, W, 1))).clip(0, 255).astype('uint8'))
    v = sfondo(f / 30); v.paste((30, 10, 30), (0, 0), om); v.paste(a.resize((CW, CH), Image.LANCZOS), (VX, VY), mk)
    v = (np.asarray(v, 'f') + np.random.default_rng(f + 999).normal(0, 1.2, (1920, 1080, 1))).clip(0, 255).astype('uint8')
    return a.tobytes(), v.tobytes()


def tubo(w, h, out):
    return subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', '30', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', out], stdin=subprocess.PIPE)


if __name__ == '__main__':
    o, v = tubo(W, H, pre + '-orizzontale.mp4'), tubo(1080, 1920, pre + '-verticale.mp4')
    with Pool(4) as p:
        for a, b in p.imap(fai, range(150)): o.stdin.write(a); v.stdin.write(b)
    for t in (o, v): t.stdin.close(); t.wait()
