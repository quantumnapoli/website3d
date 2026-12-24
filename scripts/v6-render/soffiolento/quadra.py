import cv2,numpy as np,sys,os
from scipy.ndimage import gaussian_filter1d
W=sys.argv[1]; sel=[int(a) for a in sys.argv[2:]]
P=np.load(W+'/cerchi.npy'); P=np.c_[[gaussian_filter1d(P[:,k],3,mode='nearest') for k in range(3)]].T
S=1080; RO=528.; yy,xx=np.mgrid[0:S,0:S].astype(np.float32); dx=(xx-S/2+.5)/RO; dy=(yy-S/2+.5)/RO; rr=np.hypot(dx,dy); th=np.arctan2(dy,dx)
rq=np.minimum(rr,.994)   # fuori dal bordo si estende il bordo: nessun alone scuro
def camp(im,cx,cy,R,t,r): return cv2.remap(im,(cx+R*r*np.cos(t)).astype(np.float32),(cy+R*r*np.sin(t)).astype(np.float32),cv2.INTER_LANCZOS4 if 0 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def quadra(i):
    im=cv2.imread(f'{W}/fr/{i+1:03d}.jpg').astype(np.float32); cx,cy,R=P[i]; base=camp(im,cx,cy,R,th,rq); out=base
    for segno,lim in ((-1,cy-4),(1,1075-cy)):
        if lim>=R: continue
        # angolo oltre il quale, a quel raggio, il fotogramma e' tagliato
        a=np.arcsin(np.clip(lim/np.maximum(R*rq,1e-3),0,1)); su=segno*np.pi/2; d=segno*(th)  # d in (0,pi) sul lato giusto
        fuori=(dy*segno>0)&(R*rq*np.abs(np.sin(th))>lim)
        # specchio attorno al limite, da destra e da sinistra, fusi al centro
        td=segno*(2*a-d); ts=segno*(2*(np.pi-a)-d); w=np.clip((d-np.pi/2)/.5+.5,0,1); w=w*w*(3-2*w)
        f=camp(im,cx,cy,R,td,rq)*(1-w[...,None])+camp(im,cx,cy,R,ts,rq)*w[...,None]
        prof=np.clip((R*rq*np.abs(np.sin(th))-(lim-26))/26,0,1)*(dy*segno>0); prof=prof*prof*(3-2*prof)
        out=out*(1-prof[...,None])+f*prof[...,None]
    return out
if __name__=='__main__':
    if sel:
        for i in sel: cv2.imwrite(f'{W}/sq_{i}.png',quadra(i))
    else:
        N=341; F=30; os.makedirs(W+'/sq',exist_ok=True)
        for i in range(N-F):
            o=quadra(i)
            if i<F: a=(i+1)/(F+1); a=a*a*(3-2*a); o=o*a+quadra(N-F+i)*(1-a)
            cv2.imwrite(f'{W}/sq/{i:03d}.png',np.clip(o,0,255).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,1])
