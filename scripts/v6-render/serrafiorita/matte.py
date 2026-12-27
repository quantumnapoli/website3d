import cv2,numpy as np,subprocess,sys,os
from scipy import ndimage as N
from PIL import Image
def leggi(v,t):
    r=subprocess.run(['ffmpeg','-v','error','-ss',f'{t:.3f}','-i',v,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    return np.frombuffer(r,np.uint8).reshape(1080,1920,3).copy()
def ss(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
def matte(im,lo,hi,forte,buchi,terra=False):
    m=im.max(2).astype(np.float32); 
    f=cv2.GaussianBlur(m,(0,0),1.1)>forte
    if terra: f=cv2.morphologyEx(f.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))>0
    lab,n=N.label(f); s=np.bincount(lab.ravel()); ok=s>400; ok[0]=False; f=ok[lab]
    g=np.pad(f,((0,1),(0,0)),constant_values=False)
    inv,k=N.label(~f); sz=np.bincount(inv.ravel()); pic=sz<buchi; pic[0]=False
    pieno=f|pic[inv]
    dentro=cv2.erode(pieno.astype(np.uint8),np.ones((3,3),np.uint8),iterations=2)>0
    vicino=cv2.dilate(pieno.astype(np.uint8),np.ones((3,3),np.uint8),iterations=2)>0
    a=ss(lo,hi,m)*vicino; a[dentro]=1
    c=im.astype(np.float32)
    # bordo: colore preso dall'interno, così non resta filo nero
    bordo=(a>0)&~dentro
    den=cv2.GaussianBlur(dentro.astype(np.float32),(0,0),2.2); 
    med=cv2.GaussianBlur(c*dentro[...,None],(0,0),2.2)/np.maximum(den,1e-3)[...,None]
    un=c/np.maximum(a,.35)[...,None]; mix=np.where((den>.05)[...,None],np.maximum(un*.6+med*.4,0),un)
    c[bordo]=mix[bordo]
    return np.dstack([np.clip(c,0,255),a*255]).astype(np.uint8)
