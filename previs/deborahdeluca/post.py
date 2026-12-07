# Post-produzione dell'animatic: titoli flat, logo nel finale, ingresso dal nero, encode H.264.
# Uso: python3 post.py <frames_dir> <logo_png> <out.mp4>
import sys, subprocess, os
from PIL import Image, ImageDraw, ImageFont

FR, LOGO, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
FPS = 24
TMP = os.path.join(FR, 'post')
os.makedirs(TMP, exist_ok=True)
BONE = (232, 230, 224)
RED = (255, 48, 40)
STEEL = (150, 150, 150)
F_TITLE = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf', 34)
F_SUB = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Medium.otf', 20)
F_MONO = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 15)

# (inizio s, fine s, titolo, sottotitolo)
TITLES = [
    (0.9, 4.6, 'Scampia, Napoli', '40°53′59″N  14°14′19″E'),
    (5.2, 8.9, 'DJ & producer', 'Napoli  →  il mondo'),
    (9.5, 13.2, 'Solamente Records', 'Etichetta fondata a Napoli nel 2013'),
    (13.8, 17.4, 'Hard Pop  ·  Hard Pop Vol. 2', 'Album 2024  ·  2025'),
]
logo = Image.open(LOGO).convert('RGBA')

def env(t, a, b, fade=0.45):
    if t < a or t > b: return 0.0
    return max(0.0, min(1.0, (t - a) / fade, (b - t) / fade))

frames = sorted(f for f in os.listdir(FR) if f.startswith('f_') and f.endswith('.png'))
for i, name in enumerate(frames):
    t = i / FPS
    im = Image.open(os.path.join(FR, name)).convert('RGBA')
    W, H = im.size
    ov = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    m = 56
    for a, b, ti, sub in TITLES:
        k = env(t, a, b)
        if k <= 0: continue
        dy = int((1 - k) * 14)
        al = int(255 * k)
        d.rectangle([m, H - m - 92 + dy, m + 10, H - m - 82 + dy], fill=(*RED, al))
        d.text((m, H - m - 70 + dy), ti, font=F_TITLE, fill=(*BONE, al))
        d.text((m, H - m - 26 + dy), sub, font=F_SUB, fill=(*STEEL, al))
    # logo nel finale, piatto, in alto a sinistra: il centro resta al sole rosso dietro la DJ
    k = env(t, 20.0, 99, 0.8)
    if k > 0:
        lw = int(W * 0.26)
        lg = logo.resize((lw, int(logo.height * lw / logo.width)), Image.LANCZOS)
        a_ = lg.split()[3].point(lambda v: int(v * k))
        lg.putalpha(a_)
        ov.alpha_composite(lg, (m, m - 16 + int((1 - k) * 10)))
    d.text((W - m - 300, m - 20), 'PREVIS · NON DEFINITIVO', font=F_MONO, fill=(*STEEL, 200))
    d.text((W - m - 300, m), f'{t:05.2f} s', font=F_MONO, fill=(*STEEL, 200))
    out = Image.alpha_composite(im, ov)
    # ingresso dal nero: si parte da zero
    fade = min(1.0, t / 1.4)
    if fade < 1:
        out = Image.blend(Image.new('RGBA', out.size, (8, 8, 8, 255)), out, fade)
    out.convert('RGB').save(os.path.join(TMP, f'p_{i:04d}.png'))

subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', os.path.join(TMP, 'p_%04d.png'),
                '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', OUT], check=True)
print('ok', OUT, len(frames), 'frames')
