# chiude il fondo dei tartufi interi (coperto dalle lamelle nella foto) con la loro stessa scorza ruotata; schiarisce i toni; variante a gleba scura
import cv2, numpy as np
W='/tmp/claude-0/s/628897985262/scratchpad/v6/nerobosco/out/'
def chiudi(nome,out,ang,dx,dy,scala,sx=1,H=None,sfuma=60):
    o=cv2.imread(W+nome+'.png',-1).astype(np.float32); h,w=o.shape[:2]; P=260; H=h+2*P; L=w+2*P
    A=np.zeros((H,L,4),np.float32); A[P:P+h,P:P+w]=o
    pre=A.copy(); pre[...,:3]*=pre[...,3:]/255
    M=cv2.getRotationMatrix2D((L/2,H/2),ang,scala); M[0]=M[0]*1; M[:,2]+=[dx,dy]
    if sx<0: pre=pre[:,::-1]
    B=cv2.warpAffine(pre,M,(L,H),flags=cv2.INTER_CUBIC); ba=np.clip(B[...,3]/255,0,1); bc=B[...,:3]/np.maximum(ba[...,None],1e-3)
    aa=A[...,3]/255; d=cv2.distanceTransform((aa>.5).astype(np.uint8),cv2.DIST_L2,5)
    # la giunta sfuma solo dove dietro c'è la copia
    k=np.clip(d/sfuma,0,1); k=k*k*(3-2*k); k=np.where(ba>.9,k,1.0); k=cv2.GaussianBlur(k.astype(np.float32),(0,0),6)*aa
    yy=np.linspace(0,1,H)[:,None,None]; om=np.clip(1.12-.75*np.clip((yy-.5)*2,0,1),.35,1)
    c=(A[...,:3]*k[...,None]+bc*om*(1-k[...,None])); al=np.maximum(aa,ba)
    al=np.clip(al,0,1); mk=(al>.5).astype(np.uint8); inv=1-mk; n,l,st,_=cv2.connectedComponentsWithStats(inv); bu=np.zeros_like(mk)
    for i in range(1,n):
        if st[i,4]<20000: bu[l==i]=1
    if bu.any():
        z=cv2.dilate(bu,np.ones((9,9),np.uint8),iterations=3); c=cv2.inpaint(np.clip(c,0,255).astype(np.uint8),z,9,cv2.INPAINT_TELEA).astype(np.float32); c*=(1-.6*cv2.GaussianBlur(z.astype(np.float32),(0,0),9))[...,None]; al=np.maximum(al,z)
    e=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(191,191)); q=cv2.resize(cv2.morphologyEx(cv2.resize((al>.5).astype(np.uint8),None,fx=.5,fy=.5),cv2.MORPH_OPEN,cv2.resize(e,(95,95))),(L,H)).astype(np.float32); q=cv2.dilate(q,np.ones((9,9)),iterations=2); al=al*np.clip(cv2.GaussianBlur(q,(0,0),2.5),0,1)
    r=np.dstack([np.clip(c,0,255),al*255]); ys,xs=np.where(al>.05); r=r[ys.min():ys.max()+1,xs.min():xs.max()+1]
    q=1200/max(r.shape[:2]); r=cv2.resize(r,None,fx=q,fy=q,interpolation=cv2.INTER_AREA); cv2.imwrite(W+out+'.png',np.clip(r,0,255).astype(np.uint8)); print(out,r.shape)
chiudi('grande','intero',180,-30,235,.93)
chiudi('piccolo','intero2',180,40,250,.95)
o=cv2.imread(W+'l1.png',-1).astype(np.float32); lab=cv2.cvtColor((o[...,:3]/255),cv2.COLOR_BGR2Lab); L=lab[...,0]; sat=lab[...,2]
t=np.clip((L-48)/40,0,1); v=np.clip((L-85)/12,0,1)**1.2; scura=np.array([24,30,44],float); vena=np.array([178,196,212],float)
d=scura*(.55+.9*t[...,None])*(1-v[...,None])+vena*v[...,None]; k=np.clip((L-34)/14,0,1)[...,None]*np.clip((sat-2)/6,0,1)[...,None]
o[...,:3]=o[...,:3]*(1-k)+d*k; cv2.imwrite(W+'l-nero.png',np.clip(o,0,255).astype(np.uint8))
