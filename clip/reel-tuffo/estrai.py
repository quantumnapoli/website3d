# Fotogrammi delle clip allungati sopra e sotto (i fondi sono tinte piene): 1920x1640. uso: estrai.py <clip> <uscita>
import sys, os, subprocess, numpy as np
from multiprocessing import Pool
from PIL import Image
C, U = sys.argv[1:3]; P = 280
# Scritte dei siti da coprire (nel reel non ci vogliono testi): (x0, y0, x1, y1) sui 1080, riempite tra la riga sopra e quella sotto
ALTO=[(50,10,520,96),(1740,10,1870,96)]
COPRI={'attimo':ALTO+[(50,950,580,1050),(1560,945,1870,1052)],'flash':ALTO+[(50,960,560,1055),(1590,960,1870,1055)],'stecco':ALTO+[(50,950,560,1050),(1500,945,1870,1052)],
 'lucciola':[(50,34,480,140),(1480,34,1870,86)],'girotondo':ALTO+[(50,905,480,1055),(1590,925,1870,1052)],'ollie':ALTO+[(50,950,560,1050),(1590,945,1870,1052)]}
def copri(a,s,f):
    if not (32<=f<=68 or f>=100 or (s=='lucciola' and f>=28)): return a
    a=a.copy(); r=np.random.default_rng(f+7)
    for x0,y0,x1,y1 in COPRI[s]:
        q=np.arange(y1-y0,dtype='f')[:,None,None]/(y1-y0); t=a[y0-8:y0,x0:x1].astype('f').mean(0); b=a[y1:y1+8,x0:x1].astype('f').mean(0)
        a[y0:y1,x0:x1]=(t*(1-q)+b*q+r.normal(0,1.6,(y1-y0,x1-x0,1))).clip(0,255).astype('uint8')
    return a
def fai(s):
    os.makedirs(f'{U}/{s}', exist_ok=True); n = 1920 * 1080 * 3
    p = subprocess.Popen(['ffmpeg','-v','error','-i',f'{C}/{s}/{s}-orizzontale.mp4','-vf','scale=in_color_matrix=bt709','-f','rawvideo','-pix_fmt','rgb24','-'], stdout=subprocess.PIPE)
    for f in range(150):
        a = np.frombuffer(p.stdout.read(n), np.uint8).reshape(1080, 1920, 3); a = copri(a, s, f); r = np.random.default_rng(f)
        def striscia(z): return (np.repeat(z.astype('f').mean(0)[None], P, 0) + r.normal(0, 1.2, (P, 1920, 1))).clip(0, 255).astype('uint8')
        Image.fromarray(np.concatenate([striscia(a[1:9]), a[1:-1], striscia(a[-9:-1])])).save(f'{U}/{s}/{f:03d}.jpg', quality=92, subsampling=0)
if __name__ == '__main__':
    with Pool(4) as p: p.map(fai, ['attimo','flash','stecco','lucciola','girotondo','ollie'])
