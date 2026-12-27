# Quattro sospensioni in ceramica: sagoma ricavata riga per riga dal bordo reale, poi atlante RGBA.
import cv2, numpy as np, sys
from scipy.signal import savgol_filter
from scipy.ndimage import gaussian_filter, gaussian_filter1d
B='/tmp/claude-0/s/628897985262/scratchpad/v6/lucemorbida'; OUT=B+'/lav/'
im=cv2.imread(B+'/ceramica/o.jpg').astype(np.float32); K=4096/1500
CX=[214,604,980,1368]; TOP=[566,566,563,566]; BOT=[1226,1219,1218,1222]
CW,CH=560,1000   # cella
cel=[]
for i,(cx,t,b) in enumerate(zip(CX,TOP,BOT)):
    x0=int((cx-205)*K); y0=int((t-14)*K); w=int(410*K); h=int((b-t+28)*K)
    pad=max(0,x0+w-4096)
    p=im[y0:y0+h, max(0,x0):min(4096,x0+w)]
    if pad: p=cv2.copyMakeBorder(p,0,0,0,pad,cv2.BORDER_REPLICATE)
    lab=cv2.cvtColor((gaussian_filter(p,(2,2,0))/255).astype(np.float32),cv2.COLOR_BGR2LAB)
    H,W=lab.shape[:2]; c=int(cx*K)-x0
    # gradiente cromatico orizzontale
    gx=np.sqrt(((np.roll(lab,-5,1)-np.roll(lab,5,1))**2).sum(2))
    L=np.zeros(H);R=np.zeros(H)
    def att(y): # semilarghezza attesa in unita' 1500
        v=y/K+t-14
        pts=[(t,24),(t+20,28),(t+42,54),(t+56,70),(t+64,72),(t+180,84),(t+330,118),(t+470,152),(t+580,176),(t+622,181),(t+645,172),(t+660,90)]
        return np.interp(v,[q[0] for q in pts],[q[1] for q in pts])*K*(1.0)
    for y in range(H):
        a=att(y); m=40
        s=gx[y]
        l0=int(max(6,c-a-m)); l1=int(c-a+m); r0=int(c+a-m); r1=int(min(W-6,c+a+m))
        pesi=np.exp(-((np.arange(l0,l1)-(c-a))/30.)**2); L[y]=l0+np.argmax(s[l0:l1]*pesi)
        pesi=np.exp(-((np.arange(r0,r1)-(c+a))/30.)**2); R[y]=r0+np.argmax(s[r0:r1]*pesi) if r1>r0 else W
    from scipy.ndimage import median_filter
    L=gaussian_filter1d(median_filter(L,31),5); R=gaussian_filter1d(median_filter(R,31),5)
    if i==3: # lampada tagliata dall'inquadratura: bordo destro per simmetria
        lim=4096-x0-10; ax=(L+R)/2; y1=np.argmax(R>lim-14); asse=np.median(ax[int(100*K):y1-20]); 
        R2=2*asse-L; R=np.where(np.arange(H)<y1-60,R,R2); R=gaussian_filter1d(R,12)
    # tratto dritto: curva di quarto grado robusta (il bordo reale e' una curva continua)
    def liscia(E):
        a=int(72*K);z=int(596*K);y=np.arange(a,z);v=E[a:z].copy();ok=np.ones(len(y),bool)
        for _ in range(12):
            c_=np.polyfit((y[ok]-a)/1000.,v[ok],4);r=np.abs(v-np.polyval(c_,(y-a)/1000.));ok=r<max(3.,2.0*np.median(r[ok]))
        f=np.polyval(c_,(y-a)/1000.);w=np.clip(np.minimum(y-a,z-1-y)/60.,0,1);w=np.where(np.abs(f-v)>6,1,w);w=gaussian_filter1d(w,12)
        E=E.copy();E[a:z]=f*w+v*(1-w);return gaussian_filter1d(E,3)
    L=liscia(L);R=liscia(R)
    # fondo: colonna per colonna
    yb=np.zeros(W)+H
    gy=np.sqrt(((np.roll(lab,-5,0)-np.roll(lab,5,0))**2).sum(2))
    bt=int((b-t+14)*K); xs=np.arange(W); 
    hw=(R[int(bt-30*K)]-L[int(bt-30*K)])/2; cc=(R[int(bt-30*K)]+L[int(bt-30*K)])/2
    U=(xs-cc)/hw
    yy=[];xx=[]
    for x in range(int(cc-hw*.85),int(min(cc+hw*.85,4096-x0-8)),4):
        e=bt-hw*.16*(1-np.sqrt(max(0,1-((x-cc)/hw)**2)))
        a0=int(e-26);a1=int(min(H-6,e+26)); yy.append(a0+np.argmax(gy[a0:a1,x]*np.exp(-((np.arange(a0,a1)-e)/22.)**2))); xx.append((x-cc)/hw)
    # ellisse adattata: y = a - q*(1-sqrt(1-u^2)) + s*u
    A=np.stack([np.ones(len(xx)),-(1-np.sqrt(1-np.array(xx)**2)),np.array(xx)],1); sol=np.linalg.lstsq(A,np.array(yy),rcond=None)[0]
    res=np.array(yy)-A@sol; ok=np.abs(res)<8; sol=np.linalg.lstsq(A[ok],np.array(yy)[ok],rcond=None)[0]; print(i,'fondo',sol,'asse',cc,hw)
    u=np.clip(U,-1,1); yb=sol[0]-sol[1]*(1-np.sqrt(1-u*u))+sol[2]*u
    # riempimento della parte fuori quadro
    q=p.copy()
    if i==3:
        lim=4096-x0-6; 
        for y in range(H):
            if R[y]>lim-4:
                a=lim-260; dx=np.arange(a,min(W,int(R[y])+12)); sx=a+(dx-a)*(lim-a)/(R[y]+6-a); 
                q[y,dx]=np.stack([np.interp(sx,np.arange(W),p[y,:,k]) for k in range(3)],1)
    ys=np.arange(H)[:,None]; xs=np.arange(W)[None]
    e=3.0  # si entra di qualche pixel per non portarsi dietro il fondo
    al=np.clip((xs-(L[:,None]+e))/2+.5,0,1)*np.clip(((R[:,None]-e)-xs)/2+.5,0,1)*np.clip(((yb[None]-e)-ys)/2+.5,0,1)*np.clip((ys-13*K)/2,0,1)
    # colore esteso oltre il bordo
    m=(al>.98).astype(np.uint8); 
    num=q*m[...,None]; 
    est=q.copy(); den=m.astype(np.float32); ac=num.copy()
    for s in (3,8,20,60):
        n2=np.stack([gaussian_filter(num[...,k],s) for k in range(3)],2); d2=gaussian_filter(den,s)[...,None]
        est=np.where((ac.sum(2,keepdims=True)>0),ac,np.where(d2>.02,n2/np.maximum(d2,1e-4),0)); ac=est.copy()
    rgba=np.dstack([est,al*255]).clip(0,255)
    k2=CH/(H); r=cv2.resize(rgba.astype(np.float32),(int(W*k2),CH),interpolation=cv2.INTER_AREA)
    c2=np.zeros((CH,CW,4),np.float32); o=int(CW/2-cc*k2); a0=max(0,o); s0=max(0,-o); n=min(CW-a0,r.shape[1]-s0); c2[:,a0:a0+n]=r[:,s0:s0+n]; cel.append(c2); print(i,'mm per px cella: alta',CH, 'corpo da',13*K*k2,'a',sol[0]*k2)
at=np.hstack(cel).clip(0,255).astype(np.uint8); cv2.imwrite(OUT+'atlante.png',at)
bg=np.full(at.shape[:2]+(3,),(94,52,184)[::1],np.float32); a=at[...,3:]/255.; pv=bg*(1-a)+at[...,:3]*a; cv2.imwrite(OUT+'atlante-prova.jpg',pv)
# cavi: striscia raddrizzata per ogni lampada, 24 px di larghezza
cav=[]
for cx,(xa,xb) in zip(CX,[(224,216),(608,603),(978,979),(1366,1369)]):
    st=[]
    for y in range(20,540):
        x=(xa+(xb-xa)*y/540)*K; r=im[int(y*K),int(x-26):int(x+26)]; d=np.abs(r-r[[0,-1]].mean(0)).sum(1); g=(np.arange(52)*d).sum()/d.sum(); g=int(round(x-26+g)); st.append(im[int(y*K),g-10:g+10])
    cav.append(np.array(st))
c=np.hstack(cav); cv2.imwrite(OUT+'cavi.png',c); print(c.shape)
