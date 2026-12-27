# Stanza: poltrona e pianta scontornate, pavimento ripulito, normali stimate.
import cv2, numpy as np
from scipy.ndimage import gaussian_filter, distance_transform_edt
B='/tmp/claude-0/s/628897985262/scratchpad/v6/lucemorbida'; O=B+'/lav/'
im=cv2.imread(B+'/stanza/o.jpg'); im=cv2.resize(im,(3000,2000),interpolation=cv2.INTER_AREA)  # 2 px per unita'
x0,y0,x1,y1=1360,600,3000,1840
p=im[y0:y1,x0:x1]; hsv=cv2.cvtColor(p,cv2.COLOR_BGR2HSV); f=p.astype(np.float32)
Y,X=np.mgrid[y0:y1,x0:x1]; X=X/2;Y=Y/2
m=np.full(p.shape[:2],cv2.GC_PR_BGD,np.uint8)
blu=(f[...,0]-f[...,2]>16); m[blu]=cv2.GC_FGD
lum=f.mean(2); m[(X>1185)&(Y<745)&(lum<150)]=cv2.GC_FGD
m[(X>1185)&(Y<745)&(lum>205)]=cv2.GC_BGD
ar=(f[...,2]-f[...,0]>55)&(Y>795)&(X<1150); m[ar]=cv2.GC_FGD
vaso=((X>1270+(Y-738)*.115)&(X<1397-(Y-738)*.085)&(Y>742)&(Y<856)); m[vaso]=cv2.GC_FGD
m[(X<690)|((Y<450)&(X<1185))]=cv2.GC_BGD
m[(Y>800)&~ar&~vaso&(X<1255)&~blu]=cv2.GC_BGD
bg=np.zeros((1,65));fg=np.zeros((1,65)); cv2.grabCut(p,m,None,bg,fg,4,cv2.GC_INIT_WITH_MASK)
k=((m==1)|(m==3))
# il vaso ha i bordi dritti: sagoma geometrica
import math
sag=np.zeros(p.shape[:2],np.uint8); P=lambda x,y:(int((x*2-x0)*16),int((y*2-y0)*16))
pts=[P(1269.5+ (y-742)*.115,y) for y in range(742,850,4)]; 
giu=[P(1284+ (1386-1284)*t, 848+12.5*math.sqrt(max(0,1-(2*t-1)**2))) for t in np.linspace(0,1,30)]
su=[P(1397-(y-742)*.095,y) for y in range(848,740,-4)]; orlo=[P(1397-(1397-1269.5)*t,742-4.5*math.sqrt(max(0,1-(2*t-1)**2))) for t in np.linspace(0,1,30)]
cv2.fillPoly(sag,[np.array(pts+giu+su+orlo)],1,shift=4)
zona=(X>1262)&(X<1402)&(Y>736); k=np.where(zona,(sag>0)|(k&(Y<748)&(lum<140)),k)
k[(Y>742)&(X>1185)&~zona]=False
n,lab,st,_=cv2.connectedComponentsWithStats(k.astype(np.uint8)); 
for i in range(1,n):
    if st[i,4]<(2200 if st[i,0]<1000 else 60): k[lab==i]=False
from scipy.ndimage import binary_fill_holes
bs=(Y>730)&(X<1200); ch=binary_fill_holes(cv2.morphologyEx(k.astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(19,19)))>0); k=np.where(bs&(Y<855),ch,k)
a=gaussian_filter(k.astype(np.float32),.9); a=np.clip((a-.42)/.5,0,1)
# colore: niente alone chiaro del muro
c=f.copy(); s=k&(cv2.erode(k.astype(np.uint8),np.ones((3,3)))>0); w=s.astype(np.float32); est=np.stack([gaussian_filter(c[...,i]*w,2.2) for i in range(3)],2)/np.maximum(gaussian_filter(w,2.2)[...,None],1e-3)
c=np.where(s[...,None],c,np.where(gaussian_filter(w,2.2)[...,None]>.003,est,0))
out=np.dstack([c,a*255]).clip(0,255).astype(np.uint8); cv2.imwrite(O+'oggetti.png',out)
print('rettangolo',x0/2,y0/2,x1/2,y1/2,out.shape)
# normali: rigonfiamento per zone + dettaglio
kk=k; d=distance_transform_edt(kk); R=70; h=np.sqrt(np.clip(1-(1-np.clip(d/R,0,1))**2,0,1))*R
g=cv2.cvtColor(p,cv2.COLOR_BGR2GRAY).astype(np.float32); gl=np.where(kk,g,0); 
det=gaussian_filter(gl,3)-gaussian_filter(gl,40)*1.0; poltr=(X<1200)
h=gaussian_filter(h,3)+np.where(poltr,gaussian_filter(gl,5)*.55,gaussian_filter(gl,2)*.35)
gx=np.gradient(gaussian_filter(h,2),axis=1); gy=np.gradient(gaussian_filter(h,2),axis=0)
# piani principali della poltrona: seduta e braccioli guardano in alto, il fianco destro a destra
nx=-gx;ny=-gy;nz=np.ones_like(gx)*1.0
sed=((Y>668)&(Y<700)&(X>770)&(X<985)&poltr); ny=ny-np.where(gaussian_filter(sed.astype(np.float32),8)>0,gaussian_filter(sed.astype(np.float32),8)*1.6,0)
fia=((X>1040+(Y-620)*-.25)&(X<1185)&(Y>610)&poltr).astype(np.float32); nx=nx+gaussian_filter(fia,10)*1.1
l=np.sqrt(nx**2+ny**2+nz**2); N=np.stack([nz/l,ny/l,nx/l],2); N=(N*.5+.5)*255  # BGR: b=z g=y r=x
N=cv2.resize(np.where(kk[...,None],N,[255,127,127]).astype(np.float32),(820,620),interpolation=cv2.INTER_AREA); cv2.imwrite(O+'normali.png',N.clip(0,255).astype(np.uint8))
bgc=np.full_like(c,0);bgc[:]=(94,50,176); cv2.imwrite(O+'oggetti-prova.jpg',bgc*(1-a[...,None])+c*a[...,None])
# pavimento e battiscopa: meta' sinistra pulita, specchiata attorno a x=690
f0=im[1520:2000,0:1380].astype(np.float32); 
bas=gaussian_filter(f0,(40,120,0)); piano=f0/np.maximum(bas,1)*np.array([196,214,222]); # albedo uniforme, legno chiaro
fl=np.concatenate([piano,piano[:,::-1]],1); 
b2=np.concatenate([f0,f0[:,::-1]],1); 
yb=int((820-760)*2); lumb=b2[:yb].mean(2,keepdims=True); lumb=lumb/gaussian_filter(lumb,(0,150,0)); rig=b2[:yb].mean((1,2)); 
bat=np.repeat((rig/ rig.max())[:,None],fl.shape[1],1)[...,None]*np.ones(3)*225
fl[:yb]=bat; fl=np.concatenate([fl[:yb-2],fl[yb-2:yb+2]*.75,fl[yb+2:]],0)
cv2.imwrite(O+'piano.png',cv2.resize(fl,(2048,360),interpolation=cv2.INTER_AREA).clip(0,255).astype(np.uint8)); print('profilo battiscopa',(rig/rig.max())[::8].round(2))
