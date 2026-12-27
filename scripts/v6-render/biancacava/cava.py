import sys,glob
from PIL import Image
W,OUT=sys.argv[1:3]
fs=sorted(glob.glob(f'{W}/fr/*.png'))
fs=fs[2:]  # 60 fotogrammi, l'ultimo e' il primo della ripresa
for i,f in enumerate(fs):
    a=Image.open(f).convert('RGB'); u=i==len(fs)-1
    a.save(f'{OUT}/cava/{i:02d}.webp',quality=84 if u else 60,method=5)
    h=a.height; w=int(h*.8); x=int(a.width*.482-w/2); a.crop((x,0,x+w,h)).save(f'{OUT}/cava-p/{i:02d}.webp',quality=80 if u else 56,method=5)
print(len(fs),a.size,x,w)
