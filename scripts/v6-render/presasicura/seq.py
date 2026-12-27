from PIL import Image; import os
W='/tmp/claude-0/s/628897985262/scratchpad/v6/presasicura/fr/'; S='/home/user/website3d/sites/presasicura/media/'
def f(i): return Image.open(W+f'{i:04d}.jpg').convert('RGB')
for k in range(80):
    p=S+f'g/{k:02d}.webp'
    if not os.path.exists(p): f(1+round(k*465/79)).resize((1600,900),Image.LANCZOS).save(p,quality=66,method=4)
for k in range(60):
    p=S+f'p/{k:02d}.webp'
    if not os.path.exists(p): im=f(1+round(k*465/59)); im.crop((0,0,1120,1080)).resize((860,830),Image.LANCZOS).save(p,quality=62,method=4)
