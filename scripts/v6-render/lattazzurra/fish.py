import sys,cv2,numpy as np
W=sys.argv[1]
im=cv2.imread(W+'/dl/alici/a.jpg'); H,Wd=im.shape[:2]
g=im.min(axis=2)
rows=(g<130).sum(1).astype(float); rows=cv2.GaussianBlur(rows.reshape(-1,1),(1,61),0).ravel()
on=rows>60; ed=np.flatnonzero(np.diff(on.astype(int))); segs=[(ed[i],ed[i+1]) for i in range(0,len(ed)-1,2)]
segs=[q for q in segs if q[1]-q[0]>200]; print(len(segs))
CW,CH=1024,170
cells=[]
for k,(a,b) in enumerate(segs):
    y0=max(0,a-110);y1=min(H,b+110)
    c=im[y0:y1].copy(); s=.5; c=cv2.resize(c,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
    cx=c.astype(np.int32); mn=cx.min(2); sat=cx.max(2)-mn
    # contrasto locale: l'ombra e' liscia
    gr=cv2.cvtColor(c,cv2.COLOR_BGR2GRAY).astype(np.float32)
    lap=cv2.GaussianBlur(np.abs(gr-cv2.GaussianBlur(gr,(0,0),4)),(0,0),2.2)
    m=np.full(gr.shape,cv2.GC_PR_BGD,np.uint8)
    m[(mn>238)]=cv2.GC_BGD
    m[(lap>4)|(mn<165)|(sat>26)]=cv2.GC_PR_FGD
    core=cv2.erode(((mn<150)).astype(np.uint8),np.ones((5,5)))
    m[core>0]=cv2.GC_FGD
    bg=np.zeros((1,65));fg=np.zeros((1,65))
    cv2.grabCut(c,m,None,bg,fg,6,cv2.GC_INIT_WITH_MASK)
    a_=((m==1)|(m==3)).astype(np.uint8)
    # coda: velo chiaro e caldo, si prende per colore
    bx=np.flatnonzero(a_.sum(0)>8); x0,x1=bx[0],bx[-1]; pw=(x1-x0)
    L_=a_[:,x0+int(.08*pw):x0+int(.2*pw)].sum()<a_[:,x1-int(.2*pw):x1-int(.08*pw)].sum()
    lo,hi=(max(0,x0-50),x0+int(.12*pw)) if L_ else (x1-int(.12*pw),x1+50)
    warm=(cx[...,2]-cx[...,0]); tm=np.zeros_like(a_); q=((warm>7)&(mn<236))|(mn<205); tm[:,lo:hi]=q[:,lo:hi]
    tm=cv2.morphologyEx(tm,cv2.MORPH_OPEN,np.ones((2,2)))
    a_=np.maximum(a_,tm); a_[:,lo:hi]=cv2.morphologyEx(a_[:,lo:hi],cv2.MORPH_CLOSE,np.ones((4,4))); bod=cv2.morphologyEx(a_,cv2.MORPH_CLOSE,np.ones((9,9))); bod[:,lo:hi]=a_[:,lo:hi]; a_=bod
    n,l,st,_=cv2.connectedComponentsWithStats(a_); a_=(l==1+np.argmax(st[1:,4])).astype(np.uint8)
    # riempi buchi
    ct,_=cv2.findContours(a_,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); a_=np.zeros_like(a_); cv2.drawContours(a_,ct,-1,1,-1)
    o_=cv2.morphologyEx(a_,cv2.MORPH_OPEN,cv2.getStructuringElement(2,(5,5))); o_[:,lo:hi]=a_[:,lo:hi]; a_=o_
    # riga d'asse
    ys,xs=np.nonzero(a_); 
    pts=np.stack([xs,ys],1).astype(np.float32); mean,ev=cv2.PCACompute(pts,None,maxComponents=1); ang=np.degrees(np.arctan2(ev[0,1],ev[0,0])); ang=(ang+90)%180-90
    M=cv2.getRotationMatrix2D((float(mean[0,0]),float(mean[0,1])),ang,1); 
    al=cv2.GaussianBlur(cv2.erode(a_,np.ones((3,3))).astype(np.float32),(0,0),1.0)
    # toglie il bianco dal bordo
    inn=cv2.erode(a_,np.ones((9,9))); 
    col=c.astype(np.float32); w=cv2.GaussianBlur(inn.astype(np.float32),(0,0),5)[...,None]; ext=cv2.GaussianBlur(col*inn[...,None],(0,0),5)/np.maximum(w,1e-3)
    e=(1-cv2.GaussianBlur(inn.astype(np.float32),(0,0),2))[...,None]*(w>0.02); lum=gr[...,None]
    t=np.clip((lum-150)/70,0,1)*e; col=col*(1-t)+ext*t
    big=(c.shape[1]+200,c.shape[0]+200); M[0,2]+=100;M[1,2]+=100
    col=cv2.warpAffine(col,M,big,flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); al=cv2.warpAffine(al,M,big)
    ys,xs=np.nonzero(al>.05); col=col[ys.min():ys.max()+1,xs.min():xs.max()+1]; al=al[ys.min():ys.max()+1,xs.min():xs.max()+1]
    # testa a destra: la coda e' stretta
    prof=al.sum(0); n_=len(prof)
    if prof[int(n_*.08):int(n_*.2)].sum()>prof[int(n_*.8):int(n_*.92)].sum(): col=col[:,::-1]; al=al[:,::-1]
    # il dorso in alto: dorso piu' scuro
    mid=slice(int(n_*.35),int(n_*.65)); yy=np.arange(al.shape[0])[:,None]; 
    print(k,al.shape,round(ang,2))
    sc=min((CW-16)/al.shape[1],(CH-8)/al.shape[0]); nw,nh=int(al.shape[1]*sc),int(al.shape[0]*sc)
    col=cv2.resize(col,(nw,nh),interpolation=cv2.INTER_AREA); al=cv2.resize(al,(nw,nh),interpolation=cv2.INTER_AREA)
    cell=np.zeros((CH,CW,4),np.float32); ox=(CW-nw)//2; oy=(CH-nh)//2
    # estende il colore oltre il bordo (niente aloni con le mipmap)
    f=np.zeros((CH,CW,3),np.float32); f[oy:oy+nh,ox:ox+nw]=col; aa=np.zeros((CH,CW),np.float32); aa[oy:oy+nh,ox:ox+nw]=al
    sol=(aa>.6).astype(np.float32); acc=f*sol[...,None]; 
    fill=acc.copy(); ww=sol.copy()
    for sg in (2,5,12,40):
        b_=cv2.GaussianBlur(acc,(0,0),sg); w_=cv2.GaussianBlur(sol,(0,0),sg); need=(ww<.5)&(w_>.01); fill[need]=(b_/np.maximum(w_,1e-3)[...,None])[need]; ww[need]=1
    cell[...,:3]=np.where((aa>.6)[...,None],f,fill); cell[...,3]=aa*255
    cells.append(cell)
at=np.concatenate(cells[:8],0); print(at.shape)
cv2.imwrite(W+'/out/pesci.png',np.clip(at,0,255).astype(np.uint8))
bgc=np.full(at.shape[:2]+(3,),(58,91,255),np.float32); a=at[...,3:]/255; v=at[...,:3]*a+bgc*(1-a); cv2.imwrite(W+'/v.jpg',np.clip(v,0,255).astype(np.uint8)[:700])
