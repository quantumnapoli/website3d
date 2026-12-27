import numpy as np, os
from PIL import Image
from scipy import ndimage as nd
M='/home/user/website3d/sites/voltastella/media/'
a=np.asarray(Image.open('wm/ESO_-_Milky_Way.jpg').convert('RGB').resize((4096,2048),Image.LANCZOS)).astype(np.float32)
p=np.pad(a,((30,30),(30,30),(0,0)),mode='wrap')
o=np.stack([nd.percentile_filter(p[...,c],35,size=(8,8)) for c in range(3)],2)      # toglie le stelle singole: le ridisegna il catalogo
o=np.stack([nd.gaussian_filter(o[...,c],.9) for c in range(3)],2)
fondo=np.array([np.percentile(o[...,c],12) for c in range(3)]); print('fondo',fondo,o.max((0,1)))
o=np.clip(o-fondo,0,None); g=o.mean(2,keepdims=True); o=g+(o-g)*1.15; o=o*(255/np.percentile(o,99.95)); o=np.clip(o,0,255)
im=Image.fromarray(o[30:-30,30:-30].astype('uint8')); im.save(M+'vialattea.webp',quality=80,method=6); im.save('via.png'); print(os.path.getsize(M+'vialattea.webp'))
