# impacca.py <andature...>: dai PNG pronti ai webp del sito, serie grande e serie telefono
import sys,glob,os
from PIL import Image,ImageDraw
S='/home/user/website3d/sites/criniera/media/'
for d in ('cav','cav-p'): os.makedirs(S+d,exist_ok=True)
for k in sys.argv[1:]:
    t=[0,0]
    for i,f in enumerate(sorted(glob.glob(f'pronti/{k}/*.png'))):
        im=Image.open(f)
        if k=='p' and i==18:  # un paletto della staccionata rimasto fra la zampa e la gola: solo in questo fotogramma
            a=im.getchannel('A'); d=ImageDraw.Draw(a); d.polygon([(1092,393),(1113,383),(1120,558),(1106,552),(1094,528),(1092,470)],fill=0); im.putalpha(a)
        for j,(d,w,q) in enumerate((('cav',1332,80),('cav-p',868,74))):
            o=f'{S}{d}/{k}{i:02d}.webp'; im.resize((w,round(w*800/1480)),Image.LANCZOS).save(o,quality=q,alpha_quality=88,method=4); t[j]+=os.path.getsize(o)
    print(k,i+1,[round(v/1e6,2) for v in t])
