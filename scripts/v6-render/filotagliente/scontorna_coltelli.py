# Scontorna i cinque coltelli della foto Envato (lama chiara su fondo bianco: si cerca il bordo riga per riga).
# Uso: python3 -I scontorna_coltelli.py <foto.jpg> <cartella-uscita>
import cv2, numpy as np, sys, json, os
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
im = cv2.imread(src); H, W = im.shape[:2]
K = [ # nome, x0,x1 colonna, punta (x,y), spalla dorso (sinistra), punti del tallone
 ('cuoco',      700,1330, (873,235),  [(1250,2366),(1140,2405),(1100,2425),(1062,2455)]),
 ('filetto',   1370,1850, (1538,226), [(1778,2394),(1712,2430)]),
 ('pane',      1980,2470, (2310,196), [(2388,2360),(2315,2400)]),
 ('multiuso',  2560,2920, (2660,1224),[(2853,2600),(2849,2606)]),
 ('spelucchino',3040,3400,(3153,1500),[(3343,2600),(3339,2608)]),
]
# punte: rilevate a mano a 200% (il fondo e la lama li' hanno lo stesso bianco)
SX={'cuoco':[(871,234),(855,262),(840,312),(820,380),(807,455)],
 'filetto':[(1535,224),(1525,245),(1510,290),(1497,337),(1480,425),(1472,485)],
 'pane':[(2310,193),(2230,240),(2170,287),(2122,322),(2092,352),(2070,392),(2057,435),(2054,467)],
 'multiuso':[(2660,1219),(2648,1245),(2640,1280),(2631,1335),(2626,1415)],
 'spelucchino':[(3153,1500),(3142,1530),(3132,1575),(3124,1645),(3119,1730)]}
DX={'cuoco':[(876,235),(905,270),(940,322),(980,397)],
 'filetto':[(1541,224),(1580,290),(1612,355),(1640,450)],
 'pane':[(2314,193),(2318,199)],
 'multiuso':[(2664,1212),(2690,1250),(2720,1305),(2750,1375),(2777,1485)],
 'spelucchino':[(3156,1500),(3165,1510),(3185,1545),(3215,1605),(3245,1675),(3270,1765)]}
from scipy.interpolate import PchipInterpolator as PI
def innesta(v,p,x0,ty):
    p=np.array(p,float); f=PI(p[:,1],p[:,0]-x0); fine=int(p[-1,1])-ty; v=v.astype(float).copy()
    d=v[fine]-f(p[-1,1])
    for i in range(fine): v[i]=f(max(ty+i,p[0,1]))+(d*max(0,(i-fine+60)/60) if fine>70 else 0)
    return v
def seam(cost, start, step=6, slope=None):
    h,w=cost.shape; D=np.full((h,w),1e9,np.float32); P=np.zeros((h,w),np.int16)
    D[0,start]=0
    for y in range(1,h):
        best=np.full(w,1e9,np.float32); arg=np.zeros(w,np.int16)
        for d in range(-step,step+1):
            s=np.full(w,1e9,np.float32)
            if d>=0: s[d:]=D[y-1,:w-d]+.15*d
            else: s[:d]=D[y-1,-d:]-.15*d
            m=s<best; best[m]=s[m]; arg[m]=d
        D[y]=best+cost[y]; P[y]=arg
    x=int(D[-1].argmin()); r=[x]
    for y in range(h-1,0,-1): x-=P[y,x]; r.append(x)
    return np.array(r[::-1])
dati={}
for n,x0,x1,(tx,ty),heel in K:
    c=im[:,x0:x1]; g=cv2.cvtColor(c,cv2.COLOR_BGR2GRAY).astype(np.float32)
    hy=heel[0][1]; w=x1-x0
    # bordo sinistro (dorso): gradiente orizzontale piu' forte
    b=cv2.GaussianBlur(g,(1,0) if 0 else (3,9),0)
    gx=np.abs(cv2.Sobel(b,cv2.CV_32F,1,0,ksize=3))/8
    reg=gx[ty:hy].copy(); hx=heel[0][0]-x0
    # bordo destro: ultimo pixel non bianco
    mn=c.min(axis=2); R=[]
    for y in range(ty,hy):
        row=(cv2.blur(mn[y:y+1].astype(np.float32),(3,1))[0]<249)
        idx=np.where(row[:hx+14])[0]
        R.append(idx.max() if len(idx) else tx-x0)
    R=np.array(R,float)
    if n!='pane':
        R=cv2.medianBlur(R.astype(np.float32).reshape(-1,1),5).ravel()
        k=np.ones(25)/25; R=np.convolve(np.pad(R,12,'edge'),k,'valid')
    else: R=cv2.medianBlur(R.astype(np.float32).reshape(-1,1),5).ravel()
    for i in range(len(R)):  # il dorso sta sempre a sinistra del filo
        reg[i,max(0,int(R[i])-14 if i>60 else int(R[i])+1):]=0
        # penalizza la zona interna della lama
    L=seam(6-np.minimum(reg,18), tx-x0, step=8)
    L=np.convolve(np.pad(L.astype(float),10,'edge'),np.ones(21)/21,'valid')
    pts=[(L[i]+1.5,ty+i) for i in range(len(L))]
    pr=[(R[i]-1.0,ty+i) for i in range(len(R))]
    lx=L[-1]+1.5
    L=innesta(L,SX[n],x0,ty); R=innesta(R,DX[n],x0,ty); R=np.minimum(R,hx+.5)
    if n in('cuoco','filetto'): R[-1100:]-=2.5
    pts=[(L[i]+1.5,ty+i) for i in range(len(L))]; pr=[(R[i]-1.0,ty+i) for i in range(len(R))]
    poly=pr+[(a-x0,b_) for a,b_ in heel]+[(lx,heel[-1][1])]+pts[::-1]
    SS=4
    m=np.zeros((H,w),np.uint8)
    cv2.fillPoly(m,[np.round(np.array(poly)*16).astype(np.int32)],255,cv2.LINE_AA,4)
    # manico: saturazione del legno
    hsv=cv2.cvtColor(c,cv2.COLOR_BGR2HSV); hm=((hsv[...,1]>70)&((hsv[...,0]<32)|(hsv[...,0]>168))&(hsv[...,2]<252)).astype(np.uint8)
    hm|=((hsv[...,2]<110)).astype(np.uint8); hm[:hy-140]=0
    hm=cv2.morphologyEx(hm,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(15,15)))
    nl,lab,st,_=cv2.connectedComponentsWithStats(hm); j=1+st[1:,4].argmax()
    cs,_=cv2.findContours((lab==j).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    hm=np.zeros_like(hm); cv2.drawContours(hm,[max(cs,key=cv2.contourArea)],-1,1,-1)
    hm=cv2.morphologyEx(hm,cv2.MORPH_OPEN,cv2.getStructuringElement(2,(17,17)))
    hf=cv2.GaussianBlur(hm.astype(np.float32),(0,0),2.4); hf=np.clip((hf-.55)*5,0,1)
    a=np.maximum(m/255.,hf)
    ys=np.where(a.max(1)>.5)[0]; xs=np.where(a.max(0)>.5)[0]
    y0,y1,xa,xb=ys[0]-6,ys[-1]+8,xs[0]-6,xs[-1]+8
    xa=max(0,xa)
    # tono: la lama sovraesposta torna acciaio (curva sui chiari, solo dove non c'e' legno)
    f=c.astype(np.float32)/255; gg=f.mean(2,keepdims=True); lama=np.clip(1-cv2.GaussianBlur(hm.astype(np.float32),(0,0),1.5),0,1)[...,None]
    q=1 if n=='cuoco' else 1.9 if n=='filetto' else 2.8
    t=np.power(f,q)*np.array([1.0,.985,.965]); u=np.linspace(0,1,w)[None,:,None]
    c=((t*lama+f*(1-lama))*255).clip(0,255).astype(np.uint8)
    rgba=np.dstack([c,(a*255).astype(np.uint8)])[y0:y1,xa:xb]
    # orizzontale: punta a destra, filo in basso
    r=cv2.rotate(rgba,cv2.ROTATE_90_CLOCKWISE)
    cv2.imwrite(f'{out}/{n}.png',r); 
    # tallone in coordinate ruotate: x'=(y1-1-y), y'=x-xa
    dati[n]=dict(w=r.shape[1],h=r.shape[0],tallone=int(y1-1-hy),filo=int(heel[0][0]-x0-xa))
    print(n,dati[n])
json.dump(dati,open(out+'/dati.json','w'))
