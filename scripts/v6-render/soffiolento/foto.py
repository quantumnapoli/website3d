import cv2,numpy as np,sys
W,S=sys.argv[1:3]
def salva(n,im,q=86): cv2.imwrite(f'{S}/media/{n}',np.clip(im,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
# --- vasi: dal bianco alla trasparenza vera (il vetro resta trasparente)
im=cv2.imread(W+'/f1/s.jpg').astype(np.float32); k=5750/1400
for n,(x0,x1,y0,y1,piede) in {'rosa':(98,397,70,985,975),'ambra':(390,766,455,990,980),'lime':(757,1022,284,985,976),'lilla':(1015,1335,385,980,972)}.items():
    c=im[int(y0*k):int(y1*k),int(x0*k):int(x1*k)]/255.; H=1240 if n in('rosa','lime') else 900; s=min(1,H/c.shape[0]); c=cv2.resize(c,None,fx=s,fy=s,interpolation=cv2.INTER_AREA); h,w=c.shape[:2]
    # toglie i pezzi dei vicini e le ombre fuori dal vetro: componente connessa piu' grande
    a=1-np.minimum(1,c.min(2)/.992); sat=c.max(2)-c.min(2); m=((sat>.035)|(a>.30)).astype(np.uint8)
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); 
    cnt,lab,st,_=cv2.connectedComponentsWithStats(m); j=1+np.argmax(st[1:,4]); m=(lab==j).astype(np.uint8)
    cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); m=np.zeros((h,w),np.uint8); cv2.drawContours(m,[max(cs,key=cv2.contourArea)],-1,1,-1)
    # il vaso e' simmetrico: per ogni riga vale la meta' piu' stretta, cosi' cadono i pezzi dei vicini
    A0,A1={'rosa':(251.5,251.5),'ambra':(572,578.5),'lime':(890,890.5),'lilla':(1169.5,1174)}[n]
    for y in range(h):
        ax=((A0+(A1-A0)*y/h)-x0)*k*s; v=np.where(m[y])[0]; i=int(ax)
        if len(v)==0: continue
        r=m[y]; z=np.where(r[:i]==0)[0]; L=i-(z[-1]+1 if len(z) else 0); z=np.where(r[i:]==0)[0]; R=z[0] if len(z) else w-i; Y=y0+y/(k*s); T={'rosa':[(0,300),(900,142),(975,142)],'ambra':[(0,300),(860,176),(930,182),(955,178),(985,120)],'lime':[(0,126),(940,126),(960,122),(985,90)],'lilla':[(0,300),(860,145),(900,131),(935,112),(955,103),(970,88),(980,60)]}[n]; q=min(min(L,R)+2.5*s*k,np.interp(Y,*zip(*T))*k*s); m[y,:max(0,int(ax-q))]=0; m[y,int(ax+q)+1:]=0
    if n=='lilla':
        for y in range(int((930-y0)*k*s),int((971-y0)*k*s)): Y=y0+y/(k*s); ax=(1174-x0)*k*s; q=(100-2*max(0,Y-945)*max(0,Y-945)/26)*k*s; m[y,int(ax-q):int(ax+q)]=1
    mm=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.1); mm=np.clip((mm-.35)/.5,0,1)
    base=int((piede-y0)*k*s); yy=np.arange(h)[:,None]; mm=mm*np.clip((base+3-yy)/5,0,1)
    a=np.maximum(a,.05)*mm; col=np.clip((c-(1-a[...,None]))/np.maximum(a[...,None],.02),0,1); col=np.where((a>.0)[...,None],np.where(a[...,None]<.051,1,col),0)
    ys,xs=np.where(a>.03); o=np.dstack([col,a])[ys.min():ys.max()+1,xs.min():xs.max()+1]; print(n,o.shape,round(o.shape[0]/(s*k),1)); salva(f'vaso-{n}.webp',o*255,80)
# --- bicchieri: fondo portato a bianco
g=cv2.imread(W+'/f2/s.jpg').astype(np.float32)/255; g=cv2.resize(g,(2400,1405),interpolation=cv2.INTER_AREA); h,w=g.shape[:2]
sat=g.max(2)-g.min(2); lum=g.min(2); f=(sat<.022)&(lum>.86); p=cv2.resize(g,(240,140),interpolation=cv2.INTER_AREA); q=cv2.resize(f.astype(np.float32),(240,140),interpolation=cv2.INTER_AREA)
q[25:120]*=.02; b=cv2.GaussianBlur(p*q[...,None],(0,0),34)/np.maximum(cv2.GaussianBlur(q,(0,0),34),1e-5)[...,None]; b=cv2.resize(b,(w,h),interpolation=cv2.INTER_CUBIC)
g=np.clip(g/(b*.985),0,1); yy,xx=np.mgrid[0:h,0:w]; e=np.minimum.reduce([yy/90,(h-1-yy)/140,xx/40,(w-1-xx)/50]); e=np.clip(e,0,1); e=e*e*(3-2*e); g=g*e[...,None]+(1-e[...,None])
salva('bicchieri.webp',g*255,84); r=cv2.rotate(cv2.resize(g,(1700,995),interpolation=cv2.INTER_AREA),cv2.ROTATE_90_COUNTERCLOCKWISE); salva('bicchieri-p.webp',r*255,82)
# --- lampada: tolto il fondo oliva, resta solo la luce (si somma al fondo scuro)
l=cv2.imread(W+'/f3/s.jpg').astype(np.float32)/255; print('fondo',l[50:200,50:400].mean((0,1))[::-1]*255, l[4300:,50:400].mean((0,1))[::-1]*255)
bg=np.array([53,67,73],np.float32)/255; nb=np.array([0x3a,0x1b,0x22],np.float32)/255  # #221b3a
l=l[0:3800,330:2470]; l=cv2.resize(l,(1080,int(3800*1080/2140)),interpolation=cv2.INTER_AREA); d=l-bg; d[np.abs(d).max(2)<.012]=0; d[:,-60:]=0; d[:,:8]=0; d[-60:]=0
salva('lampada.webp',np.clip(nb+d*1.12,0,1)*255,86); L=np.maximum(d,0); off=nb+np.minimum(d,0)*.9+np.minimum(L*.30,.16); salva('lampada-spenta.webp',np.clip(off,0,1)*255,84); print('lamp',l.shape)
