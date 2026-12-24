import sys; B='/tmp/claude-0/s/628897985262/scratchpad/v6/serrafiorita/'; sys.path.insert(0,B)
from matte import *
from multiprocessing import Pool
M='/home/user/website3d/sites/serrafiorita/media/'
# tempi: più fitti dove il fiore si apre
import numpy as np
_t=leggi(B+'dl/semi/v.mov',4)[985:1070,640:1000].astype(np.float32); _t=np.hstack([_t,_t[:,::-1]]); _t=np.vstack([_t,_t[::-1]]); TERRA=np.tile(_t,(8,3,1))[:1080,:1920]
TS=np.concatenate([np.linspace(.2,9,12,endpoint=False),np.linspace(9,16.6,30,endpoint=False),np.linspace(16.6,27,6)])
TG=np.linspace(3.95,14.9,84)
def terra(r,t):
    # riempie i vuoti del terriccio (non quelli fra gli steli)
    a=r[...,3]; 
    return r
def fai(j):
    q,k,t=j
    if q=='sole':
        r=matte(leggi(B+'dl/sole/v.mov',t),5,26,13,900); c=r[...,:3].astype(np.float32); s=np.clip(1-c.max(2)/62,0,1)[...,None]; r[...,:3]=np.clip(c+s*np.array([16,60,30],np.float32),0,255).astype(np.uint8); i=Image.fromarray(r[:,280:1590]); 
        i.resize((1165,960),Image.LANCZOS).save(f'{M}sole/{k:02d}.webp',quality=80,method=5); i.resize((728,600),Image.LANCZOS).save(f'{M}solep/{k:02d}.webp',quality=78,method=5)
    else:
        im=leggi(B+'dl/semi/v.mov',t); r=matte(im,8,30,17,300 if t<9 else 120,True)
        # niente vuoti sul bordo inferiore finché c'è terra
        lab,n=N.label(r[...,3]>40); 
        for z in np.unique(lab[0]):
            if z and np.where(lab==z)[0].max()<200: r[lab==z,3]=0
        if t<8.6:
            a=r[...,3]; ter=(im.max(2)>17)&(im.astype(int).max(2)-im.astype(int).min(2)<26)
            P_=90 if t<7 else 0; ter=np.pad(ter.astype(np.uint8),((0,90),(0,0)),constant_values=1 if P_ else 0)
            d=cv2.GaussianBlur(ter.astype(np.float32),(0,0),7); k_=71 if t<5.5 else 45 if t<7 else 21
            den=(d>.4).astype(np.uint8); den=cv2.morphologyEx(den,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k_,k_)))
            m=cv2.erode(den,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))[:1080]; m[:700]=0; m=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.2)
            vu=(a<230)&(m>.05); al=np.maximum(a/255.,m); f=(a/255.)[...,None]; r[...,:3]=np.where(vu[...,None],r[...,:3]*f+TERRA[:1080]*(1-f),r[...,:3]); r[...,3]=(al*255).astype(np.uint8)
        r[-2:]=r[-3]
        i=Image.fromarray(r); i.resize((1600,900),Image.LANCZOS).save(f'{M}semi/{k:02d}.webp',quality=68,method=5)
        i.crop((950,0,1920,1080)).resize((719,800),Image.LANCZOS).save(f'{M}semip/{k:02d}.webp',quality=68,method=5)
if __name__=='__main__':
    J=[('sole',k,t) for k,t in enumerate(TS)]+[('semi',k,t) for k,t in enumerate(TG)]
    if sys.argv[1:]==['semi']: J=J[48:]
    elif len(sys.argv)>1: J=[J[int(x)] for x in sys.argv[1:]]
    with Pool(3) as p: p.map(fai,J)
    print('fatto',[round(float(x),2) for x in TS])
