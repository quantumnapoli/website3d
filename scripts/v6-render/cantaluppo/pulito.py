# bicchiere finale senza la colata: colonne di riferimento prese dove la birra è pulita. Serve come esito «spillata bene».
import numpy as np
from PIL import Image
from scipy import ndimage as nd
B='/tmp/claude-0/s/628897985262/scratchpad/v6/cantaluppo'; S='/home/user/website3d/sites/cantaluppo/media/'; W,H=1216,1440
im=np.asarray(Image.open(B+'/ultimo.png')).astype('f4').copy(); f=im[:,:W]; m=im[:H//2,W:].copy(); X=np.arange(W)
def zona(y0,y1,x0,x1,ry0,ry1,lx0,lx1):
    # ricostruisce f[y0:y1,x0:x1]: profilo delle colonne misurato fra ry0 e ry1, andamento verticale dalle colonne lx0-lx1
    rif=np.median(f[ry0:ry1,x0:x1],0); t=int(.655*W)-x0; a=nd.gaussian_filter1d(rif,60,axis=0); b=nd.gaussian_filter1d(rif,3,axis=0); w=np.clip((np.arange(x1-x0)-t)/14,0,1)[:,None]; rif=a*(1-w)+b*w; L=f[y0:y1,lx0:lx1].mean(1); L=nd.gaussian_filter1d(L,9,axis=0); L0=f[ry0:ry1,lx0:lx1].mean((0,1))
    n=x1-x0; g=f[y0:y1,lx0:lx1]; g=g-nd.gaussian_filter(g,(12,12,0)); g=np.tile(g,(1,n//g.shape[1]+1,1))[:,:n]
    r=rif[None]*(L/L0)[:,None]+g*.9; k=np.zeros((H,W)); k[y0:y1,x0:x1]=1; k=nd.gaussian_filter(k,7)[y0:y1,x0:x1,None]; q=np.minimum(1,k*1.15); f[y0:y1,x0:x1]=r*q+f[y0:y1,x0:x1]*(1-q)
s=lambda v,t:int(v*t)
zona(s(.985*.62,H),H,s(.47,W),s(.90,W),s(.612,H),s(.66,H),s(.12,W),s(.40,W))
zona(s(.60,H),s(.70,H),s(.44,W),s(.58,W),s(.72,H),s(.80,H),s(.2,W),s(.40,W))
zona(s(.355,H),s(.599,H),s(.41,W),s(.58,W),s(.31,H),s(.345,H),s(.15,W),s(.38,W))
# gocce fuori dal bordo destro
cop=X>s(.935,W); P=np.asarray(Image.open(B+'/piatto.png')).astype('f4')
f[s(.86,H):,s(.945,W):]=P[s(.86,H):,s(.945,W):]*.0+f[s(.80,H):s(.86,H),s(.945,W):].mean(0)[None]
im[:,:W]=f; mm=m.copy(); y=H//2; mm[int(.86*y):]=mm[int(.80*y):int(.86*y)].mean(0)[None]; im[:y,W:]=mm
o=Image.fromarray(np.clip(im,0,255).astype('u1')); o.save(S+'pieno.webp',quality=84,method=6); o.save(B+'/pulito.png')
o.resize((960,758),Image.LANCZOS).save(S+'eroe-p.webp',quality=80,method=6)
Image.open(B+'/piatto.png').resize((912,1080),Image.LANCZOS).save(S+'vuoto.webp',quality=82,method=6)
