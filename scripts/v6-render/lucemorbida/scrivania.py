# Sei lampade da scrivania: scontorno dal fondo bianco, parti bianche salvate con contorni chiusi.
import cv2, numpy as np
from scipy.ndimage import gaussian_filter, distance_transform_edt, binary_fill_holes
B='/tmp/claude-0/s/628897985262/scratchpad/v6/lucemorbida'; O=B+'/lav/'
im=cv2.imread(B+'/scrivania/o.jpg'); H,W=im.shape[:2]; K=W/1500; f=im.astype(np.float32)
mn=f.min(2); dist=np.sqrt(((255-f)**2).sum(2))
k=mn<246
# la lampada bianca: soglia piu' fine e contorni chiusi
Y,X=np.mgrid[0:H,0:W]; X=X/K;Y=Y/K
bianca=(X>548)&(X<800)&(Y<385); k=np.where(bianca,mn<252.5,k)
k=cv2.morphologyEx(k.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5)))>0
def riempi(poli):
    global k
    z=np.zeros((H,W),np.uint8); cv2.fillPoly(z,[(np.array(poli)*K).astype(np.int32)],1); q=binary_fill_holes(k&(z>0)); k=k|q
riempi([(670,55),(792,55),(792,185),(670,185)]); riempi([(545,170),(585,170),(585,205),(545,205)]); riempi([(655,25),(690,25),(690,60),(655,60)]); riempi([(615,330),(752,330),(752,388),(615,388)]); riempi([(665,300),(700,300),(700,345),(665,345)])
riempi([(20,30),(135,30),(135,115),(20,115)]); riempi([(1145,20),(1256,20),(1256,165),(1145,165)]); riempi([(825,20),(955,20),(955,142),(825,142)]); riempi([(1365,40),(1480,40),(1480,190),(1365,190)])
for a,b in [(150,260),(380,505),(1050,1180),(1282,1395)]: riempi([(a,325),(b,325),(b,382),(a,382)])
# via le ombre d'appoggio chiarissime e i granelli
sat=f.max(2)-mn; om=(Y>366)&(sat<14)&(mn>150)&~bianca; k&=~om
k&=~((Y>383.0)|((Y>374)&(mn>205)))
n,l,s,_=cv2.connectedComponentsWithStats(k.astype(np.uint8)); 
for i in range(1,n):
    if s[i,4]<400: k[l==i]=False
a=np.clip((gaussian_filter(k.astype(np.float32),1.3)-.45)/.45,0,1)
w=(cv2.erode(k.astype(np.uint8),np.ones((5,5)))>0).astype(np.float32); g=gaussian_filter(w,3)[...,None]
est=np.stack([gaussian_filter(f[...,i]*w,3) for i in range(3)],2)/np.maximum(g,1e-3); c=np.where((w>0)[...,None],f,np.where(g>.004,est,f*.8))
out=np.dstack([c,a*255]); S=3000/W
out=cv2.resize(out,(3000,int(H*S)),interpolation=cv2.INTER_AREA).clip(0,255).astype(np.uint8); cv2.imwrite(O+'scrivania.png',out); print(out.shape)
# estremi di ogni lampada (unita' 1500)
col=np.where((k&(Y<384)).any(0))[0]/K; g=np.where(np.diff(col)>3)[0]; st=[col[0]]+list(col[g+1]); en=list(col[g])+[col[-1]]; print([(round(u),round(v)) for u,v in zip(st,en)])
kk=out[...,3]>120; d=distance_transform_edt(kk); R=60; h=np.sqrt(np.clip(1-(1-np.clip(d/R,0,1))**2,0,1))*R; h=gaussian_filter(h,1.5)
gx=np.gradient(h,axis=1);gy=np.gradient(h,axis=0); l=np.sqrt(gx**2+gy**2+1); N=(np.stack([1/l,-gy/l,-gx/l],2)*.5+.5)*255
cv2.imwrite(O+'scrivania-n.png',cv2.resize(N,(1500,out.shape[0]//2),interpolation=cv2.INTER_AREA).astype(np.uint8))
A=out[...,3:]/255.; bg=np.zeros_like(out[...,:3]);bg[:]=(120,150,40); cv2.imwrite(O+'scrivania-prova.jpg',cv2.resize((bg*(1-A)+out[...,:3]*A).astype(np.uint8),(1800,int(out.shape[0]*.6)),interpolation=cv2.INTER_AREA))
