import sys,cv2,numpy as np
W=sys.argv[1]; ch=cv2.imread(W+'/out/chiusa.png',-1).astype(np.float32); co=cv2.imread(W+'/out/coperchio.png',-1).astype(np.float32); an=cv2.imread(W+'/out/anello.png',-1).astype(np.float32)
rows=[]
from scipy.ndimage import gaussian_filter as gf
A=np.zeros((924,1536),np.float32); ax,ay=round(.04711*1536),round(.30257*924); A[ay:ay+an.shape[0],ax:ax+an.shape[1]]=an[...,3]/255
for k in ['alici','sgombro','tonno','sarde','sughi']:
    s=cv2.imread(W+f'/out/stampa-{k}.png').astype(np.float32)/255; m=ch[...,:3]/255; m=m*(1-A[...,None])+0; pl=co[...,:3]/255
    L=pl.mean(2,keepdims=True); ink=s*np.clip(.34+L*.92,0,1.25)+np.clip(L-.8,0,1)*.7
    sh=gf(np.roll(A,(9,5),(0,1)),6)[...,None]*.45; ink*=1-sh
    a=co[...,3:]/255; o=ch[...,:3]/255*(1-a)+ink*a; o=o*(1-A[...,None])+ch[...,:3]/255*A[...,None]
    cv2.imwrite(W+f'/out/_f.png',np.clip(o*255,0,255).astype(np.uint8))
    r=np.dstack([o*255,ch[...,3]]).clip(0,255).astype(np.uint8); cv2.imwrite(W+f'/out/lid-{k}.png',r); al=ch[...,3:]/255; rows.append(cv2.resize((o*255*al+np.array((58,91,255.) if k!='sughi' else (51,207,255.))*(1-al)).clip(0,255),(800,481),interpolation=3))
rows.append(rows[0]*0); cv2.imwrite(W+'/v.jpg',np.vstack([np.hstack(rows[i:i+2]) for i in(0,2,4)]).astype(np.uint8))
