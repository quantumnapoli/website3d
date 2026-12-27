import sys; B='/tmp/claude-0/s/628897985262/scratchpad/v6/serrafiorita/'; sys.path.insert(0,B)
from matte import *
im=leggi(B+'dl/semi/v.mov',4)[900:1078].astype(np.float32); rng=np.random.default_rng(4); h,w=255,2000
mx=im.max(2); sat=mx-im.min(2); buono=N.uniform_filter(((mx>14)&(mx<120)&(sat<34)).astype(np.float32),(70,110))
yy,xx=np.where(buono>.8); ok=(yy>38)&(yy<138)&(xx>60)&(xx<1860); yy,xx=yy[ok],xx[ok]; print(len(yy))
acc=np.zeros((h+90,w,3),np.float32); peso=np.full((h+90,w,1),1e-3,np.float32)
u,v=np.mgrid[-37:37,-57:57]; g=np.clip(1.15-np.hypot(u/37,v/57),0,1)[...,None]**.6
for k in range(1500):
    i=rng.integers(len(yy)); p=im[yy[i]-37:yy[i]+37,xx[i]-57:xx[i]+57]; p=p[:,::-1] if rng.random()<.5 else p
    y=rng.integers(0,h+90-74); xs=(np.arange(114)+rng.integers(0,w))%w; m=g**2
    acc[y:y+74,xs]=acc[y:y+74,xs]*(1-m)+p*m
t=acc[45:45+h]*1.3+7
def ru(s): z=np.tile(rng.normal(size=(1,w)),(1,3)).astype(np.float32); z=N.gaussian_filter1d(z,s,axis=1)[0,w:2*w]; return z/z.std()
top=34+ru(70)*9+ru(12)*3+ru(3)*2.2; y=np.arange(h)[:,None]; a=np.clip(y-top+.5,0,1)
r=np.dstack([np.clip(t,0,255),a*255]).astype(np.uint8); Image.fromarray(r).save('/home/user/website3d/sites/serrafiorita/media/terra.webp',quality=78)
x=Image.new('RGB',(2000,255),'#2fd0bb'); x.paste(Image.fromarray(r),(0,0),Image.fromarray(r)); x.save(B+'out/terra.jpg')
