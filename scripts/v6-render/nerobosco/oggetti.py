# prende i finali (o, finché mancano, le prove a 700 px) e li porta in media/; sfuma l'ombra ai bordi, così non si vede il taglio
import cv2,os,numpy as np
W='/tmp/claude-0/s/628897985262/scratchpad/v6/nerobosco/'; M='/home/user/website3d/sites/nerobosco/media/'
for n,q in (('salsa',86),('burro',86),('olio',86),('sale',84),('taglia',88),('ciotola',86)):
    f=W+f'fin/{n}.png'; fin=os.path.exists(f); im=cv2.imread(f if fin else W+f'prove/{n}.png',-1)
    if im.dtype!=np.uint8: im=(im/257).astype(np.uint8)
    h,w=im.shape[:2]; a=im[...,3].astype(np.float32); m=(a>=252).astype(np.uint8); k,lab,st,_=cv2.connectedComponentsWithStats(m); corpo=(lab==1+np.argmax(st[1:,4])).astype(np.uint8); corpo=cv2.dilate(corpo,np.ones((3,3),np.uint8))
    if n not in('taglia','ciotola'):
        x=np.arange(w); y=np.arange(h); sx=np.clip(np.minimum(x,w-1-x)/(w*.13),0,1); sy=np.clip((h-1-y)/(h*.035),0,1); s=(sx*sx*(3-2*sx))[None]*sy[:,None]; base=np.where(corpo.any(1))[0].max(); s=s*np.clip((np.arange(h)-(base-h*.30))/(h*.2),0,1)[:,None]; a=np.where(corpo>0,a,a*s)
    im[...,3]=a; b=np.where(a>8); x0,x1,y0,y1=b[1].min(),b[1].max()+1,b[0].min(),b[0].max()+1; im=im[y0:y1,x0:x1]; cv2.imwrite(M+n+'.webp',im,[cv2.IMWRITE_WEBP_QUALITY,q]); print(n,'finale' if fin else 'prova',im.shape,os.path.getsize(M+n+'.webp')//1024)
