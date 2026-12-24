# il rumore del vetro sta nella trasparenza: si liscia solo dove il vetro e' vetro
import numpy as np
from PIL import Image, ImageFilter
def pulisci(im):
    A=np.asarray(im.convert('RGBA')).astype('f4')/255; a=A[...,3]; W=im.size[0]; r=max(2,round(W/160)); g=(a<.62).astype('f4')
    solo=np.asarray(Image.fromarray((g*255).astype('u1')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MedianFilter(5))).astype('f4')/255; solo=(solo>.5).astype('f4')*g
    def bl(x):
        for _ in range(3):
            for ax in (0,1):
                c=np.cumsum(np.concatenate([np.zeros_like(np.take(x,[0],ax)),np.pad(x,[(r,r),(0,0)] if ax==0 else [(0,0),(r,r)],'edge')],ax),ax,dtype='f8'); n=2*r+1; L=x.shape[ax]
                x=((np.take(c,range(n,n+L),ax)-np.take(c,range(L),ax))/n).astype('f4')
        return x
    P=A[...,:3]*a[...,None]; n=bl(solo)+1e-4; a2=np.where(solo>0,bl(a*solo)/n,a); C=np.stack([np.where(solo>0,bl(P[...,i]*solo)/n,P[...,i]) for i in range(3)],-1)
    o=np.zeros_like(A); o[...,3]=a2; o[...,:3]=np.where(a2[...,None]>.004,C/np.maximum(a2[...,None],.004),C); return Image.fromarray((o.clip(0,1)*255+.5).astype('u1'),'RGBA')
