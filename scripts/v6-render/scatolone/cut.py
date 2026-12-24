import cv2,numpy as np
from scipy import ndimage as nd
B='/tmp/claude-0/s/628897985262/scratchpad/v6/scatolone/'; OUT=B+'cut/'
def save(n,bgr,a,maxs,q=84):
    ys,xs=np.where(a>.03); y0,y1,x0,x1=max(ys.min()-3,0),ys.max()+4,max(xs.min()-3,0),xs.max()+4
    bgr=bgr[y0:y1,x0:x1].astype('float32'); a=a[y0:y1,x0:x1].astype('float32')
    # colore dei bordi preso dall'interno
    solid=a>.98
    if solid.any():
        i=nd.distance_transform_edt(~solid,return_distances=False,return_indices=True); near=bgr[i[0],i[1]]
        w=(a<.98)[...,None]; bgr=np.where(w,near,bgr)
    k=min(1,maxs/max(a.shape)); 
    p=cv2.resize(bgr*a[...,None],None,fx=k,fy=k,interpolation=cv2.INTER_AREA); aa=cv2.resize(a,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
    c=p/np.maximum(aa,1e-3)[...,None]
    o=np.dstack([np.clip(c,0,255),aa*255]).astype('uint8'); cv2.imwrite(OUT+n+'.png',o); print(n,o.shape)
im=cv2.imread(B+'mobili/o.jpg'); m=im.min(2)
R=dict(sgabello=(220,364,1036,980,700),specchio=(1240,332,1828,1668,800),gialla=(1936,336,2996,1688,950),pouf=(3088,380,3948,1028,600),grigia=(4192,416,5272,1576,800),toletta=(5716,132,6564,1544,900),paravento=(224,1060,992,3776,1000),verde=(3168,1096,3824,2552,1100),uovo=(5608,1580,6792,3712,1100),azzurra=(4084,1620,5368,2616,900),tavolino=(1324,1964,2912,2692,1000),bianco=(3360,2640,5332,3728,1300),scuro=(1180,2744,3180,3692,1300))
for n,(x0,y0,x1,y1,s) in R.items():
    c=im[y0:y1,x0:x1]; f=m[y0:y1,x0:x1]<250
    f=nd.binary_opening(f,iterations=2)
    l,k=nd.label(f); 
    if k>1:
        sz=nd.sum(f,l,range(1,k+1)); f=np.isin(l,[i+1 for i,v in enumerate(sz) if v>1500])
    l,k=nd.label(~f)
    if k>1:
        sz=nd.sum(~f,l,range(1,k+1)); f|=np.isin(l,[i+1 for i,v in enumerate(sz) if v<2500])
    if n=='specchio':
        f=nd.binary_closing(np.pad(f,30),iterations=12)[30:-30,30:-30]; f=nd.binary_fill_holes(f); c=c.copy(); h,w=f.shape
        yy,xx=np.mgrid[0:h,0:w]; t=((xx/w*.5+yy/h)/1.5)[...,None]; g=np.array([235,214,196])*(1-t)+np.array([252,244,238])*t
        z=(c.min(2)>228)[...,None]; c=np.where(z,g+ (np.sin((xx*1.0+yy*.8)/160)[...,None]>.72)*9,c).clip(0,255)
    if n in('pouf','paravento','sgabello','uovo','toletta','grigia'):
        q={'pouf':.9,'paravento':.955,'sgabello':.9,'uovo':.78,'toletta':.93,'grigia':.93}[n]; h=f.shape[0]; sat=c.max(2).astype(int)-c.min(2); d=(c.min(2)>(150 if n=='pouf' else 188))&(sat<26); d[:int(h*q)]=False; f&=~nd.binary_dilation(d,iterations=2); f=nd.binary_opening(f,iterations=3) if n!='uovo' else f
    f=nd.binary_erosion(f,iterations=1); a=cv2.GaussianBlur(f.astype('float32'),(0,0),1.2); a=np.clip((a-.25)/.65,0,1)
    if n=='bianco': L=c.astype('float32')/255; c=np.clip((L**1.15)*np.array([86,96,255])*1.12+ (L**6)*18,0,255)
    save(n,c,a,s)
# foto delle scatole, fondo azzurro
s=cv2.imread(B+'scatole/o.jpg'); K=5256/1575
def poly(pts,sh):
    z=np.zeros(sh[:2],'uint8'); cv2.fillPoly(z,[ (np.array(pts)*K).astype('int32')],255); return z>0
def chroma(r):
    x0,y0,x1,y1=[int(v*K) for v in r]; c=s[y0:y1,x0:x1].astype('float32'); b,g,rr=c[...,0],c[...,1],c[...,2]
    t=(b-rr)/np.maximum(b,1); a=1-np.clip((t-.10)/.16,0,1); a=nd.grey_erosion(a,3); a=cv2.GaussianBlur(a,(0,0),.8)
    lim=np.maximum(rr,g*.96)+4; c[...,0]=np.minimum(b,lim); c[...,1]=np.minimum(g,np.maximum(rr,c[...,0])*1.12+14); return c,a,(x0,y0)
def taglia(n,r,pts,maxs,box=False):
    c,a,(x0,y0)=chroma(r); p=poly(pts,s.shape)[y0:y0+a.shape[0],x0:x0+a.shape[1]]; p=cv2.GaussianBlur(p.astype('float32'),(0,0),1)
    if box:
        L=c.max(2); w=np.clip((c[...,0]/np.maximum(c[...,2],1)-.70)/.12,0,1)[...,None]; c=c*(1-w)+(L[...,None]*np.array([.67,.84,1.]))*w
    else:
        v=np.clip((c.max(2)-c.min(2))/np.maximum(c.max(2),1)*4-.6,0,1)[...,None]; c=255*(c/255)**.72*(1-v+v*np.array([.86,1.06,1.0]))
        if n=='agave': g=c.mean(2)[...,None]; yy=(np.arange(c.shape[0])/c.shape[0]>.57)[:,None,None]; c=np.where(yy,g*np.array([.98,.99,1.02]),c)
    a=p if box else a*p; save(n,c,np.clip(a,0,1),maxs)
taglia('pianta',(1125,395,1352,900),[(1125,395),(1352,395),(1352,640),(1311,660),(1311,884),(1250,900),(1188,888),(1188,862),(1125,800)],1000)
taglia('erba',(405,780,625,1246),[(405,780),(625,780),(625,1246),(478,1246),(476,985),(405,970)],900)
taglia('agave',(155,188,245,297),[(155,188),(245,188),(245,297),(155,296)],420)
taglia('tazza',(200,404,284,470),[(200,404),(284,404),(284,470),(200,470)],10) if 0 else None
taglia('scatola-piccola',(88,294,370,470),[(91,298),(134,295),(190,296),(258,300),(261,297),(303,298),(342,301),(367,304),(367,341),(366,345),(364,458),(345,468),(98,466),(100,340),(91,337)],800,True)
taglia('scatola-media',(2,456,436,736),[(5,461),(200,466),(205,470),(262,470),(266,465),(345,468),(360,464),(396,465),(431,474),(430,513),(427,514),(431,600),(429,716),(424,720),(22,733),(10,716),(12,514),(4,506)],1000,True)
taglia('scatola-grande',(0,960,480,1350),[(0,1014),(72,1053),(471,995),(476,1262),(83,1347),(0,1290)],1000,True)
taglia('quadro',(1138,980,1302,1340),[(1189,983),(1299,1032),(1249,1337),(1142,1268)],700,True)
# cartone: faccia anteriore della scatola grande a destra, raddrizzata
q=np.float32([[1325,700],[1572,705],[1572,950],[1325,940]])*K; W=1024
H=cv2.getPerspectiveTransform(q,np.float32([[0,0],[W,0],[W,W],[0,W]])); t=cv2.warpPerspective(s,H,(W,W)).astype('float32')
lo=cv2.GaussianBlur(t,(0,0),60); t=t-lo+t.mean((0,1)); t=np.clip((t-t.mean((0,1)))*1.25+t.mean((0,1)),0,255)
f=t.copy(); 
for ax in(0,1):  # raccordo dei bordi
    r=np.roll(f,W//2,ax); d=np.abs(np.arange(W)-W/2)/(W/2); w=np.clip((d-.0)/.25,0,1); w=w*w*(3-2*w); w=w[:,None,None] if ax==0 else w[None,:,None]
    f=r*w+f*(1-w)
cv2.imwrite(OUT+'cartone.jpg',f,[1,86]); print('cartone',f.mean((0,1)))
# tazza dalla foto: giallo
c=s[int(402*K):int(471*K),int(198*K):int(286*K)].astype('float32'); a=((c[...,2]-c[...,0])>95)&(c[...,2]>120)
a=nd.binary_closing(a,iterations=3); a=nd.binary_fill_holes(a)&~((~a)&(nd.distance_transform_edt(~a)>12)); 
hh,ww=a.shape; Y_,X_=np.mgrid[0:hh,0:ww]; a&=~((c[...,0]/np.maximum(c[...,2],1)>.36)&((X_>ww*.68)|(Y_>hh*.93)|(X_<ww*.1)));
l,k=nd.label(a); a=l==(1+np.argmax(nd.sum(a,l,range(1,k+1)))); a=cv2.GaussianBlur(nd.binary_erosion(a,iterations=2).astype('float32'),(0,0),1); save('tazza',c,a,300)
# camion
t=cv2.imread(B+'camion/o.jpg').astype('float32'); k=6464/1600; mm=t.min(2); f=nd.binary_opening(mm<251,iterations=2)
yy,xx=np.mgrid[0:t.shape[0],0:t.shape[1]]; X=xx/k;Y=yy/k
corpo=f&((Y<791)|(((X-346)**2+(Y-776)**2)<71.5**2)|(((X-1056)**2+(Y-790)**2)<71.5**2)|((X>1130)&(X<1157)&(Y<817)&(Y<790+ (X-1130)*1.05)))
corpo&=~((X<190)&(Y>788)); corpo&=~((X>1157)&(Y>787)); corpo&=~((X>186)&(X<276)&(Y>778)&(Y>750+ (276-X)*.32)&(mm>90))
corpo=nd.binary_closing(corpo,iterations=3)
omb=np.where(corpo,0,np.clip((252-mm)/252,0,1))*(Y>740)
a=cv2.GaussianBlur(nd.binary_erosion(corpo,iterations=1).astype('float32'),(0,0),1.2)
# vernice: solo le lamiere bianche della cabina
col=np.array([20,205,255],'float32')/255 # giallo in BGR
sat=t.max(2)-mm; chiaro=np.clip((mm-95)/60,0,1)*np.clip((26-sat)/14,0,1); cab=((X<482)&(Y<790)&~((X>404)&(Y<372)))
vetro=(X>205)&(X<377)&(Y>450)&(Y<580); cab&=~vetro; w=(cab*chiaro)[...,None]
tt=t*(1-w)+np.minimum(t*1.02,255)*col*w
al=a+omb*(1-a); rgb=(tt*a[...,None])/np.maximum(al,1e-3)[...,None]
y0,y1,x0,x1=[int(v*k) for v in(284,880,120,1452)]; S=2000/(x1-x0)
p=cv2.resize((rgb*al[...,None])[y0:y1,x0:x1],None,fx=S,fy=S,interpolation=cv2.INTER_AREA); aa=cv2.resize(al[y0:y1,x0:x1],None,fx=S,fy=S,interpolation=cv2.INTER_AREA)
cv2.imwrite(OUT+'camion.png',np.dstack([np.clip(p/np.maximum(aa,1e-3)[...,None],0,255),aa*255]).astype('uint8')); print('camion',aa.shape)
