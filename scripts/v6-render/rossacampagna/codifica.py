# render → webp: grana tolta dalla trasparenza del vetro, contrasto e saturazione leggeri
import cv2,numpy as np,os,sys
from PIL import Image,ImageEnhance
B=os.path.dirname(os.path.abspath(__file__))+'/fin/'; S='/home/user/website3d/sites/rossacampagna/media/'; os.makedirs(S+'b',exist_ok=True)
def fai(src,dst,q=86):
    if not os.path.exists(B+src): return print('manca',src)
    a=np.asarray(Image.open(B+src)).astype('f4'); A=a[...,3]; P=a[...,:3]*A[...,None]/255
    D=cv2.fastNlMeansDenoising(A.astype('u1'),None,26,5,15).astype('f4'); D=cv2.GaussianBlur(D,(0,0),1.1); cn,_=cv2.findContours(cv2.morphologyEx((A>8).astype('u1'),cv2.MORPH_CLOSE,np.ones((7,7),'u1')),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); sg0=np.zeros(A.shape,'u1'); cv2.drawContours(sg0,cn,-1,1,-1); g=cv2.erode(sg0,np.ones((5,5),'u1'))==0
    m=(A>250)&(cv2.blur(A,(5,5))>249); D=np.where(g|m,A,D)   # bordo esterno e parti piene restano come sono
    P2=np.dstack([cv2.bilateralFilter(P[...,k],7,9,3) for k in range(3)]); vet=cv2.GaussianBlur(((D<235)&(D>2)).astype('f4'),(0,0),2)[...,None]; P=P*(1-vet)+P2*vet
    c=np.where(D[...,None]>1,P*255/np.maximum(D[...,None],1),0)/255; c=c.clip(0,1); k=3.0; x0=.5; sg=lambda x:1/(1+np.exp(k*(x0-x))); c=(sg(c)-sg(0.))/(sg(1.)-sg(0.))
    im=Image.fromarray((np.dstack([c,D/255]).clip(0,1)*255).astype('u1'),'RGBA'); r=ImageEnhance.Color(im.convert('RGB')).enhance(1.14); Image.merge('RGBA',(*r.split(),im.split()[3])).save(S+dst,quality=q,method=6); print(dst,os.path.getsize(S+dst)//1024)
for i in range(18): fai(f'bottiglia_{i*10:03d}.0.png',f'b/{i:02d}.webp')
for n,d in (('vuota',0),('piena',0),('vaso-vuoto',0),('vaso-pieno',0),('vaso-tuo',0),('datterini',0),('pelati',0),('tubo',0)): fai(n+'_000.0.png',n+'.webp',88)
