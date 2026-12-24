# Texture vere, prese dalle foto: crosta scura, farina, taglio aperto. Cucite a toppe sfumate, tono pareggiato.
import cv2,numpy as np
W='/tmp/claude-0/s/628897985262/scratchpad/v6/crostanera/'; rng=np.random.default_rng(4)
def piana(z,s): z=z.astype(np.float32); return z/np.maximum(cv2.GaussianBlur(z,(0,0),s),4)*z.reshape(-1,3).mean(0)
def cuci(zone,N,r,n,ruota=True,s=60):
    zone=[piana(z,s) for z in zone]; out=np.zeros((N,N,3),np.float32); y,x=np.mgrid[-r:r,-r:r]; d=np.hypot(x,y)/r; m0=np.clip((1-d)/.22,0,1); m0=m0*m0*(3-2*m0); first=True
    out[:]=zone[0].reshape(-1,3).mean(0)
    for i in range(n):
        z=zone[rng.integers(len(zone))]; h,w=z.shape[:2]; R=int(r*1.0)
        cy,cx=rng.integers(R,h-R+1),rng.integers(R,w-R+1); p=z[cy-R:cy+R,cx-R:cx+R]
        if ruota: p=np.rot90(p,rng.integers(4)); 
        if rng.random()<.5: p=p[:,::-1]
        Y,X=rng.integers(0,N,2); yy=(np.arange(-r,r)+Y)%N; xx=(np.arange(-r,r)+X)%N; M=m0[...,None]; ix=np.ix_(yy,xx); out[ix]=out[ix]*(1-M)+p*M
    return out.clip(0,255).astype(np.uint8)
e=cv2.imread(W+'env-eroe/f.jpg'); k=5568/1500; Z=lambda im,k,a,b,c,d,s: cv2.resize(im[int(b*k):int(d*k),int(a*k):int(c*k)],None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
cr=[Z(e,k,460,640,760,760,.62),Z(e,k,720,680,1080,780,.62),Z(e,k,960,560,1160,690,.62)]; print([c.shape for c in cr]); cv2.imwrite(W+'tex_crosta.png',cuci(cr,1024,110,420))
fa=[Z(e,k,850,310,1010,460,.62)]; print([c.shape for c in fa]); cv2.imwrite(W+'tex_farina.png',cuci(fa,1024,100,420))
sq=[Z(e,k,612,300,735,560,.8)]; print([c.shape for c in sq]); cv2.imwrite(W+'tex_taglio.png',cuci(sq,768,130,200,False,70))
cv2.imwrite(W+'v/tex.jpg',np.hstack([cv2.resize(cv2.imread(W+f'tex_{n}.png'),(620,620)) for n in('crosta','farina','taglio')]))
