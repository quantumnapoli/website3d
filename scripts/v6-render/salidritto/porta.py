from PIL import Image, ImageFilter, ImageEnhance
import numpy as np
W="/tmp/claude-0/s/628897985262/scratchpad/v6/salidritto";S="/home/user/website3d/sites/salidritto/media/"
im=Image.open(W+"/porta/a.jpg").convert("RGB")
# apertura raddrizzata (angoli misurati sulla foto)
q=im.transform((820,2000),Image.QUAD,(1002,1395,1000,3680,1934,3684,1942,1400),Image.BICUBIC)
a=np.asarray(q).astype(np.float32)
# neutralizza il verde/giallo, contrasto
g=a.mean(2,keepdims=True); a=g*.62+a*.38
a=(a-120)*1.18+122; a[...,2]+=3
q=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); q.save(W+"/shot/q.png")
n=np.asarray(q).astype(float).mean(2)
m=n[900:1100].mean(0); print([int(x) for x in m[370:450:3]])
