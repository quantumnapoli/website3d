# quattro stagioni dello stesso albero (foto Envato con licenza): allinea i tronchi, allunga il prato verso chi guarda
from PIL import Image; import numpy as np, sys
Image.MAX_IMAGE_PIXELS=None; im=Image.open(sys.argv[1]).convert('RGB'); out=sys.argv[2]; k=5
Q=dict(primavera=(0,0,305,408),estate=(605,0,293,402),autunno=(0,505,305,911-505),inverno=(605,505,295,897-505))
for n,(x,y,tx,ty) in Q.items():
    q=im.crop((x*k,y*k,(x+595)*k,(y+494)*k)); 
    if n=='primavera': tx,ty=305,408
    # finestra comune: 520 di larghezza attorno al tronco, 340 sopra, 84 sotto
    L=min(tx,595-tx); L=288; x0,x1=tx-L,tx+L; x0=max(0,x0); x1=min(595,x1); x0=tx-min(tx-x0,x1-tx); x1=2*tx-x0
    a=np.asarray(q.crop((int(x0*k),int((ty-392)*k),int(x1*k),int((ty+84)*k)))).astype('f4')
    if ty<392: a=np.asarray(q.crop((int(x0*k),0,int(x1*k),int((ty+84)*k)))).astype('f4')
    h,w=a.shape[:2]; oz=int(h-84*k); g=h-oz; G=int(g*2.1); t=np.linspace(0,1,G); src=oz+g*(t*1.45-t**2*.45)*.985; rig=np.concatenate([np.arange(oz),src]); r0=np.clip(np.floor(rig).astype(int),0,h-2); fr=(rig-r0)[:,None,None]; b=a[r0]*(1-fr)+a[r0+1]*fr
    o=Image.fromarray(b.clip(0,255).astype('u1')); W=1900; o=o.resize((W,round(W*o.height/o.width)),Image.LANCZOS); print(n,o.size,'orizzonte',oz/len(rig)); o.save(f'{out}/{n}.png')
