from PIL import Image, ImageOps, ImageDraw, ImageFilter
import numpy as np
from scipy import ndimage as nd
B='/tmp/claude-0/s/628897985262/scratchpad/v6/scatolone/cut/'; O='/home/user/website3d/sites/scatolone/media/'
a=np.array(ImageOps.mirror(Image.open(B+'camion.png').convert('RGBA'))).astype(float)
H,W=a.shape[:2]; Y,X=np.mgrid[0:H,0:W]
def riempi(m):  # rende opachi i pixel in m prendendo il colore del vicino opaco piu' prossimo
    buchi=m&(a[...,3]<230); ok=a[...,3]>=230; i=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True)
    for c in range(3): a[...,c]=np.where(buchi,a[...,c][i[0],i[1]],a[...,c])
    a[...,3]=np.where(buchi,255,a[...,3])
riempi((X>26)&(X<1454)&(Y>596)&(Y<612)); 
for cx,cy in((597,759),(1661,745)): riempi((X-cx)**2+(Y-cy)**2<100**2)
# longheroni: bordo inferiore chiaro del telaio
riempi((X>732)&(X<1452)&(Y>690)&(Y<760)&(nd.binary_closing(a[...,3]>200,iterations=8)))
# triangolo bianco sotto il finestrino -> giallo come la porta
l=a[...,:3]; bianco=(X>1612)&(X<1875)&(Y>380+(X-1612)*.235)&(Y<450)&(l.min(2)>170)&(l.max(2)-l.min(2)<22)
bianco=nd.binary_dilation(nd.binary_opening(bianco,iterations=2),iterations=3)&(l.min(2)>120)
k=(l.mean(2)/236)[...,None]; giallo=np.array([240,196,14])*k
s=nd.gaussian_filter(bianco.astype(float),1)[...,None]; a[...,:3]=l*(1-s)+giallo*s
im=Image.fromarray(a.clip(0,255).astype('uint8'))
# ruota posteriore intera (pneumatico + cerchio), usata per tutte e due
R=107; r=im.crop((597-R,759-R,597+R,759+R)).resize((320,320),Image.LANCZOS); m=Image.new('L',(1280,1280)); ImageDraw.Draw(m).ellipse((10,10,1270,1270),fill=255); r.putalpha(m.resize((320,320),Image.LANCZOS))
r.save(O+'ruota.webp',quality=88)
im.save(O+'camion.webp',quality=86,method=6)
bg=Image.new('RGBA',im.size,(70,211,191,255)); bg.alpha_composite(im); bg.alpha_composite(r.resize((214,214)),(1554,638)); bg.convert('RGB').save('/tmp/claude-0/s/628897985262/scratchpad/v6/scatolone/cam.jpg')
