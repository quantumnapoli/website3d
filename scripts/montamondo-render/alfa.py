# toglie il bianco: immagine con trasparenza che sul bianco è identica all'originale
import sys; from PIL import Image; import numpy as np
a=np.clip(np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype('f4')/255/.984,0,1); al=1-a.min(2); al=np.clip(al*1.0,0,1); al2=np.where(al<.012,0,np.clip(al*1.9,0,1)); c=np.where(al2[...,None]>0,(a-(1-al2[...,None]))/np.maximum(al2[...,None],1e-4),1)
Image.fromarray((np.dstack([np.clip(c,0,1),al2])*255+.5).astype('u1'),'RGBA').save(sys.argv[2],quality=int(sys.argv[3]),method=5)
