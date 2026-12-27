# pulizia dei ritagli, ombra incorporata, copie sfocate per il primo piano, una variante gialla (solo la presa cambia tinta)
import numpy as np, cv2, os
W='/tmp/claude-0/s/628897985262/scratchpad/v6/presasicura/cut/'; S='/home/user/website3d/sites/presasicura/media/prese/'
LAT={'rossa':1000,'arco-blu':560,'verde':520,'giallo':520,'blu3':440,'arancio':440}
def carica(n):
    im=cv2.imread(W+n+'.png',cv2.IMREAD_UNCHANGED).astype(np.float32); a=im[:,:,3]/255
    a=np.clip((a-.12)/.8,0,1); k,l,st,_=cv2.connectedComponentsWithStats((a>.35).astype(np.uint8)); g=1+np.argmax(st[1:,4]); m=cv2.dilate((l==g).astype(np.uint8),np.ones((5,5))); a*=m
    a=cv2.erode(a,np.ones((3,3)))
    y,x=np.where(a>.05); return im[y.min():y.max()+1,x.min():x.max()+1,:3],a[y.min():y.max()+1,x.min():x.max()+1]
def scrivi(n,c,a,L,ombra=True,sfoca=0):
    k=L/max(a.shape); c=cv2.resize(c,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC); a=cv2.resize(a,(c.shape[1],c.shape[0]),interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC)
    p=int(L*.13)+sfoca*3; c=cv2.copyMakeBorder(c,p,p,p,p,cv2.BORDER_REPLICATE); a=np.clip(cv2.copyMakeBorder(a,p,p,p,p,cv2.BORDER_CONSTANT,value=0),0,1)
    if sfoca: pm=cv2.GaussianBlur(c*a[:,:,None],(0,0),sfoca); a=cv2.GaussianBlur(a,(0,0),sfoca); c=pm/np.maximum(a,1e-3)[:,:,None]
    A=a
    if ombra:
        M=np.float32([[1,0,L*.03],[0,1,L*.05]]); s=cv2.GaussianBlur(cv2.warpAffine(a,M,(a.shape[1],a.shape[0])),(0,0),L*.028)*.42+cv2.GaussianBlur(cv2.warpAffine(a,np.float32([[1,0,L*.008],[0,1,L*.014]]),(a.shape[1],a.shape[0])),(0,0),L*.007)*.35
        s=np.clip(s,0,.7); A=a+s*(1-a); c=(c*a[:,:,None]+np.array([30,22,18])*(s*(1-a))[:,:,None])/np.maximum(A,1e-3)[:,:,None]
    cv2.imwrite(S+n+'.webp',np.dstack([np.clip(c,0,255),A*255]).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,80]); print(n,A.shape)
def tinta(c,h,sat,luce):
    v=cv2.cvtColor(np.clip(c,0,255).astype(np.uint8),cv2.COLOR_BGR2HSV).astype(np.float32); m=np.clip((v[:,:,1]-20)/60,0,1)
    v[:,:,0]=h; v[:,:,1]=np.clip(v[:,:,1]*sat,0,255); v[:,:,2]=np.clip(v[:,:,2]*(1+m*(luce-1)),0,255); return cv2.cvtColor(v.astype(np.uint8),cv2.COLOR_HSV2BGR).astype(np.float32)
for f in sorted(os.listdir(W)):
    n=f[:-4]; c,a=carica(n); scrivi(n,c,a,LAT.get(n,320))
    if n=='verde2': scrivi('g-verde2',tinta(c,25,1.35,1.75),a,320)
    if n in('verde','arancio','arco-blu','f-rosso2','giallo'): scrivi('s-'+n,c,a,520,False,9 if n!='giallo' else 6)
