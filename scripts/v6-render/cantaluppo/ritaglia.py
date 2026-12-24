# coni di luppolo e foglie: scontorno dal bianco (il fondo diventa trasparente e il verde recupera il suo colore)
import numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
B='/tmp/claude-0/s/628897985262/scratchpad/v6/cantaluppo'; S='/home/user/website3d/sites/cantaluppo/media/'
im=Image.open(B+'/env-hop/a.jpg').convert('RGB').resize((2128,2560),Image.LANCZOS); a=np.asarray(im).astype('f4')/255
sat=a.max(2)-a.min(2); dark=1-a.max(2)
m=np.clip((np.maximum(sat,dark*1.2)-.05)/.1,0,1); h=nd.binary_fill_holes(m>.5); h=nd.binary_opening(h,iterations=1); lab,n=nd.label(h); s=nd.sum(h,lab,range(1,n+1)); h=np.isin(lab,[i+1 for i in range(n) if s[i]>4000])
bi=nd.binary_opening((a.min(2)>.965)&h,iterations=5); bi=nd.binary_dilation(bi,iterations=7)&(m<.6); h&=~bi
al=np.where(nd.binary_erosion(h,iterations=2),1,np.where(nd.binary_dilation(h,iterations=2),m,0)); al=nd.gaussian_filter(al,.7)
c=np.clip((a-(1-al[...,None]))/np.maximum(al[...,None],.05),0,1); c=np.clip(c*1.0,0,1)**1.12
T=(np.dstack([c,al])*255).astype('u1'); k=2128/900
def salva(n,x0,y0,x1,y1,poli=None,w=None,sfoca=0):
    x0,y0,x1,y1=[int(v*k) for v in (x0,y0,x1,y1)]; t=T[y0:y1,x0:x1].copy()
    lb,nn=nd.label(t[...,3]>40)
    if nn>1:
        s=nd.sum(np.ones_like(lb),lb,range(1,nn+1)); t[...,3]=np.where(nd.binary_dilation(lb==1+int(np.argmax(s)),iterations=3),t[...,3],0)
    i=Image.fromarray(t); i=i.crop(i.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox())
    if w: i=i.resize((w,round(i.height*w/i.width)),Image.LANCZOS)
    if sfoca: p=sfoca*3; j=Image.new('RGBA',(i.width+2*p,i.height+2*p),(150,190,70,0)); j.paste(i,(p,p)); i=j.filter(ImageFilter.GaussianBlur(sfoca))
    i.save(S+n+'.webp',quality=86,method=6); print(n,i.size)
salva('ramo',0,0,900,1083,w=1200); salva('cono1',410,640,655,1000,w=560); salva('cono2',280,505,470,765,w=440); salva('cono3',548,340,755,625,w=470); salva('foglia',560,120,790,270,w=520)
