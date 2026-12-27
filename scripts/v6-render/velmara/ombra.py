# strato del giro: schiarisce l'ombra a terra (nero puro semitrasparente) e codifica in WebP
import sys; import numpy as np; from PIL import Image
a=np.asarray(Image.open(sys.argv[1]).convert('RGBA')).astype('f4'); l=a[...,:3].max(2); k=np.clip(1-l/26,0,1)*(a[...,3]<250); a[...,3]*=1-.42*k; Image.fromarray(a.round().astype('u1'),'RGBA').save(sys.argv[2],quality=82,method=5)
