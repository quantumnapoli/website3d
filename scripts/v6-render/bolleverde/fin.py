import sys, cv2, numpy as np
W,S=sys.argv[1:3]
def salva(o,n,h,q=86):
    k=h/o.shape[0]
    if k<1:
        f=o.astype(np.float32)/255; f[...,:3]*=f[...,3:]; f=cv2.resize(f,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); f[...,:3]/=np.maximum(f[...,3:],1e-3); o=(np.clip(f,0,1)*255).astype(np.uint8)
    cv2.imwrite(f'{S}/media/{n}.webp',o,[cv2.IMWRITE_WEBP_QUALITY,q]); print(n,o.shape)
# tono: (saturazione, guadagni b,g,r, gamma)
T={'pompelmo':(1.12,.95,1,1.04,.95),'limone':(1.2,.8,1.04,1.1,.86),'lavanda':(1.05,1.03,1.02,1.08,.86),'arancia':(1.1,.9,1.02,1.06,.92),'rosmarino':(1.35,.86,1.06,1.0,.9),'avena':(1.1,.92,1.02,1.08,.84)}
for n,(sa,b,g,r,ga) in T.items():
    o=cv2.imread(f'{W}/cut/{n}.png',-1); a=(o[...,3]>128).astype(np.uint8)
    cn,_=cv2.findContours(a,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); c=max(cn,key=cv2.contourArea)
    # bordo: profilo robusto (mediana mobile delle distanze per lato), poi angoli tondi
    H,Wd=a.shape; L=np.array([np.where(a[y])[0][[0,-1]] if a[y].any() else (Wd//2,Wd//2) for y in range(H)],float); U=np.array([np.where(a[:,x])[0][[0,-1]] if a[:,x].any() else (H//2,H//2) for x in range(Wd)],float)
    def fit(v,lo,hi):
        t=np.arange(len(v)); s=slice(int(len(v)*.06),int(len(v)*.94)); p=np.polyfit(t[s],v[s],3); e=np.abs(np.polyval(p,t[s])-v[s]); k=e<np.percentile(e,75); return np.polyval(np.polyfit(t[s][k],v[s][k],3),t)
    l,rr=fit(L[:,0],0,0)+5,fit(L[:,1],0,0)-5; u,d=fit(U[:,0],0,0)+5,fit(U[:,1],0,0)-5
    yy,xx=np.mgrid[0:H,0:Wd].astype(np.float32)
    dx=np.minimum(xx-l[:,None],rr[:,None]-xx); dy=np.minimum(yy-u[None],d[None]-yy); R=17
    sd=np.where((dx<R)&(dy<R),R-np.hypot(np.maximum(R-dx,0),np.maximum(R-dy,0)),np.minimum(dx,dy))
    al=np.clip(sd/1.6+.5,0,1)
    f=o[...,:3].astype(np.float32)/255; f=np.clip(f*[b,g,r],0,1)**ga; m=f.mean(2,keepdims=True); f=np.clip(m+(f-m)*sa,0,1)
    # smusso leggero: luce in alto a sinistra, ombra in basso a destra
    e=np.clip(1-sd/15,0,1)**2; lt=np.where((np.minimum(yy-u[None],xx-l[:,None])<np.minimum(d[None]-yy,rr[:,None]-xx)),1,-1)
    f=np.clip(f*(1+.12*(e*lt)[...,None]),0,1)
    salva(np.dstack([f*255,al*255]).astype(np.uint8),n,880)
for n,h in (('limoni',640),('lime',373),('pompelmo_i',560),('fetta',380),('menta',259)):
    o=cv2.imread(f'{W}/cut/{n}.png',-1)
    if n in('pompelmo_i','limoni','fetta'):
        # buchi bianchi fra foglia e frutto
        b=(o[...,:3].min(2)> (236 if n=='fetta' else 244)).astype(np.uint8); q,l,st,_=cv2.connectedComponentsWithStats(b)
        for i in range(1,q):
            if st[i,4]>250 and (n!='fetta' or st[i,1]+st[i,3]>o.shape[0]*.93): o[...,3][cv2.dilate((l==i).astype(np.uint8),np.ones((5,5),np.uint8))>0]=0
    salva(o,n,h)
