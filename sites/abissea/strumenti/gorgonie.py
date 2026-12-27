# Strumento di sviluppo: genera gorgonia-1..3.webp e roccia.webp (numpy, scipy, Pillow). Non e' caricato dalla pagina.
# gorgonie per colonizzazione dello spazio + parete di roccia
import numpy as np, sys
from PIL import Image, ImageDraw, ImageFilter
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
M='sites/abissea/media/'  # da lanciare dalla radice della repo
def fan(seed,asp,out,S=1024):
    r=np.random.default_rng(seed); N=5200
    a=np.pi/2+(r.random(N)-.5)*np.pi*asp; rr=np.sqrt(r.random(N))
    lob=1+.13*np.sin(a*5+seed)+.09*np.sin(a*11+seed*2)
    P=np.c_[np.cos(a)*rr*lob*.47+.5, np.sin(a)*rr*lob*.86+.06]
    P=P[P[:,1]>.10]
    nodes=[[.5,.0]]; par=[-1]; 
    while nodes[-1][1]<.10: nodes.append([.5+(len(nodes)%5-2)*.0006,nodes[-1][1]+.006]); par.append(len(nodes)-2)
    alive=P; step=.0062; done=set()
    for it in range(420):
        nd=np.array(nodes); d,i=cKDTree(nd).query(alive); 
        ok=d>.0105; alive=alive[ok]; i=i[ok]; d=d[ok]
        near=d<.16; 
        if not near.any(): break
        v=(alive[near]-nd[i[near]])/d[near][:,None]; acc=np.zeros_like(nd); np.add.at(acc,i[near],v)
        ids=np.unique(i[near]); new=0
        for k in ids:
            g=acc[k]; L=np.hypot(*g)
            if L<1e-6: continue
            g=g/L+r.normal(0,.22,2)+[0,.12]; g/=np.hypot(*g); q=nd[k]+g*step; key=(k,round(q[0]*400),round(q[1]*400))
            if key in done: continue
            done.add(key); nodes.append(list(q)); par.append(int(k)); new+=1
        if new==0 or len(nodes)>26000: break
    n=len(nodes); nd=np.array(nodes); w=np.zeros(n); 
    ch=np.zeros(n,int)
    for k in range(n-1,0,-1):
        if ch[k]==0: w[k]=1
        w[par[k]]+=w[k]; ch[par[k]]+=1
    dtip=np.zeros(n)
    for k in range(n-1,0,-1): dtip[par[k]]=max(dtip[par[k]],dtip[k]+1)
    SS=2; Z=S*SS; im=Image.new('RGBA',(Z,Z),(0,0,0,0)); D=ImageDraw.Draw(im)
    base=np.array([118,16,46]); mid=np.array([196,30,58]); tip=np.array([255,186,62])
    order=np.argsort(-dtip)
    yel=.5+.5*np.sin(nd[:,0]*7+nd[:,1]*5+seed)
    for k in order:
        if k==0: continue
        p=par[k]; t=np.clip(1-dtip[k]/ (10+34*yel[k]),0,1); c=base*(1-min(1,w[k]**-.25+.15))+mid*min(1,w[k]**-.25+.15); c=c*(1-t)+tip*t
        c=c*(.82+.3*r.random()); th=max(3.2,2.6+w[k]**.42*.95)*Z/2048*1.0
        x0,y0=nd[p][0]*Z,Z-nd[p][1]*Z; x1,y1=nd[k][0]*Z,Z-nd[k][1]*Z
        D.line([x0,y0,x1,y1],fill=tuple(np.clip(c,0,255).astype(int))+(255,),width=int(round(th*1.5))); 
        rd=th*.75; D.ellipse([x1-rd,y1-rd,x1+rd,y1+rd],fill=tuple(np.clip(c,0,255).astype(int))+(255,))
        # polipi
        for _ in range(2):
            an=r.random()*6.28; q=th*1.05+r.random()*2.4*SS; px,py=x1+np.cos(an)*q,y1+np.sin(an)*q; e=.7*SS*(.6+r.random()*.7); cc=c*.55+np.array([255,226,170])*.45
            D.ellipse([px-e,py-e,px+e,py+e],fill=tuple(np.clip(cc,0,255).astype(int))+(200,))
    A=np.asarray(im.resize((S,S),Image.LANCZOS)).astype(float)
    # sangue di colore sotto l'alpha
    rgb=A[...,:3]; al=A[...,3]/255; b=np.stack([gaussian_filter(rgb[...,i]*al,6) for i in range(3)],-1)/np.maximum(gaussian_filter(al,6),1e-3)[...,None]
    rgb=np.where(al[...,None]>.5,rgb,np.clip(b,0,255))
    Image.fromarray(np.dstack([rgb,al*255]).clip(0,255).astype('uint8')).save(M+out,quality=80,alpha_quality=80,method=6); print(out,n)
def rum(h,w,r,base,oct=6,g=2.):
    o=np.zeros((h,w));a=1
    for k in range(oct):
        s=int(base*2**k); q=r.random((s*h//w+3,s+3)); o+=a*np.asarray(Image.fromarray(q.astype('float32')).resize((w,h),Image.BICUBIC)); a/=g
    return (o-o.min())/(o.max()-o.min())
def roccia(seed,out,W=1400,H=1400):
    r=np.random.default_rng(seed); y,x=np.mgrid[0:H,0:W]/W
    big=rum(H,W,r,3,8,1.75); rid=1-abs(rum(H,W,r,5,8,1.7)*2-1); h=big*.6+rid*.5
    # la parete occupa la destra e il basso, con bordo irregolare
    bordo=.60-.42*(y**1.5)+.34*(rum(H,W,r,2,7,1.7)-.5)
    d=x-bordo; al=np.clip(d/.006,0,1); vol=np.clip(d/.30,0,1)**.5
    hh=h*.16+vol*.30; gy,gx=np.gradient(gaussian_filter(hh,1.0)); nx,ny=-gx*W,-gy*W; nz=1.; L=np.sqrt(nx**2+ny**2+nz**2)
    lum=np.clip((-.42*nx-.70*ny+.55*nz)/L,0,1); ao=np.clip((h-gaussian_filter(h,22))*3.2+.75,.15,1.15)
    c1=rum(H,W,r,7,7,1.6); c2=rum(H,W,r,16,6,1.5)
    col=np.array([70,62,72])[None,None]*np.ones((H,W,1)); 
    def mix(m,c): 
        nonlocal col; m=np.clip(m,0,1)[...,None]; col=col*(1-m)+np.array(c)*m
    mix((c1-.52)*9,[150,70,104]); mix((c2-.60)*11,[196,104,60]); mix((.36-c1)*10,[96,92,58]); mix((c2*c1-.44)*14,[214,170,96])
    dots=(r.random((H//5+1,W//5+1))>.93).astype('float32'); dots=np.asarray(Image.fromarray(dots).resize((W,H),Image.BICUBIC)); mix(dots*.6*(c1>.5),[236,196,170])
    rgb=col*(lum*1.35+.12)[...,None]*ao[...,None]
    Image.fromarray(np.dstack([rgb.clip(0,255),al*255]).astype('uint8')).save(M+out,quality=80,method=6); print(out)
fan(3,.86,'gorgonia-1.webp'); fan(8,.70,'gorgonia-2.webp'); fan(14,1.0,'gorgonia-3.webp'); roccia(5,'roccia.webp')
