import cv2, numpy as np
from scipy import ndimage as nd
W='/tmp/claude-0/s/628897985262/scratchpad/v6/solelargo/'; M='/home/user/website3d/sites/solelargo/media/'
im=cv2.imread(W+'tetto.png'); K=3200/1500
X0,Y0,X1,Y1=60,80,1800,700
def px(p): return np.round((np.array(p,float))*K*8).astype(np.int32)
def poly(shape,p,v=255):
  m=np.zeros(shape,np.uint8); cv2.fillPoly(m,[px(p)],v,cv2.LINE_AA,3); return m
sh=im.shape[:2]
TETTO=[(130,157.5),(795,162.5),(793.5,530.5),(709,531),(707.5,671.5),(73,668.5),(72,393),(129.5,393)]
CORTE=[(790,184),(1183,150),(1430,131),(1510,131),(1510,275),(1437,273),(1250,317),(1052,358.5),(1065.5,641),(700,639.5),(700,520),(790,520)]
# bordo mancante sotto il vialetto
a=im[int(628*K):int(643*K),int(953*K):int(966*K)].copy(); y=int(628*K)
for x in (908,917,926,935):
  X=int(x*K); im[y:y+a.shape[0],X:X+a.shape[1]]=a
# via i segni di gesso
def copia(x0,y0,x1,y1,dx,dy):
  q=im[int((y0+dy)*K):int((y1+dy)*K),int((x0+dx)*K):int((x1+dx)*K)].astype(np.float32)
  t=im[int(y0*K):int(y0*K)+q.shape[0],int(x0*K):int(x0*K)+q.shape[1]].astype(np.float32)
  m=np.zeros(q.shape[:2],np.float32);m[14:-14,14:-14]=1;m=cv2.GaussianBlur(m,(0,0),6)[...,None]
  im[int(y0*K):int(y0*K)+q.shape[0],int(x0*K):int(x0*K)+q.shape[1]]=np.clip(q*m+t*(1-m),0,255).astype(np.uint8)
copia(722,536,826,632,118,-190)
copia(905,596,930,616,8,-120); copia(600,640,626,664,-60,0)
m=np.maximum(poly(sh,TETTO),poly(sh,CORTE)).astype(np.float32)/255
# auto che sporgono dal selciato
def auto(cx,cy,w,h):
  t=np.zeros(sh,np.uint8);p=[]
  for k in np.linspace(0,2*np.pi,80,endpoint=False):
    c,s=np.cos(k),np.sin(k);p.append((cx+w/2*np.sign(c)*abs(c)**.55,cy+h/2*np.sign(s)*abs(s)**.62))
  return p
A1=auto(871.5,562,77,177); A2=auto(1008,551.5,76,183)
for p in (A1,A2): m=np.maximum(m,poly(sh,p)/255.)
# specchio a destra
xm=int(1497*K); n=int((X1-1497)*K)+2
im=np.concatenate([im[:,:xm],im[:,xm-n:xm][:,::-1]],1); m=np.concatenate([m[:,:xm],m[:,xm-n:xm][:,::-1]],1)
c=lambda a:a[int(Y0*K):int(Y1*K),int(X0*K):int(X1*K)]
rgb=c(im);al=np.clip(c(m)*1.15-.1,0,1)
# colore disteso sotto i bordi trasparenti, per non avere aloni
idx=nd.distance_transform_edt(al<.98,return_distances=False,return_indices=True); f=rgb[idx[0],idx[1]]; rgb=np.where(al[...,None]<.98,f,rgb).astype(np.uint8)
from PIL import Image
o=np.dstack([rgb[...,::-1],(al*255).astype(np.uint8)])
i=Image.fromarray(o)
for w,q,nm in((3712,66,'casa'),(2400,60,'casa-m')):
  j=i.resize((w,round(w*i.height/i.width)),Image.LANCZOS); j.save(M+nm+'.webp',quality=q,method=6,alpha_quality=80,exact=True)
  print(nm,j.size)
t=Image.open(W+'prato.png').convert('RGB').resize((768,768),Image.LANCZOS); t.save(M+'prato.webp',quality=62,method=6)
bg=Image.new('RGB',i.size,(96,118,20)); bg.paste(i,(0,0),i); bg.resize((1500,int(1500*i.height/i.width))).save(W+'c.jpg')

# ---------- mappe geometriche, 1 unita' = 1 px
H,Wd=Y1-Y0,X1-X0
yy,xx=np.mgrid[Y0:Y1,X0:X1].astype(np.float32); yy+=.5; xx+=.5
h=np.zeros((H,Wd),np.float32);nx=h.copy();ny=h.copy()
def dentro(p):
  t=np.zeros((H,Wd),np.uint8);cv2.fillPoly(t,[np.round((np.array(p,float)-[X0,Y0])*16).astype(np.int32)],1,cv2.LINE_8,4);return t>0
G=96.;Z=lambda d:G+d*.46
P=dict(TL=(130,157,G),TR=(795,162,G),A=(355,420,Z(200)),B=(415,420,Z(200)),C=(508,345,Z(183)),D=(600,345,Z(183)),BR=(793.5,531,G),V=(709,531,G),SR=(707.5,672,G),SL=(73,669,G),NL=(72,393,G),N=(129.5,393,G),E=(187,541,Z(118)),F=(243,541,Z(118)))
facce=[('TL','TR','D','C','B','A'),('TL','A','F','N'),('NL','N','F','E'),('NL','E','SL'),('SL','E','F','A','B','SR'),('B','C','V','SR'),('C','D','BR','V'),('D','TR','BR')]
for f in facce:
  q=np.array([P[k] for k in f]); a,*_=np.linalg.lstsq(np.c_[q[:,:2],np.ones(len(q))],q[:,2],rcond=None)
  d=dentro([(x,y) for x,y,_ in q]); h[d]=(a[0]*xx+a[1]*yy+a[2])[d]; nx[d]=-a[0]; ny[d]=-a[1]
tetto=dentro(TETTO)
cam=dentro([(396,310),(441,312),(443,383),(396,384)]); h[cam]=h[cam].max()+34
def scafo(p,cx,cy,w,hh,alt):
  d=dentro(p); r=np.clip(1-np.maximum(np.abs(xx-cx)/(w/2),0)**4,0,1)*np.clip(1-(np.abs(yy-cy)/(hh/2))**5,0,1); h[d]=(alt*np.clip(r*1.6,0.35,1))[d]; return d
a1=scafo(A1,871.5,562,77,177,46);a2=scafo(A2,1008,551.5,76,183,44)
corte=dentro(CORTE[:3]+[(1497,131),(1497,275)]+CORTE[5:]) ; corte|=corte[:,::-1]&False
mir=X1-1497; corte[:,1497-X0:]=corte[:,1497-X0-mir:1497-X0][:,::-1]
nx=cv2.GaussianBlur(nx,(0,0),.8);ny=cv2.GaussianBlur(ny,(0,0),.8)
mat=np.where(tetto,1.,np.where(a1|a2,.66,np.where(corte,.33,0)))
# ombra d'ambiente vicino ai volumi
occ=cv2.GaussianBlur((tetto*96+(a1|a2)*40).astype(np.float32),(0,0),26); ao=np.where(tetto,1,1-np.clip(occ/96*.95,0,.62))
occ2=cv2.GaussianBlur(((a1|a2)*1.).astype(np.float32),(0,0),6); ao=np.where(tetto|a1|a2,ao*0+1,ao*(1-.45*occ2))
# notte: lucernari e finestre
luc=np.zeros((H,Wd),np.float32)
for q in ([(178,318),(219,318),(219,355),(177,355)],[(299,570),(335,568),(341,617),(307,619)],[(505,570),(543,569),(544,618),(508,619)]): luc=np.maximum(luc,cv2.GaussianBlur(dentro(q).astype(np.float32),(0,0),.8))
R=np.zeros((H,Wd),np.float32); hy,hx=H*1,Wd
fin=[(797,235,1,0,36),(797,300,1,0,36),(796,450,1,0,30),(711,600,1,0,24),(180,674,0,1,34),(330,674,0,1,60),(480,674,0,1,60),(620,674,0,1,34)]
np.save(W+'fin.npy',np.array(fin))
r8=lambda a:np.clip(a*255+.5,0,255).astype(np.uint8)
geo=np.dstack([r8(h/255),r8(nx*.5+.5),r8(ny*.5+.5)]); Image.fromarray(geo).save(M+'rilievo.webp',lossless=True,method=6)
Image.fromarray(np.dstack([r8(mat),r8(luc),r8(ao)])).save(M+'materia.webp',lossless=True,method=6)
print(h.max(),nx.min(),nx.max(),ny.min(),ny.max())
Image.fromarray(np.hstack([r8(h/255),r8(ao),r8(mat)])).resize((1740,207)).save(W+'c2.jpg')
